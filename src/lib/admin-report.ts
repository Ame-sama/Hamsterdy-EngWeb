// Excel report for admins: learners, average score per skill, course completion.
// Callers must have checked the ADMIN role.
import ExcelJS from "exceljs";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { currentStreak, vnDate } from "@/lib/streak";
import { Course, Exam, EXAM_SKILLS, Lesson, Result, User } from "@/models";

const SKILL_VI: Record<(typeof EXAM_SKILLS)[number], string> = {
  LISTENING: "Nghe",
  READING: "Đọc",
  GRAMMAR: "Ngữ pháp",
};

const round1 = (n: number) => Math.round(n * 10) / 10;

function styleHeader(sheet: ExcelJS.Worksheet) {
  const row = sheet.getRow(1);
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F2937" } };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

export async function buildAdminReport(): Promise<ArrayBuffer> {
  await connectDB();
  const today = vnDate();

  const [students, byUserSkill, bySkill, courses, lessons, examLinks] = await Promise.all([
    User.find({ role: "STUDENT" })
      .select("fullName email status level streakCount lastActiveDate createdAt")
      .sort({ createdAt: 1 })
      .lean(),
    Result.aggregate<{ _id: { userId: Types.ObjectId; skill: string }; avg: number; count: number }>([
      { $match: { kind: "EXAM" } },
      { $lookup: { from: "exams", localField: "refId", foreignField: "_id", as: "exam", pipeline: [{ $project: { skill: 1 } }] } },
      { $unwind: "$exam" },
      { $group: { _id: { userId: "$userId", skill: "$exam.skill" }, avg: { $avg: "$score" }, count: { $sum: 1 } } },
    ]),
    Result.aggregate<{ _id: string; avg: number; avgBand: number | null; count: number; learners: Types.ObjectId[] }>([
      { $match: { kind: "EXAM" } },
      { $lookup: { from: "exams", localField: "refId", foreignField: "_id", as: "exam", pipeline: [{ $project: { skill: 1 } }] } },
      { $unwind: "$exam" },
      {
        $group: {
          _id: "$exam.skill",
          avg: { $avg: "$score" },
          avgBand: { $avg: "$bandScore" },
          count: { $sum: 1 },
          learners: { $addToSet: "$userId" },
        },
      },
    ]),
    Course.find().select("title level").sort({ createdAt: 1 }).lean(),
    Lesson.find().select("courseId").lean(),
    Exam.find({ lessonId: { $exists: true, $ne: null } }).select("lessonId").lean(),
  ]);

  // A lesson counts as completed once the learner has a graded exam linked to it.
  const lessonCourse = new Map(lessons.map((l) => [String(l._id), String(l.courseId)]));
  const examLesson = new Map(examLinks.map((e) => [String(e._id), String(e.lessonId)]));
  const completions = examLinks.length
    ? await Result.aggregate<{ _id: { userId: Types.ObjectId; refId: Types.ObjectId } }>([
        { $match: { kind: "EXAM", refId: { $in: examLinks.map((e) => e._id) } } },
        { $group: { _id: { userId: "$userId", refId: "$refId" } } },
      ])
    : [];

  // Lessons that can be completed (have at least one exam), per course.
  const completableByCourse = new Map<string, Set<string>>();
  for (const lessonId of examLesson.values()) {
    const courseId = lessonCourse.get(lessonId);
    if (!courseId) continue;
    const set = completableByCourse.get(courseId) ?? new Set<string>();
    set.add(lessonId);
    completableByCourse.set(courseId, set);
  }
  // courseId -> userId -> completed lesson ids
  const doneByCourse = new Map<string, Map<string, Set<string>>>();
  for (const c of completions) {
    const lessonId = examLesson.get(String(c._id.refId));
    const courseId = lessonId ? lessonCourse.get(lessonId) : undefined;
    if (!lessonId || !courseId) continue;
    const users = doneByCourse.get(courseId) ?? new Map<string, Set<string>>();
    const set = users.get(String(c._id.userId)) ?? new Set<string>();
    set.add(lessonId);
    users.set(String(c._id.userId), set);
    doneByCourse.set(courseId, users);
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = "EngWeb Admin";
  wb.created = new Date();

  // Sheet 1: learners with their average score per skill.
  const skillAvg = new Map<string, Map<string, { avg: number; count: number }>>();
  for (const r of byUserSkill) {
    const m = skillAvg.get(String(r._id.userId)) ?? new Map();
    m.set(r._id.skill, { avg: r.avg, count: r.count });
    skillAvg.set(String(r._id.userId), m);
  }
  const learners = wb.addWorksheet("Học viên");
  learners.columns = [
    { header: "STT", key: "i", width: 6 },
    { header: "Họ tên", key: "fullName", width: 28 },
    { header: "Email", key: "email", width: 32 },
    { header: "Trạng thái", key: "status", width: 12 },
    { header: "Trình độ", key: "level", width: 10 },
    { header: "Chuỗi ngày", key: "streak", width: 11 },
    { header: "Ngày tham gia", key: "createdAt", width: 14 },
    { header: "Số bài thi", key: "exams", width: 11 },
    ...EXAM_SKILLS.map((s) => ({ header: `ĐTB ${SKILL_VI[s]} (%)`, key: s, width: 15 })),
  ];
  students.forEach((u, i) => {
    const m = skillAvg.get(String(u._id));
    const row: Record<string, unknown> = {
      i: i + 1,
      fullName: u.fullName,
      email: u.email,
      status: u.status === "ACTIVE" ? "Hoạt động" : "Đã khóa",
      level: u.level ?? "",
      streak: currentStreak(u.lastActiveDate, u.streakCount ?? 0, today),
      createdAt: u.createdAt,
      exams: m ? [...m.values()].reduce((s, v) => s + v.count, 0) : 0,
    };
    for (const s of EXAM_SKILLS) row[s] = m?.get(s) ? round1(m.get(s)!.avg) : "";
    learners.addRow(row);
  });
  learners.getColumn("createdAt").numFmt = "dd/mm/yyyy";
  styleHeader(learners);

  // Sheet 2: average score per skill across all learners.
  const skills = wb.addWorksheet("Điểm theo kỹ năng");
  skills.columns = [
    { header: "Kỹ năng", key: "skill", width: 14 },
    { header: "Số bài thi", key: "count", width: 12 },
    { header: "Số học viên", key: "learners", width: 13 },
    { header: "Điểm TB (%)", key: "avg", width: 13 },
    { header: "Band/điểm ước tính TB", key: "band", width: 22 },
  ];
  const skillRow = new Map(bySkill.map((s) => [s._id, s]));
  for (const s of EXAM_SKILLS) {
    const r = skillRow.get(s);
    skills.addRow({
      skill: SKILL_VI[s],
      count: r?.count ?? 0,
      learners: r?.learners.length ?? 0,
      avg: r ? round1(r.avg) : "",
      band: r?.avgBand != null ? round1(r.avgBand) : "",
    });
  }
  styleHeader(skills);

  // Sheet 3: course completion rate.
  const completion = wb.addWorksheet("Hoàn thành khóa học");
  completion.columns = [
    { header: "Khóa học", key: "title", width: 32 },
    { header: "Trình độ", key: "level", width: 10 },
    { header: "Số bài học", key: "lessons", width: 11 },
    { header: "Bài có bài kiểm tra", key: "completable", width: 19 },
    { header: "Học viên đã bắt đầu", key: "started", width: 19 },
    { header: "Học viên hoàn thành", key: "finished", width: 19 },
    { header: "Tỷ lệ hoàn thành (%)", key: "rate", width: 20 },
    { header: "Tiến độ TB (%)", key: "progress", width: 15 },
  ];
  const lessonCount = new Map<string, number>();
  for (const courseId of lessonCourse.values()) lessonCount.set(courseId, (lessonCount.get(courseId) ?? 0) + 1);
  for (const c of courses) {
    const id = String(c._id);
    const completable = completableByCourse.get(id)?.size ?? 0;
    const users = [...(doneByCourse.get(id)?.values() ?? [])];
    const finished = users.filter((s) => s.size >= completable).length;
    const progress = users.length && completable ? users.reduce((s, set) => s + set.size / completable, 0) / users.length : 0;
    completion.addRow({
      title: c.title,
      level: c.level,
      lessons: lessonCount.get(id) ?? 0,
      completable,
      started: users.length,
      finished: completable ? finished : 0,
      rate: users.length && completable ? round1((finished / users.length) * 100) : "",
      progress: users.length && completable ? round1(progress * 100) : "",
    });
  }
  styleHeader(completion);
  completion.addRow([]);
  completion.addRow([
    "Ghi chú: một bài học được tính là hoàn thành khi học viên đã nộp bài kiểm tra gắn với bài học đó. Tỷ lệ hoàn thành = số học viên hoàn thành mọi bài có bài kiểm tra / số học viên đã bắt đầu.",
  ]).font = { italic: true, color: { argb: "FF6B7280" } };

  return wb.xlsx.writeBuffer();
}
