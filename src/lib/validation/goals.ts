import { z } from "zod";
import { ACTIVITY_KINDS, allowedUnits, GOAL_KINDS, GOAL_UNITS, MAX_GOAL_ITEMS, MAX_GOAL_TARGET, weekdayKey } from "@/lib/goals";

export const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Ngày không hợp lệ." }).refine((d) => !Number.isNaN(Date.parse(`${d}T00:00:00Z`)), {
  error: "Ngày không hợp lệ.",
});

export const goalItemSchema = z
  .object({
    kind: z.enum(GOAL_KINDS, { error: "Loại mục tiêu không hợp lệ." }),
    unit: z.enum(GOAL_UNITS, { error: "Đơn vị không hợp lệ." }),
    target: z
      .number({ error: "Mục tiêu phải là số." })
      .int({ error: "Mục tiêu phải là số nguyên." })
      .min(1, { error: `Mục tiêu từ 1 đến ${MAX_GOAL_TARGET}.` })
      .max(MAX_GOAL_TARGET, { error: `Mục tiêu từ 1 đến ${MAX_GOAL_TARGET}.` }),
  })
  .refine((i) => allowedUnits(i.kind).includes(i.unit), { error: "Mục tiêu này chỉ tính theo số lượng.", path: ["unit"] });

export const goalItemsSchema = z
  .array(goalItemSchema)
  .max(MAX_GOAL_ITEMS, { error: `Tối đa ${MAX_GOAL_ITEMS} mục tiêu mỗi ngày.` })
  .refine((items) => new Set(items.map((i) => `${i.kind}:${i.unit}`)).size === items.length, {
    error: "Mỗi loại mục tiêu chỉ được thêm một lần cho mỗi đơn vị.",
  });

export const weekDaysSchema = z.object({
  mon: goalItemsSchema,
  tue: goalItemsSchema,
  wed: goalItemsSchema,
  thu: goalItemsSchema,
  fri: goalItemsSchema,
  sat: goalItemsSchema,
  sun: goalItemsSchema,
});

export const planInputSchema = z.object({
  effectiveFrom: ymd.refine((d) => weekdayKey(d) === "mon", { error: "Lịch mẫu phải bắt đầu từ thứ Hai." }),
  days: weekDaysSchema,
  clearOverridesFrom: z.boolean().optional(),
});
export type PlanInput = z.infer<typeof planInputSchema>;

export const dayInputSchema = z.object({ items: goalItemsSchema, off: z.boolean().optional() });

export const pingSchema = z.object({
  kind: z.enum(ACTIVITY_KINDS, { error: "Hoạt động không hợp lệ." }),
  lessonId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
});
