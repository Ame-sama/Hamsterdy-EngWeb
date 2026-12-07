import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const OTP_PURPOSES = ["VERIFY_EMAIL", "RESET_PASSWORD"] as const;

// One active code per user and purpose; a new code replaces the old one.
// Only an HMAC of the code is stored. The TTL index removes expired codes.
const otpCodeSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    purpose: { type: String, enum: OTP_PURPOSES, required: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0, min: 0 },
    lastSentAt: { type: Date, required: true },
  },
  { timestamps: true }
);

otpCodeSchema.index({ userId: 1, purpose: 1 }, { unique: true });
otpCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type IOtpCode = InferSchemaType<typeof otpCodeSchema>;

export const OtpCode: Model<IOtpCode> =
  (models.OtpCode as Model<IOtpCode>) || model<IOtpCode>("OtpCode", otpCodeSchema);
