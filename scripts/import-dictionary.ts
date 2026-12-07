import "dotenv/config";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { connectDB } from "../src/lib/db";
import { lemmatize, normalizeWord } from "../src/lib/lemma";
import { Word } from "../src/models";

const CSV_PATH = path.resolve(__dirname, "../seed-data/dictionary.csv");
const BATCH_SIZE = 1000;

/** Minimal RFC 4180 parser: quoted fields, escaped quotes, CRLF. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

async function main() {
  if (!existsSync(CSV_PATH)) {
    console.warn(`Không tìm thấy ${path.relative(process.cwd(), CSV_PATH)} — bỏ qua bước nạp từ điển.`);
    console.warn("Cần file CSV với dòng tiêu đề: headword,ipa,pos,meaningVi");
    return;
  }

  const [header, ...rows] = parseCsv(readFileSync(CSV_PATH, "utf8").replace(/^﻿/, ""));
  const cols = header.map((h) => h.trim().toLowerCase());
  const idx = (name: string) => cols.indexOf(name.toLowerCase());
  const [iHead, iIpa, iPos, iVi] = ["headword", "ipa", "pos", "meaningVi"].map(idx);
  if (iHead === -1) throw new Error("CSV thiếu cột headword");

  // Deduplicate by normalised headword; later rows win.
  const byHeadword = new Map<string, { ipa?: string; pos?: string; meaningVi?: string }>();
  let skipped = 0;
  for (const r of rows) {
    const headword = normalizeWord(r[iHead] ?? "");
    if (!headword) {
      skipped++;
      continue;
    }
    const pick = (i: number) => (i >= 0 && r[i]?.trim() ? r[i].trim() : undefined);
    byHeadword.set(headword, { ipa: pick(iIpa), pos: pick(iPos), meaningVi: pick(iVi) });
  }

  await connectDB();
  const entries = [...byHeadword.entries()];
  let upserted = 0;
  let modified = 0;
  for (let start = 0; start < entries.length; start += BATCH_SIZE) {
    const batch = entries.slice(start, start + BATCH_SIZE);
    const res = await Word.bulkWrite(
      batch.map(([headword, data]) => ({
        updateOne: {
          filter: { headword },
          update: {
            $set: {
              lemma: lemmatize(headword),
              source: "DICT",
              verified: true,
              ...Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)),
            },
          },
          upsert: true,
        },
      })),
      { ordered: false }
    );
    upserted += res.upsertedCount;
    modified += res.modifiedCount;
    console.log(`Lô ${start / BATCH_SIZE + 1}: ${batch.length} dòng`);
  }

  console.log(
    `Xong: ${entries.length} từ (${upserted} mới, ${modified} cập nhật), bỏ qua ${skipped} dòng không hợp lệ.`
  );
}

main()
  .catch((err) => {
    console.error("Nạp từ điển thất bại:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
