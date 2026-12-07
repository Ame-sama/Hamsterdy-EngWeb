import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../src/lib/db";
import type { BilingualCue } from "../src/lib/srt";
import { defaultSection, defaultSkill } from "../src/lib/taxonomy";
import {
  Attempt,
  Card,
  Course,
  DailyStat,
  Deck,
  Exam,
  Lesson,
  RateLimit,
  Result,
  Session,
  SpeakingTopic,
  WritingPrompt,
  ExamBundle,
  User,
  Word,
} from "../src/models";
import { seedContent, separateFilmsFromListening } from "./seed-content";

const SEED_DIR = path.resolve(__dirname, "../seed-data");
const upsertOpts = {
  upsert: true,
  returnDocument: "after",
  runValidators: true,
  setDefaultsOnInsert: true,
} as const;

// ---------- helpers ----------

function readSeed(file: string): string {
  return readFileSync(path.join(SEED_DIR, file), "utf8");
}

/** Split a story into paragraph cues with estimated reading timings (~150 wpm). */
function loadStoryCues(): { title: string; cues: BilingualCue[] } {
  const story = JSON.parse(readSeed("story.json")) as {
    title: string;
    en: string;
    vi?: string;
  };
  const split = (s = "") =>
    s.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const en = split(story.en);
  const vi = split(story.vi);
  if (vi.length && vi.length !== en.length) {
    console.warn(`⚠ story.json: số đoạn lệch (EN=${en.length}, VI=${vi.length})`);
  }

  let cursor = 0;
  const cues = en.map((text, i) => {
    const words = text.split(/\s+/).length;
    const duration = Math.max(2000, Math.round((words / 150) * 60_000));
    const cue: BilingualCue = {
      startMs: cursor,
      endMs: cursor + duration,
      en: text,
      ...(vi[i] ? { vi: vi[i] } : {}),
    };
    cursor += duration;
    return cue;
  });
  return { title: story.title, cues };
}

// ---------- data ----------

const USERS = [
  { email: "admin@demo.com", username: "admin", phone: "0900000001", password: "Admin123", fullName: "Quản trị viên", role: "ADMIN" },
  { email: "hocvien@demo.com", username: "hocvien", phone: "0900000002", password: "Hocvien123", fullName: "Học viên Demo", role: "STUDENT" },
] as const;

const READING_PASSAGE = `# Urban Rooftop Gardens

In many large cities, space is limited and land is expensive. As a result, more people are turning to rooftops to grow vegetables, herbs and flowers. Rooftop gardens were once rare, but over the past twenty years they have become common in cities such as Singapore, New York and Berlin.

These gardens offer several benefits. First, plants absorb heat from the sun, so buildings with green roofs stay cooler in summer and use less energy for air conditioning. Second, the soil and plants hold rainwater, which reduces the risk of flooding in the streets below. Finally, rooftop gardens provide a quiet place where neighbours can meet and relax.

However, building a rooftop garden is not simple. The roof must be strong enough to carry the weight of wet soil, and a waterproof layer is needed to protect the building. For this reason, experts recommend checking the structure with an engineer before starting.

Despite these challenges, many city governments now support the idea. Some offer money to building owners who create green roofs, while others require all new buildings to include one.`;

const GRAMMAR_CONTENT = `# Thì hiện tại hoàn thành (Present Perfect)

**Cấu trúc:** S + have/has + V3 (past participle)

**Dùng khi:**
- Hành động bắt đầu trong quá khứ và còn tiếp diễn: *I have lived here for five years.*
- Trải nghiệm, không nói rõ thời điểm: *She has visited Japan twice.*
- Hành động vừa xảy ra, có kết quả ở hiện tại: *I have just finished my homework.*

**Dấu hiệu:** just, already, yet, ever, never, since, for, so far.

> Lưu ý: không dùng present perfect với mốc thời gian xác định trong quá khứ (*yesterday, last year*).`;

const WORDS = [
  { headword: "go", lemma: "go", ipa: "/ɡəʊ/", pos: "verb", meaningVi: "đi", example: "I go to school by bus." },
  { headword: "went", lemma: "go", ipa: "/went/", pos: "verb", meaningVi: "đã đi (quá khứ của go)", example: "We went to the beach last weekend." },
  { headword: "make", lemma: "make", ipa: "/meɪk/", pos: "verb", meaningVi: "làm, tạo ra", example: "She makes breakfast every morning." },
  { headword: "take", lemma: "take", ipa: "/teɪk/", pos: "verb", meaningVi: "lấy, mang, đi (xe)", example: "I take the bus to work." },
  { headword: "get", lemma: "get", ipa: "/ɡet/", pos: "verb", meaningVi: "nhận được, trở nên", example: "Did you get my message?" },
  { headword: "know", lemma: "know", ipa: "/nəʊ/", pos: "verb", meaningVi: "biết", example: "I know the answer." },
  { headword: "think", lemma: "think", ipa: "/θɪŋk/", pos: "verb", meaningVi: "nghĩ", example: "I think it will rain today." },
  { headword: "want", lemma: "want", ipa: "/wɒnt/", pos: "verb", meaningVi: "muốn", example: "They want to learn English." },
  { headword: "learn", lemma: "learn", ipa: "/lɜːn/", pos: "verb", meaningVi: "học", example: "Children learn quickly." },
  { headword: "study", lemma: "study", ipa: "/ˈstʌdi/", pos: "verb", meaningVi: "học, nghiên cứu", example: "He studies every evening." },
  { headword: "wake", lemma: "wake", ipa: "/weɪk/", pos: "verb", meaningVi: "thức dậy", example: "I wake up at six o'clock." },
  { headword: "drink", lemma: "drink", ipa: "/drɪŋk/", pos: "verb", meaningVi: "uống", example: "Drink a glass of water every morning." },
  { headword: "leave", lemma: "leave", ipa: "/liːv/", pos: "verb", meaningVi: "rời đi, để lại", example: "I leave home at seven thirty." },
  { headword: "children", lemma: "child", ipa: "/ˈtʃɪldrən/", pos: "noun", meaningVi: "trẻ em (số nhiều)", example: "The children are playing outside." },
  { headword: "time", lemma: "time", ipa: "/taɪm/", pos: "noun", meaningVi: "thời gian", example: "What time is it?" },
  { headword: "day", lemma: "day", ipa: "/deɪ/", pos: "noun", meaningVi: "ngày", example: "Have a nice day!" },
  { headword: "people", lemma: "person", ipa: "/ˈpiːpl/", pos: "noun", meaningVi: "mọi người", example: "Many people live in this city." },
  { headword: "city", lemma: "city", ipa: "/ˈsɪti/", pos: "noun", meaningVi: "thành phố", example: "Hanoi is a busy city." },
  { headword: "breakfast", lemma: "breakfast", ipa: "/ˈbrekfəst/", pos: "noun", meaningVi: "bữa sáng", example: "I have eggs for breakfast." },
  { headword: "weather", lemma: "weather", ipa: "/ˈweðə(r)/", pos: "noun", meaningVi: "thời tiết", example: "The weather is nice today." },
  { headword: "island", lemma: "island", ipa: "/ˈaɪlənd/", pos: "noun", meaningVi: "hòn đảo", example: "They live on a small island." },
  { headword: "garden", lemma: "garden", ipa: "/ˈɡɑːdn/", pos: "noun", meaningVi: "khu vườn", example: "My grandmother has a beautiful garden." },
  { headword: "benefit", lemma: "benefit", ipa: "/ˈbenɪfɪt/", pos: "noun", meaningVi: "lợi ích", example: "Exercise has many benefits." },
  { headword: "good", lemma: "good", ipa: "/ɡʊd/", pos: "adjective", meaningVi: "tốt", example: "This is a good book." },
  { headword: "better", lemma: "good", ipa: "/ˈbetə(r)/", pos: "adjective", meaningVi: "tốt hơn", example: "Your English is getting better." },
  { headword: "important", lemma: "important", ipa: "/ɪmˈpɔːtnt/", pos: "adjective", meaningVi: "quan trọng", example: "Sleep is important for your health." },
  { headword: "expensive", lemma: "expensive", ipa: "/ɪkˈspensɪv/", pos: "adjective", meaningVi: "đắt", example: "Land in the city is expensive." },
  { headword: "usually", lemma: "usually", ipa: "/ˈjuːʒuəli/", pos: "adverb", meaningVi: "thường thường", example: "I usually walk to school." },
  { headword: "quickly", lemma: "quickly", ipa: "/ˈkwɪkli/", pos: "adverb", meaningVi: "nhanh chóng", example: "He finished the test quickly." },
  { headword: "because", lemma: "because", ipa: "/bɪˈkɒz/", pos: "conjunction", meaningVi: "bởi vì", example: "I stayed home because it was raining." },
];

const GRAMMAR_QUESTIONS = [
  { content: "She ___ to school every day.", options: ["go", "goes", "going", "gone"], correctIndex: 1, explanation: "Chủ ngữ ngôi thứ ba số ít ở thì hiện tại đơn: động từ thêm -es." },
  { content: "I ___ in Hanoi since 2018.", options: ["live", "lived", "have lived", "am living"], correctIndex: 2, explanation: "'since + mốc thời gian' dùng thì hiện tại hoàn thành." },
  { content: "They ___ football when it started to rain.", options: ["play", "were playing", "have played", "plays"], correctIndex: 1, explanation: "Hành động đang diễn ra thì bị hành động khác xen vào: quá khứ tiếp diễn." },
  { content: "If it rains tomorrow, we ___ at home.", options: ["stay", "stayed", "will stay", "would stay"], correctIndex: 2, explanation: "Câu điều kiện loại 1: If + hiện tại đơn, will + V." },
  { content: "This is the ___ book I have ever read.", options: ["good", "better", "best", "well"], correctIndex: 2, explanation: "So sánh nhất của 'good' là 'the best'." },
  { content: "He is interested ___ learning Japanese.", options: ["in", "on", "at", "for"], correctIndex: 0, explanation: "Cụm cố định: be interested in." },
  { content: "There isn't ___ milk left in the fridge.", options: ["many", "some", "any", "a few"], correctIndex: 2, explanation: "Câu phủ định với danh từ không đếm được dùng 'any'." },
  { content: "The letter ___ yesterday.", options: ["was sent", "sent", "is sent", "has sent"], correctIndex: 0, explanation: "Bị động thì quá khứ đơn: was/were + V3." },
  { content: "I'm looking forward to ___ you soon.", options: ["see", "seeing", "saw", "seen"], correctIndex: 1, explanation: "'look forward to' + V-ing." },
  { content: "You ___ wear a helmet when riding a motorbike.", options: ["must", "can", "might", "would"], correctIndex: 0, explanation: "'must' diễn tả sự bắt buộc." },
];

const READING_QUESTIONS = [
  { content: "Why are more people creating rooftop gardens?", options: ["Rooftops are cheaper to clean", "City space is limited and land is expensive", "Governments ban gardens on the ground", "Vegetables grow faster on roofs"], correctIndex: 1, explanation: "Đoạn 1: space is limited and land is expensive." },
  { content: "According to the passage, rooftop gardens became common over the past…", options: ["five years", "ten years", "twenty years", "fifty years"], correctIndex: 2, explanation: "Đoạn 1: over the past twenty years." },
  { content: "Which city is NOT mentioned in the passage?", options: ["Singapore", "New York", "Berlin", "London"], correctIndex: 3, explanation: "Chỉ nhắc Singapore, New York và Berlin." },
  { content: "How do green roofs help buildings in summer?", options: ["They make buildings taller", "They keep buildings cooler", "They produce electricity", "They block all sunlight"], correctIndex: 1, explanation: "Đoạn 2: buildings with green roofs stay cooler in summer." },
  { content: "What effect do rooftop gardens have on rainwater?", options: ["They hold it and reduce flooding", "They make it dirty", "They send it faster to the street", "They have no effect"], correctIndex: 0, explanation: "Đoạn 2: the soil and plants hold rainwater, which reduces the risk of flooding." },
  { content: "The word 'absorb' in paragraph 2 is closest in meaning to…", options: ["reflect", "take in", "produce", "lose"], correctIndex: 1, explanation: "absorb = take in (hấp thụ)." },
  { content: "What social benefit of rooftop gardens is mentioned?", options: ["They create jobs", "They are places where neighbours meet and relax", "They attract tourists", "They teach children to cook"], correctIndex: 1, explanation: "Đoạn 2: a quiet place where neighbours can meet and relax." },
  { content: "Why must the roof be strong?", options: ["To support heavy wet soil", "To resist strong winds", "To hold solar panels", "To allow people to park cars"], correctIndex: 0, explanation: "Đoạn 3: carry the weight of wet soil." },
  { content: "What do experts recommend before starting a rooftop garden?", options: ["Buying expensive plants", "Asking neighbours for money", "Having an engineer check the structure", "Removing the waterproof layer"], correctIndex: 2, explanation: "Đoạn 3: checking the structure with an engineer." },
  { content: "How do some city governments support green roofs?", options: ["By building them for free", "By offering money to building owners", "By banning air conditioners", "By closing old buildings"], correctIndex: 1, explanation: "Đoạn 4: Some offer money to building owners." },
];

const SPEAKING_TOPICS = [
  { title: "Giới thiệu bản thân", level: "A1", prompt: "Introduce yourself. Say your name, where you are from, what you do and one thing you like doing in your free time." },
  { title: "Một ngày bình thường", level: "A2", prompt: "Describe a typical day in your life, from the moment you wake up until you go to bed." },
  { title: "Thành phố quê hương", level: "B1", prompt: "Talk about your hometown. What is it famous for, what do you like about it, and what would you change?" },
  { title: "Một chuyến đi đáng nhớ", level: "B1", prompt: "Describe a memorable trip you have taken. Where did you go, who were you with, and why was it memorable?" },
  { title: "Công nghệ và giáo dục", level: "B2", prompt: "Do you think technology makes learning easier or more difficult? Give reasons and examples to support your opinion." },
];


const WRITING_PROMPTS = [
  {
    title: "Email cảm ơn bạn bè", level: "A2", kind: "EMAIL", minWords: 60, maxWords: 120,
    prompt: [
      "Your friend helped you move to a new flat last weekend.",
      "",
      "Write an **email** to your friend. In your email:",
      "- thank your friend",
      "- describe your new flat",
      "- invite your friend to dinner",
    ].join("\n"),
    rubric: "The email must cover all three bullet points and use an informal tone.",
  },
  {
    title: "Mô tả nơi bạn sống", level: "B1", kind: "DESCRIPTION", minWords: 100, maxWords: 180,
    prompt: [
      "Describe the place where you live (your town or neighbourhood).",
      "",
      "Write about what it looks like, what people do there, and what you like or dislike about it.",
    ].join("\n"),
  },
  {
    title: "Học trực tuyến hay học trên lớp?", level: "B2", kind: "ESSAY", minWords: 200, maxWords: 300,
    prompt: [
      "Some people think online learning is more effective than learning in a classroom. Others disagree.",
      "",
      "Write an **essay** discussing both views and give your own opinion.",
    ].join("\n"),
    sampleAnswer: "Online learning has grown rapidly in recent years...",
  },
];

// ---------- main ----------

async function main() {
  if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
    console.error("Từ chối seed khi NODE_ENV=production. Dùng --force nếu chắc chắn.");
    process.exitCode = 1;
    return;
  }

  await connectDB();
  console.log("Đã kết nối MongoDB, bắt đầu seed...");

  // Users (upsert by email)
  for (const u of USERS) {
    const passwordHash = await bcrypt.hash(u.password, 10);
    await User.findOneAndUpdate(
      { email: u.email },
      {
        $set: {
          passwordHash,
          fullName: u.fullName,
          username: u.username,
          phone: u.phone,
          emailVerified: true,
          role: u.role,
          status: "ACTIVE",
        },
      },
      upsertOpts
    );
  }

  // Courses (upsert by title)
  const basic = await Course.findOneAndUpdate(
    { title: "Tiếng Anh giao tiếp cơ bản" },
    { $set: { description: "Luyện nghe qua video và truyện ngắn có phụ đề song ngữ.", level: "A2" } },
    upsertOpts
  );
  const skills = await Course.findOneAndUpdate(
    { title: "Đọc hiểu và Ngữ pháp" },
    { $set: { description: "Bài đọc theo dạng IELTS và chủ điểm ngữ pháp trọng tâm.", level: "B1" } },
    upsertOpts
  );

  // Lessons (upsert by courseId + title)
  const story = loadStoryCues();
  // section/skill/level: stories go to Giải trí (see src/lib/taxonomy.ts).
  // Listening practice (audio only) comes from seed-content.ts. Films are added
  // in Admin with a real video (the old samples had no video file).
  const lessons = [
    {
      courseId: basic._id, title: story.title, order: 3, lessonType: "STORY", cues: story.cues,
    },
    {
      courseId: skills._id, title: "Urban Rooftop Gardens", order: 1, lessonType: "READING",
      content: READING_PASSAGE,
    },
    {
      courseId: skills._id, title: "Thì hiện tại hoàn thành", order: 2, lessonType: "GRAMMAR",
      content: GRAMMAR_CONTENT,
    },
  ];
  const courseLevel = new Map([[String(basic._id), basic.level], [String(skills._id), skills.level]]);
  const lessonIds: Record<string, mongoose.Types.ObjectId> = {};
  for (const { courseId, title, ...rest } of lessons) {
    const doc = await Lesson.findOneAndUpdate(
      { courseId, title },
      {
        $set: {
          section: defaultSection(rest.lessonType),
          skill: defaultSkill(rest.lessonType),
          level: courseLevel.get(String(courseId)),
          ...rest,
        },
      },
      upsertOpts
    );
    lessonIds[rest.lessonType] = doc._id;
  }

  // Words (upsert by headword)
  await Word.bulkWrite(
    WORDS.map((w) => ({
      updateOne: {
        filter: { headword: w.headword },
        update: { $set: { ...w, source: "DICT", verified: true } },
        upsert: true,
      },
    }))
  );

  // Exams (upsert by title), questions embedded
  const withOrder = <T>(qs: T[]) => qs.map((q, i) => ({ order: i + 1, ...q }));
  await Exam.findOneAndUpdate(
    { title: "Quiz ngữ pháp cơ bản" },
    {
      $set: {
        lessonId: lessonIds.GRAMMAR, type: "QUIZ", skill: "GRAMMAR", durationMin: 10,
        questions: withOrder(GRAMMAR_QUESTIONS),
      },
    },
    upsertOpts
  );
  const readingExam = await Exam.findOneAndUpdate(
    { title: "IELTS Reading: Urban Rooftop Gardens" },
    {
      $set: {
        lessonId: lessonIds.READING, type: "IELTS", skill: "READING", level: "B1", durationMin: 20,
        questions: withOrder(READING_QUESTIONS),
      },
    },
    upsertOpts
  );
  // Practice content for the five skills (VOA Learning English).
  const { listeningExams } = await seedContent();
  await separateFilmsFromListening(listeningExams.B1);

  // Writing prompts (upsert by title)
  const writingIds: Record<string, mongoose.Types.ObjectId> = {};
  for (const { title, ...rest } of WRITING_PROMPTS) {
    const doc = await WritingPrompt.findOneAndUpdate({ title }, { $set: rest }, upsertOpts);
    writingIds[rest.level] = doc._id;
  }

  // Speaking topics (upsert by title)
  const speakingIds: Record<string, mongoose.Types.ObjectId> = {};
  for (const { title, ...rest } of SPEAKING_TOPICS) {
    const doc = await SpeakingTopic.findOneAndUpdate({ title }, { $set: rest }, upsertOpts);
    speakingIds[title] = doc._id;
  }

  // Full 4-skill test (upsert by title)
  await ExamBundle.findOneAndUpdate(
    { title: "IELTS trọn bộ mẫu (B1)" },
    {
      $set: {
        type: "IELTS", level: "B1",
        listeningExamId: listeningExams.B1, readingExamId: readingExam._id,
        writingPromptId: writingIds.B1, writingMin: 30,
        speakingTopicId: speakingIds["Thành phố quê hương"], speakingMin: 5,
      },
    },
    upsertOpts
  );

  // Report
  const all = [User, Session, Course, Lesson, Word, Deck, Card, Exam, Attempt, Result, DailyStat, RateLimit, SpeakingTopic, WritingPrompt, ExamBundle] as unknown as mongoose.Model<never>[];
  console.log("\nSố document mỗi collection:");
  for (const m of all) {
    console.log(`  ${m.collection.collectionName.padEnd(12)} ${await m.countDocuments()}`);
  }
}

main()
  .catch((err) => {
    console.error("Seed thất bại:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
