// Parse vocabulary text files (Anki-style plain text / CSV / TSV) into rows.
// Pure and client-safe: used for the live preview and re-checked on the server.
import { normalizeTerm } from "@/lib/term";

export const MAX_IMPORT_ROWS = 500;
export const MAX_DECK_CARDS = 5000;
export const MAX_IMPORT_BYTES = 1024 * 1024;
export const IMPORT_BATCH_SIZE = 50;

export const FIELD_LIMITS = { meaningVi: 200, pos: 30, ipa: 80, definitionEn: 300, example: 300 } as const;

export const COLUMN_ROLES = ["term", "meaningVi", "pos", "ipa", "definitionEn", "example", "skip"] as const;
export type ColumnRole = (typeof COLUMN_ROLES)[number];
export type CardField = Exclude<ColumnRole, "term" | "skip">;

export const ROLE_LABEL: Record<ColumnRole, string> = {
  term: "Từ / Cụm từ",
  meaningVi: "Nghĩa tiếng Việt",
  pos: "Loại từ",
  ipa: "Phiên âm",
  definitionEn: "Định nghĩa tiếng Anh",
  example: "Ví dụ",
  skip: "Bỏ qua",
};

/** Named field separators offered in the UI (Anki's #separator names). */
export const SEPARATORS = { tab: "\t", comma: ",", semicolon: ";", pipe: "|", space: " " } as const;

export type ImportOptions = {
  fieldSep: string;
  /** "\n" means any line break (\n, \r\n, \r). */
  rowSep: string;
  hasHeader: boolean;
  /** Role of each column by position; columns beyond the list are skipped. */
  columns: ColumnRole[];
};

export type ParsedRow = {
  /** 1-based record number in the file (after comments/header), for messages. */
  line: number;
  fields: string[];
  term?: string;
  meaningVi?: string;
  pos?: string;
  ipa?: string;
  definitionEn?: string;
  example?: string;
  errors: string[];
  duplicateInFile?: boolean;
};

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Remove HTML tags (line breaks become spaces) and decode common entities. */
export function stripHtml(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code: string) => {
      if (code[0] === "#") {
        const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
      }
      return ENTITIES[code.toLowerCase()] ?? m;
    })
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Split text into records of fields. Supports quoted fields (RFC 4180: a field
 * wrapped in double quotes may contain separators and line breaks; "" is a
 * quote) and multi-character separators. Unquoted records starting with "#"
 * are Anki header/comment lines and are dropped.
 */
export function splitRecords(text: string, fieldSep: string, rowSep: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const anyBreak = rowSep === "\n";
  const records: string[][] = [];
  let fields: string[] = [];
  let field = "";
  let quoted = false;
  let fieldStart = true;
  let recordStart = true;
  let comment = false;

  const endField = () => {
    fields.push(field);
    field = "";
    fieldStart = true;
  };
  const endRecord = () => {
    if (!comment) {
      endField();
      if (fields.some((f) => f.trim() !== "")) records.push(fields);
    }
    fields = [];
    field = "";
    fieldStart = true;
    recordStart = true;
    comment = false;
  };
  const rowSepAt = (i: number): number => {
    if (anyBreak) {
      if (src[i] === "\r") return src[i + 1] === "\n" ? 2 : 1;
      return src[i] === "\n" ? 1 : 0;
    }
    return rowSep && src.startsWith(rowSep, i) ? rowSep.length : 0;
  };

  for (let i = 0; i < src.length; ) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 2;
        } else {
          quoted = false;
          i++;
        }
      } else {
        field += ch;
        i++;
      }
      continue;
    }
    if (recordStart && ch === "#") comment = true;
    recordStart = false;
    const rs = rowSepAt(i);
    if (rs) {
      endRecord();
      i += rs;
      continue;
    }
    if (comment) {
      i++;
      continue;
    }
    // The ";" closing an HTML entity (&amp; &#39;) is text, not a column break.
    if (fieldSep && src.startsWith(fieldSep, i) && !(fieldSep[0] === ";" && /&(#x?[0-9a-f]{1,6}|[a-z]{2,8})$/i.test(field))) {
      endField();
      i += fieldSep.length;
      continue;
    }
    if (ch === '"' && fieldStart && field.trim() === "") {
      quoted = true;
      field = "";
      fieldStart = false;
      i++;
      continue;
    }
    field += ch;
    fieldStart = false;
    i++;
  }
  endRecord();
  return records;
}

/**
 * Guess options from the text: Anki's "#separator:" header wins, otherwise the
 * most common of tab / semicolon / comma / pipe on the first lines.
 */
export function detectOptions(text: string): Pick<ImportOptions, "fieldSep" | "rowSep"> {
  const header = /^#separator:\s*(\S+)/im.exec(text);
  if (header) {
    const name = header[1].toLowerCase() as keyof typeof SEPARATORS;
    if (name in SEPARATORS) return { fieldSep: SEPARATORS[name], rowSep: "\n" };
    if (header[1].length <= 3) return { fieldSep: header[1], rowSep: "\n" };
  }
  const sample = text
    .split(/\r\n|\r|\n/)
    .filter((l) => l.trim() && !l.startsWith("#"))
    .slice(0, 20);
  let best: string = "\t";
  let bestScore = 0;
  for (const sep of ["\t", ";", ",", "|"]) {
    const score = sample.filter((l) => l.includes(sep)).length;
    if (score > bestScore) {
      best = sep;
      bestScore = score;
    }
  }
  return { fieldSep: best, rowSep: "\n" };
}

/** Default column roles for n columns: term, Vietnamese meaning, then example. */
export function defaultColumns(count: number): ColumnRole[] {
  const order: ColumnRole[] = ["term", "meaningVi", "example", "pos", "ipa", "definitionEn"];
  return Array.from({ length: count }, (_, i) => order[i] ?? "skip");
}

/** Records → rows with roles applied, validation errors and in-file duplicates marked. */
export function parseImport(text: string, options: ImportOptions): ParsedRow[] {
  const records = splitRecords(text, options.fieldSep, options.rowSep);
  const body = options.hasHeader ? records.slice(1) : records;
  const seen = new Set<string>();
  return body.map((raw, i) => {
    const fields = raw.map(stripHtml);
    const row: ParsedRow = { line: i + 1, fields, errors: [] };
    options.columns.forEach((role, col) => {
      const value = fields[col]?.trim();
      if (!value || role === "skip") return;
      if (role === "term") row.term = value;
      else row[role] = value;
    });

    if (!row.term) row.errors.push("Thiếu từ");
    else {
      const term = normalizeTerm(row.term);
      if (!term) row.errors.push("Từ không hợp lệ (chỉ chữ cái, tối đa 5 từ, 60 ký tự)");
      else {
        row.term = term;
        if (seen.has(term)) row.duplicateInFile = true;
        seen.add(term);
      }
    }
    for (const [field, max] of Object.entries(FIELD_LIMITS) as [CardField, number][]) {
      if ((row[field]?.length ?? 0) > max) row.errors.push(`${ROLE_LABEL[field]} quá ${max} ký tự`);
    }
    return row;
  });
}

export type ImportSummary = { valid: number; invalid: number; duplicates: number; total: number; overLimit: boolean };

export function summarize(rows: ParsedRow[]): ImportSummary {
  const invalid = rows.filter((r) => r.errors.length).length;
  const duplicates = rows.filter((r) => !r.errors.length && r.duplicateInFile).length;
  const valid = rows.length - invalid - duplicates;
  return { valid, invalid, duplicates, total: rows.length, overLimit: valid > MAX_IMPORT_ROWS };
}

/** Rows that will be sent to the server (valid, first occurrence of each term). */
export function importableRows(rows: ParsedRow[]): ParsedRow[] {
  return rows.filter((r) => !r.errors.length && !r.duplicateInFile);
}
