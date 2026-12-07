import { notFound, permanentRedirect } from "next/navigation";
import { courseRedirectTarget } from "@/lib/courses";

// Resolve before streaming starts so the redirect is a real 308 (and bad ids a 404).
export const instant = false;

/** Old course pages now live under Giải trí / Kỹ năng. */
export default async function OldCoursePage({ params }: PageProps<"/courses/[id]">) {
  const target = await courseRedirectTarget((await params).id);
  if (!target) notFound();
  permanentRedirect(target);
}
