"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

const MAX_BYTES = 500 * 1024 * 1024;
// Browsers don't always set file.type; derive it from the extension.
const BY_EXT: Record<string, { contentType: string; kind: "video" | "audio" }> = {
  mp4: { contentType: "video/mp4", kind: "video" },
  webm: { contentType: "video/webm", kind: "video" },
  mp3: { contentType: "audio/mpeg", kind: "audio" },
};

type Media = { kind: "FILE" | "YOUTUBE"; url: string; key?: string } | null;

type Upload =
  | { status: "idle" }
  | { status: "signing" }
  | { status: "uploading"; loaded: number; total: number }
  | { status: "saving" };

function formatMB(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

async function jsonOrThrow(res: Response) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Thao tác thất bại.");
  return data;
}

export function MediaManager({ lessonId, media }: { lessonId: string; media: Media }) {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<"file" | "youtube">(media?.kind === "YOUTUBE" ? "youtube" : "file");
  const [upload, setUpload] = useState<Upload>({ status: "idle" });
  const [error, setError] = useState("");
  const [youtube, setYoutube] = useState(media?.kind === "YOUTUBE" ? media.url : "");
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const saveMedia = (body: unknown) =>
    fetch(`/api/admin/lessons/${lessonId}/media`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(jsonOrThrow);

  /** PUT the file straight to storage with progress; resolves false if cancelled. */
  function putToStorage(url: string, headers: Record<string, string>, file: File) {
    return new Promise<boolean>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhrRef.current = xhr;
      xhr.open("PUT", url);
      Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
      xhr.upload.onprogress = (e) => setUpload({ status: "uploading", loaded: e.loaded, total: e.total || file.size });
      xhr.onload = () =>
        xhr.status >= 200 && xhr.status < 300 ? resolve(true) : reject(new Error(`Tải lên thất bại (HTTP ${xhr.status}).`));
      xhr.onerror = () => reject(new Error("Tải lên thất bại. Kiểm tra kết nối hoặc cấu hình CORS của kho lưu trữ."));
      xhr.onabort = () => resolve(false);
      xhr.send(file);
    }).finally(() => {
      xhrRef.current = null;
    });
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");

    const type = BY_EXT[file.name.split(".").pop()?.toLowerCase() ?? ""];
    if (!type) return setError("Chỉ hỗ trợ file MP4, MP3 hoặc WEBM.");
    if (file.size > MAX_BYTES) return setError(`File ${formatMB(file.size)} vượt quá giới hạn 500MB.`);

    try {
      setUpload({ status: "signing" });
      const signed = await fetch("/api/uploads/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: type.kind, contentType: type.contentType, size: file.size }),
      }).then(jsonOrThrow);

      setUpload({ status: "uploading", loaded: 0, total: file.size });
      const completed = await putToStorage(signed.uploadUrl, signed.headers, file);
      if (!completed) {
        toast.show("Đã hủy tải lên", "error");
        return;
      }

      setUpload({ status: "saving" });
      await saveMedia({ kind: "FILE", key: signed.key });
      toast.show("Đã lưu media");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUpload({ status: "idle" });
    }
  }

  async function saveYoutube() {
    setError("");
    setBusy(true);
    try {
      await saveMedia({ kind: "YOUTUBE", url: youtube });
      toast.show("Đã lưu link YouTube");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await fetch(`/api/admin/lessons/${lessonId}/media`, { method: "DELETE" }).then(jsonOrThrow);
      toast.show("Đã xóa media");
      setYoutube("");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      setConfirmRemove(false);
    }
  }

  const uploading = upload.status !== "idle";
  const percent = upload.status === "uploading" && upload.total ? Math.round((upload.loaded / upload.total) * 100) : 0;

  return (
    <section className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-gray-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-gray-900">Video / audio</h2>
        <div role="tablist" className="flex overflow-hidden rounded-lg ring-1 ring-gray-300">
          {(["file", "youtube"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              disabled={uploading}
              onClick={() => setTab(t)}
              className={`px-3 py-1 text-xs font-medium ${tab === t ? "bg-gray-900 text-white" : "bg-white text-gray-700 hover:bg-gray-50"}`}
            >
              {t === "file" ? "Tải file lên" : "Link YouTube"}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg bg-gray-50 px-3 py-2 text-sm">
        {media ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 truncate text-gray-700">
              Hiện tại: <strong>{media.kind === "YOUTUBE" ? "YouTube" : "File"}</strong> ·{" "}
              <span className="font-mono text-xs">{media.kind === "YOUTUBE" ? media.url : media.key ?? media.url}</span>
            </span>
            <button
              type="button"
              onClick={() => setConfirmRemove(true)}
              disabled={busy || uploading}
              className="text-sm font-medium text-red-600 hover:underline disabled:opacity-50"
            >
              Xóa media
            </button>
          </div>
        ) : (
          <span className="text-gray-500">Bài học chưa có media.</span>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {/* Keys keep React from reusing the file input as the YouTube text input when switching tabs. */}
      {tab === "file" ? (
        <div key="file">
          <input ref={inputRef} type="file" accept=".mp4,.mp3,.webm,video/mp4,video/webm,audio/mpeg" onChange={onFile} className="hidden" />
          {!uploading ? (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Chọn file (MP4, MP3, WEBM · tối đa 500MB)
            </button>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm text-gray-700">
                <span>
                  {upload.status === "signing" && "Đang chuẩn bị..."}
                  {upload.status === "uploading" && `Đang tải lên ${percent}% (${formatMB(upload.loaded)} / ${formatMB(upload.total)})`}
                  {upload.status === "saving" && "Đang lưu vào bài học..."}
                </span>
                {upload.status === "uploading" && (
                  <button
                    type="button"
                    onClick={() => xhrRef.current?.abort()}
                    className="rounded-lg px-3 py-1 text-sm font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50"
                  >
                    Hủy
                  </button>
                )}
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                className="h-2 overflow-hidden rounded-full bg-gray-200"
              >
                <div className="h-full rounded-full bg-blue-600 transition-[width]" style={{ width: `${percent}%` }} />
              </div>
            </div>
          )}
          <p className="mt-2 text-xs text-gray-500">File được tải thẳng từ trình duyệt lên kho lưu trữ; thay media sẽ xóa file cũ.</p>
        </div>
      ) : (
        <div key="youtube" className="flex flex-col gap-2 sm:flex-row">
          <input
            value={youtube}
            onChange={(e) => setYoutube(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            aria-label="Link YouTube"
            className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 sm:text-sm"
          />
          <button
            type="button"
            onClick={saveYoutube}
            disabled={busy || !youtube.trim()}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Lưu link
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmRemove}
        title="Xóa media?"
        message={media?.kind === "FILE" ? "File trên kho lưu trữ cũng sẽ bị xóa." : "Bài học sẽ không còn video."}
        confirmLabel="Xóa"
        danger
        busy={busy}
        onConfirm={remove}
        onCancel={() => setConfirmRemove(false)}
      />
    </section>
  );
}
