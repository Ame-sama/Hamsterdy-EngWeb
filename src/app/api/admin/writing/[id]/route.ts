import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { deleteWritingPrompt, updateWritingPrompt } from "@/lib/admin-content";
import { AdminInputError } from "@/lib/admin-courses";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { writingPromptInputSchema } from "@/lib/validation/admin";

export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/writing/[id]">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const parsed = writingPromptInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  try {
    await updateWritingPrompt((await ctx.params).id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AdminInputError) return jsonError(err.status, err.message);
    throw err;
  }
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/admin/writing/[id]">) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;
  try {
    await deleteWritingPrompt((await ctx.params).id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AdminInputError) return jsonError(err.status, err.message);
    throw err;
  }
}
