/**
 * Free Dictionary API fallback for phonetics / POS / extra definitions.
 *
 * Client-side direct fetch (CORS-enabled, no key, 1000 req/min/IP):
 *   https://api.dictionaryapi.dev/api/v2/entries/en/<word>
 *
 * CAIE-specific terms (e.g. some chem jargon) return 404 → we fall back to the
 * local `def`/`cn`. Results are cached in sessionStorage for 1 hour.
 */

export interface DictResult {
  phonetic?: string;
  pos?: string; // part of speech, e.g. "noun"
  def?: string; // English definition (extra, beyond local)
  example?: string;
  audioUs?: string;
  audioUk?: string;
}

interface FreePhonetic {
  text?: string;
  audio?: string;
}
interface FreeDefinition {
  definition: string;
  example?: string;
}
interface FreeMeaning {
  partOfSpeech: string;
  definitions: FreeDefinition[];
}
interface FreeEntry {
  phonetic?: string;
  phonetics?: FreePhonetic[];
  meanings?: FreeMeaning[];
}

const CACHE_PREFIX = 'spike_dict_';
const CACHE_TTL_MS = 60 * 60 * 1000;

function readCache(word: string): DictResult | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(CACHE_PREFIX + word.toLowerCase());
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { t: number; v: DictResult | null };
    if (Date.now() - parsed.t > CACHE_TTL_MS) return null;
    return parsed.v;
  } catch {
    return null;
  }
}

function writeCache(word: string, value: DictResult | null): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      CACHE_PREFIX + word.toLowerCase(),
      JSON.stringify({ t: Date.now(), v: value })
    );
  } catch {
    /* ignore quota / serialization errors */
  }
}

/** Normalise a raw Free Dictionary API response into DictResult. */
function normalize(entries: FreeEntry[]): DictResult {
  const first = entries[0] ?? {};
  let phonetic = first.phonetic;
  let audioUs: string | undefined;
  let audioUk: string | undefined;
  for (const p of first.phonetics ?? []) {
    if (!phonetic && p.text) phonetic = p.text;
    if (p.audio) {
      // crude US/UK split: uk* hosts → UK, else US. Audio is best-effort.
      if (/uk\./i.test(p.audio) || /gb/i.test(p.audio)) audioUk = p.audio;
      else audioUs = p.audio;
    }
  }
  const meaning = first.meanings?.[0];
  const def = meaning?.definitions?.[0]?.definition;
  const example = meaning?.definitions?.[0]?.example;
  return {
    phonetic,
    pos: meaning?.partOfSpeech,
    def,
    example,
    audioUs,
    audioUk,
  };
}

/**
 * Fetch dictionary enrichment for a word. Returns `null` when the API is
 * unreachable or the word is unknown (caller falls back to local data).
 */
export async function fetchDict(word: string): Promise<DictResult | null> {
  const cached = readCache(word);
  if (cached !== null) return cached;

  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) {
      writeCache(word, null);
      return null;
    }
    const json = (await res.json()) as FreeEntry[];
    if (!Array.isArray(json) || json.length === 0) {
      writeCache(word, null);
      return null;
    }
    const result = normalize(json);
    writeCache(word, result);
    return result;
  } catch {
    // Network / CORS failure → fall back to local def. Do not cache null
    // forever (could be transient), but a short negative cache is fine.
    writeCache(word, null);
    return null;
  }
}

/** Speak a word using the Web Speech API (best-effort, no-op if unsupported). */
export function speak(word: string, lang = 'en-US'): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const u = new SpeechSynthesisUtterance(word);
    u.lang = lang;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    /* ignore */
  }
}
