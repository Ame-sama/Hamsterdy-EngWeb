// Exam question validation and CSV import. Pure, so the admin UI can preview
// an import with exactly the rules the server applies.
import { z } from "zod";

export const MAX_QUESTIONS = 500;
export const CSV_MAX_BYTES = 2 * 1024 * 1024;
export const CSV_COLUMNS = ["content", "optionA", "optionB", "optionC", "optionD", "correct", "explanation"] as const;
const LETTERS = ["A", "B", "C", "D"] as const;

export const questionInputSchema = z.object({
  /** Existing question id (kept so saved answers stay linked); omitted for new questions. */
  id: z.string().regex(/^[0-9a-f]{24}$/).optional(),
  content: z.string().trim().min(1, { error: "Nội dung câu hỏi không được trống." }).max(5000),
  options: z
    .array(z.string().trim().min(1, { error: "Đáp án không được trống." }).max(1000))
    .length(4, { error: "Mỗi câu cần đúng 4 đáp án." }),
  correctIndex: z.number().int().min(0).max(3, { error: "Đáp án đúng phải là A–D." }),
  explanation: z.string().trim().max(5000).optional(),
  audioUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), { error: "Link audio phải bắt đầu bằng http(s)://." })
    .optional(),
});

export const questionsSchema = z
  .array(questionInputSchema)
  .max(MAX_QUESTIONS, { error: `Một đề tối đa ${MAX_QUESTIONS} câu.` });

export type QuestionInput = z.infer<typeof questionInputSchema>;

/** Minimal RFC 4180 parser: quoted fields, escaped quotes, CRLF. Returns rows with their 1-based line numbers. */
export function parseCsv(text: string): { line: number; cells: string[] }[] {
  const rows: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let field = "";
  let quoted = false;
  let line = 1;
  let rowStart = 1;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        if (ch === "\n") line++;
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      cells.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      cells.push(field);
      rows.push({ line: rowStart, cells });
      cells = [];
      field = "";
      line++;
      rowStart = line;
    } else {
      field += ch;
    }
  }
  if (field || cells.length) {
    cells.push(field);
    rows.push({ line: rowStart, cells });
  }
  return rows.filter((r) => r.cells.some((c) => c.trim()));
}

export type CsvImportResult = {
  questions: QuestionInput[];
  errors: { line: number; message: string }[];
  /** Data rows read (excluding the header). */
  total: number;
};

/** Turn CSV text into questions; rows with problems are reported, not imported. */
export function csvToQuestions(text: string): CsvImportResult {
  const rows = parseCsv(text);
  if (!rows.length) return { questions: [], errors: [{ line: 1, message: "File CSV trống." }], total: 0 };

  const header = rows[0].cells.map((h) => h.trim().toLowerCase());
  const missing = CSV_COLUMNS.filter((c) => !header.includes(c.toLowerCase()));
  if (missing.length) {
    return {
      questions: [],
      errors: [{ line: rows[0].line, message: `Thiếu cột: ${missing.join(", ")}. Cần đúng tiêu đề: ${CSV_COLUMNS.join(",")}` }],
      total: rows.length - 1,
    };
  }
  const col = (name: string) => header.indexOf(name.toLowerCase());

  const questions: QuestionInput[] = [];
  const errors: CsvImportResult["errors"] = [];
  for (const { line, cells } of rows.slice(1)) {
    const get = (name: string) => (cells[col(name)] ?? "").trim();
    const letter = get("correct").toUpperCase();
    const correctIndex = LETTERS.indexOf(letter as (typeof LETTERS)[number]);
    if (correctIndex === -1) {
      errors.push({ line, message: `Cột correct phải là A, B, C hoặc D (đang là "${get("correct")}").` });
      continue;
    }
    const explanation = get("explanation");
    const parsed = questionInputSchema.safeParse({
      content: get("content"),
      options: ["optionA", "optionB", "optionC", "optionD"].map(get),
      correctIndex,
      ...(explanation ? { explanation } : {}),
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const where = issue.path[0] === "options" ? ` (option${LETTERS[Number(issue.path[1])] ?? ""})` : "";
      errors.push({ line, message: `${issue.message}${where}` });
      continue;
    }
    questions.push(parsed.data);
  }
  return { questions, errors, total: rows.length - 1 };
}
