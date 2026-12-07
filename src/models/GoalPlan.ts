import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { GOAL_KINDS, GOAL_UNITS } from "@/lib/goals";

export const goalItemSchema = new Schema(
  {
    kind: { type: String, enum: GOAL_KINDS, required: true },
    unit: { type: String, enum: GOAL_UNITS, required: true },
    target: { type: Number, required: true, min: 1, max: 600 },
  },
  { _id: false }
);

const daysSchema = new Schema(
  {
    mon: { type: [goalItemSchema], default: [] },
    tue: { type: [goalItemSchema], default: [] },
    wed: { type: [goalItemSchema], default: [] },
    thu: { type: [goalItemSchema], default: [] },
    fri: { type: [goalItemSchema], default: [] },
    sat: { type: [goalItemSchema], default: [] },
    sun: { type: [goalItemSchema], default: [] },
  },
  { _id: false }
);

// Weekly goal template in effect from a Monday (VN calendar) until a newer one.
// Older plans are kept so past weeks keep the goals they had.
const goalPlanSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    effectiveFrom: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    days: { type: daysSchema, required: true },
  },
  { timestamps: true }
);

goalPlanSchema.index({ userId: 1, effectiveFrom: 1 }, { unique: true });

export type IGoalPlan = InferSchemaType<typeof goalPlanSchema>;

export const GoalPlan: Model<IGoalPlan> =
  (models.GoalPlan as Model<IGoalPlan>) || model<IGoalPlan>("GoalPlan", goalPlanSchema);
