import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../src/lib/db";
import {
  Attempt,
  BundleAttempt,
  Card,
  Course,
  DailyStat,
  Deck,
  Exam,
  ExamBundle,
  Lesson,
  LessonProgress,
  RateLimit,
  Result,
  Session,
  Setting,
  SpeakingTopic,
  User,
  Word,
  WritingPrompt,
} from "../src/models";

const allModels: mongoose.Model<never>[] = [
  User, Session, Course, Lesson, Word, Deck, Card, Exam, Attempt, Result, DailyStat, RateLimit, Setting, SpeakingTopic, WritingPrompt, ExamBundle, BundleAttempt, LessonProgress,
] as unknown as mongoose.Model<never>[];

async function main() {
  await connectDB();
  console.log("Kết nối MongoDB thành công");

  for (const model of allModels) {
    // Build the indexes declared in the schema (no-op if they already exist).
    await model.createIndexes();
    const indexes = await model.collection.indexes();
    console.log(`\n${model.modelName} (${model.collection.collectionName})`);
    for (const idx of indexes) {
      const flags = [
        idx.unique ? "unique" : "",
        idx.expireAfterSeconds !== undefined ? `ttl=${idx.expireAfterSeconds}s` : "",
      ].filter(Boolean);
      console.log(`  - ${idx.name}: ${JSON.stringify(idx.key)}${flags.length ? ` [${flags.join(", ")}]` : ""}`);
    }
  }
}

main()
  .catch((err) => {
    console.error("Kết nối MongoDB thất bại:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
