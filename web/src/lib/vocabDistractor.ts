/**
 * Distractor (4-choice) generator for 尖峰词汇 quiz modes.
 *
 * Strategy (PLAN_stage5 §七 #5):
 *   1. Same subject pool only (passed-in `pool` is already subject-filtered).
 *   2. Prefer 字形相似 candidates (shared prefix / small Levenshtein distance).
 *   3. If fewer than 3 similar candidates, fill with random same-subject words.
 *   4. Never duplicate the correct answer or each other.
 *
 * Note: the source dataset has no POS column, so "同词性" grouping is best-effort
 * via shape similarity; it can be tightened later once POS is enriched.
 */

import type { VocabEntry } from '../data/vocab';

export type QuizMode = 'cn2en' | 'en2cn';

export interface QuizOption {
  text: string;
  isCorrect: boolean;
}

/** Classic Levenshtein edit distance (works on any UTF-16 string). */
export function levenshtein(a: string, b: string): number {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (s === t) return 0;
  const m = s.length;
  const n = t.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

/** Similarity score: higher = more confusable with the target. */
function similarity(target: string, candidate: string): number {
  const a = target.toLowerCase();
  const b = candidate.toLowerCase();
  if (a === b) return 0; // exact match excluded elsewhere anyway
  let prefix = 0;
  const minLen = Math.min(a.length, b.length);
  while (prefix < minLen && a[prefix] === b[prefix]) prefix += 1;
  const maxLen = Math.max(a.length, b.length) || 1;
  const levScore = 1 - levenshtein(a, b) / maxLen;
  return prefix * 0.6 + levScore;
}

/** A candidate is "similar" if it shares a 2-char prefix or is close in shape. */
function isSimilar(target: string, candidate: string): boolean {
  const a = target.toLowerCase();
  const b = candidate.toLowerCase();
  if (a === b) return false;
  if (a.slice(0, 2) === b.slice(0, 2) && a.length >= 4 && b.length >= 4) return true;
  const maxLen = Math.max(a.length, b.length) || 1;
  return levenshtein(a, b) / maxLen <= 0.5;
}

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(arr: T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Build 4 options (1 correct + 3 distractors) for the given mode.
 * @param correct the answer entry
 * @param pool    same-subject entries to draw distractors from
 * @param mode    'cn2en' → options are English; 'en2cn' → options are Chinese
 */
export function buildOptions(
  correct: VocabEntry,
  pool: VocabEntry[],
  mode: QuizMode
): QuizOption[] {
  const key: 'en' | 'cn' = mode === 'cn2en' ? 'en' : 'cn';
  const correctText = correct[key];

  const candidates = pool.filter((p) => p[key] !== correctText && p[key].trim() !== '');
  if (candidates.length === 0) {
    // Degenerate: only the correct answer exists — return it alone.
    return [{ text: correctText, isCorrect: true }];
  }

  const similar = candidates
    .filter((c) => isSimilar(correct[key], c[key]))
    .sort((a, b) => similarity(correct[key], b[key]) - similarity(correct[key], a[key]));

  const picks: VocabEntry[] = [];
  const seen = new Set<string>();
  for (const c of similar) {
    if (picks.length >= 3) break;
    if (seen.has(c[key])) continue;
    picks.push(c);
    seen.add(c[key]);
  }
  if (picks.length < 3) {
    const rest = shuffle(candidates.filter((c) => !seen.has(c[key])));
    for (const c of rest) {
      if (picks.length >= 3) break;
      picks.push(c);
      seen.add(c[key]);
    }
  }

  const options: QuizOption[] = picks.map((c) => ({ text: c[key], isCorrect: false }));
  options.push({ text: correctText, isCorrect: true });
  return shuffle(options);
}
