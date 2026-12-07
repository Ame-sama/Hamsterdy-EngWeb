import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const BUNDLE_PART_SKILLS = ["LISTENING", "READING", "WRITING", "SPEAKING"] as const;
export const BUNDLE_PART_STATUSES = ["NOT_STARTED", "IN_PROGRESS", "DONE", "EXPIRED"] as const;

// One part of a full-test attempt. Learners may pause between parts; each part
// has its own server-side deadline once started.
const partSchema = new Schema(
  {
    skill: { type: String, enum: BUNDLE_PART_SKILLS, required: true },
    status: { type: String, enum: BUNDLE_PART_STATUSES, default: "NOT_STARTED" },
    // Listening/Reading: the exam Attempt; its deadline is the part deadline.
    attemptId: { type: Schema.Types.ObjectId, ref: "Attempt" },
    startedAt: { type: Date },
    deadline: { type: Date },
    // Writing: autosaved draft so a reload doesn't lose text.
    draft: { type: String, maxlength: 20000 },
    resultId: { type: Schema.Types.ObjectId, ref: "Result" },
  },
  { _id: false }
);

const bundleAttemptSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    bundleId: { type: Schema.Types.ObjectId, ref: "ExamBundle", required: true },
    status: { type: String, enum: ["IN_PROGRESS", "SUBMITTED"], default: "IN_PROGRESS" },
    parts: { type: [partSchema], required: true },
    // Set once every part is DONE/EXPIRED (see src/lib/bundle-scoring.ts).
    summary: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

bundleAttemptSchema.index({ userId: 1, createdAt: -1 });
// At most one in-progress full test per user and bundle.
bundleAttemptSchema.index(
  { userId: 1, bundleId: 1 },
  { unique: true, partialFilterExpression: { status: "IN_PROGRESS" }, name: "one_in_progress_per_bundle" }
);

export type IBundleAttempt = InferSchemaType<typeof bundleAttemptSchema>;

export const BundleAttempt: Model<IBundleAttempt> =
  (models.BundleAttempt as Model<IBundleAttempt>) || model<IBundleAttempt>("BundleAttempt", bundleAttemptSchema);
