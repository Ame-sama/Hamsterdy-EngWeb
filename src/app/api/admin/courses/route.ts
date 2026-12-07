import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { createCourse, listCoursesAdmin } from "@/lib/admin-courses";
import { forbiddenOrigin, isSameOrigin, jsonError, zodFieldErrors } from "@/lib/http";
import { courseSchema } from "@/lib/validation/admin";

export async function GET() {
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;
  return NextResponse.json({ courses: await listCoursesAdmin() });
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;

  const parsed = courseSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return jsonError(400, Object.values(fieldErrors)[0], fieldErrors);
  }
  return NextResponse.json({ id: await createCourse(parsed.data) }, { status: 201 });
}
