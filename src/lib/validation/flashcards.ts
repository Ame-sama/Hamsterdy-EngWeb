import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { customFieldsSchema, optionalField as opt } from "@/lib/validation/card-fields";

export { customFieldsSchema };

const objectId = (message: string) => z.string().refine((v) => isValidObjectId(v), { error: message });

export const deckNameSchema = z.object({
  // NFC so visually identical Vietnamese names (NFC vs NFD input) can't
  // bypass the unique (userId, name) index.
  name: z
    .string()
    .transform((v) => v.normalize("NFC").replace(/\s+/g, " ").trim())
    .pipe(
      z
        .string()
        .min(1, { error: "Vui lòng nhập tên deck." })
        .max(60, { error: "Tên deck tối đa 60 ký tự." })
    ),
});


export const createCardSchema = z.object({
  headword: z.string().trim().min(1).max(80),
  custom: customFieldsSchema.optional(),
  deckId: objectId("Deck không hợp lệ."),
  contextSentence: z.string().trim().max(500).optional(),
  sourceLessonId: objectId("Bài học không hợp lệ.").optional(),
});

export const moveCardSchema = z.object({
  deckId: objectId("Deck không hợp lệ."),
});

export const termPreviewSchema = z.object({ term: z.string().trim().min(1).max(80) });

const importRowSchema = z.object({
  line: z.number().int().min(1).max(100_000),
  term: z.string().trim().min(1).max(80),
  meaningVi: opt(200, "Nghĩa"),
  pos: opt(30, "Loại từ"),
  ipa: opt(80, "Phiên âm"),
  definitionEn: opt(300, "Định nghĩa"),
  example: opt(300, "Ví dụ"),
});
export type ImportRowInput = z.infer<typeof importRowSchema>;

export const importBatchSchema = z.object({
  // Client-generated id grouping the batches of one import (limits are counted per id).
  importId: z.string().regex(/^[a-z0-9-]{8,40}$/i, { error: "Mã lượt nhập không hợp lệ." }),
  aiFill: z.boolean(),
  rows: z.array(importRowSchema).min(1).max(50, { error: "Mỗi lô tối đa 50 dòng." }),
});
