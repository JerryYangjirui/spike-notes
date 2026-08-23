// gen_etymology_llm.mjs
// 用 GLM-4-Flash 为 vocab_etymology_match.json 中「etymology 仍为 null」的单词批量生成词根词缀拆解。
//
// 用法:
//   node scripts/gen_etymology_llm.mjs                       # 全量补齐（并发 + 断点续传）
//   node scripts/gen_etymology_llm.mjs --test                # 仅跑前 3 个词验证输出格式
//   node scripts/gen_etymology_llm.mjs --batch 12            # 每批词数（默认 12）
//   node scripts/gen_etymology_llm.mjs --concurrency 4       # 并发批数（默认 4）
//
// 说明: 单批 GLM 生成约 40-50s，故用并发池把吞吐提高数倍；每批落盘，崩溃可续传。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const WEB = path.join(ROOT, 'web');
const DOCS = path.join(ROOT, 'docs');
const MATCH_PATH = path.join(DOCS, 'vocab_etymology_match.json');
const SUBJECTS = ['math', 'physics', 'chem'];

function loadKey() {
  const envPath = path.join(WEB, '.env.local');
  const txt = fs.readFileSync(envPath, 'utf-8');
  const m = txt.match(/SPIKE_LLM_API_KEY=([^\r\n]+)/);
  if (!m) throw new Error('SPIKE_LLM_API_KEY 未找到于 web/.env.local');
  return m[1].trim();
}

const KEY = loadKey();
const MODEL = process.env.GLM_MODEL || 'glm-4-flash';
const API = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
const TEMPERATURE = 0; // 确定性输出

const SYSTEM = `你是英语构词法助教，为 IGCSE 数学/物理/化学英文术语做「词根词缀/构词拆解」，帮助学生记忆。
要求：
1. 对每个可分析的英文单词，给出构词拆解：前缀 + 词根/词基 + 后缀，并用「拆解公式」展示（如 前缀X(含义)+词根Y(含义)+后缀Z(含义) → 词义）。
2. 即使某部分不是古典拉丁/希腊词根（如本身就是基础词、或来自专有名词），也请标出它在词中的构成角色：type 用 前缀/词根/后缀/复合/词基，不要留空；breakdown 写清各部分的含义拼接。
3. 词性用缩写（n./v./adj./adv. 等），词义给中英文。
4. 仅当该「词」根本不是可拆解的英文单词时（如纯数学符号 π、单位符号、无意义的纯缩写如 LCD、pH、CPU），才把 valid 设为 false，其余字段留空字符串。正常的英文单词（包括 add、area、base、circle 等基础词）都应给出拆解，valid 为 true。
5. 拆解要合理解释词义来源，不要写明显错误的词根。
只输出 JSON 数组，不要任何额外文字或 markdown 代码块标记。`;

const EXAMPLES = `示例（风格参考）:
- diameter: 前缀 dia-(穿过,through) + 词根 meter(测量,measure) → 直径
- capacity: 词根 cap(拿,take) + -ac- + -ity(名词后缀) → 容量
- circumference: 前缀 circum-(环绕) + 词根 fer(带,carry) + -ence(名词后缀) → 圆周`;

function buildUser(words) {
  const list = words.map((w, i) => `${i + 1}. ${w.en}  — 中文释义: ${w.cn || ''}`).join('\n');
  return `${EXAMPLES}\n\n请为下列单词提供词根词缀拆解，仅输出 JSON 数组，元素结构:
{"en":"原词","type":"词根|前缀|后缀|复合|词基|无","affix":"核心词素名","meaning":"核心词素含义","breakdown":"拆解公式","pos":"词性","gloss":"中英文词义","valid":true/false}

待处理:
${list}`;
}

class RateLimitError extends Error {}

async function callGlm(words) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({
      model: MODEL,
      temperature: TEMPERATURE,
      max_tokens: 2500,
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: buildUser(words) },
      ],
    }),
  });
  if (res.status === 429) throw new RateLimitError('429');
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`GLM HTTP ${res.status}: ${t.slice(0, 200)}`);
  }
  const j = await res.json();
  const content = j.choices?.[0]?.message?.content || '';
  const m = content.match(/\[[\s\S]*\]/);
  if (!m) throw new Error('GLM 未返回 JSON 数组: ' + content.slice(0, 200));
  return JSON.parse(m[0]);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadMatch() {
  return JSON.parse(fs.readFileSync(MATCH_PATH, 'utf-8'));
}

function countFilled(match) {
  let n = 0;
  for (const s of SUBJECTS) for (const r of match.subjects[s]) if (r.etymology && r.etymology.valid !== false) n++;
  return n;
}

function saveMatch(match) {
  const tmp = MATCH_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(match, null, 2));
  fs.renameSync(tmp, MATCH_PATH);
}

// 串行化落盘，避免并发写文件相互覆盖。
let saveChain = Promise.resolve();
function enqueueSave(match) {
  saveChain = saveChain.then(() => saveMatch(match));
  return saveChain;
}

function buildQueue(match) {
  const q = [];
  for (const s of SUBJECTS) {
    for (const r of match.subjects[s]) {
      if (r.etymology === null || r.etymology === undefined) q.push({ subj: s, row: r });
    }
  }
  return q;
}

async function runBatch(chunk, attempt = 0) {
  const words = chunk.map((c) => ({ en: c.row.en, cn: c.row.cn }));
  let out;
  try {
    out = await callGlm(words);
  } catch (e) {
    if (e instanceof RateLimitError && attempt < 4) {
      await sleep(8000 * (attempt + 1));
      return runBatch(chunk, attempt + 1);
    }
    if (attempt < 2) {
      await sleep(3000);
      return runBatch(chunk, attempt + 1);
    }
    throw e;
  }
  const byEn = new Map();
  for (const o of out) if (o && o.en) byEn.set(String(o.en).toLowerCase(), o);
  let applied = 0;
  for (const c of chunk) {
    const o = byEn.get(String(c.row.en).toLowerCase());
    if (o) {
      const valid = o.valid !== false;
      c.row.etymology = valid
        ? {
            type: o.type || '',
            affix: o.affix || '',
            meaning: o.meaning || '',
            breakdown: o.breakdown || '',
            pos: o.pos || '',
            gloss: o.gloss || '',
            valid: true,
          }
        : { valid: false };
    } else {
      // GLM 未返回该词（多为纯符号/缩写）→ 标记为非可拆解，避免无限重试。
      c.row.etymology = { valid: false };
    }
    applied++;
  }
  return applied;
}

async function main() {
  const args = process.argv.slice(2);
  const test = args.includes('--test');
  const batchIdx = args.indexOf('--batch');
  const batch = batchIdx >= 0 ? parseInt(args[batchIdx + 1], 10) : 12;
  const concIdx = args.indexOf('--concurrency');
  const CONCURRENCY = concIdx >= 0 ? parseInt(args[concIdx + 1], 10) : 4;

  const match = loadMatch();
  const queue = buildQueue(match);
  console.log(`[info] 待处理: ${queue.length} | batch=${batch} | concurrency=${CONCURRENCY} | matched当前=${countFilled(match)}`);

  if (test) {
    const sample = queue.slice(0, 3).map((c) => ({ en: c.row.en, cn: c.row.cn }));
    try {
      const out = await callGlm(sample);
      console.log('[GLM 测试输出]');
      console.log(JSON.stringify(out, null, 2));
    } catch (e) {
      console.error('[error]', e.message);
      process.exit(1);
    }
    return;
  }

  const chunks = [];
  for (let i = 0; i < queue.length; i += batch) chunks.push(queue.slice(i, i + batch));
  console.log(`[info] 总批次数: ${chunks.length}`);

  let nextIdx = 0;
  let doneWords = 0;
  let totalApplied = 0;

  async function worker() {
    while (true) {
      const myIdx = nextIdx++;
      if (myIdx >= chunks.length) break;
      const chunk = chunks[myIdx];
      let applied = 0;
      try {
        applied = await runBatch(chunk);
      } catch (e) {
        console.error(`[warn] batch#${myIdx} 失败跳过: ${e.message}`);
      }
      doneWords += chunk.length;
      totalApplied += applied;
      await enqueueSave(match);
      console.log(`[batch ${myIdx + 1}/${chunks.length}] 本批应用 ${applied} | 累计词 ${doneWords} | 累计有效=${countFilled(match)}`);
    }
  }

  const workers = [];
  for (let i = 0; i < CONCURRENCY; i++) workers.push(worker());
  await Promise.all(workers);

  match.generated = new Date().toISOString().slice(0, 10);
  match.matched = countFilled(match);
  saveMatch(match);
  console.log(`\n[DONE] 全部处理完成。matched(有效拆解)=${match.matched}, 剩余未命中=${buildQueue(match).length}`);
}

main().catch((e) => {
  console.error('[fatal]', e);
  process.exit(1);
});
