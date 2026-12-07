import { z } from "zod";
import { MSG, password } from "@/lib/validation/auth";

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export const FOCUS_SKILLS = {
  LISTENING: "Nghe",
  SPEAKING: "Nói",
  READING: "Đọc",
  WRITING: "Viết",
  VOCABULARY: "Từ vựng",
  GRAMMAR: "Ngữ pháp",
} as const;

export const PROFILE_MSG = {
  updated: "Cập nhật thành công",
  wrongPassword: "Mật khẩu hiện tại không đúng.",
  samePassword: "Mật khẩu mới phải khác mật khẩu hiện tại.",
} as const;

export const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const VIDEO_TYPES = ["video/mp4", "video/webm"] as const;
// Lesson media: MP4/WEBM video, MP3 audio.
export const AUDIO_TYPES = ["audio/mpeg"] as const;
export const MEDIA_MAX_BYTES = 500 * 1024 * 1024;

export const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, { error: "Vui lòng nhập họ tên." })
    .max(100, { error: "Họ tên tối đa 100 ký tự." }),
  // Empty string clears the field.
  level: z.union([z.enum(LEVELS), z.literal("")]),
  focusSkill: z.union([
    z.enum(Object.keys(FOCUS_SKILLS) as [keyof typeof FOCUS_SKILLS, ...(keyof typeof FOCUS_SKILLS)[]]),
    z.literal(""),
  ]),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, { error: "Vui lòng nhập mật khẩu hiện tại." }).max(200),
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    error: MSG.passwordMismatch,
    path: ["confirmPassword"],
  });

export const uploadSignSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("avatar"),
    contentType: z.enum(AVATAR_TYPES, { error: "Ảnh đại diện phải là PNG, JPG hoặc WEBP." }),
    size: z.number().int().positive().max(AVATAR_MAX_BYTES, { error: "Ảnh đại diện tối đa 2MB." }),
  }),
  z.object({
    kind: z.literal("video"),
    contentType: z.enum(VIDEO_TYPES, { error: "Video phải là MP4 hoặc WEBM." }),
    size: z.number().int().positive().max(MEDIA_MAX_BYTES, { error: "File tối đa 500MB." }),
  }),
  z.object({
    kind: z.literal("audio"),
    contentType: z.enum(AUDIO_TYPES, { error: "Audio phải là MP3." }),
    size: z.number().int().positive().max(MEDIA_MAX_BYTES, { error: "File tối đa 500MB." }),
  }),
]);

export const avatarKeySchema = z.object({
  key: z.string().min(1).max(300),
});
