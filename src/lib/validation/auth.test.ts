import { describe, expect, it } from "vitest";
import { loginSchema, normalizePhone, registerSchema, resetPasswordSchema } from "@/lib/validation/auth";
import { passwordChangeSchema } from "@/lib/validation/profile";

const base = {
  fullName: "Nguyễn Văn A",
  username: "Van_A01",
  email: " A@Example.com ",
  phone: "0912 345 678",
  password: "abcdef",
  confirmPassword: "abcdef",
};

describe("registerSchema", () => {
  it("accepts a 6-character password with no uppercase/digit and normalises fields", () => {
    const r = registerSchema.safeParse(base);
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({ username: "van_a01", email: "a@example.com", phone: "0912345678" });
  });

  it("rejects a 5-character password", () => {
    const r = registerSchema.safeParse({ ...base, password: "abcde", confirmPassword: "abcde" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["password"]);
  });

  it("requires username, phone and matching confirmation", () => {
    expect(registerSchema.safeParse({ ...base, username: "ab" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, username: "có dấu" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, phone: "12345" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, confirmPassword: "abcdeg" }).success).toBe(false);
  });
});

describe("normalizePhone", () => {
  it("normalises Vietnamese mobile numbers to 0xxxxxxxxx", () => {
    expect(normalizePhone("+84 912 345 678")).toBe("0912345678");
    expect(normalizePhone("84912345678")).toBe("0912345678");
    expect(normalizePhone("0912.345.678")).toBe("0912345678");
  });
  it("rejects invalid numbers", () => {
    expect(normalizePhone("0212345678")).toBeNull();
    expect(normalizePhone("091234567")).toBeNull();
    expect(normalizePhone("abc")).toBeNull();
  });
});

describe("password rules are shared", () => {
  it("reset and change accept 6 chars and reject 5", () => {
    const reset = { email: "a@b.co", code: "123456", password: "aaaaaa", confirmPassword: "aaaaaa" };
    expect(resetPasswordSchema.safeParse(reset).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ ...reset, password: "aaaaa", confirmPassword: "aaaaa" }).success).toBe(false);
    const change = { currentPassword: "x", newPassword: "aaaaaa", confirmPassword: "aaaaaa" };
    expect(passwordChangeSchema.safeParse(change).success).toBe(true);
    expect(passwordChangeSchema.safeParse({ ...change, newPassword: "aaaaa", confirmPassword: "aaaaa" }).success).toBe(false);
  });
  it("login lowercases the identifier", () => {
    expect(loginSchema.parse({ identifier: " HocVien ", password: "x" }).identifier).toBe("hocvien");
  });
});
