// Word/phrase normalisation. Client-safe (no lemmatiser), so forms and the
// import preview validate exactly like the server.

const WORD_RE = /^[a-z]+(?:['-][a-z]+)*$/;

/**
 * Lowercase, unify apostrophes, strip surrounding punctuation and a trailing
 * possessive 's. Returns null if what's left is not a single English word.
 */
export function normalizeWord(raw: string): string | null {
  let w = raw
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .trim()
    .replace(/^[^a-z]+|[^a-z]+$/g, "");
  w = w.replace(/'s$/, "");
  if (!w || w.length > 50 || !WORD_RE.test(w)) return null;
  return w;
}

const TERM_MAX_WORDS = 5;
const TERM_MAX_CHARS = 60;

/**
 * A word or short phrase typed by the learner ("give up", "look forward to"):
 * lowercase, single spaces, no surrounding punctuation, each word made of
 * letters with inner ' or -. One word normalises like normalizeWord.
 * Returns null when invalid (over 5 words / 60 characters, other symbols).
 */
export function normalizeTerm(raw: string): string | null {
  // Only ordinary punctuation is trimmed: "c++" or "route 66" are rejected, not shortened.
  const text = raw
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, " ")
    .replace(/^[\s.,;:!?"'()[\]{}“”«»…]+|[\s.,;:!?"'()[\]{}“”«»…]+$/g, "");
  if (!text || text.length > TERM_MAX_CHARS || !/^[a-z' -]+$/.test(text)) return null;
  const words = text.split(" ");
  if (words.length === 1) return normalizeWord(text);
  if (words.length > TERM_MAX_WORDS || !words.every((w) => WORD_RE.test(w))) return null;
  return words.join(" ");
}

/** True for a multi-word term (phrases are stored as typed, never lemmatised). */
export const isPhrase = (term: string) => term.includes(" ");
