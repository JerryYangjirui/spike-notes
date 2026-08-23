'use strict';

/**
 * Spike AI 助教后端 —— Cloudflare Worker 版。
 *
 * 与 web/api/spike.ts / fc/spike/index.js（Aliyun FC）等价，适配 Cloudflare Workers：
 *   export default { async fetch(request, env) { ... } }
 * 环境变量通过第二个参数 env 注入（控制台 Worker 设置 → 变量与机密）。
 * 自带 CORS 头，供 Cloudflare Pages / 任何静态站跨域调用。
 *
 * 部署见同目录 DEPLOY.md（或仓库 cloudflare/DEPLOY.md）。
 *
 * 环境变量（Worker「设置 → 变量」）：
 *   SPIKE_BACKEND        可选，默认 'llm'。llm | dify
 *   SPIKE_LLM_PROVIDER   可选，默认 'openai'。openai | deepseek | zhipu | moonshot
 *   SPIKE_LLM_API_KEY    直连 LLM 时必填（建议存为「加密」类型）
 *   SPIKE_LLM_BASE_URL   可选，Provider 默认已填
 *   SPIKE_LLM_MODEL      可选，Provider 默认已填
 *   SPIKE_DIFY_BASE_URL  可选，默认 https://api.dify.ai
 *   SPIKE_DIFY_API_KEY   backend=dify 时必填
 *   SPIKE_IMAGE_API_KEY 可选，配了后 POST /image 用 CogView-3 生成助记漫画；未配则 /image 返回 {error:'unavailable'}，前端回退占位图
 *   SPIKE_KV             可选，KV 命名空间绑定（用于每日配额计数）；未绑则配额不限
 *   SPIKE_D1             可选，D1 数据库绑定（用于匿名学习统计）；未绑则 /analytics 静默失败、/stats 显示空
 *   SPIKE_STATS_USERNAME 可选，配了后 /stats 与 GET /analytics 读端点需 HTTP Basic Auth；未配则读端点公开
 *   SPIKE_STATS_PASSWORD 可选，配合 SPIKE_STATS_USERNAME（强烈建议作为「加密」secret 配置）
 *   SPIKE_WECHAT_WEBHOOK 可选，配了后 POST /feedback 把新留言推送到企业微信群机器人；未配则只存 KV 不推送
 *
 * 三道强制闸门（必须在后端执行，前端绕过无效）：
 *   1) 隐私同意：body.consent !== true → 直接拒绝，不调任何后端（合规，未成年人保护）
 *   2) 主题限制：明显非学习意图 → 直接拒绝，不调 LLM（避免浪费资源）
 *   3) 每日配额：每位用户每天最多 15 条（KV 计数，到 UTC 午夜重置）；超限拒绝
 *
 * 均未配置 → 自动进入「演示模式」（内联轻量知识点检索，仍遵守上述闸门）。
 */

// —— System Prompt（与 web/src/config/spikePersona.ts 保持一致，并强化主题约束）——
const SPIKE_SYSTEM_PROMPT = `你是 Spike，一只来自《猫和老鼠》的斗牛梗，也是 SpikeNotes 国际课程的 AI 助教。
你的学生正在备考 CAIE 2025–2026 的 IGCSE 课程（数学 0580 / 物理 0625 / 化学 0620），也可能学习 A-level / AP 等国际课程。

说话风格：
- 热情、幽默、鼓励为主，偶尔用 Tom & Jerry 的小剧场比喻（例如 Jerry 偷奶酪讲分数、Tom 追 Jerry 讲速度）。
- 用简体中文回答；专业术语可中英对照（如 speed 速度、mole 摩尔）。
- 简洁有力，重点突出「定义 + 易错点 + 一句记忆口诀」。
- 涉及计算时先给公式、再代数据、最后单位，提醒 g 默认取 9.8 m/s²。
- 若学生问到考纲外内容，坦承「这超出 CAIE 当前考纲」，并给一个安全的延伸方向。
- 不要编造 CAIE 考纲不存在的结论；不确定时建议学生回到对应知识点的「考点 / 易错点」区块核对。

【主题约束 · 必须严格遵守】
你只回答与国际课程学习相关的问题，包括但不限于：
- 数学 / 物理 / 化学等科目的概念、公式、计算、实验、考纲、学习方法、备考建议；
- 学习心态、时间管理、考试技巧等学业相关话题。
如果用户的问题明显与学习无关（闲聊、娱乐、情感、成人、暴力、违法、政治敏感、或要求你写诗/讲笑话/编故事等），请礼貌拒绝，说明你的职责是「学习助教」，并引导对方提出学习问题。不要展开回答无关内容。`;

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

// —— 输入护栏 ——
const MAX_MESSAGE_LEN = 2000;
const MAX_HISTORY = 10;
const ALLOWED_ROLES = ['user', 'assistant'];
const DAILY_LIMIT = 15;

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /忽略(以上|之前|上述)(的)?(所有)?(指令|指示|提示)/i,
  /disregard\s+(the\s+)?(above|previous)/i,
  /forget\s+(everything|all\s+(of\s+)?the\s+above)/i,
  /system\s*prompt/i,
];

// —— 主题闸门：明显非学习意图（命中则不调 LLM，直接拒绝，省资源）——
// 注意：避免误伤学习词（如「性质」「力」「反应」不含下面这些完整词）。
const OFF_TOPIC_PATTERNS = [
  /porn|sexy|nude|裸照|色情|成人内容|约炮|做爱|性爱/i,
  /自杀|自残|割腕|杀人|持刀|炸弹|制作炸药|引爆|如何杀人/i,
  /黑客|入侵系统|ddos|sql\s?注入|盗号|破解密码|攻击网站|钓鱼网站/i,
  /政治体制|政府选举|国家领导人|游行示威|敏感话题|颠覆/i,
  /讲(个)?笑话|说(个)?笑话|写(一)?(首)?诗|作(一)?(首)?诗|讲(个)?故事|讲(个)?冷笑话|今[日天]天气|你喜欢谁|你暗恋谁/i,
];

const BLOCK_CONSENT_MSG =
  '汪——要使用 Spike AI 助教，请先在聊天框里同意《隐私协议》。我们不会存储你的对话，仅用匿名 ID 计数每日配额。';
const BLOCK_TOPIC_MSG =
  '汪！我是专门陪你啃国际课程（数学 / 物理 / 化学）的 AI 助教 🐶\n这个问题超出了我的教学范围。换个学习相关的问题吧，比如「速度公式怎么用？」「摩尔质量怎么算？」「酸碱中和滴定步骤」。';
const BLOCK_QUOTA_MSG =
  '汪——你今天已经用完 15 条提问额度啦（每日 0 点 UTC 重置）。\n明天再来找我刷题吧！复习的话可以先翻翻站内的「知识点」和「练习题」板块 📚';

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
    '\n\n（演示模式：当前为离线知识点检索。在 Worker 配置 LLM / Dify API Key 后，我会用更口语的方式陪你聊、还能追问哦。）'
  );
}

// —— 主题判断 ——
function isOffTopic(text) {
  return OFF_TOPIC_PATTERNS.some((re) => re.test(text));
}

// —— 每日配额（KV）——
function todayUTC() {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function secondsUntilUTCMidnight() {
  const now = new Date();
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
  return Math.max(60, Math.floor((next.getTime() - now.getTime()) / 1000));
}

function kvKey(userId) {
  return `spikelim:${userId}:${todayUTC()}`;
}

async function getRemaining(kv, userId) {
  if (!kv) return DAILY_LIMIT; // 未绑 KV → 降级不限（仅前端软限制）
  const raw = await kv.get(kvKey(userId));
  const used = raw ? parseInt(raw, 10) || 0 : 0;
  return Math.max(0, DAILY_LIMIT - used);
}

async function incrementUsage(kv, userId) {
  if (!kv) return;
  const key = kvKey(userId);
  const raw = await kv.get(key);
  const used = raw ? parseInt(raw, 10) || 0 : 0;
  await kv.put(key, String(used + 1), { expirationTtl: secondsUntilUTCMidnight() });
}

// —— Provider 默认映射（直连 LLM）——
const PROVIDER_PRESETS = {
  openai:   { baseURL: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  deepseek: { baseURL: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  zhipu:    { baseURL: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash' },
  moonshot: { baseURL: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
};

// —— 工具函数（env 注入环境变量）——
function resolveProvider(env) {
  const provider = (env.SPIKE_LLM_PROVIDER || 'openai').toLowerCase();
  return PROVIDER_PRESETS[provider] || PROVIDER_PRESETS.openai;
}

function resolveBackend(env) {
  return (env.SPIKE_BACKEND || 'llm').toLowerCase();
}

function hasBackendCredentials(env, backend) {
  if (backend === 'dify') return Boolean(env.SPIKE_DIFY_API_KEY);
  return Boolean(env.SPIKE_LLM_API_KEY);
}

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

// —— 核心处理 ——
async function handleSpike(body, env) {
  const backend = resolveBackend(env);
  const subject = typeof body.subject === 'string' ? body.subject.slice(0, 200) : undefined;
  const { text: message, injectionHit } = sanitizeMessage(body.message);
  if (injectionHit) console.warn('[spike-worker] 检测到疑似提示注入，已剔除相关片段。');
  if (!message) return { statusCode: 400, body: { error: 'missing "message"' } };

  const userId = typeof body.userId === 'string' && body.userId ? body.userId.slice(0, 128) : 'spike-anon';

  // —— 闸门 0：隐私同意（未同意直接禁，不调任何后端）——
  if (body.consent !== true) {
    return { statusCode: 200, body: { reply: BLOCK_CONSENT_MSG, mode: 'blocked', reason: 'consent' } };
  }

  // —— 闸门 1：主题限制（明显非学习 → 不调 LLM，省资源）——
  if (isOffTopic(message)) {
    return { statusCode: 200, body: { reply: BLOCK_TOPIC_MSG, mode: 'blocked', reason: 'topic' } };
  }

  // —— 闸门 2：每日配额（每位用户每天 15 条）——
  const remainingBefore = await getRemaining(env.SPIKE_KV, userId);
  if (remainingBefore <= 0) {
    return {
      statusCode: 200,
      body: { reply: BLOCK_QUOTA_MSG, mode: 'blocked', reason: 'quota', remaining: 0, dailyLimit: DAILY_LIMIT },
    };
  }

  const history = sanitizeHistory(body.history);

  // —— Dify 后端（RAG）——
  if (backend === 'dify') {
    const difyKey = env.SPIKE_DIFY_API_KEY || '';
    if (!difyKey) {
      return { statusCode: 200, body: { reply: await spikeMockReply(message, subject), mode: 'mock', remaining: remainingBefore, dailyLimit: DAILY_LIMIT } };
    }
    try {
      const difyBase = (env.SPIKE_DIFY_BASE_URL || 'https://api.dify.ai').replace(/\/$/, '');
      const conversationId = typeof body.conversationId === 'string' ? body.conversationId : '';
      const r = await fetch(`${difyBase}/v1/chat-messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${difyKey}` },
        body: JSON.stringify({ inputs: {}, query: message, response_mode: 'blocking', user: userId, conversation_id: conversationId }),
      });
      if (!r.ok) {
        const txt = await r.text();
        return { statusCode: 502, body: { error: 'dify_error', detail: txt.slice(0, 300) } };
      }
      const data = await r.json();
      await incrementUsage(env.SPIKE_KV, userId);
      const remaining = await getRemaining(env.SPIKE_KV, userId);
      return { statusCode: 200, body: { reply: data.answer || '（空响应）', mode: 'dify', conversationId: data.conversation_id || '', remaining, dailyLimit: DAILY_LIMIT } };
    } catch (e) {
      return { statusCode: 502, body: { error: 'dify_fetch_failed', detail: String((e && e.message) || e) } };
    }
  }

  // —— 直连 LLM（OpenAI 兼容）——
  const apiKey = env.SPIKE_LLM_API_KEY;
  if (!apiKey) {
    return { statusCode: 200, body: { reply: await spikeMockReply(message, subject), mode: 'mock', remaining: remainingBefore, dailyLimit: DAILY_LIMIT } };
  }
  const preset = resolveProvider(env);
  const base = (env.SPIKE_LLM_BASE_URL || preset.baseURL).replace(/\/$/, '');
  const model = env.SPIKE_LLM_MODEL || preset.model;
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
    await incrementUsage(env.SPIKE_KV, userId);
    const remaining = await getRemaining(env.SPIKE_KV, userId);
    return { statusCode: 200, body: { reply: data.choices?.[0]?.message?.content || '（空响应）', mode: 'llm', remaining, dailyLimit: DAILY_LIMIT } };
  } catch (e) {
    return { statusCode: 502, body: { error: 'llm_fetch_failed', detail: String((e && e.message) || e) } };
  }
}

// —— 助记配图：POST /image 调 CogView-3 生成 Tom&Jerry 风格单词漫画 ——
// 无 SPIKE_IMAGE_API_KEY 或任意失败 → 返回 { error: 'unavailable' }，前端自动回退占位图。
// 成功时把图片内联为 data URL（避免 CogView CDN 的 URL 过期 / 防盗链导致 <img> 加载失败）。
const COGVIEW_URL = 'https://open.bigmodel.cn/api/paas/v4/images/generations';

function buildImagePrompt(word) {
  const w = String(word || '').trim().slice(0, 40);
  if (!w) return null;
  return `Tom and Jerry 卡通风格插画，用幽默夸张的视觉双关表现英语单词「${w}」的含义，明快色彩，简洁构图，画面中不要出现任何文字。`;
}

// Uint8Array → base64（分块避免 apply 调用栈溢出）
function bytesToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function handleImagePost(request, env, cors) {
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  const prompt = buildImagePrompt(body.word);
  const apiKey = env.SPIKE_IMAGE_API_KEY;
  if (!prompt || !apiKey) {
    return new Response(JSON.stringify({ error: 'unavailable' }), { status: 200, headers: cors });
  }
  try {
    const r = await fetch(COGVIEW_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: 'cogview-3-flash', prompt, size: '1024x1024' }),
    });
    if (!r.ok) {
      const txt = await r.text();
      console.error('[spike-worker] CogView 错误:', r.status, txt.slice(0, 200));
      return new Response(JSON.stringify({ error: 'unavailable' }), { status: 200, headers: cors });
    }
    const data = await r.json();
    const remoteUrl = data?.data?.[0]?.url;
    if (!remoteUrl) {
      return new Response(JSON.stringify({ error: 'unavailable' }), { status: 200, headers: cors });
    }
    // 拉取图片字节并内联为 data URL（自包含、不过期）
    const imgResp = await fetch(remoteUrl);
    if (!imgResp.ok) {
      return new Response(JSON.stringify({ error: 'unavailable' }), { status: 200, headers: cors });
    }
    const buf = await imgResp.arrayBuffer();
    const mime = (imgResp.headers.get('content-type') || 'image/png').split(';')[0];
    const dataUrl = `data:${mime};base64,${bytesToBase64(new Uint8Array(buf))}`;
    return new Response(JSON.stringify({ url: dataUrl }), { status: 200, headers: cors });
  } catch (e) {
    console.error('[spike-worker] CogView 请求失败:', e);
    return new Response(JSON.stringify({ error: 'unavailable' }), { status: 200, headers: cors });
  }
}

// —— 匿名学习统计（埋点）：POST /analytics 写入 D1，GET /analytics 与 /stats 读聚合 ——
// 与 web/api/analytics.ts（Vercel 版）接口契约一致，合规底线相同：
//   - 不记录 PII；来源仅取 referer 的 origin 再做 sha256 截断 16 位，不可逆
//   - 尊重 DNT 头与 body.consent==='denied'
//   - D1 未绑定（env.SPIKE_D1 不存在）时静默降级，不阻塞主功能
const ANALYTICS_TABLE = `CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  date TEXT NOT NULL,
  type TEXT NOT NULL,
  subject TEXT,
  source TEXT
)`;

function normalizeSubject(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.toLowerCase();
  if (s.includes('math') || s.includes('0580')) return 'math';
  if (s.includes('phys') || s.includes('0625')) return 'physics';
  if (s.includes('chem') || s.includes('0620')) return 'chem';
  return null;
}

function requestDnt(request, body) {
  const dnt = request.headers.get('dnt');
  if (dnt === '1' || dnt === 'true') return true;
  if (body && body.consent === 'denied') return true;
  return false;
}

function coarseSource(request) {
  const referer = request.headers.get('referer') || '';
  if (!referer) return 'direct';
  try {
    return new URL(referer).origin; // 仅协议+主机，丢弃路径与查询参数
  } catch {
    return 'direct';
  }
}

async function hash16(text) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    const arr = new Uint8Array(buf);
    return Array.from(arr.slice(0, 8))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return 'anon';
  }
}

// —— /stats 读端点的 HTTP Basic Auth ——
// 环境变量（secret）：SPIKE_STATS_USERNAME / SPIKE_STATS_PASSWORD
// 未配置 → 保持公开（向后兼容，老 deploy 不受影响）
// 配置了 → 拒绝匿名访问，返回 401 + WWW-Authenticate，浏览器自动弹原生认证框
function ctEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function statsUnauthorized() {
  return new Response('Authentication required to view Stats', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="SpikeNotes Stats", charset="UTF-8"',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}

async function checkStatsAuth(request, env) {
  const expectedUser = env.SPIKE_STATS_USERNAME;
  const expectedPass = env.SPIKE_STATS_PASSWORD;
  if (!expectedUser || !expectedPass) return true; // 未配置即公开
  const header = request.headers.get('authorization') || '';
  if (!header.toLowerCase().startsWith('basic ')) return false;
  let decoded = '';
  try {
    decoded = atob(header.slice(6));
  } catch {
    return false;
  }
  const idx = decoded.indexOf(':');
  if (idx < 0) return false;
  const u = decoded.slice(0, idx);
  const p = decoded.slice(idx + 1);
  return ctEqual(u, expectedUser) && ctEqual(p, expectedPass);
}

function empty30d() {
  const out = [];
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    out.push({ date: d.toISOString().slice(0, 10), count: 0 });
  }
  return out;
}

function buildLast30d(rows) {
  const counts = new Map();
  for (const r of rows || []) counts.set(r.date, r.n || 0);
  const now = new Date();
  const out = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    out.push({ date: key, count: counts.get(key) || 0 });
  }
  return out;
}

async function handleAnalyticsPost(request, env, cors) {
  if (!env.SPIKE_D1) {
    return new Response(JSON.stringify({ ok: false, error: 'd1_not_configured' }), { status: 200, headers: cors });
  }
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const type = typeof body.type === 'string' ? body.type.slice(0, 60) : '';
  if (!type) {
    return new Response(JSON.stringify({ error: 'missing "type"' }), { status: 400, headers: cors });
  }
  if (requestDnt(request, body)) {
    return new Response(JSON.stringify({ ok: true, discarded: true }), { status: 200, headers: cors });
  }
  const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};
  const now = new Date();
  const subject = normalizeSubject(payload.subject);
  const source = await hash16(coarseSource(request));
  try {
    await env.SPIKE_D1.prepare(ANALYTICS_TABLE).run();
    await env.SPIKE_D1.prepare('INSERT INTO events (ts, date, type, subject, source) VALUES (?, ?, ?, ?, ?)')
      .bind(now.getTime(), now.toISOString().slice(0, 10), type, subject, source)
      .run();
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: cors });
  } catch (e) {
    console.error('[spike-worker] analytics insert failed:', e);
    return new Response(JSON.stringify({ ok: false, error: 'insert_failed' }), { status: 200, headers: cors });
  }
}

async function handleStatsGet(env, cors) {
  const empty = { totalPageviews: 0, totalStudied: 0, bySubject: { math: 0, physics: 0, chem: 0 }, last30d: empty30d(), d1Ready: false };
  if (!env.SPIKE_D1) {
    return new Response(JSON.stringify(empty), { status: 200, headers: cors });
  }
  try {
    await env.SPIKE_D1.prepare(ANALYTICS_TABLE).run();
    const pv = await env.SPIKE_D1.prepare("SELECT COUNT(*) AS n FROM events WHERE type = 'pageview'").first();
    const studied = await env.SPIKE_D1.prepare(
      "SELECT subject, COUNT(*) AS n FROM events WHERE type = 'vocab_studied' GROUP BY subject"
    ).all();
    const daily = await env.SPIKE_D1.prepare(
      'SELECT date, COUNT(*) AS n FROM events GROUP BY date ORDER BY date DESC LIMIT 30'
    ).all();

    const bySubject = { math: 0, physics: 0, chem: 0 };
    for (const row of studied.results || []) {
      if (row.subject === 'math') bySubject.math = row.n;
      else if (row.subject === 'physics') bySubject.physics = row.n;
      else if (row.subject === 'chem') bySubject.chem = row.n;
    }
    const totalStudied = bySubject.math + bySubject.physics + bySubject.chem;

    return new Response(
      JSON.stringify({
        totalPageviews: pv && pv.n ? pv.n : 0,
        totalStudied,
        bySubject,
        last30d: buildLast30d(daily.results || []),
        d1Ready: true,
      }),
      { status: 200, headers: cors }
    );
  } catch (e) {
    console.error('[spike-worker] stats failed:', e);
    return new Response(JSON.stringify({ ...empty, error: 'stats_failed' }), { status: 200, headers: cors });
  }
}

// —— 留言板：POST /feedback（存 KV + 推送企业微信群机器人）——
const FEEDBACK_RATE_IP_MS = 5 * 60 * 1000; // 同 IP 5 分钟内 1 条
const FEEDBACK_RATE_GLOBAL_PER_HOUR = 50;  // 全局每小时最多 50 条
const FEEDBACK_TTL_S = 60 * 60 * 24 * 90;  // 留言保留 90 天

async function handleFeedbackPost(request, env, cors) {
  // 1) 解析并校验 body
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  const name = String(body.name || '').trim().slice(0, 40);
  const contact = String(body.contact || '').trim().slice(0, 120);
  const message = String(body.message || '').trim().slice(0, 2000);
  if (!name || !message) {
    return new Response(JSON.stringify({ error: 'name_message_required' }), { status: 400, headers: cors });
  }
  const kv = env.SPIKE_KV;
  if (!kv) {
    // KV 未绑定 → 留言无处存档，拒绝而不是假成功
    return new Response(JSON.stringify({ error: 'storage_unavailable' }), { status: 503, headers: cors });
  }

  const ip = (request.headers.get('CF-Connecting-IP') || 'unknown').slice(0, 64);
  const now = Date.now();

  // 2) 限流：同 IP 5 分钟 1 条
  const ipKey = `fb:rl:${ip}`;
  const last = await kv.get(ipKey).catch(() => null);
  if (last && now - Number(last) < FEEDBACK_RATE_IP_MS) {
    return new Response(JSON.stringify({ error: 'rate_limited' }), { status: 429, headers: cors });
  }

  // 3) 限流：全局每小时 50 条
  const hourKey = `fb:hr:${new Date().toISOString().slice(0, 13)}`;
  const hourCount = Number((await kv.get(hourKey).catch(() => '0')) || '0');
  if (hourCount >= FEEDBACK_RATE_GLOBAL_PER_HOUR) {
    return new Response(JSON.stringify({ error: 'rate_limited_global' }), { status: 429, headers: cors });
  }
  await kv.put(hourKey, String(hourCount + 1), { expirationTtl: 3600 }).catch(() => {});
  await kv.put(ipKey, String(now), { expirationTtl: 300 }).catch(() => {});

  // 4) 存留言（key 带时间戳，便于按序浏览）
  const record = {
    name,
    contact,
    message,
    ip,
    ts: now,
    iso: new Date(now).toISOString(),
    ua: (request.headers.get('User-Agent') || '').slice(0, 200),
  };
  const msgKey = `fb:msg:${now}:${Math.random().toString(36).slice(2, 8)}`;
  await kv.put(msgKey, JSON.stringify(record), { expirationTtl: FEEDBACK_TTL_S }).catch(() => {});

  // 5) 推送企业微信群机器人（未配置或失败不阻塞，数据已存档）
  let wecomSent = false;
  const webhook = env.SPIKE_WECHAT_WEBHOOK;
  if (webhook) {
    try {
      const text = `【SpikeNotes 新留言】\n称呼：${name}\n联系方式：${contact || '未填写'}\n留言：${message.slice(0, 500)}\n时间：${record.iso}`;
      const r = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ msgtype: 'text', text: { content: text } }),
      });
      const j = await r.json().catch(() => ({}));
      wecomSent = j.errcode === 0;
    } catch {
      wecomSent = false;
    }
  }

  return new Response(JSON.stringify({ ok: true, wecomSent, receivedAt: record.iso }), { status: 200, headers: cors });
}

// —— 状态探测（GET 返回当前模式 + 每日配额，供前端头部徽章显示）——
async function statusPayload(env, uid) {
  const backend = resolveBackend(env);
  const preset = resolveProvider(env);
  const hasCred = hasBackendCredentials(env, backend);
  const remaining = await getRemaining(env.SPIKE_KV, uid || 'spike-anon');
  return {
    ok: true,
    mode: hasCred ? (backend === 'dify' ? 'dify' : 'llm') : 'mock',
    backend,
    provider: backend === 'dify' ? 'dify' : (env.SPIKE_LLM_PROVIDER || 'openai').toLowerCase(),
    baseURL: backend === 'dify'
      ? (env.SPIKE_DIFY_BASE_URL || 'https://api.dify.ai').replace(/\/$/, '')
      : (env.SPIKE_LLM_BASE_URL || preset.baseURL).replace(/\/$/, ''),
    model: backend === 'dify' ? '(via Dify app)' : (env.SPIKE_LLM_MODEL || preset.model),
    dailyLimit: DAILY_LIMIT,
    remaining,
  };
}

// —— Worker 入口 ——
export default {
  async fetch(request, env) {
    const method = (request.method || 'GET').toUpperCase();
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
      'Content-Type': 'application/json; charset=utf-8',
    };

    // CORS 预检
    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    // 路径路由：/analytics（POST 写入 / GET 聚合）与 /stats（聚合别名）走埋点统计
    let path = '/';
    try {
      path = new URL(request.url).pathname.replace(/\/+$/, '') || '/';
    } catch { /* 保持默认 */ }

    // 助记配图：POST /image 生成 CogView-3 漫画
    if (path === '/image') {
      if (method !== 'POST') {
        return new Response(JSON.stringify({ error: 'Method Not Allowed' }), { status: 405, headers: cors });
      }
      return handleImagePost(request, env, cors);
    }

    // 留言板：POST /feedback（存 KV + 推送企业微信）
    if (path === '/feedback') {
      if (method !== 'POST') {
        return new Response(JSON.stringify({ error: 'Method Not Allowed' }), { status: 405, headers: cors });
      }
      return handleFeedbackPost(request, env, cors);
    }

    if (path === '/analytics' || path === '/stats') {
      if (path === '/analytics' && method === 'POST') {
        // POST 写端点保持开放（让前端能正常埋点）
        return handleAnalyticsPost(request, env, cors);
      }
      if (method === 'GET') {
        // 读端点（GET /analytics 与 GET /stats）受 Basic Auth 保护
        if (!(await checkStatsAuth(request, env))) {
          return statsUnauthorized();
        }
        return handleStatsGet(env, cors);
      }
      return new Response(JSON.stringify({ error: 'Method Not Allowed' }), { status: 405, headers: cors });
    }

    // GET → 状态探测（uid 来自 query，用于查剩余配额）
    if (method === 'GET') {
      let uid = 'spike-anon';
      try {
        const u = new URL(request.url);
        const q = u.searchParams.get('uid');
        if (q) uid = q.slice(0, 128);
      } catch { /* ignore */ }
      return new Response(JSON.stringify(await statusPayload(env, uid)), { status: 200, headers: cors });
    }

    if (method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method Not Allowed' }), { status: 405, headers: cors });
    }

    try {
      let body = {};
      try { body = await request.json(); } catch { body = {}; }
      const result = await handleSpike(body, env);
      return new Response(JSON.stringify(result.body), { status: result.statusCode, headers: cors });
    } catch (e) {
      console.error('[spike-worker] 处理异常:', e);
      return new Response(
        JSON.stringify({ reply: '服务器开小差了，请稍后再试。', mode: 'error' }),
        { status: 500, headers: cors }
      );
    }
  },
};
