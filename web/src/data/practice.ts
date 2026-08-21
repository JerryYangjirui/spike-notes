/**
 * Practice-question data model + parser for SpikeNotes.
 * Source: `src/data/practice_questions.json` — build-time JSON import.
 *
 * Text layout inside one KP block (multi-line string):
 *   <number>. [N mark] <question text>
 *           答：<answer text>
 *       <next number>. [...]
 *
 * Where the question number is optionally prefixed by "Q"
 * (e.g. "Q1." for physics/chem, "1." for math).
 */

import raw from './practice_questions.json';

/** One parsed practice question. */
export interface PracticeQuestion {
  /** Question number within its KP block (1, 2, 3, ...). */
  number: number;
  /** Marks awarded, parsed from the [N mark]/[N] tag. */
  marks: number;
  /** Question text (English). Multi-line text is joined with spaces. */
  text: string;
  /** Answer text (English). May be empty if the source had no answer line. */
  answer: string;
}

/** Subject key used in `practice_questions.json`. */
export type SubjectKey = 'math' | 'physics' | 'chem';

/** Raw shape of `practice_questions.json`. */
interface PracticeDataRaw {
  meta: {
    source: string;
    total_kps: number;
    subjects: Record<SubjectKey, number>;
  };
  practice: Record<SubjectKey, Record<string, string>>;
}

/** Build-time typed reference to the practice-question dataset. */
export const practiceData = raw as PracticeDataRaw;

/**
 * Question-start regex.
 * Accepts both `1. ` and `Q1. ` prefixes and any amount of leading whitespace.
 *  - group 1: leading whitespace
 *  - group 2: the numeric question number (e.g. "1", "12")
 *  - group 3: the rest of the line (text after the prefix and at least one space)
 */
const QUESTION_START = /^(\s*)(?:Q)?(\d+)\.\s+(.*)$/;

/**
 * Marks-tag regex: matches `[N]` or `[N mark]` / `[N marks]` (case-insensitive).
 *  - group 1: the numeric mark value.
 */
const MARKS_TAG = /\[(\d+)(?:\s*(?:marks?|m))?\]/i;

/** Lines starting with the Chinese answer marker `答` (and either colon). */
const ANSWER_PREFIX = /^\s*答\s*[：:]\s*/;

/**
 * Parse one KP's practice text into structured question records.
 *
 * Strategy (single pass over lines):
 *  1. A line matching `QUESTION_START` opens a new question.
 *  2. A line matching `ANSWER_PREFIX` (or beginning with `答`) switches the
 *     current question to "answer" mode.
 *  3. Non-empty lines in between are appended to the current phase
 *     (text vs. answer), so multi-line questions or answers are supported.
 *  4. Empty lines are ignored — they are just separators per the source.
 */
export function parsePractice(text: string): PracticeQuestion[] {
  if (!text) return [];

  const lines = text.split(/\r?\n/);
  const out: PracticeQuestion[] = [];

  let current: PracticeQuestion | null = null;
  let phase: 'text' | 'answer' = 'text';
  let textBuf: string[] = [];
  let answerBuf: string[] = [];

  const commit = () => {
    if (!current) return;
    current.text = textBuf.join(' ').replace(MARKS_TAG, '').replace(/\s+/g, ' ').trim();
    current.answer = answerBuf.join(' ').replace(/\s+/g, ' ').trim();
    out.push(current);
    current = null;
    textBuf = [];
    answerBuf = [];
    phase = 'text';
  };

  for (const rawLine of lines) {
    const line = rawLine ?? '';
    const trimmed = line.trim();

    if (trimmed === '') continue; // blank separator

    const isAnswer = ANSWER_PREFIX.test(line);
    const qMatch = !isAnswer ? line.match(QUESTION_START) : null;

    if (qMatch) {
      // A new question starts — finalize the previous one first.
      commit();

      const numStr = qMatch[2] ?? '';
      const rest = qMatch[3] ?? '';
      const markMatch = rest.match(MARKS_TAG);
      const marks = markMatch ? parseInt(markMatch[1] ?? '0', 10) : 0;
      current = {
        number: parseInt(numStr, 10),
        marks: Number.isFinite(marks) ? marks : 0,
        text: '',
        answer: '',
      };
      phase = 'text';
      textBuf = [rest.trim()];
      continue;
    }

    if (isAnswer && current) {
      phase = 'answer';
      answerBuf.push(line.replace(ANSWER_PREFIX, '').trim());
      continue;
    }

    // Continuation of current phase.
    if (current) {
      if (phase === 'text') {
        textBuf.push(trimmed);
      } else {
        answerBuf.push(trimmed);
      }
    }
  }

  commit();
  return out;
}

/**
 * Look up the list of KP IDs that have at least one practice question for a
 * given subject. Sorted lexicographically so the UI is deterministic.
 */
export function getPracticeKpIds(subject: SubjectKey): string[] {
  const bucket = practiceData.practice?.[subject];
  if (!bucket) return [];
  return Object.keys(bucket).sort();
}

/** Parsed questions for `(subject, kpId)`. Returns an empty array if missing. */
export function getPractice(subject: SubjectKey, kpId: string): PracticeQuestion[] {
  const bucket = practiceData.practice?.[subject];
  const text = bucket?.[kpId];
  if (!text) return [];
  return parsePractice(text);
}

/** Number of parsed questions for `(subject, kpId)`. */
export function getPracticeCount(subject: SubjectKey, kpId: string): number {
  return getPractice(subject, kpId).length;
}

/**
 * Raw (unparsed) practice text for `(subject, kpId)`. Useful for cheap
 * keyword search without paying the parse cost on every keystroke.
 * Returns `''` if the KP has no practice block.
 */
export function getPracticeRawText(subject: SubjectKey, kpId: string): string {
  return practiceData.practice?.[subject]?.[kpId] ?? '';
}

/** SubjectKey → CAIE syllabus code, used for cross-referencing KP names. */
export const SUBJECT_SYLLABUS: Record<SubjectKey, string> = {
  math: '0580',
  physics: '0625',
  chem: '0620',
};

export default practiceData;
