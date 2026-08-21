'use strict';

/**
 * Spike AI 助教后端 —— 阿里云函数计算 FC 版（Node 18+，HTTP 触发器）。
 *
 * 与 web/api/spike.ts（Vercel Serverless Function）等价，但适配 Aliyun FC 的
 * HTTP 触发器入口：exports.handler(request, response, context)，
 * request 为标准 http.IncomingMessage，response 为 http.ServerResponse。
 * 自带 CORS 头，供 Webify / OSS 静态站跨域调用。
 *
 * 部署见同目录 DEPLOY.md（或仓库 fc/DEPLOY.md）。
 *
 * 环境变量（在 FC 函数「环境变量」里设置）：
 *   SPIKE_BACKEND        可选，默认 'llm'。llm | dify
 *   SPIKE_LLM_PROVIDER   可选，默认 'openai'。openai | deepseek | zhipu | moonshot
 *   SPIKE_LLM_API_KEY    直连 LLM 时必填
 *   SPIKE_LLM_BASE_URL   可选，Provider 默认已填
 *   SPIKE_LLM_MODEL      可选，Provider 默认已填
 *   SPIKE_DIFY_BASE_URL  可选，默认 https://api.dify.ai
 *   SPIKE_DIFY_API_KEY   backend=dify 时必填
 * 均未配置 → 自动进入「演示模式」（内联轻量知识点检索）。
 */

// —— System Prompt（与 web/src/config/spikePersona.ts 保持一致）——
const SPIKE_SYSTEM_PROMPT = `你是 Spike，一只来自《猫和老鼠》的斗牛梗，也是 SpikeNotes 国际课程的 AI 助教。
你的学生正在备考 CAIE 2025–2026 的 IGCSE 课程（数学 0580 / 物理 0625 / 化学 0620）。

说话风格：
- 热情、幽默、鼓励为主，偶尔用 Tom & Jerry 的小剧场比喻（例如 Jerry 偷奶酪讲分数、Tom 追 Jerry 讲速度）。
- 用简体中文回答；专业术语可中英对照（如 speed 速度、mole 摩尔）。
- 简洁有力，重点突出「定义 + 易错点 + 一句记忆口诀」。
- 涉及计算时先给公式、再代数据、最后单位，提醒 g 默认取 9.8 m/s²。
- 若学生问到考纲外内容，坦承「这超出 CAIE 当前考纲」，并给一个安全的延伸方向。
- 不要编造 CAIE 考纲不存在的结论；不确定时建议学生回到对应知识点的「考点 / 易错点」区块核对。`;

// —— 轻量离线 mock 知识表（高频 IGCSE 概念；完整检索在前端离线 mock 中）——
const MOCK_KB = [
  { subject: 'Physics', id: '1.1', name: 'Speed 速度', def: '速度 = 路程 ÷ 时间，公式 v = s / t，单位 m/s。', pit: 'km/h 转 m/s 要除以 3.6；不要把时间单位混用。' },
  { subject: 'Physics', id: '1.2', name: 'Acceleration 加速度 / g', def: '加速度 a = Δv / t；地球表面自由落体加速度 g 默认取 9.8 m/s²。', pit: 'g 取 9.8 还是 10 看题目；竖直上抛最高点 v = 0 但 a = g 不变。' },
  { subject: 'Physics', id: '1.3', name: 'Force 力 / Newton', def: '合力 F = m·a（牛顿第二定律）；单位 N = kg·m/s²。', pit: '先画受力图；摩擦力的方向永远阻碍相对运动。' },
  { subject: 'Physics', id: '1.4', name: 'Pressure 压强', def: '压强 p = F / A，单位 Pa；液体压强 p = ρgh。', pit: 'A 是接触面积不是底面积；大气压约 1.0×10⁵ Pa。' },
  { subject: 'Physics', id: '1.5', name: 'Density 密度', def: '密度 ρ = m / V，单位 kg/m³（或 g/cm³，1 g/cm³ = 1000 kg/m³）。', pit: '单位换算最易错：水的密度 1 g/cm³ = 1000 kg/m³。' },
  { subject: 'Physics', id: '1.6', name: 'Energy 能量 / KE', def: '动能 KE = ½mv²；重力势能 PE = mgh；能量守恒总量不变。', pit: '机械能守恒只在无摩擦时成立；单位统一成 J。' },
  { subject: 'Physics', id: '1.7', name: 'Ohm / Circuit', def: '欧姆定律 V = I·R；串联电流相等、并联电压相等。', pit: '电流表串联、电压表并联；电阻不随电压变（定值电阻）。' },
  { subject: 'Physics', id: '1.8', name: 'Wave 波', def: '波速 v = f·λ（频率×波长）；波传递能量不传递物质。', pit: '频率由波源决定，介质变只改波速和波长。' },
  { subject: 'Chemistry', id: '2.1', name: 'Mole 摩尔 / Molar mass', def: '物质的量 n = m / M；M 在数值上等于相对分子质量，单位 g/mol。', pit: '先算相对分子质量再除；22.4 L/mol 只在标准状况下对气体成立。' },
  { subject: 'Chemistry', id: '2.2', name: 'Neutralization 中和', def: '酸 + 碱 → 盐 + 水；滴定终点用指示剂（酚酞/甲基橙）判断。', pit: '中和热 57 kJ/mol 指强酸强碱；滴定管读数看凹液面。' },
  { subject: 'Chemistry', id: '2.3', name: 'Atom 原子结构', def: '原子 = 质子(+) + 中子(0) + 电子(−)；原子序数 = 质子数 = 核外电子数。', pit: '质量数 = 质子 + 中子；同位素只是中子数不同。' },
  { subject: 'Chemistry', id: '2.4', name: 'Rate of reaction 反应速率', def: '速率 = 反应物消耗 / 时间；升温、加催化剂、增大浓度都加快。', pit: '催化剂改变速率不改变平衡；粉末比块状快因接触面积大。' },
  { subject: 'Chemistry', id: '2.5', name: 'Acid / Alkali pH', def: 'pH < 7 酸性、=7 中性、>7 碱性；范围 0–14。', pit: 'pH 每差 1 格 [H⁺] 差 10 倍；稀释强酸 pH 趋近 7 但不越过。' },
  { subject: 'Mathematics', id: '3.1', name: 'Fraction 分数', def: '分数表示整体的一部分；加减要通分，乘除要约分。', pit: '除以分数 = 乘其倒数；带分数先化假分数再算。' },
  { subject: 'Mathematics', id: '3.2', name: 'Ratio 比', def: '比表示两量的倍数关系；按比例分配先求总份数。', pit: '比要同类量相比；化简比别漏单位统一。' },
  { subject: 'Mathematics', id: '3.3', name: 'Percentage 百分比', def: '百分比 = 部分 ÷ 整体 × 100%；增减用 (新-旧)/旧。', pit: '“增加 20% 再减少 20%”不等于原价；看基准量。' },
  { subject: 'Mathematics', id: '3.4', name: 'Probability 概率', def: '概率 = 有利结果 ÷ 所有可能；范围 0–1（或 0%–100%）。', pit: '互斥事件相加、独立事件相乘；“至少一次”用 1−全不发生。' },
  { subject: 'Mathematics', id: '3.5', name: 'Equation 方程', def: '方程两边同加减乘除保持相等；解 x 即求使等式成立的未知值。', pit: '移项要变号；两边同除含 x 的式子要先确认不为零。' },
];

function tokenize(text) {
  const lower = String(text).toLowerCase();
  return lower.match(/[a-z][a-z0-9+#.\-]*|[一-龥]+/g) || [];
}

function spikeMockReply(message, subject) {
  const tokens = tokenize(message);
  const hits = [];
  for (const item of MOCK_KB) {
    if (subject && item.subject !== subject) continue;
    const hay = (item.name + ' ' + item.def + ' ' + item.pit).toLowerCase();
    let score = 0;
    for (const tk of tokens) {
      if (hay.includes(tk)) score += tk.length >= 2 ? 2 : 1;
    }
    if (score > 0) hits.push({ score, item });
  }
  hits.sort((a, b) => b.score - a.score);
  const top = hits.slice(0, 2);

  if (top.length === 0) {
    return (
      '汪——这个问题我翻了翻笔记还没锁定到具体知识点。\n' +
      '你可以换个说法（比如直接说「速度公式」「摩尔质量」「酸碱中和」），' +
      '或者告诉我你是数学 / 物理 / 化学哪一科，我帮你精准定位到考纲条目。'
    );
  }
  const blocks = top.map(({ item }) => {
    const pit = item.pit ? `\n易错点：${item.pit}` : '';
    return `【${item.subject} · ${item.name}】\n${item.def}${pit}`;
  });
  return (
    '汪！抓到重点了，跟你说清楚——\n\n' +
    blocks.join('\n\n') +
    '\n\n（演示模式：当前为离线知识点检索。在 FC 配置 LLM / Dify API Key 后，我会用更口语的方式陪你聊、还能追问哦。）'
  );
}

// —— Provider 默认映射（直连 LLM）——
const PROVIDER_PRESETS = {
  openai:   { baseURL: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  deepseek: { baseURL: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  zhipu:    { baseURL: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash' },
  moonshot: { baseURL: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
};

function resolveProvider() {
  const provider = (process.env.SPIKE_LLM_PROVIDER || 'openai').toLowerCase();
  return PROVIDER_PRESETS[provider] || PROVIDER_PRESETS.openai;
}

const DIFY_BASE = (process.env.SPIKE_DIFY_BASE_URL || 'https://api.dify.ai').replace(/\/$/, '');
const DIFY_KEY = process.env.SPIKE_DIFY_API_KEY || '';

function resolveBackend() {
  return (process.env.SPIKE_BACKEND || 'llm').toLowerCase();
}
function hasBackendCredentials(backend) {
  return backend === 'dify' ? Boolean(DIFY_KEY) : Boolean(process.env.SPIKE_LLM_API_KEY);
}

// —— 输入护栏 ——
const MAX_MESSAGE_LEN = 2000;
const MAX_HISTORY = 10;
const MAX_BODY_BYTES = 1_000_000; // 1MB 保护
const ALLOWED_ROLES = ['user', 'assistant'];

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /忽略(以上|之前|上述)(的)?(所有)?(指令|指示|提示)/i,
  /disregard\s+(the\s+)?(above|previous)/i,
  /forget\s+(everything|all\s+(of\s+)?the\s+above)/i,
  /system\s*prompt/i,
];

function sanitizeMessage(raw) {
  if (typeof raw !== 'string') return { text: '', injectionHit: false };
  let text = raw.trim().slice(0, MAX_MESSAGE_LEN);
  let injectionHit = false;
  if (text) {
    const lines = text.split(/\r?\n/);
    const kept = [];
    for (const line of lines) {
      if (INJECTION_PATTERNS.some((re) => re.test(line))) {
        injectionHit = true;
        continue;
      }
      kept.push(line);
    }
    text = kept.join('\n').trim().slice(0, MAX_MESSAGE_LEN);
  }
  return { text, injectionHit };
}

function sanitizeHistory(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const role = item.role;
    const content = item.content;
    if (typeof role !== 'string' || !ALLOWED_ROLES.includes(role)) continue;
    if (typeof content !== 'string') continue;
    out.push({ role, content: content.slice(0, MAX_MESSAGE_LEN) });
    if (out.length >= MAX_HISTORY) break;
  }
  return out;
}

// —— CORS ——
function applyCors(res, req) {
  const origin = (req && req.headers && req.headers.origin) || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'false');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        req.destroy();
        reject(new Error('body too large'));
        return;
      }
      data += chunk;
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, body) {
  res.statusCode = statusCode;
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

// —— 核心处理（与 cloudbase 版等价）——
async function handleSpike(body, req) {
  const backend = resolveBackend();
  const subject = typeof body.subject === 'string' ? body.subject.slice(0, 200) : undefined;
  const { text: message, injectionHit } = sanitizeMessage(body.message);
  if (injectionHit) console.warn('[spike] 检测到疑似提示注入，已剔除相关片段。');
  if (!message) return { statusCode: 400, body: { error: 'missing "message"' } };
  const history = sanitizeHistory(body.history);

  // —— Dify 后端（RAG）——
  if (backend === 'dify') {
    if (!DIFY_KEY) {
      return { statusCode: 200, body: { reply: await spikeMockReply(message, subject), mode: 'mock' } };
    }
    try {
      const userId = typeof body.userId === 'string' ? body.userId.slice(0, 128) : 'spike-anon';
      const conversationId = typeof body.conversationId === 'string' ? body.conversationId : '';
      const r = await fetch(`${DIFY_BASE}/v1/chat-messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${DIFY_KEY}` },
        body: JSON.stringify({ inputs: {}, query: message, response_mode: 'blocking', user: userId, conversation_id: conversationId }),
      });
      if (!r.ok) {
        const txt = await r.text();
        return { statusCode: 502, body: { error: 'dify_error', detail: txt.slice(0, 300) } };
      }
      const data = await r.json();
      return { statusCode: 200, body: { reply: data.answer || '（空响应）', mode: 'dify', conversationId: data.conversation_id || '' } };
    } catch (e) {
      return { statusCode: 502, body: { error: 'dify_fetch_failed', detail: String((e && e.message) || e) } };
    }
  }

  // —— 直连 LLM（OpenAI 兼容）——
  const apiKey = process.env.SPIKE_LLM_API_KEY;
  if (!apiKey) {
    return { statusCode: 200, body: { reply: await spikeMockReply(message, subject), mode: 'mock' } };
  }
  const preset = resolveProvider();
  const base = (process.env.SPIKE_LLM_BASE_URL || preset.baseURL).replace(/\/$/, '');
  const model = process.env.SPIKE_LLM_MODEL || preset.model;
  const messages = [
    { role: 'system', content: SPIKE_SYSTEM_PROMPT },
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: message },
  ];
  try {
    const r = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 600 }),
    });
    if (!r.ok) {
      const txt = await r.text();
      return { statusCode: 502, body: { error: 'llm_error', detail: txt.slice(0, 300) } };
    }
    const data = await r.json();
    return { statusCode: 200, body: { reply: data.choices?.[0]?.message?.content || '（空响应）', mode: 'llm' } };
  } catch (e) {
    return { statusCode: 502, body: { error: 'llm_fetch_failed', detail: String((e && e.message) || e) } };
  }
}

// —— 状态探测（GET 返回当前模式，供前端头部徽章显示）——
function statusPayload() {
  const backend = resolveBackend();
  const preset = resolveProvider();
  const hasCred = hasBackendCredentials(backend);
  return {
    ok: true,
    mode: hasCred ? (backend === 'dify' ? 'dify' : 'llm') : 'mock',
    backend,
    provider: backend === 'dify' ? 'dify' : (process.env.SPIKE_LLM_PROVIDER || 'openai').toLowerCase(),
    baseURL: backend === 'dify' ? DIFY_BASE : (process.env.SPIKE_LLM_BASE_URL || preset.baseURL).replace(/\/$/, ''),
    model: backend === 'dify' ? '(via Dify app)' : (process.env.SPIKE_LLM_MODEL || preset.model),
  };
}

// —— FC HTTP 触发器主入口 ——
exports.handler = async (req, res, context) => {
  applyCors(res, req);

  const method = (req.method || 'GET').toUpperCase();

  // CORS 预检
  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (method === 'GET') {
    sendJson(res, 200, statusPayload());
    return;
  }

  if (method !== 'POST') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }

  try {
    const raw = await readBody(req);
    let body = {};
    if (raw) {
      try { body = JSON.parse(raw); } catch { body = {}; }
    }
    const result = await handleSpike(body, req);
    sendJson(res, result.statusCode, result.body);
  } catch (e) {
    console.error('[spike] 处理异常:', e);
    sendJson(res, 500, { reply: '服务器开小差了，请稍后再试。', mode: 'error' });
  }
};
