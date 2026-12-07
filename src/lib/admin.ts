// Admin authorization helpers. The admin layout redirects non-admins, but
// every admin page and API route checks again (defense in depth).
import { redirect } from "next/navigation";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { jsonError } from "@/lib/http";

/** For server components: redirect anyone who isn't an active ADMIN. */
export async function requireAdminPage(next = "/admin"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}

/** For route handlers: the admin user, or a 401/403 response to return. */
export async function requireAdminApi(): Promise<{ user: CurrentUser } | { response: Response }> {
  const user = await getCurrentUser();
  if (!user) return { response: jsonError(401, "Bạn chưa đăng nhập.") };
  if (user.role !== "ADMIN") return { response: jsonError(403, "Bạn không có quyền thực hiện thao tác này.") };
  return { user };
}
