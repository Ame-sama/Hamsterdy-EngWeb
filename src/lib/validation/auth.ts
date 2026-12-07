import { z } from "zod";

export const MSG = {
  emailTaken: "Email này đã được sử dụng. Vui lòng dùng Email khác.",
  usernameTaken: "Tên đăng nhập này đã được sử dụng.",
  phoneTaken: "Số điện thoại này đã được sử dụng.",
  passwordMismatch: "Mật khẩu xác nhận không trùng khớp.",
  passwordShort: "Mật khẩu phải có ít nhất 6 ký tự.",
  invalidCredentials: "Tài khoản hoặc mật khẩu không đúng.",
  locked: "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.",
  needsVerification: "Vui lòng xác minh email trước khi đăng nhập.",
  invalidCode: "Mã xác minh không đúng hoặc đã hết hạn.",
  codeSent: "Nếu email tồn tại trong hệ thống, mã xác minh đã được gửi.",
  mailFailed: "Không gửi được email. Vui lòng thử lại sau ít phút.",
  tooManyRequests: "Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.",
  serverError: "Đã có lỗi xảy ra. Vui lòng thử lại.",
} as const;

export const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Email không hợp lệ." }));

// Only the length is checked (no uppercase/digit rules); bcrypt uses the first 72 bytes.
export const password = z
  .string()
  .min(6, { error: MSG.passwordShort })
  .max(72, { error: "Mật khẩu tối đa 72 ký tự." });

export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

export const username = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.string().regex(USERNAME_RE, { error: "Tên đăng nhập 3–20 ký tự, chỉ gồm chữ thường, số và dấu _." }));

/** Vietnamese mobile number → "0xxxxxxxxx" (10 digits), or null when invalid. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[\s.\-()]/g, "");
  const local = digits.startsWith("+84") ? `0${digits.slice(3)}` : digits.startsWith("84") && digits.length === 11 ? `0${digits.slice(2)}` : digits;
  return /^0[35789]\d{8}$/.test(local) ? local : null;
}

export const phone = z
  .string()
  .transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Số điện thoại không hợp lệ (vd. 0912345678 hoặc +84912345678)." });
      return z.NEVER;
    }
    return n;
  });

export const otpCode = z.string().trim().regex(/^\d{6}$/, { error: "Mã xác minh gồm 6 chữ số." });

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, { error: "Vui lòng nhập họ tên." })
      .max(100, { error: "Họ tên tối đa 100 ký tự." }),
    username,
    email,
    phone,
    password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    error: MSG.passwordMismatch,
    path: ["confirmPassword"],
  });

/** Sign in with an email or a username. */
export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, { error: "Vui lòng nhập email hoặc tên đăng nhập." })
    .max(200),
  password: z.string().min(1, { error: "Vui lòng nhập mật khẩu." }).max(200),
});

export const verifyEmailSchema = z.object({ email, code: otpCode });
export const emailOnlySchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ email, code: otpCode, password, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, {
    error: MSG.passwordMismatch,
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
