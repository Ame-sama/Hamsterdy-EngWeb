import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { createWritingPrompt } from "@/lib/admin-content";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { writingPromptInputSchema } from "@/lib/validation/admin";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const parsed = writingPromptInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  return NextResponse.json({ id: await createWritingPrompt(parsed.data) }, { status: 201 });
}
