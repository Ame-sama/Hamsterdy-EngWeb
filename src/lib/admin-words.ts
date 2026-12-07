// Review queue for AI-generated or reported dictionary words. Callers must have
// checked the ADMIN role.
import { isValidObjectId } from "mongoose";
import { connection } from "next/server";
import { AdminInputError } from "@/lib/admin-courses";
import { connectDB } from "@/lib/db";
import type { WordReview } from "@/lib/validation/admin";
import { flatFromSenses, normalizeIpa, WORD_SCHEMA_VERSION, type WordSense } from "@/lib/word-entry";
import { Word } from "@/models";

export const WORDS_PAGE_SIZE = 20;

export type ReviewWord = {
  id: string;
  headword: string;
  ipa?: string;
  pos?: string;
  meaningVi: string;
  definitionEn?: string;
  example?: string;
  senses: WordSense[];
  source: "DICT" | "API" | "AI";
  verified: boolean;
  reportedCount: number;
};

const REVIEW_FILTER = { $or: [{ source: "AI" as const }, { reportedCount: { $gt: 0 } }] };

/** `pending` = not yet approved (unverified, or still carrying reports). */
export async function listReviewWords(pendingOnly: boolean, page: number) {
  await connection(); // request-time data: keep out of prerendering
  await connectDB();
  const filter = pendingOnly
    ? { $and: [REVIEW_FILTER, { $or: [{ verified: { $ne: true } }, { reportedCount: { $gt: 0 } }] }] }
    : REVIEW_FILTER;
  const total = await Word.countDocuments(filter);
  const pageCount = Math.max(1, Math.ceil(total / WORDS_PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const words = await Word.find(filter)
    .select("headword ipa pos meaningVi definitionEn example senses source verified reportedCount")
    .sort({ verified: 1, reportedCount: -1, updatedAt: -1, _id: 1 })
    .skip((current - 1) * WORDS_PAGE_SIZE)
    .limit(WORDS_PAGE_SIZE)
    .lean();
  const rows: ReviewWord[] = words.map((w) => ({
    id: String(w._id),
    headword: w.headword,
    ipa: w.ipa ?? undefined,
    pos: w.pos ?? undefined,
    meaningVi: w.meaningVi ?? "",
    definitionEn: w.definitionEn ?? undefined,
    example: w.example ?? undefined,
    senses: (w.senses ?? []).map((s) => ({
      pos: s.pos,
      meaningVi: s.meaningVi,
      definitionEn: s.definitionEn,
      examples: s.examples.map((e) => ({ en: e.en, vi: e.vi })),
    })),
    source: w.source,
    verified: !!w.verified,
    reportedCount: w.reportedCount ?? 0,
  }));
  return { rows, total, page: current, pageCount };
}

/**
 * Edit the meaning and/or approve a word. Approving marks it verified and
 * clears its reports, since the admin has resolved them.
 */
export async function reviewWord(id: string, input: WordReview) {
  if (!isValidObjectId(id)) throw new AdminInputError(404, "Không tìm thấy từ.");
  await connectDB();
  const set: Record<string, unknown> = {};
  if (input.meaningVi !== undefined) set.meaningVi = input.meaningVi;
  if (input.ipa !== undefined) set.ipa = input.ipa ? normalizeIpa(input.ipa) : "";
  if (input.senses) Object.assign(set, { senses: input.senses, schemaVersion: WORD_SCHEMA_VERSION, ...flatFromSenses(input.senses) });
  if (input.verified) {
    set.verified = true;
    set.reportedCount = 0;
  }
  const res = await Word.updateOne({ _id: id }, { $set: set });
  if (!res.matchedCount) throw new AdminInputError(404, "Không tìm thấy từ.");
}
