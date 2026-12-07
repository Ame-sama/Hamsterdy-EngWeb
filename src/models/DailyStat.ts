import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Per-activity counters used by daily goals (minutes from the heartbeat, lessons opened).
const perActivity = () =>
  new Schema(
    {
      LISTENING: { type: Number, default: 0, min: 0 },
      SPEAKING: { type: Number, default: 0, min: 0 },
      READING: { type: Number, default: 0, min: 0 },
      WRITING: { type: Number, default: 0, min: 0 },
      GRAMMAR: { type: Number, default: 0, min: 0 },
      ENTERTAINMENT: { type: Number, default: 0, min: 0 },
      EXAM: { type: Number, default: 0, min: 0 },
    },
    { _id: false }
  );

const dailyStatSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    // Calendar date in Asia/Ho_Chi_Minh, formatted YYYY-MM-DD.
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    watchMin: { type: Number, default: 0, min: 0 },
    readMin: { type: Number, default: 0, min: 0 },
    reviewCount: { type: Number, default: 0, min: 0 },
    examCount: { type: Number, default: 0, min: 0 },
    speakingCount: { type: Number, default: 0, min: 0 },
    writingCount: { type: Number, default: 0, min: 0 },
    loginCount: { type: Number, default: 0, min: 0 },
    minutes: { type: perActivity(), default: () => ({}) },
    items: { type: perActivity(), default: () => ({}) },
  },
  { timestamps: true }
);

dailyStatSchema.index({ userId: 1, date: 1 }, { unique: true });

export type IDailyStat = InferSchemaType<typeof dailyStatSchema>;

export const DailyStat: Model<IDailyStat> =
  (models.DailyStat as Model<IDailyStat>) ||
  model<IDailyStat>("DailyStat", dailyStatSchema);
