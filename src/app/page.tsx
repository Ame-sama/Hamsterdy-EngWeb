import { redirect } from "next/navigation";
import { LandingPage } from "@/components/landing/LandingPage";
import { getCurrentUser } from "@/lib/auth";

// The session is read before streaming so the redirect is a real one.
export const instant = false;

/** Home: signed-in learners go to the dashboard; visitors see the landing page. */
export default async function Home() {
  if (await getCurrentUser()) redirect("/dashboard");
  return <LandingPage />;
}
