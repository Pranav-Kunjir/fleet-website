import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/navbar/Navbar";
import DashboardNav from "@/components/dashboard/DashboardNav";
import AdminAccessDenied from "@/components/dashboard/AdminAccessDenied";
import { getAdminGate } from "@/app/lib/admin";
import { signOut } from "@/app/login/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// This segment is an authorization gate, so it must block on the server instead
// of streaming a shell first: a member must never see dashboard chrome while we
// are still deciding whether they are allowed in.
export const instant = false;

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const gate = await getAdminGate();

  // Not signed in: send them to log in, then straight back here.
  if (gate.status === "anonymous") {
    redirect("/login?next=/dashboard");
  }

  // Signed in, but their user_id is not in public.admins. Render the explanation
  // and never mount `children`, so no dashboard data is reachable.
  if (gate.status === "denied") {
    return <AdminAccessDenied email={gate.user.email} />;
  }

  const { admin } = gate;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border px-4 py-4 sm:px-6">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <Link href="/" aria-label="Fleet Pune home" className="inline-flex">
              <BrandLogo />
            </Link>
            <Badge className="h-5 rounded-sm px-2 text-[10px] font-extrabold uppercase tracking-[0.1em]">
              Admin
            </Badge>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <span className="hidden text-xs text-muted-foreground sm:block">
              {admin.email ?? admin.id}
            </span>
            <form action={signOut}>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="h-8 px-3 text-xs font-semibold"
              >
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:flex-row lg:gap-10">
        <aside className="lg:w-[190px] lg:shrink-0">
          <DashboardNav />
        </aside>
        <main className="min-w-0 flex-1 pb-16">{children}</main>
      </div>
    </div>
  );
}
