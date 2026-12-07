import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { goalItemSchema } from "@/models/GoalPlan";

// Goals edited for one specific day; wins over the weekly plan.
const goalOverrideSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    items: { type: [goalItemSchema], default: [] },
    // Rest day: no goals.
    off: { type: Boolean },
  },
  { timestamps: true }
);

goalOverrideSchema.index({ userId: 1, date: 1 }, { unique: true });

export type IGoalOverride = InferSchemaType<typeof goalOverrideSchema>;

export const GoalOverride: Model<IGoalOverride> =
  (models.GoalOverride as Model<IGoalOverride>) || model<IGoalOverride>("GoalOverride", goalOverrideSchema);
