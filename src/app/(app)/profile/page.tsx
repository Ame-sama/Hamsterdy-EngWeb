import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ProfileTabs } from "@/components/profile/ProfileTabs";
import { getCurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models";

export const metadata: Metadata = { title: "Hồ sơ" };

async function ProfileLoader() {
  const current = await getCurrentUser();
  if (!current) redirect("/login?next=/profile");

  await connectDB();
  const user = await User.findById(current.id)
    .select("fullName email avatarUrl level focusSkill createdAt")
    .lean();
  if (!user) redirect("/login?next=/profile");

  const joinedAt = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(user.createdAt);

  return (
    <ProfileTabs
      profile={{
        fullName: user.fullName,
        email: user.email,
        avatarUrl: user.avatarUrl,
        level: user.level ?? "",
        focusSkill: user.focusSkill ?? "",
        joinedAt,
      }}
    />
  );
}

export default function ProfilePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
      <h1 className="mb-6 text-2xl font-semibold text-gray-900">Hồ sơ cá nhân</h1>
      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-10 w-48 animate-pulse rounded bg-gray-200" />
            <div className="h-40 animate-pulse rounded-2xl bg-gray-200" />
          </div>
        }
      >
        <ProfileLoader />
      </Suspense>
    </main>
  );
}
