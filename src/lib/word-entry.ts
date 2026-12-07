// Dictionary entry shape shared by the lookup, popup, admin and scripts.
// Pure and client-safe: no DB imports.
import { z } from "zod";

/** Bump when the stored structure changes; older entries are regenerated on lookup. */
export const WORD_SCHEMA_VERSION = 2;
/** Reports at which an unverified AI entry is dropped and regenerated. */
export const REPORT_RESET_THRESHOLD = 3;

export type WordExample = { en: string; vi: string };
export type WordSense = { pos: string; meaningVi: string; definitionEn: string; examples: WordExample[] };

export type WordEntry = {
  headword: string;
  lemma: string;
  ipa?: string;
  senses: WordSense[];
  source?: "DICT" | "API" | "AI";
  verified: boolean;
};

const text = (max: number) => z.string().trim().min(1).max(max);

export const exampleSchema = z.object({ en: text(300), vi: text(300) });

export const senseSchema = z.object({
  pos: text(30),
  meaningVi: text(200),
  definitionEn: text(300),
  examples: z.array(exampleSchema).length(2),
});

export const sensesSchema = z.array(senseSchema).min(1).max(4);

/** What the model must return for a word. */
export const aiWordSchema = z.discriminatedUnion("isWord", [
  z.object({ isWord: z.literal(false) }),
  z.object({
    isWord: z.literal(true),
    lemma: text(50),
    ipa: text(80).refine((v) => /^\/.+\/$/.test(normalizeIpa(v)), { message: "IPA must be wrapped in slashes" }),
    senses: sensesSchema,
  }),
]);
export type AiWord = z.infer<typeof aiWordSchema>;

/** Gemini responseSchema matching aiWordSchema (flattened: isWord decides which fields matter). */
export const AI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    isWord: { type: "BOOLEAN" },
    lemma: { type: "STRING" },
    ipa: { type: "STRING" },
    senses: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          pos: { type: "STRING" },
          meaningVi: { type: "STRING" },
          definitionEn: { type: "STRING" },
          examples: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: { en: { type: "STRING" }, vi: { type: "STRING" } },
              required: ["en", "vi"],
            },
          },
        },
        required: ["pos", "meaningVi", "definitionEn", "examples"],
      },
    },
  },
  required: ["isWord"],
} as const;

/** "ˈʃaʊər", "/ˈʃaʊər/" or "[ˈʃaʊər]" → "/ˈʃaʊər/". */
export function normalizeIpa(ipa: string): string {
  const core = ipa.trim().replace(/^[/[]+|[/\]]+$/g, "").trim();
  return core ? `/${core}/` : "";
}

/** Old flat fields filled from the first sense, so cards/admin/seed keep working. */
export function flatFromSenses(senses: WordSense[]) {
  const s = senses[0];
  return {
    pos: s?.pos,
    meaningVi: s?.meaningVi,
    definitionEn: s?.definitionEn,
    example: s?.examples[0]?.en,
  };
}

/** True when a stored word already has the current full structure. */
export function isComplete(doc: { senses?: unknown[] | null; schemaVersion?: number | null } | null | undefined): boolean {
  return !!doc && Array.isArray(doc.senses) && doc.senses.length > 0 && (doc.schemaVersion ?? 0) >= WORD_SCHEMA_VERSION;
}

/** An unverified AI entry with enough reports is dropped so the next lookup regenerates it. */
export function shouldResetOnReport(doc: { source?: string | null; verified?: boolean | null; reportedCount?: number | null }): boolean {
  return doc.source === "AI" && !doc.verified && (doc.reportedCount ?? 0) >= REPORT_RESET_THRESHOLD;
}

const POS_ABBR: Record<string, string> = {
  noun: "n.",
  verb: "v.",
  adjective: "adj.",
  adverb: "adv.",
  pronoun: "pron.",
  preposition: "prep.",
  conjunction: "conj.",
  determiner: "det.",
  interjection: "interj.",
  "phrasal verb": "phr. v.",
  idiom: "idiom",
};

/** "noun" → "n.", unknown values unchanged. */
export function posAbbr(pos: string): string {
  return POS_ABBR[pos.trim().toLowerCase()] ?? pos;
}

/**
 * Split an example so the looked-up word (any inflection starting with one of
 * `stems`) can be highlighted: returns [text, highlighted][] parts.
 */
export function highlightParts(sentence: string, stems: string[]): [string, boolean][] {
  const clean = [...new Set(stems.map((s) => s.toLowerCase()).filter((s) => s.length >= 2))].sort((a, b) => b.length - a.length);
  if (!clean.length) return [[sentence, false]];
  const escaped = clean.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`\\b(?:${escaped.join("|")})[a-z]*`, "gi");
  const parts: [string, boolean][] = [];
  let last = 0;
  for (const m of sentence.matchAll(re)) {
    if (m.index > last) parts.push([sentence.slice(last, m.index), false]);
    parts.push([m[0], true]);
    last = m.index + m[0].length;
  }
  if (last < sentence.length) parts.push([sentence.slice(last), false]);
  return parts;
}
