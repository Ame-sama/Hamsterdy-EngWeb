// Shape and rules for the score conversion tables (shared by the admin editor
// and the server that loads them).
import { z } from "zod";

const row = z.tuple([z.number().int(), z.number()]);

function tableSchema(opts: { rawTotal: number; min: number; max: number; step: number; label: string }) {
  return z
    .array(row)
    .min(1)
    .max(200)
    .superRefine((rows, ctx) => {
      const mins = new Set<number>();
      for (const [min, score] of rows) {
        if (min < 0 || min > opts.rawTotal) {
          ctx.addIssue({ code: "custom", message: `${opts.label}: số câu đúng phải từ 0 đến ${opts.rawTotal}.` });
          return;
        }
        if (mins.has(min)) {
          ctx.addIssue({ code: "custom", message: `${opts.label}: số câu đúng ${min} bị trùng.` });
          return;
        }
        mins.add(min);
        if (score < opts.min || score > opts.max || Math.round(score / opts.step) * opts.step !== score) {
          ctx.addIssue({
            code: "custom",
            message: `${opts.label}: điểm phải từ ${opts.min} đến ${opts.max}, bước ${opts.step}.`,
          });
          return;
        }
      }
      if (!mins.has(0)) ctx.addIssue({ code: "custom", message: `${opts.label}: cần có dòng cho 0 câu đúng.` });
      // More correct answers must never lower the score.
      const sorted = [...rows].sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i][1] < sorted[i - 1][1]) {
          ctx.addIssue({ code: "custom", message: `${opts.label}: điểm phải không giảm khi số câu đúng tăng.` });
          return;
        }
      }
    });
}

export const scoringConfigSchema = z.object({
  _note: z.string().max(1000).optional(),
  ielts: z.object({
    rawTotal: z.literal(40),
    listening: tableSchema({ rawTotal: 40, min: 0, max: 9, step: 0.5, label: "IELTS Listening" }),
    reading: tableSchema({ rawTotal: 40, min: 0, max: 9, step: 0.5, label: "IELTS Reading" }),
  }),
  toeic: z.object({
    rawTotal: z.literal(100),
    listening: tableSchema({ rawTotal: 100, min: 5, max: 495, step: 5, label: "TOEIC Listening" }),
    reading: tableSchema({ rawTotal: 100, min: 5, max: 495, step: 5, label: "TOEIC Reading" }),
  }),
});

export type ScoringConfig = z.infer<typeof scoringConfigSchema>;
