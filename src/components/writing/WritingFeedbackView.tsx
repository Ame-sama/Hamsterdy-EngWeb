"use client";

import { useState } from "react";
import { SaveToDeck } from "@/components/dictionary/SaveToDeck";
import { CRITERIA, type WritingFeedback } from "@/lib/writing-shared";

const SINGLE_WORD = /^[A-Za-z]+(?:['’-][A-Za-z]+)*$/;

function bandColor(b: number) {
  if (b >= 7) return "text-green-600";
  if (b >= 5) return "text-amber-600";
  return "text-red-600";
}

export function WritingFeedbackView({ feedback, remaining }: { feedback: WritingFeedback; remaining?: number | null }) {
  const [saving, setSaving] = useState<string | null>(null);

  return (
    <section className="space-y-5 rounded-2xl bg-white p-5 ring-1 ring-gray-200 sm:p-6" aria-live="polite">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500">Điểm ước tính (band)</p>
          <p className={`text-4xl font-bold ${bandColor(feedback.overall)}`}>
            {feedback.overall}
            <span className="text-base font-medium text-gray-400"> / 9</span>
          </p>
        </div>
        <p className="text-sm text-gray-500">{feedback.wordCount} từ</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {CRITERIA.map((c) => (
          <div key={c.key} className="rounded-xl bg-gray-50 p-3">
            <dt className="text-xs text-gray-500">{c.label}</dt>
            <dd className={`text-xl font-semibold ${bandColor(feedback[c.key])}`}>{feedback[c.key]}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h3 className="mb-2 font-semibold text-gray-900">Nhận xét</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
          {feedback.comments.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ul>
      </div>

      {feedback.corrections.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold text-gray-900">Sửa lỗi</h3>
          <ul className="space-y-2">
            {feedback.corrections.map((c, i) => (
              <li key={i} className="rounded-lg bg-gray-50 p-3 text-sm">
                <p className="text-red-700 line-through decoration-red-300">{c.original}</p>
                <p className="font-medium text-green-700">{c.corrected}</p>
                <p className="mt-1 text-gray-600">{c.explanation}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {feedback.vocabularyUpgrades.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold text-gray-900">Nâng cấp từ vựng</h3>
          <ul className="space-y-2">
            {feedback.vocabularyUpgrades.map((v, i) => {
              const canSave = SINGLE_WORD.test(v.suggestion);
              const key = `${i}-${v.suggestion}`;
              return (
                <li key={key} className="rounded-lg bg-gray-50 p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p>
                      <span className="text-gray-500">{v.original}</span> →{" "}
                      <strong className="text-gray-900">{v.suggestion}</strong>{" "}
                      <span className="text-gray-600">({v.meaningVi})</span>
                    </p>
                    {canSave && saving !== key && (
                      <button
                        type="button"
                        onClick={() => setSaving(key)}
                        className="text-xs font-medium text-blue-600 hover:underline"
                      >
                        + Lưu vào deck
                      </button>
                    )}
                  </div>
                  {saving === key && (
                    <div className="mt-2">
                      <SaveToDeck headword={v.suggestion} sentence={`${v.original} → ${v.suggestion}`} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {remaining != null && <p className="text-xs text-gray-500">Bạn còn {remaining} lượt chấm bài viết hôm nay.</p>}
      <p className="text-xs text-gray-400">Điểm do AI ước tính để tham khảo, không phải điểm thi chính thức.</p>
    </section>
  );
}
