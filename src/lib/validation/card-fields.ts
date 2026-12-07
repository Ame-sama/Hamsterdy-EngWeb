// Card fields typed or edited by the learner. Client-safe (no mongoose), so
// forms can validate with the same schema the API uses.
import { z } from "zod";

export const optionalField = (max: number, label: string) =>
  z.string().trim().max(max, { error: `${label} tối đa ${max} ký tự.` }).optional();

/** Stored on the learner's card only, never in the shared dictionary. */
export const customFieldsSchema = z.object({
  meaningVi: z.string().trim().min(1, { error: "Vui lòng nhập nghĩa tiếng Việt." }).max(200, { error: "Nghĩa tối đa 200 ký tự." }),
  pos: optionalField(30, "Loại từ"),
  ipa: optionalField(80, "Phiên âm"),
  definitionEn: optionalField(300, "Định nghĩa"),
  example: optionalField(300, "Ví dụ"),
});
