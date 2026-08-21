/**
 * Vocabulary dataset for the "尖峰词汇" feature.
 * Source: `src/data/vocab.json` — build-time JSON import (pipeline-fed).
 *
 * Each subject bucket holds English-term cards:
 *   en      — English term
 *   cn      — Chinese gloss
 *   def     — English definition
 *   example — English example sentence (may be empty)
 */

import raw from './vocab.json';

/** One vocabulary card entry. */
export interface VocabEntry {
  en: string;
  cn: string;
  def: string;
  example: string;
}

/** Subject key used in `vocab.json`. */
export type SubjectKey = 'math' | 'physics' | 'chem';

/** Raw shape of `vocab.json`. */
export interface VocabData {
  meta: {
    generated: string;
    source: string;
  };
  math: VocabEntry[];
  physics: VocabEntry[];
  chem: VocabEntry[];
}

/** Build-time typed reference to the vocabulary dataset. */
export const vocabData = raw as VocabData;

/** Subject switcher definition (MUI palette color per subject). */
export const VOCAB_SUBJECTS: { key: SubjectKey; label: string; color: string }[] = [
  { key: 'math', label: '数学', color: '#1976D2' }, // MUI blue
  { key: 'physics', label: '物理', color: '#9C27B0' }, // MUI purple
  { key: 'chem', label: '化学', color: '#2E7D32' }, // MUI green
];

export default vocabData;
