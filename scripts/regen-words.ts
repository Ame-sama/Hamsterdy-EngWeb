// Fill the full AI structure (IPA, senses, examples) for stored words that
// don't have it yet. Sequential with a small delay to stay under AI limits.
// Run: npm run regen:words [-- --limit 50]
import "dotenv/config";
import mongoose from "mongoose";
import { regenerateWord } from "../src/lib/dictionary";
import { connectDB } from "../src/lib/db";
import { WORD_SCHEMA_VERSION } from "../src/lib/word-entry";
import { Word } from "../src/models";

const DELAY_MS = 1500;

function limitArg(): number {
  const i = process.argv.indexOf("--limit");
  const n = i >= 0 ? Number(process.argv[i + 1]) : NaN;
  return Number.isInteger(n) && n > 0 ? n : 1000;
}

async function main() {
  await connectDB();
  const limit = limitArg();
  // Missing or outdated structure; verified words that already have senses are left alone.
  const words = await Word.find({
    $or: [{ senses: { $exists: false } }, { senses: { $size: 0 } }, { schemaVersion: { $lt: WORD_SCHEMA_VERSION } }, { schemaVersion: { $exists: false } }],
  })
    .select("headword")
    .limit(limit)
    .lean();

  console.log(`Cần tạo lại: ${words.length} từ (giới hạn ${limit}).`);
  const summary = { ok: 0, notword: 0, error: 0 };
  for (const [i, w] of words.entries()) {
    const res = await regenerateWord(w.headword);
    summary[res]++;
    console.log(`[${i + 1}/${words.length}] ${w.headword}: ${res}`);
    if (i < words.length - 1) await new Promise((r) => setTimeout(r, DELAY_MS));
  }
  console.log(`Xong. Thành công: ${summary.ok}, không phải từ: ${summary.notword}, lỗi: ${summary.error}.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
