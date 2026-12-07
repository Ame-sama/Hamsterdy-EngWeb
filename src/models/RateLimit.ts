import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const rateLimitSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    count: { type: Number, default: 0, min: 0 },
    // TTL: the window document is removed once expiresAt has passed.
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: true }
);

export type IRateLimit = InferSchemaType<typeof rateLimitSchema>;

export const RateLimit: Model<IRateLimit> =
  (models.RateLimit as Model<IRateLimit>) ||
  model<IRateLimit>("RateLimit", rateLimitSchema);
