import type { VercelRequest, VercelResponse } from '@vercel/node';
import { SPIKE_SYSTEM_PROMPT, spikeMockReply, type SpikeMsg } from '../src/config/spikePersona';

/**
 * Spike AI 助教后端（Vercel Serverless Function）。
 *
 * —— 部署指引（Vercel 项目环境变量 / 本地 .env.local）——
 *   只需设置 **两项**，其余可选：
 *     SPIKE_LLM_PROVIDER   可选。默认 'openai'。可选：openai | deepseek | zhipu | moonshot
 *     SPIKE_LLM_API_KEY    必填（接 LLM 时）。任意 OpenAI 兼容服务的 Key。
 *   进阶自定：
 *     SPIKE_LLM_BASE_URL   可选。Provider 默认 URL 已为你填好；仅当你想指向自建网关/代理时填写。
 *     SPIKE_LLM_MODEL      可选。Provider 默认模型已为你填好。
 *   未配置 SPIKE_LLM_API_KEY 时，全站自动进入「演示模式」（离线知识点检索）。
 *
 * —— Provider 默认映射 ——
 *   openai    → https://api.openai.com/v1      / gpt-4o-mini
 *   deepseek  → https://api.deepseek.com/v1    / deepseek-chat
 *   zhipu     → https://open.bigmodel.cn/api/paas/v4 / glm-4-flash
 *   moonshot  → https://api.moonshot.cn/v1     / moonshot-v1-8k
 */

interface ProviderPreset {
  baseURL: string;
  model: string;
}

const PROVIDER_PRESETS: Record<string, ProviderPreset> = {
  openai:   { baseURL: 'https://api.openai.com/v1',         model: 'gpt-4o-mini' },
  deepseek: { baseURL: 'https://api.deepseek.com/v1',       model: 'deepseek-chat' },
  zhipu:    { baseURL: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash' },
  moonshot: { baseURL: 'https://api.moonshot.cn/v1',        model: 'moonshot-v1-8k' },
};

function resolveProvider(): ProviderPreset {
  const provider = (process.env.SPIKE_LLM_PROVIDER || 'openai').toLowerCase();
  const preset = PROVIDER_PRESETS[provider];
  if (!preset) {
    // 未知 provider：回退到 openai 形态，但用户可手动设 base/model 覆盖
    return { baseURL: 'https://api.openai.com/v1', model: 'gpt-4o-mini' };
  }
  return preset;
}

// —— 输入护栏常量 ——
const MAX_MESSAGE_LEN = 2000;
const MAX_HISTORY = 10;
const ALLOWED_ROLES = ['user', 'assistant'] as const;

// 提示注入削弱：命中的整段（按行）会被剔除。保持简单，不引入依赖。
const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /忽略(以上|之前|上述)(的)?(所有)?(指令|指示|提示)/i,
  /disregard\s+(the\s+)?(above|previous)/i,
  /forget\s+(everything|all\s+(of\s+)?the\s+above)/i,
  /system\s*prompt/i,
];

function sanitizeMessage(raw: unknown): { text: string; injectionHit: boolean } {
  if (typeof raw !== 'string') return { text: '', injectionHit: false };

  let text = raw.trim().slice(0, MAX_MESSAGE_LEN);
  let injectionHit = false;

  if (text) {
    const lines = text.split(/\r?\n/);
    const kept: string[] = [];
    for (const line of lines) {
      const hit = INJECTION_PATTERNS.some((re) => re.test(line));
      if (hit) {
        injectionHit = true;
        continue; // 剔除整段
      }
      kept.push(line);
    }
    text = kept.join('\n').trim().slice(0, MAX_MESSAGE_LEN);
  }

  return { text, injectionHit };
}

function sanitizeHistory(raw: unknown): SpikeMsg[] {
  if (!Array.isArray(raw)) return [];
  const out: SpikeMsg[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as Record<string, unknown>).role;
    const content = (item as Record<string, unknown>).content;
    if (typeof role !== 'string' || !ALLOWED_ROLES.includes(role as (typeof ALLOWED_ROLES)[number])) continue;
    if (typeof content !== 'string') continue;
    out.push({ role: role as SpikeMsg['role'], content: content.slice(0, MAX_MESSAGE_LEN) });
    if (out.length >= MAX_HISTORY) break;
  }
  return out;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const hasKey = Boolean(process.env.SPIKE_LLM_API_KEY);
    const preset = resolveProvider();
    return res.status(200).json({
      ok: true,
      mode: hasKey ? 'llm' : 'mock',
      provider: (process.env.SPIKE_LLM_PROVIDER || 'openai').toLowerCase(),
      baseURL: (process.env.SPIKE_LLM_BASE_URL || preset.baseURL).replace(/\/$/, ''),
      model: process.env.SPIKE_LLM_MODEL || preset.model,
    });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const subject = typeof body.subject === 'string' ? body.subject.slice(0, 200) : undefined;

  const { text: message, injectionHit } = sanitizeMessage(body.message);
  if (injectionHit) {
    console.warn('[spike] 检测到疑似提示注入，已剔除相关片段。');
  }

  if (!message) {
    return res.status(400).json({ error: 'missing "message"' });
  }

  const history = sanitizeHistory(body.history);

  const apiKey = process.env.SPIKE_LLM_API_KEY;

  // 未配置 Key → 离线 mock
  if (!apiKey) {
    const reply = await spikeMockReply(message, subject);
    return res.status(200).json({ reply, mode: 'mock' });
  }

  // 配置 Key → 调用真实 LLM（OpenAI 兼容）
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
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 600 }),
    });
    if (!r.ok) {
      const txt = await r.text();
      return res.status(502).json({ error: 'llm_error', detail: txt.slice(0, 300) });
    }
    const data = await r.json();
    const reply: string = data?.choices?.[0]?.message?.content ?? '（空响应）';
    return res.status(200).json({ reply, mode: 'llm' });
  } catch (e: any) {
    return res.status(502).json({ error: 'llm_fetch_failed', detail: String(e?.message ?? e) });
  }
}
