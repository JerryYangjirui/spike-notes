import type { VercelRequest, VercelResponse } from '@vercel/node';
import { promises as fs } from 'fs';
import { createHash } from 'crypto';

/**
 * 匿名学习数据统计后端（Vercel Serverless Function）。
 *
 * ⚠️ 合规底线（IGCSE 高中生申请站，含未成年人）：
 *   - 绝不记录 PII（姓名 / 邮箱 / 精确 IP / 设备 ID / 手机号）。
 *   - 不读取、不存储 req.ip（即使可读也不用）。
 *   - 来源标识仅用 sha256(<粗糙来源>) 截断前 16 位，不可逆。
 *   - 尊重客户端 doNotTrack：请求带 `dnt:1` 或 payload.consent==='denied' 时直接丢弃。
 *   - 数据用于产品改进 + 大学申请展示的「真实匿名数据」，绝不编造。
 *
 * —— 部署指引（Vercel 项目环境变量 / 本地 .env.local）——
 *   无必填密钥。仅依赖 /tmp 文件系统（MVP 限制，见下）。
 *
 * —— 端点 ——
 *   GET  /api/analytics → 聚合看板数据
 *        { totalPageviews, totalStudied, bySubject:{math,physics,chem}, last30d:[{date,count}] }
 *   POST /api/analytics → body { type:string, payload?:any }
 *        成功：{ ok:true } | 丢弃：{ ok:true, discarded:true }
 *
 * —— 持久化（MVP 限制）——
 *   使用 /tmp/spike_analytics.jsonl 追加写入。serverless 冷启动可能清空 /tmp，
 *   故数据可能不完整。生产应替换为 Vercel KV / Postgres 等持久存储。
 */

const STORE_PATH = '/tmp/spike_analytics.jsonl';

// 允许聚合识别的事件类型（其余类型照存，但看板只统计这些）。
type KnownType = 'pageview' | 'vocab_studied' | 'quiz_correct' | 'quiz_wrong';

interface AnalyticsEvent {
  ts: number;
  date: string; // UTC YYYY-MM-DD
  type: string;
  subject: 'math' | 'physics' | 'chem' | null;
  source: string; // sha256(粗糙来源) 前 16 位
}

// —— 合规工具 ——

/** 粗糙来源：仅取 referer 的 origin（不含路径/查询），无则记为 direct。不可逆哈希后截断。 */
function deriveSource(req: VercelRequest): string {
  const referer = typeof req.headers['referer'] === 'string' ? req.headers['referer'] : '';
  let coarse = 'direct';
  if (referer) {
    try {
      const u = new URL(referer);
      coarse = u.origin; // 仅协议+主机，丢弃路径与查询参数（杜绝内含标识符）
    } catch {
      coarse = 'direct';
    }
  }
  return createHash('sha256').update(coarse).digest('hex').slice(0, 16);
}

/** 是否应尊重「请勿追踪」。 */
function isDoNotTrack(req: VercelRequest, payload: Record<string, unknown>): boolean {
  const dnt = req.headers['dnt'];
  if (dnt === '1' || dnt === 'true') return true;
  if (payload?.consent === 'denied') return true;
  return false;
}

/** 归一化学科键。 */
function normalizeSubject(raw: unknown): 'math' | 'physics' | 'chem' | null {
  if (typeof raw !== 'string') return null;
  const s = raw.toLowerCase();
  if (s.includes('math') || s.includes('0580')) return 'math';
  if (s.includes('phys') || s.includes('0625')) return 'physics';
  if (s.includes('chem') || s.includes('0620')) return 'chem';
  return null;
}

function utcDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

async function appendEvent(ev: AnalyticsEvent): Promise<void> {
  try {
    await fs.appendFile(STORE_PATH, JSON.stringify(ev) + '\n', 'utf8');
  } catch (e: any) {
    console.warn(`[analytics] 写入失败 ${String(e?.message ?? e)}`);
  }
}

async function readAll(): Promise<AnalyticsEvent[]> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const lines = raw.split('\n').filter((l) => l.trim());
    return lines
      .map((l) => {
        try {
          return JSON.parse(l) as AnalyticsEvent;
        } catch {
          return null;
        }
      })
      .filter((x): x is AnalyticsEvent => x !== null);
  } catch {
    return [];
  }
}

function buildLast30d(events: AnalyticsEvent[]): { date: string; count: number }[] {
  const out: { date: string; count: number }[] = [];
  const counts = new Map<string, number>();
  for (const ev of events) {
    counts.set(ev.date, (counts.get(ev.date) ?? 0) + 1);
  }
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const key = utcDate(d);
    out.push({ date: key, count: counts.get(key) ?? 0 });
  }
  return out;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const events = await readAll();
    const bySubject = { math: 0, physics: 0, chem: 0 };
    let totalPageviews = 0;
    let totalStudied = 0;
    for (const ev of events) {
      if (ev.type === 'pageview') totalPageviews++;
      if (ev.type === 'vocab_studied') {
        totalStudied++;
        if (ev.subject) bySubject[ev.subject]++;
      }
    }
    return res.status(200).json({
      totalPageviews,
      totalStudied,
      bySubject,
      last30d: buildLast30d(events),
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const type = typeof body.type === 'string' ? body.type.slice(0, 60) : '';
  if (!type) {
    return res.status(400).json({ error: 'missing "type"' });
  }

  // 合规：尊重 doNotTrack，直接丢弃。
  if (isDoNotTrack(req, body)) {
    return res.status(200).json({ ok: true, discarded: true });
  }

  const payload = (typeof body.payload === 'object' && body.payload !== null
    ? (body.payload as Record<string, unknown>)
    : {}) as Record<string, unknown>;

  const ev: AnalyticsEvent = {
    ts: Date.now(),
    date: utcDate(new Date()),
    type,
    subject: normalizeSubject(payload?.subject),
    source: deriveSource(req),
  };

  await appendEvent(ev);
  return res.status(200).json({ ok: true });
}
