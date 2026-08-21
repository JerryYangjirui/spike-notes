/**
 * SM-2 (simplified) spaced-repetition scheduler for the 尖峰词汇 feature.
 *
 * Pure, side-effect-free functions so they can be unit-tested without a DOM.
 * State per word lives in localStorage (see `vocabStorage.ts`); this module
 * only knows how to *derive* the next state from the current one.
 *
 * Interval ladder (indexed by consecutive-correct `reps`):
 *   reps 0 → 0 (due now, brand new)
 *   reps 1 → 10 min
 *   reps 2 → 1 day
 *   reps 3 → 3 days
 *   reps 4 → 7 days
 *   reps 5 → 14 days
 *   reps 6+ → 30 days
 *
 * Wrong answer weighting: easeFactor -= 0.15, interval ×0.7 (and reviewed
 * sooner), wrongCount tracks raw error frequency (incremented per wrong tap
 * by the UI via `applyWrongClick`).
 */

import type { VocabEntry } from '../data/vocab';

export const DAY_MS = 86_400_000;

/** Interval ladder in days, indexed by `reps` (consecutive correct answers). */
export const INTERVALS_DAYS = [0, 1 / 144, 1, 3, 7, 14, 30] as const;

/** A fresh word starts at the classic SM-2 ease factor. */
export const DEFAULT_EASE = 2.5;

export type LastResult = 'correct' | 'wrong' | 'none';

/** Per-word scheduling + learning record persisted to localStorage. */
export interface VocabState {
  en: string;
  cn: string;
  def: string;
  example: string;
  /** SM-2 ease factor; starts at DEFAULT_EASE, clamped to [1.3, 3.0]. */
  ease: number;
  /** Current review interval in days (matches INTERVALS_DAYS ladder). */
  intervalDays: number;
  /** Consecutive correct answers; resets to 0 on a wrong answer. */
  reps: number;
  /** Epoch ms when this word is next due for review. */
  nextReviewAt: number;
  /** Raw count of wrong taps (error frequency). */
  wrongCount: number;
  lastResult: LastResult;
  /** Epoch ms when the word was first introduced. */
  introducedAt: number;
  /** User starred it into the 生词本. */
  favorite?: boolean;
}

/** Build the initial scheduling state for a brand-new word. */
export function initialState(
  entry: Pick<VocabEntry, 'en' | 'cn' | 'def' | 'example'>,
  now: number = Date.now()
): VocabState {
  return {
    en: entry.en,
    cn: entry.cn,
    def: entry.def,
    example: entry.example,
    ease: DEFAULT_EASE,
    intervalDays: 0,
    reps: 0,
    // New words are due immediately so they join today's batch.
    nextReviewAt: now,
    wrongCount: 0,
    lastResult: 'none',
    introducedAt: now,
  };
}

/** A word is due when its next review time has arrived. */
export function isDue(state: VocabState, now: number = Date.now()): boolean {
  return state.nextReviewAt <= now;
}

/** Is the word brand new (never answered correctly)? */
export function isNew(state: VocabState): boolean {
  return state.reps === 0;
}

/**
 * Register a wrong tap. Only bumps the raw error frequency; the scheduling
 * decision is deferred to `applyResult` when the word is finally answered.
 */
export function applyWrongClick(state: VocabState): VocabState {
  return { ...state, wrongCount: state.wrongCount + 1 };
}

/**
 * Finalise a word: apply the scheduling update for a correct/incorrect
 * outcome. `correct` should be `!anyWrongTap` for the whole word attempt.
 */
export function applyResult(
  state: VocabState,
  correct: boolean,
  now: number = Date.now()
): VocabState {
  if (correct) {
    const reps = state.reps + 1;
    const idx = Math.min(reps, INTERVALS_DAYS.length - 1);
    const intervalDays = INTERVALS_DAYS[idx];
    const ease = Math.min(state.ease + 0.05, 3.0);
    return {
      ...state,
      reps,
      intervalDays,
      ease,
      nextReviewAt: now + intervalDays * DAY_MS,
      lastResult: 'correct',
    };
  }

  // Wrong: ease down, interval ×0.7 (but never below 10 min), reps reset.
  const ease = Math.max(state.ease - 0.15, 1.3);
  const intervalDays = Math.max((state.intervalDays || 1 / 144) * 0.7, 1 / 144);
  return {
    ...state,
    ease,
    intervalDays,
    reps: 0,
    nextReviewAt: now + intervalDays * DAY_MS,
    lastResult: 'wrong',
  };
}

/** Toggle the favorite (生词本) flag. */
export function setFavorite(state: VocabState, favorite: boolean): VocabState {
  return { ...state, favorite };
}

export interface SessionWord {
  entry: VocabEntry;
  state: VocabState;
}

/**
 * Build the queue for one learning round.
 *
 * Priority: due words first, with the most-mistaken words floated to the top
 * (wrongCount desc), then fill with remaining due words up to `batch`.
 * This satisfies "错词本 > 收藏 > 新词" priority from the plan.
 */
export function buildSession(
  entries: VocabEntry[],
  getState: (en: string) => VocabState | undefined,
  batch: number,
  now: number = Date.now()
): VocabEntry[] {
  const withState: SessionWord[] = entries.map((entry) => ({
    entry,
    state: getState(entry.en) ?? initialState(entry, now),
  }));

  const due = withState.filter((w) => isDue(w.state, now));
  due.sort((a, b) => {
    // Wrong words first, then by most-recently-wrong, then by shorter interval.
    if (b.state.wrongCount !== a.state.wrongCount) return b.state.wrongCount - a.state.wrongCount;
    if (a.state.favorite !== b.state.favorite) return a.state.favorite ? -1 : 1;
    return a.state.intervalDays - b.state.intervalDays;
  });

  return due.slice(0, Math.max(1, batch)).map((w) => w.entry);
}

/** Count words due now vs. brand-new within a subject's entry list. */
export function planCounts(
  entries: VocabEntry[],
  getState: (en: string) => VocabState | undefined,
  now: number = Date.now()
): { due: number; newWords: number; total: number } {
  let due = 0;
  let newWords = 0;
  for (const e of entries) {
    const st = getState(e.en) ?? initialState(e, now);
    if (isDue(st, now)) {
      due += 1;
      if (isNew(st)) newWords += 1;
    }
  }
  return { due, newWords, total: entries.length };
}
