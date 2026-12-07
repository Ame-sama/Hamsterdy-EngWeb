import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Key/value application settings editable by admins (e.g. key "scoring").
const settingSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    value: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

export type ISetting = InferSchemaType<typeof settingSchema>;

export const Setting: Model<ISetting> =
  (models.Setting as Model<ISetting>) || model<ISetting>("Setting", settingSchema);
