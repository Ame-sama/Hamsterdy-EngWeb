// Learner-typed vocabulary for decks: preview a term (dictionary/AI), bulk
// import parsed rows, and fill cards that still lack a meaning. Every function
// is scoped to the given userId. Edited values live on the learner's card only;
// the shared dictionary is only written by lookupWord's normal AI flow.
import { isValidObjectId, Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { lookupWord } from "@/lib/dictionary";
import { emptyFsrs, FlashcardError, mergeSnapshot, storedSnapshot, type SnapshotFields } from "@/lib/flashcards";
import { normalizeTerm } from "@/lib/lemma";
import { countUse, rateLimit } from "@/lib/ratelimit";
import { MAX_DECK_CARDS } from "@/lib/term-import";
import type { ImportRowInput } from "@/lib/validation/flashcards";
import type { WordEntry } from "@/lib/word-entry";
import { Card, Deck } from "@/models";

/** AI fills allowed per import, and per learner per hour across imports/fills. */
export const AI_PER_IMPORT = 30;
const AI_PER_HOUR = 60;
const AI_CONCURRENCY = 3;
const HOUR_MS = 60 * 60 * 1000;

async function ownDeck(userId: string, deckId: string) {
  if (!isValidObjectId(deckId)) throw new FlashcardError(404, "Không tìm thấy deck.");
  await connectDB();
  const deck = await Deck.findOne({ _id: deckId, userId }).select("_id").lean();
  if (!deck) throw new FlashcardError(404, "Không tìm thấy deck.");
  return deck._id as Types.ObjectId;
}

/** Card fields from a dictionary entry (first sense, first example). */
export function snapshotFromEntry(entry: WordEntry): SnapshotFields {
  const s = entry.senses[0];
  return { ipa: entry.ipa, pos: s?.pos, meaningVi: s?.meaningVi, definitionEn: s?.definitionEn || undefined, example: s?.examples[0]?.en };
}

/** Run tasks with limited concurrency. */
async function pool<T>(items: T[], size: number, task: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: Math.min(size, queue.length) }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) await task(item);
    })
  );
}

/** Take one AI slot from the given budgets; false when any is used up. */
async function takeAiSlot(userId: string, importKey?: string): Promise<boolean> {
  if (importKey && !(await countUse(importKey, AI_PER_IMPORT, HOUR_MS)).ok) return false;
  return (await rateLimit(`terms-ai:${userId}`, AI_PER_HOUR, HOUR_MS)).ok;
}

// ---------- preview ----------

export type TermPreview =
  | { term: string; inDeck: true }
  | { term: string; inDeck: false; fields: SnapshotFields | null; source?: string; verified?: boolean; notWord?: boolean; aiError?: boolean };

/** Normalise a typed term and suggest card fields (dictionary or AI). Creates no card. */
export async function previewTerm(userId: string, deckId: string, raw: string): Promise<TermPreview> {
  const deck = await ownDeck(userId, deckId);
  const term = normalizeTerm(raw);
  if (!term) throw new FlashcardError(400, "Từ không hợp lệ (chỉ chữ cái tiếng Anh, tối đa 5 từ, 60 ký tự).");
  if (await Card.exists({ userId, deckId: deck, headword: term })) return { term, inDeck: true };

  const result = await lookupWord(term);
  if (result.status === "ok") {
    return { term, inDeck: false, fields: snapshotFromEntry(result.entry), source: result.entry.source, verified: result.entry.verified };
  }
  if (result.status === "notword") return { term, inDeck: false, fields: null, notWord: true };
  return { term, inDeck: false, fields: await storedSnapshot(term), aiError: true };
}

// ---------- import ----------

export type ImportRowResult = { line: number; term: string; status: "added" | "duplicate" | "invalid"; missingMeaning?: boolean; message?: string };

/**
 * Add one batch (≤ 50 rows) to a deck. Rows with a meaning use the file's
 * data; others take the dictionary entry, then AI (within the import budget)
 * when aiFill is on. Rows still without a meaning are added and flagged.
 */
export async function importBatch(userId: string, deckId: string, importId: string, rows: ImportRowInput[], aiFill: boolean): Promise<ImportRowResult[]> {
  const deck = await ownDeck(userId, deckId);
  const results: ImportRowResult[] = [];
  const pending: (ImportRowInput & { term: string; fields: SnapshotFields })[] = [];
  const seen = new Set<string>();

  for (const row of rows) {
    const term = normalizeTerm(row.term);
    if (!term) results.push({ line: row.line, term: row.term, status: "invalid", message: "Từ không hợp lệ" });
    else if (seen.has(term)) results.push({ line: row.line, term, status: "duplicate", message: "Trùng trong file" });
    else {
      seen.add(term);
      const fields: SnapshotFields = { meaningVi: row.meaningVi, pos: row.pos, ipa: row.ipa, definitionEn: row.definitionEn, example: row.example };
      pending.push({ ...row, term, fields });
    }
  }

  // Already in the deck.
  const existing = new Set(
    (await Card.find({ userId, deckId: deck, headword: { $in: pending.map((p) => p.term) } }).select("headword").lean()).map((c) => c.headword)
  );
  let fresh = pending.filter((p) => {
    if (!existing.has(p.term)) return true;
    results.push({ line: p.line, term: p.term, status: "duplicate", message: "Đã có trong deck" });
    return false;
  });

  // Deck size cap.
  const room = Math.max(0, MAX_DECK_CARDS - (await Card.countDocuments({ userId, deckId: deck })));
  for (const p of fresh.slice(room)) {
    results.push({ line: p.line, term: p.term, status: "invalid", message: `Deck đã đạt giới hạn ${MAX_DECK_CARDS.toLocaleString("vi-VN")} thẻ` });
  }
  fresh = fresh.slice(0, room);

  // Missing meaning: dictionary first, then AI within budget.
  const needAi: typeof fresh = [];
  for (const p of fresh) {
    if (p.fields.meaningVi) continue;
    const stored = await storedSnapshot(p.term);
    if (stored?.meaningVi) p.fields = mergeSnapshot(stored, p.fields);
    else needAi.push(p);
  }
  if (aiFill && needAi.length) {
    const importKey = `terms-import-ai:${userId}:${importId}`;
    await pool(needAi, AI_CONCURRENCY, async (p) => {
      if (!(await takeAiSlot(userId, importKey))) return;
      const res = await lookupWord(p.term).catch(() => null);
      if (res?.status === "ok") p.fields = mergeSnapshot(snapshotFromEntry(res.entry), p.fields);
    });
  }

  // Insert; a row failing (e.g. a parallel duplicate) doesn't stop the others.
  const docs = fresh.map((p) => ({
    userId: new Types.ObjectId(userId),
    deckId: deck,
    headword: p.term,
    snapshot: mergeSnapshot(null, p.fields),
    fsrs: emptyFsrs(),
    status: "NEW",
  }));
  const failed = new Set<number>();
  if (docs.length) {
    try {
      await Card.insertMany(docs, { ordered: false });
    } catch (err) {
      const writeErrors = (err as { writeErrors?: { index?: number; err?: { index?: number } }[] }).writeErrors ?? [];
      if (!writeErrors.length) throw err;
      for (const w of writeErrors) failed.add(w.index ?? w.err?.index ?? -1);
    }
  }
  let added = 0;
  fresh.forEach((p, i) => {
    if (failed.has(i)) results.push({ line: p.line, term: p.term, status: "duplicate", message: "Đã có trong deck" });
    else {
      added++;
      results.push({ line: p.line, term: p.term, status: "added", ...(p.fields.meaningVi ? {} : { missingMeaning: true }) });
    }
  });
  if (added) await Deck.updateOne({ _id: deck, userId }, { $inc: { cardCount: added } });
  return results.sort((a, b) => a.line - b.line);
}

// ---------- fill missing ----------

export const FILL_PER_CALL = 30;

/** Fill up to 30 cards without a meaning from the dictionary/AI; returns counts. */
export async function fillMissing(userId: string, deckId: string): Promise<{ filled: number; remaining: number }> {
  const deck = await ownDeck(userId, deckId);
  const noMeaning = { userId, deckId: deck, $or: [{ "snapshot.meaningVi": { $exists: false } }, { "snapshot.meaningVi": null }, { "snapshot.meaningVi": "" }] };
  const cards = await Card.find(noMeaning).select("headword snapshot").limit(FILL_PER_CALL).lean();
  let filled = 0;
  await pool(cards, AI_CONCURRENCY, async (c) => {
    let fields = await storedSnapshot(c.headword);
    if (!fields?.meaningVi && (await takeAiSlot(userId))) {
      const res = await lookupWord(c.headword).catch(() => null);
      if (res?.status === "ok") fields = snapshotFromEntry(res.entry);
    }
    if (!fields?.meaningVi) return;
    // Keep anything the learner already typed; only add what is missing.
    const current = (c.snapshot ?? {}) as SnapshotFields;
    const snapshot = mergeSnapshot(fields, current);
    const res = await Card.updateOne({ _id: c._id, userId }, { $set: { snapshot } });
    if (res.modifiedCount) filled++;
  });
  return { filled, remaining: await Card.countDocuments(noMeaning) };
}
