import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const WORD_SOURCES = ["DICT", "API", "AI"] as const;

const exampleSchema = new Schema({ en: { type: String, required: true }, vi: { type: String, required: true } }, { _id: false });

const senseSchema = new Schema(
  {
    pos: { type: String, required: true },
    meaningVi: { type: String, required: true },
    definitionEn: { type: String, required: true },
    examples: { type: [exampleSchema], default: [] },
  },
  { _id: false }
);

const wordSchema = new Schema(
  {
    headword: { type: String, required: true, unique: true, lowercase: true, trim: true },
    lemma: { type: String, required: true, lowercase: true, trim: true },
    // Inflected/other forms that resolve to this entry (e.g. "showers" -> "shower").
    forms: { type: [String], default: undefined },
    // Full entry (AI or curated); the flat fields below mirror senses[0] for older code.
    senses: { type: [senseSchema], default: undefined },
    schemaVersion: { type: Number },
    ipa: { type: String },
    pos: { type: String },
    meaningVi: { type: String },
    definitionEn: { type: String },
    example: { type: String },
    audioUrl: { type: String },
    source: { type: String, enum: WORD_SOURCES, required: true },
    // AI-generated entries stay unverified until reviewed by an admin.
    // In update/upsert context `this` is null, so default to unverified.
    verified: {
      type: Boolean,
      default: function (this: { source?: string } | null) {
        return !!this?.source && this.source !== "AI";
      },
    },
    // Number of "wrong meaning" reports from learners.
    reportedCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

wordSchema.index({ forms: 1 });

export type IWord = InferSchemaType<typeof wordSchema>;

export const Word: Model<IWord> =
  (models.Word as Model<IWord>) || model<IWord>("Word", wordSchema);
