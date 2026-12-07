import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { createBundle } from "@/lib/admin-content";
import { AdminInputError } from "@/lib/admin-courses";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { bundleInputSchema } from "@/lib/validation/admin";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const parsed = bundleInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  try {
    return NextResponse.json({ id: await createBundle(parsed.data) }, { status: 201 });
  } catch (err) {
    if (err instanceof AdminInputError) {
      return jsonError(err.status, err.message, (err as AdminInputError & { fieldErrors?: Record<string, string> }).fieldErrors);
    }
    throw err;
  }
}
