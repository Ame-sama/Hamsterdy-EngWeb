import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const sessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    // Set when the refresh token is rotated; the document is kept until TTL so
    // a second use of the same token can be detected as reuse.
    rotated: { type: Boolean, default: false },
    // TTL: MongoDB removes the document once expiresAt has passed.
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: true }
);

export type ISession = InferSchemaType<typeof sessionSchema>;

export const Session: Model<ISession> =
  (models.Session as Model<ISession>) || model<ISession>("Session", sessionSchema);
