import type { VercelRequest, VercelResponse } from '@vercel/node';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * 助记图生成后端（Vercel Serverless Function）。
 *
 * 调用智谱 CogView-3 生成「Tom & Jerry 风格」英文单词助记插画，
 * 用于 IGCSE 斩词功能。浏览器无法直连智谱（无 CORS），统一走本服务端代理。
 *
 * —— 部署指引（Vercel 项目环境变量 / 本地 .env.local）——
 *   SPIKE_IMAGE_API_KEY  必填。智谱开放平台 API Key（Bearer Token）。
 *                        兼容兜底：若未设置 SPIKE_IMAGE_API_KEY，则复用 SPIKE_LLM_API_KEY。
 *
 * —— 端点 ——
 *   GET  /api/image  → 自检 { ok:true, provider:'zhipu', model:'cogview-3' }
 *   POST /api/image  → body { word:string, en?:string }
 *                     成功：{ url } 或 { b64 }
 *                     降级：{ error:'unavailable' }（HTTP 200，便于前端显示 SVG 占位）
 *
 * —— 降级策略 ——
 *   key 缺失 / 网络错误 / 模型拒生 / 响应格式异常 → 一律返回 { error:'unavailable' }。
 *
 * —— 缓存 ——
 *   /tmp 文件系统缓存（key = word.toLowerCase() 的 JSON）。命中直接返回，避免重复花费。
 *   注意：serverless 实例冷启动可能清空 /tmp，属 MVP 限制；前端另有 IndexedDB 做二级缓存。
 */

const COGVIEW_ENDPOINT = 'https://open.bigmodel.cn/api/paas/v4/images/generations';
const CACHE_PREFIX = 'spike_mnemonic_';
const MAX_WORD_LEN = 60;

// 仅保留单词允许的字符，防止 prompt 注入 / 滥用。
function sanitizeWord(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw
    .trim()
    .slice(0, MAX_WORD_LEN)
    .replace(/[^\p{L}\p{N}\s'-]/gu, ''); // 保留字母/数字/空格/连字符/撇号
  return cleaned.trim();
}

function buildPrompt(word: string, en?: string): string {
  const gloss = en && en.trim() ? ` (${en.trim().slice(0, 40)})` : '';
  return (
    `Tom and Jerry cartoon style mnemonic illustration to help memorise the English word "${word}"${gloss}, ` +
    `kid-friendly, original educational fan-art, no real brand logos, no copyrighted text overlay, ` +
    `clear visual pun to aid memory`
  );
}

function cachePathFor(word: string): string {
  const key = word.toLowerCase().replace(/[^\w]/g, '_');
  return path.join('/tmp', `${CACHE_PREFIX}${key}.json`);
}

async function readCache(word: string): Promise<{ url?: string; b64?: string } | null> {
  try {
    const raw = await fs.readFile(cachePathFor(word), 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && (parsed.url || parsed.b64)) return parsed;
    return null;
  } catch {
    return null;
  }
}

async function writeCache(word: string, data: { url?: string; b64?: string }): Promise<void> {
  try {
    await fs.writeFile(cachePathFor(word), JSON.stringify(data), 'utf8');
  } catch {
    // 缓存写入失败不影响主流程
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, provider: 'zhipu', model: 'cogview-3' });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const word = sanitizeWord(body.word);
  if (!word) {
    return res.status(400).json({ error: 'missing "word"' });
  }

  const en = typeof body.en === 'string' ? body.en : undefined;

  // Key 读取：优先专用变量，兜底复用 LLM key。
  const apiKey = process.env.SPIKE_IMAGE_API_KEY || process.env.SPIKE_LLM_API_KEY;
  if (!apiKey) {
    return res.status(200).json({ error: 'unavailable' });
  }

  // 缓存命中
  const cached = await readCache(word);
  if (cached) {
    return res.status(200).json(cached);
  }

  const prompt = buildPrompt(word, en);

  try {
    const r = await fetch(COGVIEW_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'cogview-3',
        prompt,
        size: '1024x1024',
        n: 1,
        response_format: 'url',
      }),
    });

    if (!r.ok) {
      const txt = await r.text();
      console.warn(`[image] CogView 调用失败 status=${r.status} ${txt.slice(0, 200)}`);
      return res.status(200).json({ error: 'unavailable' });
    }

    const data = await r.json();
    const first = Array.isArray(data?.data) ? data.data[0] : null;
    if (!first) {
      return res.status(200).json({ error: 'unavailable' });
    }

    const result: { url?: string; b64?: string } = {};
    if (typeof first.url === 'string' && first.url) result.url = first.url;
    if (typeof first.b64_json === 'string' && first.b64_json) result.b64 = first.b64_json;

    if (!result.url && !result.b64) {
      return res.status(200).json({ error: 'unavailable' });
    }

    await writeCache(word, result);
    return res.status(200).json(result);
  } catch (e: any) {
    console.warn(`[image] fetch 失败 ${String(e?.message ?? e)}`);
    return res.status(200).json({ error: 'unavailable' });
  }
}
