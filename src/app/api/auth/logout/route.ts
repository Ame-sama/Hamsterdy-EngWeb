import { NextResponse } from "next/server";
import { endSession } from "@/lib/auth";
import { forbiddenOrigin, isSameOrigin } from "@/lib/http";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  await endSession();
  return NextResponse.json({ ok: true });
}
