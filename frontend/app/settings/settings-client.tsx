"use client";

import { useQuery } from "@tanstack/react-query";
import { CloudCog, LockKeyhole, Palette, Server } from "lucide-react";

import { AppShell } from "@/components/dashboard/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/apiClient";
import type { PlatformSettingsResponse } from "@/lib/platform-types";

export function SettingsClient() {
  const settingsQuery = useQuery({
    queryKey: ["platform-settings"],
    queryFn: () => apiClient<PlatformSettingsResponse>("/api/workspace/settings", { cache: "no-store" }),
  });

  const settings = settingsQuery.data;

  return (
    <AppShell title="Settings" description="A compact operations view of platform stack decisions, security timing, and UI conventions.">
      <section className="grid gap-6 xl:grid-cols-3">
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader><CardTitle className="flex items-center gap-2"><Server className="h-4 w-4 text-primary" />Project Stack</CardTitle><CardDescription>Backend and frontend foundations used by the workspace.</CardDescription></CardHeader><CardContent className="space-y-3 text-sm"><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><p className="font-medium">Backend</p><p className="mt-1 text-muted-foreground">{settings?.project.backend}</p></div><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><p className="font-medium">Frontend</p><p className="mt-1 text-muted-foreground">{settings?.project.frontend}</p></div><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><p className="font-medium">Database</p><p className="mt-1 text-muted-foreground">{settings?.project.database}</p></div></CardContent></Card>
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader><CardTitle className="flex items-center gap-2"><LockKeyhole className="h-4 w-4 text-primary" />Security</CardTitle><CardDescription>JWT and access settings that matter to the dashboard layer.</CardDescription></CardHeader><CardContent className="space-y-3 text-sm"><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><p className="font-medium">CORS enabled</p><p className="mt-1 text-muted-foreground">{String(settings?.security.cors_enabled)}</p></div><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><p className="font-medium">JWT access lifetime</p><p className="mt-1 text-muted-foreground">{settings?.security.jwt_access_minutes} minutes</p></div><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><p className="font-medium">JWT refresh lifetime</p><p className="mt-1 text-muted-foreground">{settings?.security.jwt_refresh_days} days</p></div></CardContent></Card>
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader><CardTitle className="flex items-center gap-2"><Palette className="h-4 w-4 text-primary" />UI</CardTitle><CardDescription>Theme and charting choices used by the new dashboard shell.</CardDescription></CardHeader><CardContent className="space-y-3 text-sm"><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><p className="font-medium">Dark mode ready</p><p className="mt-1 text-muted-foreground">{String(settings?.ui.dark_mode_ready)}</p></div><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><p className="font-medium">Theme provider</p><p className="mt-1 text-muted-foreground">{settings?.ui.theme_provider}</p></div><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><p className="font-medium">Chart library</p><p className="mt-1 text-muted-foreground">{settings?.ui.chart_library}</p></div></CardContent></Card>
      </section>
      <Card className="surface-panel border-border/60 bg-card/85"><CardHeader><CardTitle className="flex items-center gap-2"><CloudCog className="h-4 w-4 text-primary" />Deployment Notes</CardTitle><CardDescription>Suggested production shape for this split-stack dashboard.</CardDescription></CardHeader><CardContent className="space-y-4 text-sm text-muted-foreground"><div className="rounded-2xl border border-border/60 bg-background/70 p-4">Use Django behind Gunicorn or Uvicorn with Nginx for API and static proxying.</div><div className="rounded-2xl border border-border/60 bg-background/70 p-4">Use Next.js standalone build or `next start` behind the same reverse proxy, and keep the frontend calling the Django base URL through BFF handlers.</div><div className="rounded-2xl border border-border/60 bg-background/70 p-4">Store only HttpOnly cookies in the browser, and let the server-side BFF forward JWT access tokens to Django REST.</div></CardContent></Card>
    </AppShell>
  );
}

