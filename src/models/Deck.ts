import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const deckSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    cardCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

deckSchema.index({ userId: 1, name: 1 }, { unique: true });

export type IDeck = InferSchemaType<typeof deckSchema>;

export const Deck: Model<IDeck> =
  (models.Deck as Model<IDeck>) || model<IDeck>("Deck", deckSchema);
