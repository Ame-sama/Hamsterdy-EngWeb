import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const ROLES = ["STUDENT", "ADMIN"] as const;
export const USER_STATUSES = ["ACTIVE", "LOCKED"] as const;

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Optional for accounts created before usernames/phones existed.
    username: { type: String, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    // false until the sign-up OTP is confirmed; absent (older accounts) counts as verified.
    emailVerified: { type: Boolean },
    passwordHash: { type: String, required: true },
    fullName: { type: String, required: true, trim: true },
    avatarUrl: { type: String },
    role: { type: String, enum: ROLES, default: "STUDENT", required: true },
    status: { type: String, enum: USER_STATUSES, default: "ACTIVE", required: true },
    level: { type: String },
    focusSkill: { type: String },
    streakCount: { type: Number, default: 0, min: 0 },
    // Calendar date in Asia/Ho_Chi_Minh, formatted YYYY-MM-DD.
    lastActiveDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
  },
  { timestamps: true }
);

// Partial unique indexes: only documents that actually have the field take part.
userSchema.index({ username: 1 }, { unique: true, partialFilterExpression: { username: { $type: "string" } } });
userSchema.index({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: "string" } } });

export type IUser = InferSchemaType<typeof userSchema>;

export const User: Model<IUser> =
  (models.User as Model<IUser>) || model<IUser>("User", userSchema);
