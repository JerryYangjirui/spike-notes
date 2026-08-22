/**
 * 前端匿名统计埋点（对应后端 api/analytics.ts）。
 *
 * 合规底线（与后端一致）：
 *   - 仅在用户「允许匿名统计」(consent === 'granted') 时上报；
 *   - 尊重浏览器 Do-Not-Track，命中则完全不上报；
 *   - 上报为 fire-and-forget，任何失败都静默吞掉，绝不拖累用户体验；
 *   - 不携带任何 PII（来源哈希在后端完成）。
 *
 * 已知看板事件类型（后端 AnalyticsEvent.type）：
 *   pageview        → 累计访问
 *   vocab_studied   → 累计背词（按 subject 拆分）
 *   quiz_correct / quiz_wrong → 已存但未在看板展示
 */

import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { shouldTrack } from '../components/CookieConsent';

/**
 * 埋点后端地址（可配置）：
 *   - 构建时注入 VITE_ANALYTICS_API_URL（填 Cloudflare Worker 的**域名 base**，
 *     例如 https://spike-api.xxx.workers.dev，不要带 /analytics 后缀）；
 *   - 未配置 → 回退到 Vercel/本地 Functions（/api/analytics）。
 *
 * 写端点（POST 上报）走 /analytics；读端点（GET 聚合看板）走 /stats。
 * 两者在 Cloudflare 场景分别指向 <base>/analytics 与 <base>/stats。
 */
const ANALYTICS_BASE =
  ((import.meta.env.VITE_ANALYTICS_API_URL as string | undefined) || '').replace(/\/$/, '');

/** 上报写入端点（POST）。 */
export const ANALYTICS_WRITE_API = ANALYTICS_BASE ? `${ANALYTICS_BASE}/analytics` : '/api/analytics';
/** 聚合看板读取端点（GET）。Cloudflare 走 /stats，Vercel/本地回退 /api/analytics（其 GET 即聚合）。 */
export const ANALYTICS_READ_API = ANALYTICS_BASE ? `${ANALYTICS_BASE}/stats` : '/api/analytics';
/** 兼容旧引用（SpikeChat/埋点默认走写端点）。 */
export const ANALYTICS_API = ANALYTICS_WRITE_API;

/** 浏览器是否声明 Do-Not-Track。 */
function respectDNT(): boolean {
  if (typeof navigator === 'undefined') return false;
  const w = window as Window & { doNotTrack?: string | null };
  const dnt =
    navigator.doNotTrack ??
    w.doNotTrack ??
    (navigator as Navigator & { msDoNotTrack?: string | null }).msDoNotTrack;
  return dnt === '1' || dnt === 'yes';
}

/**
 * 上报一个匿名事件。非阻塞、失败静默。
 * type 例如 'pageview' | 'vocab_studied'；payload 含 subject 等可选维度。
 */
export function track(type: string, payload?: Record<string, unknown>): void {
  // 合规双保险：未同意 或 要求 DNT → 不上报
  if (!shouldTrack()) return;
  if (respectDNT()) return;
  if (typeof window === 'undefined') return;

  try {
    fetch(ANALYTICS_WRITE_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, payload: payload ?? {} }),
      keepalive: true,
    }).catch(() => {
      /* 静默失败 */
    });
  } catch {
    /* 忽略任何同步异常 */
  }
}

/** 在根布局挂载：每次路由 pathname 变化上报一次 pageview。 */
export function usePageviewTracker(): void {
  const location = useLocation();
  useEffect(() => {
    track('pageview');
  }, [location.pathname]);
}
