import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/AuthCard";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = { title: "Đăng ký" };

export default function RegisterPage() {
  return (
    <AuthCard title="Tạo tài khoản mới" subtitle="Miễn phí, chỉ mất chưa đến một phút." mode="register">
      <RegisterForm />
    </AuthCard>
  );
}
