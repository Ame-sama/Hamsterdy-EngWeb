import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Strings the AI said are not English words; remembered for 7 days so the
// same click doesn't call the AI again. Removed by the TTL index.
const nonWordSchema = new Schema({
  text: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
});

nonWordSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type INonWord = InferSchemaType<typeof nonWordSchema>;

export const NonWord: Model<INonWord> =
  (models.NonWord as Model<INonWord>) || model<INonWord>("NonWord", nonWordSchema);
