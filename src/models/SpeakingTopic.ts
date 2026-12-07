import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const speakingTopicSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    // Task shown to the learner and sent to the AI grader.
    prompt: { type: String, required: true },
    level: { type: String, required: true },
  },
  { timestamps: true }
);

export type ISpeakingTopic = InferSchemaType<typeof speakingTopicSchema>;

export const SpeakingTopic: Model<ISpeakingTopic> =
  (models.SpeakingTopic as Model<ISpeakingTopic>) ||
  model<ISpeakingTopic>("SpeakingTopic", speakingTopicSchema);
