import { requireAdminApi } from "@/lib/admin";
import { buildAdminReport } from "@/lib/admin-report";
import { jsonError } from "@/lib/http";
import { vnDate } from "@/lib/streak";
import { MSG } from "@/lib/validation/auth";

// GET /api/admin/report: Excel workbook (no request input to validate).
export async function GET() {
  const auth = await requireAdminApi();
  if ("response" in auth) return auth.response;
  try {
    const buffer = await buildAdminReport();
    return new Response(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="engweb-bao-cao-${vnDate()}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("admin report failed", err);
    return jsonError(500, MSG.serverError);
  }
}
