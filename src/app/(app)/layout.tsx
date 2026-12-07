import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/layout/AppHeader";
import { ToastProvider } from "@/components/ui/Toast";
import { UserMenu } from "@/components/layout/UserMenu";
import { getCurrentUser } from "@/lib/auth";

// Reads the session at request time, so it streams in behind Suspense.
async function CurrentUserMenu() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <UserMenu fullName={user.fullName} email={user.email} avatarUrl={user.avatarUrl} />;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="student-shell flex min-h-full flex-1 flex-col bg-slate-50 transition-colors duration-200">
      <AppHeader
        userMenu={
          <Suspense fallback={<span className="block h-9 w-9 animate-pulse rounded-full bg-gray-200" />}>
            <CurrentUserMenu />
          </Suspense>
        }
      />
      <ToastProvider>
        <div className="flex flex-1 flex-col">{children}</div>
      </ToastProvider>
    </div>
  );
}
