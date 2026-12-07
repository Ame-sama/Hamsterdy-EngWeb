"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Avatar } from "@/components/layout/Avatar";
import { Notice } from "@/components/profile/Notice";
import { sendJson } from "@/components/profile/request";
import { AVATAR_MAX_BYTES, AVATAR_TYPES } from "@/lib/validation/profile";

export function AvatarUploader({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [current, setCurrent] = useState(avatarUrl);
  const [status, setStatus] = useState<"idle" | "uploading">("idle");
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setNotice(null);

    if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) {
      setNotice({ kind: "error", text: "Ảnh đại diện phải là PNG, JPG hoặc WEBP." });
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      setNotice({ kind: "error", text: "Ảnh đại diện tối đa 2MB." });
      return;
    }

    setStatus("uploading");
    try {
      // 1. Ask our API for a presigned URL.
      const sign = await sendJson<{ uploadUrl: string; key: string; headers: Record<string, string> }>(
        "/api/uploads/sign",
        "POST",
        { kind: "avatar", contentType: file.type, size: file.size }
      );
      if (!sign.ok) {
        setNotice({ kind: "error", text: sign.error });
        return;
      }

      // 2. Upload straight to storage.
      const put = await fetch(sign.data.uploadUrl, {
        method: "PUT",
        headers: sign.data.headers,
        body: file,
      }).catch(() => null);
      if (!put?.ok) {
        setNotice({ kind: "error", text: "Tải ảnh lên thất bại. Vui lòng thử lại." });
        return;
      }

      // 3. Save the key on the profile.
      const save = await sendJson<{ message: string; avatarUrl: string }>("/api/profile/avatar", "POST", {
        key: sign.data.key,
      });
      if (!save.ok) {
        setNotice({ kind: "error", text: save.error });
        return;
      }
      setCurrent(save.data.avatarUrl);
      setNotice({ kind: "success", text: save.data.message });
      router.refresh();
    } finally {
      setStatus("idle");
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">Ảnh đại diện</h2>
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}
      <div className="flex items-center gap-4">
        <Avatar name={name} url={current} size={72} />
        <div>
          <input
            ref={inputRef}
            type="file"
            accept={AVATAR_TYPES.join(",")}
            onChange={onFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={status === "uploading"}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            {status === "uploading" ? "Đang tải lên..." : "Chọn ảnh mới"}
          </button>
          <p className="mt-1 text-xs text-gray-500">PNG, JPG hoặc WEBP, tối đa 2MB.</p>
        </div>
      </div>
    </section>
  );
}
