import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { LoginForm } from "@/components/auth/LoginForm";
import { safeNext } from "@/lib/http";

export const metadata: Metadata = { title: "Đăng nhập" };

async function LoginFormWithNext({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { next, reset } = await searchParams;
  return (
    <LoginForm
      next={safeNext(typeof next === "string" ? next : null)}
      notice={reset === "1" ? "Đã đặt lại mật khẩu. Vui lòng đăng nhập bằng mật khẩu mới." : undefined}
    />
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthCard title="Chào mừng trở lại" subtitle="Đăng nhập để tiếp tục hành trình học tiếng Anh của bạn." mode="login">
      <Suspense fallback={<div className="h-56 animate-pulse rounded-xl bg-slate-100" />}>
        <LoginFormWithNext searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
