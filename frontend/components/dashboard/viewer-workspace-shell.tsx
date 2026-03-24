"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/dashboard/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type ViewerWorkspaceStat = {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
};

type ViewerWorkspaceShellProps = {
  title: string;
  description: string;
  badge: string;
  summary: string;
  stats?: ViewerWorkspaceStat[];
  sidebar: ReactNode;
  children: ReactNode;
};

export function ViewerWorkspaceShell({
  title,
  description,
  badge,
  summary,
  stats = [],
  sidebar,
  children,
}: ViewerWorkspaceShellProps) {
  return (
    <AppShell title={title} description={description}>
      <Card className="surface-panel border-border/60 bg-card/85">
        <CardHeader className="pb-4">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            {badge}
          </div>
          <CardTitle className="text-2xl">{title}</CardTitle>
          <CardDescription>{summary}</CardDescription>
        </CardHeader>
      </Card>

      {stats.length > 0 ? (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, value, hint, icon: Icon }) => (
            <Card key={label} className="surface-panel border-border/60 bg-card/85">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="mt-2 text-3xl font-semibold">{value}</p>
                  {hint ? <p className="mt-2 text-xs text-muted-foreground">{hint}</p> : null}
                </div>
                {Icon ? (
                  <div className="rounded-2xl border border-primary/20 bg-primary/10 p-3 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </section>
      ) : null}

      <section className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <div className="space-y-6">{sidebar}</div>
        <div className="min-w-0 space-y-6">{children}</div>
      </section>
    </AppShell>
  );
}
