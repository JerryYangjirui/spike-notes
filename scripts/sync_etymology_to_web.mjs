// 把 docs/vocab_etymology_match.json 拍平同步到 web/src/data/vocab_etymology.json。
// 输出结构：{ meta: {...}, words: { [en lowercase]: Etymology }, noEtymology: [en lowercase...] }
// 用法：node scripts/sync_etymology_to_web.mjs
//
// 设计要点：
// - 按单词小写做 key（站点里 current.en 可能大小写不一 / 含前后空格）
// - 同一单词重复出现时（如 "base" 在 math/chem 各有定义）：保留首个学科（按 math → physics → chem 优先）
//   这样和站点 vocab.json 的语义一致（同一术语以最高频学科为主）
// - words 只保留 valid !== false 的条目；valid:false（多词短语/缩写/符号，无单一词根拆解）
//   单独放进 noEtymology 列表，前端据此显示「无拆解」而非「准备中」
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'docs', 'vocab_etymology_match.json');
const DST = path.join(ROOT, 'web', 'src', 'data', 'vocab_etymology.json');

const SUBJECT_ORDER = ['math', 'physics', 'chem'];

function load() {
  return JSON.parse(fs.readFileSync(SRC, 'utf-8'));
}

function transform(src) {
  const filled = [];
  const missing = [];
  const noEtymology = [];
  const out = {};
  for (const subj of SUBJECT_ORDER) {
    const rows = src.subjects?.[subj] || [];
    for (const r of rows) {
      const key = (r.en || '').toLowerCase().trim();
      if (!key) continue;
      const etym = r.etymology;
      if (etym && etym.valid !== false) {
        // GLM 在有效拆解时偶尔省略 valid 字段。已通过「有 breakdown/affix/meaning」筛过，
        // 缺 valid 时默认为 true。
        const normalized = { ...etym, valid: etym.valid !== undefined ? etym.valid : true, subject: subj, cn: r.cn || '' };
        // 学科优先级：math > physics > chem（先到先得）
        if (!out[key]) out[key] = normalized;
        filled.push(key);
      } else if (etym && etym.valid === false) {
        noEtymology.push(key);
      } else {
        missing.push(key);
      }
    }
  }
  return { out, filled, missing, noEtymology };
}

function main() {
  if (!fs.existsSync(SRC)) {
    console.error('SOURCE NOT FOUND:', SRC);
    process.exit(1);
  }
  const src = load();
  const { out, filled, missing, noEtymology } = transform(src);

  const meta = {
    ...(src.meta || {}),
    syncedAt: new Date().toISOString(),
    filled: filled.length,
    noEtymology: noEtymology.length,
    missing: missing.length,
    subjects: SUBJECT_ORDER.reduce((acc, s) => {
      acc[s] = (src.subjects?.[s] || []).length;
      return acc;
    }, {}),
  };

  const dst = { meta, words: out, noEtymology: [...new Set(noEtymology)] };
  fs.mkdirSync(path.dirname(DST), { recursive: true });
  fs.writeFileSync(DST, JSON.stringify(dst));
  console.log(`OK → ${DST}`);
  console.log(`  filled=${filled.length}  noEtymology=${noEtymology.length}  missing=${missing.length}  total=${filled.length + noEtymology.length + missing.length}`);
  console.log(`  size=${(fs.statSync(DST).size / 1024).toFixed(1)} KB`);
}

main();