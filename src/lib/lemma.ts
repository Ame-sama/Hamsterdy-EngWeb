// Word normalisation and lemmatisation, shared by lookups and import scripts.
import lemmatizer from "wink-lemmatizer";

export { isPhrase, normalizeTerm, normalizeWord } from "@/lib/term";

/** Base form, preferring verb, then noun, then adjective lemmas. */
export function lemmatize(word: string): string {
  for (const fn of [lemmatizer.verb, lemmatizer.noun, lemmatizer.adjective]) {
    const lemma = fn(word);
    if (lemma && lemma !== word) return lemma;
  }
  return word;
}
