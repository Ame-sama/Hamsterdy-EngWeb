"use client";

import { useState } from "react";
import { Avatar } from "@/components/layout/Avatar";
import { AvatarUploader } from "@/components/profile/AvatarUploader";
import { PasswordForm } from "@/components/profile/PasswordForm";
import { ProfileForm } from "@/components/profile/ProfileForm";

export type ProfileData = {
  fullName: string;
  email: string;
  avatarUrl?: string | null;
  level: string;
  focusSkill: string;
  joinedAt: string; // preformatted on the server
};

const TABS = [
  { id: "info", label: "Thông tin" },
  { id: "update", label: "Cập nhật" },
] as const;

export function ProfileTabs({ profile }: { profile: ProfileData }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("info");

  return (
    <div>
      <div role="tablist" aria-label="Hồ sơ" className="flex gap-1 border-b border-gray-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              tab === t.id
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "info" ? (
        <section id="panel-info" role="tabpanel" aria-labelledby="tab-info" className="mt-6">
          <div className="rounded-2xl bg-white p-6 ring-1 ring-gray-200">
            <div className="flex items-center gap-4">
              <Avatar name={profile.fullName} url={profile.avatarUrl} size={64} />
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold text-gray-900">{profile.fullName}</p>
                <p className="truncate text-sm text-gray-500">{profile.email}</p>
              </div>
            </div>
            <dl className="mt-6 grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs uppercase tracking-wide text-gray-500">Họ tên</dt>
                <dd className="mt-1 text-sm text-gray-900">{profile.fullName}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs uppercase tracking-wide text-gray-500">Email</dt>
                <dd className="mt-1 truncate text-sm text-gray-900">{profile.email}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-gray-500">Ngày tham gia</dt>
                <dd className="mt-1 text-sm text-gray-900">{profile.joinedAt}</dd>
              </div>
            </dl>
          </div>
        </section>
      ) : (
        <section id="panel-update" role="tabpanel" aria-labelledby="tab-update" className="mt-6 space-y-6">
          <div className="rounded-2xl bg-white p-6 ring-1 ring-gray-200">
            <AvatarUploader name={profile.fullName} avatarUrl={profile.avatarUrl} />
          </div>
          <div className="rounded-2xl bg-white p-6 ring-1 ring-gray-200">
            <ProfileForm
              initial={{ fullName: profile.fullName, level: profile.level, focusSkill: profile.focusSkill }}
            />
          </div>
          <div className="rounded-2xl bg-white p-6 ring-1 ring-gray-200">
            <PasswordForm />
          </div>
        </section>
      )}
    </div>
  );
}
