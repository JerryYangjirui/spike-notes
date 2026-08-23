/**
 * localStorage persistence for the 尖峰词汇 feature.
 *
 * Everything lives on the user's own browser under a single key
 * `spike_notes_vocab` — no account, no server DB. See PLAN_stage5 §四.
 *
 * Layout:
 *   { version, words: Record<en, VocabState>, plan: { dailyGoal } }
 */

import {
  initialState,
  type VocabState,
} from './vocabScheduler';
import type { VocabEntry } from '../data/vocab';

export const STORAGE_KEY = 'spike_notes_vocab';
const STORAGE_VERSION = 1;

export interface VocabPlan {
  /** How many NEW words the user wants per day. */
  dailyGoal: number;
}

export interface VocabStoreData {
  version: number;
  words: Record<string, VocabState>;
  plan: VocabPlan;
}

const DEFAULT_PLAN: VocabPlan = { dailyGoal: 20 };

function emptyData(): VocabStoreData {
  return { version: STORAGE_VERSION, words: {}, plan: { ...DEFAULT_PLAN } };
}

/** Safe parse of the persisted blob; returns an empty store on any failure. */
export function loadData(): VocabStoreData {
  if (typeof window === 'undefined') return emptyData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    const parsed = JSON.parse(raw) as Partial<VocabStoreData>;
    return {
      version: STORAGE_VERSION,
      words: parsed.words ?? {},
      plan: { ...DEFAULT_PLAN, ...(parsed.plan ?? {}) },
    };
  } catch {
    return emptyData();
  }
}

/** Persist; returns false if the write failed (e.g. quota exceeded). */
export function saveData(data: VocabStoreData): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    // QuotaExceededError or serialization failure — degrade gracefully.
    return false;
  }
}

/**
 * Thin wrapper around the persisted blob. Methods return fresh state objects
 * and never mutate the caller's data.
 */
export class VocabStore {
  private data: VocabStoreData;

  constructor(data?: VocabStoreData) {
    this.data = data ?? loadData();
  }

  /** Reload from localStorage (use after external changes). */
  reload(): void {
    this.data = loadData();
  }

  private commit(): boolean {
    return saveData(this.data);
  }

  get(en: string): VocabState | undefined {
    return this.data.words[en];
  }

  /** Get or synthesise the initial state for an entry. */
  ensure(entry: VocabEntry, now: number = Date.now()): VocabState {
    return this.data.words[entry.en] ?? initialState(entry, now);
  }

  /** Persist a (possibly derived) state. Returns false on write failure. */
  upsert(state: VocabState): boolean {
    this.data.words[state.en] = state;
    return this.commit();
  }

  list(): VocabState[] {
    return Object.values(this.data.words);
  }

  /** All words the user has ever answered (wrongCount > 0). */
  wrongWords(): VocabState[] {
    return this.list().filter((w) => w.wrongCount > 0);
  }

  /** Words the user starred into the 生词本. */
  favorites(): VocabState[] {
    return this.list().filter((w) => w.favorite);
  }

  setPlan(plan: Partial<VocabPlan>): boolean {
    this.data.plan = { ...this.data.plan, ...plan };
    return this.commit();
  }

  getPlan(): VocabPlan {
    return { ...this.data.plan };
  }

  /** Rough estimate of bytes used (UTF-16 length). */
  estimateBytes(): number {
    return JSON.stringify(this.data).length * 2;
  }
}

/** Convenience singleton accessor (reloaded on demand). */
export function getStore(): VocabStore {
  return new VocabStore(loadData());
}

/**
 * 清除本机全部学习数据（单词记录、生词本、错题本、复习计划等）。
 *
 * 注意：仅删除浏览器 localStorage 里的 `spike_notes_vocab`，
 * 网站的访问统计（/stats 看板，存储于 Cloudflare Worker 后端）完全不受影响——
 * 那些数据不在本机，清不掉也无需清。隐私合规上这是「用户自主清空个人学习痕迹」。
 *
 * 调用后建议 window.location.reload()，让所有已挂载的 vocab 视图从空 store 重建。
 */
export function clearAllVocabData(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* 隐私模式 / 配额异常时静默失败 */
  }
}
