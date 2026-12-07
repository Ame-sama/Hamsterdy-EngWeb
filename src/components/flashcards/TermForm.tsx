"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { customFieldsSchema } from "@/lib/validation/card-fields";

const input =
  "block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 sm:text-sm";

type Fields = { meaningVi: string; pos: string; ipa: string; definitionEn: string; example: string };
const EMPTY: Fields = { meaningVi: "", pos: "", ipa: "", definitionEn: "", example: "" };

const FIELD_DEFS: { key: keyof Fields; label: string; max: number; placeholder?: string }[] = [
  { key: "meaningVi", label: "Nghĩa tiếng Việt *", max: 200 },
  { key: "pos", label: "Loại từ", max: 30, placeholder: "noun, verb, phrasal verb…" },
  { key: "ipa", label: "Phiên âm", max: 80, placeholder: "/ˈʃaʊ.ɚ/" },
  { key: "definitionEn", label: "Định nghĩa tiếng Anh", max: 300 },
  { key: "example", label: "Ví dụ", max: 300 },
];

/** Type a word or phrase, get AI/dictionary suggestions, edit them, save as a card. */
export function TermForm({ deckId }: { deckId: string }) {
  const router = useRouter();
  const toast = useToast();
  const termRef = useRef<HTMLInputElement>(null);
  const [raw, setRaw] = useState("");
  const [term, setTerm] = useState<string | null>(null);
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [phase, setPhase] = useState<"idle" | "looking" | "edit" | "saving">("idle");
  const [notice, setNotice] = useState<{ tone: "info" | "warn" | "error"; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function reset() {
    setRaw("");
    setTerm(null);
    setFields(EMPTY);
    setPhase("idle");
    setErrors({});
    requestAnimationFrame(() => termRef.current?.focus());
  }

  async function lookup() {
    if (!raw.trim() || phase === "looking") return;
    setPhase("looking");
    setNotice(null);
    setErrors({});
    try {
      const res = await fetch(`/api/decks/${deckId}/terms/preview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ term: raw }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Không tra được từ này.");
      if (data.inDeck) {
        setPhase("idle");
        setNotice({ tone: "error", text: `“${data.term}” đã có trong deck.` });
        return;
      }
      setTerm(data.term);
      const f = data.fields ?? {};
      setFields({ meaningVi: f.meaningVi ?? "", pos: f.pos ?? "", ipa: f.ipa ?? "", definitionEn: f.definitionEn ?? "", example: f.example ?? "" });
      if (data.aiError) setNotice({ tone: "warn", text: "AI đang bận, bạn có thể tự nhập nghĩa và các trường khác." });
      else if (data.notWord) setNotice({ tone: "warn", text: "Không tìm thấy từ này trong tiếng Anh. Bạn vẫn có thể tự nhập nghĩa." });
      else setNotice({ tone: "info", text: data.verified ? "Đã điền từ từ điển. Bạn có thể sửa trước khi lưu." : "AI đã gợi ý nội dung. Hãy kiểm tra và sửa nếu cần." });
      setPhase("edit");
    } catch (err) {
      setPhase("idle");
      setNotice({ tone: "error", text: (err as Error).message });
    }
  }

  async function save() {
    if (!term || phase === "saving") return;
    const parsed = customFieldsSchema.safeParse(fields);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const i of parsed.error.issues) errs[String(i.path[0])] ??= i.message;
      setErrors(errs);
      return;
    }
    setPhase("saving");
    try {
      const res = await fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ headword: term, deckId, custom: parsed.data }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Không lưu được thẻ.");
      toast.show(`Đã thêm “${term}”`);
      setNotice(null);
      reset();
      router.refresh();
    } catch (err) {
      setPhase("edit");
      setNotice({ tone: "error", text: (err as Error).message });
    }
  }

  const tone = { info: "bg-blue-50 text-blue-800 ring-blue-200", warn: "bg-amber-50 text-amber-800 ring-amber-200", error: "bg-red-50 text-red-700 ring-red-200" };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="term-input" className="mb-1 block text-sm font-medium text-gray-700">
          Từ hoặc cụm từ tiếng Anh
        </label>
        <div className="flex gap-2">
          <input
            id="term-input"
            ref={termRef}
            value={raw}
            onChange={(e) => {
              setRaw(e.target.value);
              if (phase === "edit") {
                setPhase("idle");
                setTerm(null);
              }
            }}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), void lookup())}
            maxLength={80}
            autoComplete="off"
            placeholder="vd. shower, give up, look forward to"
            className={input}
          />
          <button
            type="button"
            onClick={() => void lookup()}
            disabled={!raw.trim() || phase === "looking"}
            className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {phase === "looking" ? "Đang tra..." : "Tra"}
          </button>
        </div>
      </div>

      {notice && <p className={`rounded-lg px-3 py-2 text-sm ring-1 ${tone[notice.tone]}`}>{notice.text}</p>}

      {phase === "looking" && (
        <div className="space-y-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-9 animate-pulse rounded-lg bg-gray-100" />
          ))}
        </div>
      )}

      {(phase === "edit" || phase === "saving") && term && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
          className="space-y-3 rounded-xl bg-gray-50 p-3 sm:p-4"
        >
          <p className="text-sm text-gray-600">
            Thẻ: <strong className="text-gray-900">{term}</strong>
          </p>
          {FIELD_DEFS.map((f) => (
            <div key={f.key}>
              <label htmlFor={`term-${f.key}`} className="mb-1 block text-sm font-medium text-gray-700">
                {f.label}
              </label>
              <input
                id={`term-${f.key}`}
                value={fields[f.key]}
                onChange={(e) => setFields((v) => ({ ...v, [f.key]: e.target.value }))}
                maxLength={f.max}
                placeholder={f.placeholder}
                className={`${input} ${f.key === "ipa" ? "font-mono" : ""}`}
                aria-invalid={!!errors[f.key]}
              />
              {errors[f.key] && <p className="mt-1 text-sm text-red-600">{errors[f.key]}</p>}
            </div>
          ))}
          <p className="text-xs text-gray-500">Nội dung bạn sửa chỉ lưu trên thẻ của bạn, không thay đổi từ điển chung.</p>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={phase === "saving"} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
              {phase === "saving" ? "Đang lưu..." : "Lưu thẻ"}
            </button>
            <button type="button" onClick={reset} className="rounded-lg px-4 py-2 text-sm text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50">
              Hủy
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
