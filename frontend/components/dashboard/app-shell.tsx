"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  FileBarChart,
  GalleryVerticalEnd,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  LineChart,
  LogOut,
  ScanSearch,
  Settings,
  ShieldCheck,
  UserCircle2,
  Users,
  Waypoints,
  Workflow,
} from "lucide-react";
import type { ReactNode } from "react";
import { useTransition } from "react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AppShellProps = {
  title: string;
  description: string;
  children: ReactNode;
};

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/users", label: "Users", icon: Users },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/op-yield", label: "OP Yield", icon: LineChart },
  { href: "/aqf-monitor", label: "AQF Monitor", icon: Activity },
  { href: "/query-lot-detail", label: "Query Lot Detail", icon: Waypoints },
  { href: "/step-history", label: "Step History", icon: History },
  { href: "/lot-future-activities", label: "Future Activities", icon: Workflow },
  { href: "/lot-images", label: "Lot Images", icon: ImageIcon },
  { href: "/psid-viewer", label: "PSID Viewer", icon: ScanSearch },
  { href: "/opst-report", label: "OPST Report", icon: FileBarChart },
  { href: "/midas-tableau", label: "MIDAS Tableau", icon: GalleryVerticalEnd },
  { href: "/carrier-mapping", label: "Carrier Mapping", icon: ImageIcon },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/profile", label: "Profile", icon: UserCircle2 },
];

export function AppShell({ title, description, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggingOut, startTransition] = useTransition();

  function handleLogout() {
    startTransition(async () => {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    });
  }

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="surface-panel hidden min-h-[calc(100vh-3rem)] flex-col overflow-hidden border-border/60 bg-card/80 lg:flex">
          <div className="border-b border-border/60 px-6 py-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              Dashboard Platform
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight">MyProject Control Center</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Django REST, JWT, PostgreSQL, and a premium Next.js workspace.
            </p>
          </div>

          <nav className="flex-1 space-y-2 px-4 py-4">
            {navItems.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-border/60 px-4 py-4">
            <div className="rounded-2xl border border-accent/60 bg-accent/30 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-foreground/80">Workspace Goal</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Keep API, auth, and UI layers separated so the dashboard stays fast and maintainable.
              </p>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-6">
          <header className="surface-panel border-border/60 bg-card/80 px-5 py-5 sm:px-6">
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                    Modern dashboard workspace
                  </p>
                  <h2 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h2>
                  <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <ThemeToggle />
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    disabled={isLoggingOut}
                    onClick={handleLogout}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    {isLoggingOut ? "Signing out..." : "Logout"}
                  </Button>
                </div>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
                {navItems.map(({ href, label, icon: Icon }) => {
                  const active = pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={cn(
                        "inline-flex min-w-fit items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border/70 bg-background/70 text-muted-foreground",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </header>

          <main className="grid gap-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
