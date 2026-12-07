import { z } from "zod";
import { LESSON_SKILLS, LESSON_TYPES, SECTIONS } from "@/lib/taxonomy";
import { LEVELS } from "@/lib/validation/profile";

export { LESSON_TYPES };

export const courseSchema = z.object({
  title: z.string().trim().min(1, { error: "Vui lòng nhập tên khóa học." }).max(150, { error: "Tên tối đa 150 ký tự." }),
  description: z.string().trim().max(2000, { error: "Mô tả tối đa 2000 ký tự." }),
  level: z.enum(LEVELS, { error: "Vui lòng chọn trình độ." }),
});

export const lessonSchema = z.object({
  title: z.string().trim().min(1, { error: "Vui lòng nhập tên bài học." }).max(150, { error: "Tên tối đa 150 ký tự." }),
  lessonType: z.enum(LESSON_TYPES, { error: "Vui lòng chọn loại bài học." }),
  order: z
    .number({ error: "Thứ tự phải là số." })
    .int({ error: "Thứ tự phải là số nguyên." })
    .min(0, { error: "Thứ tự từ 0 đến 9999." })
    .max(9999, { error: "Thứ tự từ 0 đến 9999." }),
  content: z.string().max(50_000, { error: "Nội dung tối đa 50.000 ký tự." }),
  section: z.enum(SECTIONS, { error: "Vui lòng chọn mục." }),
  skill: z.enum(LESSON_SKILLS, { error: "Vui lòng chọn kỹ năng." }),
  level: z.enum(LEVELS, { error: "Vui lòng chọn cấp độ." }),
});

export const examMetaSchema = z.object({
  title: z.string().trim().min(1, { error: "Vui lòng nhập tên đề thi." }).max(200, { error: "Tên tối đa 200 ký tự." }),
  type: z.enum(["IELTS", "TOEIC", "QUIZ"], { error: "Vui lòng chọn dạng đề." }),
  skill: z.enum(["LISTENING", "READING", "GRAMMAR"], { error: "Vui lòng chọn kỹ năng." }),
  durationMin: z
    .number({ error: "Thời gian phải là số." })
    .int({ error: "Thời gian phải là số nguyên." })
    .min(1, { error: "Thời gian từ 1 đến 300 phút." })
    .max(300, { error: "Thời gian từ 1 đến 300 phút." }),
  // Empty = shown at every level on the Skills pages.
  level: z.union([z.enum(LEVELS), z.literal("")], { error: "Cấp độ không hợp lệ." }).optional(),
  // Listening exams: the video lesson whose questions these are ("" = none).
  // Omitted = leave the current link unchanged.
  lessonId: z.union([z.string().regex(/^[a-f\d]{24}$/i), z.literal("")], { error: "Bài nghe không hợp lệ." }).optional(),
});
export type ExamMeta = z.infer<typeof examMetaSchema>;

export type CourseInput = z.infer<typeof courseSchema>;
export type LessonInput = z.infer<typeof lessonSchema>;

export const userActionSchema = z.discriminatedUnion(
  "action",
  [
    z.object({ action: z.literal("lock") }),
    z.object({ action: z.literal("unlock") }),
    z.object({ action: z.literal("setRole"), role: z.enum(["STUDENT", "ADMIN"], { error: "Vai trò không hợp lệ." }) }),
  ],
  { error: "Thao tác không hợp lệ." }
);
export type UserAction = z.infer<typeof userActionSchema>;

export const userListQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});

export const wordReviewSchema = z
  .object({
    meaningVi: z
      .string()
      .trim()
      .min(1, { error: "Vui lòng nhập nghĩa tiếng Việt." })
      .max(500, { error: "Nghĩa tối đa 500 ký tự." })
      .optional(),
    verified: z.literal(true).optional(),
    ipa: z.string().trim().max(80, { error: "Phiên âm tối đa 80 ký tự." }).optional(),
    senses: z
      .array(
        z.object({
          pos: z.string().trim().min(1, { error: "Vui lòng nhập loại từ." }).max(30),
          meaningVi: z.string().trim().min(1, { error: "Vui lòng nhập nghĩa tiếng Việt." }).max(200),
          definitionEn: z.string().trim().min(1, { error: "Vui lòng nhập định nghĩa tiếng Anh." }).max(300),
          examples: z
            .array(
              z.object({
                en: z.string().trim().min(1, { error: "Vui lòng nhập câu ví dụ." }).max(300),
                vi: z.string().trim().min(1, { error: "Vui lòng nhập nghĩa của ví dụ." }).max(300),
              })
            )
            .length(2, { error: "Mỗi nghĩa cần đúng 2 ví dụ." }),
        })
      )
      .min(1, { error: "Cần ít nhất 1 nghĩa." })
      .max(4, { error: "Tối đa 4 nghĩa." })
      .optional(),
  })
  .refine((v) => v.meaningVi !== undefined || v.verified || v.senses !== undefined || v.ipa !== undefined, {
    error: "Không có thay đổi nào.",
  });
export type WordReview = z.infer<typeof wordReviewSchema>;

const objectId = (msg: string) => z.string({ error: msg }).regex(/^[a-f\d]{24}$/i, { error: msg });

export const writingPromptInputSchema = z
  .object({
    title: z.string().trim().min(1, { error: "Vui lòng nhập tên đề." }).max(200, { error: "Tên tối đa 200 ký tự." }),
    level: z.enum(LEVELS, { error: "Vui lòng chọn cấp độ." }),
    kind: z.enum(["EMAIL", "ESSAY", "DESCRIPTION"], { error: "Vui lòng chọn dạng bài." }),
    prompt: z.string().trim().min(1, { error: "Vui lòng nhập đề bài." }).max(10_000, { error: "Đề bài tối đa 10.000 ký tự." }),
    minWords: z
      .number({ error: "Số từ phải là số." })
      .int({ error: "Số từ phải là số nguyên." })
      .min(10, { error: "Tối thiểu từ 10 đến 2000 từ." })
      .max(2000, { error: "Tối thiểu từ 10 đến 2000 từ." }),
    maxWords: z
      .number({ error: "Số từ phải là số." })
      .int({ error: "Số từ phải là số nguyên." })
      .min(10, { error: "Tối đa từ 10 đến 3000 từ." })
      .max(3000, { error: "Tối đa từ 10 đến 3000 từ." }),
    sampleAnswer: z.string().trim().max(10_000, { error: "Bài mẫu tối đa 10.000 ký tự." }),
    rubric: z.string().trim().max(2000, { error: "Ghi chú chấm tối đa 2000 ký tự." }),
  })
  .refine((v) => v.maxWords >= v.minWords, { error: "Số từ tối đa phải ≥ tối thiểu.", path: ["maxWords"] });
export type WritingPromptInput = z.infer<typeof writingPromptInputSchema>;

export const bundleInputSchema = z.object({
  title: z.string().trim().min(1, { error: "Vui lòng nhập tên bộ đề." }).max(200, { error: "Tên tối đa 200 ký tự." }),
  type: z.enum(["IELTS", "QUIZ"], { error: "Vui lòng chọn dạng đề." }),
  level: z.union([z.enum(LEVELS), z.literal("")], { error: "Cấp độ không hợp lệ." }),
  listeningExamId: objectId("Vui lòng chọn đề Nghe."),
  readingExamId: objectId("Vui lòng chọn đề Đọc."),
  writingPromptId: objectId("Vui lòng chọn đề Viết."),
  writingMin: z
    .number({ error: "Thời gian phải là số." })
    .int({ error: "Thời gian phải là số nguyên." })
    .min(5, { error: "Phần Viết từ 5 đến 120 phút." })
    .max(120, { error: "Phần Viết từ 5 đến 120 phút." }),
  speakingTopicId: objectId("Vui lòng chọn chủ đề Nói."),
  speakingMin: z
    .number({ error: "Thời gian phải là số." })
    .int({ error: "Thời gian phải là số nguyên." })
    .min(2, { error: "Phần Nói từ 2 đến 30 phút." })
    .max(30, { error: "Phần Nói từ 2 đến 30 phút." }),
});
export type BundleInput = z.infer<typeof bundleInputSchema>;
