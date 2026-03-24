"use client";

import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Mail, MapPin, Phone, UserRound } from "lucide-react";

import { AppShell } from "@/components/dashboard/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/apiClient";
import type { PlatformProfileResponse } from "@/lib/platform-types";

function initialsFromName(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
}

export function ProfileClient() {
  const profileQuery = useQuery({
    queryKey: ["platform-profile"],
    queryFn: () => apiClient<PlatformProfileResponse>("/api/auth/me", { cache: "no-store" }),
  });

  const profile = profileQuery.data;

  return (
    <AppShell title="Profile" description="A user-centric view that keeps identity, directory fields, and group context together.">
      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader><CardTitle>Identity</CardTitle><CardDescription>Current authenticated principal from Django REST.</CardDescription></CardHeader><CardContent className="space-y-5"><div className="flex items-center gap-4"><div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-primary text-lg font-semibold text-primary-foreground">{initialsFromName(profile?.full_name ?? profile?.username ?? "U")}</div><div><p className="text-2xl font-semibold">{profile?.full_name ?? "-"}</p><p className="text-sm text-muted-foreground">@{profile?.username ?? "-"}</p></div></div><div className="grid gap-3"><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><div className="flex items-center gap-2 font-medium"><BadgeCheck className="h-4 w-4 text-primary" />Role</div><p className="mt-2 text-muted-foreground">{profile?.role ?? "-"}</p></div><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><div className="flex items-center gap-2 font-medium"><Mail className="h-4 w-4 text-primary" />Email</div><p className="mt-2 text-muted-foreground">{profile?.email ?? "-"}</p></div></div></CardContent></Card>
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader><CardTitle>Directory Details</CardTitle><CardDescription>Profile and group data surfaced from the backend profile model.</CardDescription></CardHeader><CardContent className="grid gap-4 md:grid-cols-2"><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><div className="flex items-center gap-2 font-medium"><UserRound className="h-4 w-4 text-primary" />First Name</div><p className="mt-2 text-muted-foreground">{profile?.first_name || "-"}</p></div><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><div className="flex items-center gap-2 font-medium"><UserRound className="h-4 w-4 text-primary" />Last Name</div><p className="mt-2 text-muted-foreground">{profile?.last_name || "-"}</p></div><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><div className="flex items-center gap-2 font-medium"><Phone className="h-4 w-4 text-primary" />Phone</div><p className="mt-2 text-muted-foreground">{profile?.phone || "-"}</p></div><div className="rounded-2xl border border-border/60 bg-background/70 p-4"><div className="flex items-center gap-2 font-medium"><Phone className="h-4 w-4 text-primary" />Extension</div><p className="mt-2 text-muted-foreground">{profile?.phone_ext || "-"}</p></div><div className="rounded-2xl border border-border/60 bg-background/70 p-4 md:col-span-2"><div className="flex items-center gap-2 font-medium"><MapPin className="h-4 w-4 text-primary" />Address</div><p className="mt-2 text-muted-foreground">{profile?.address || "-"}</p></div><div className="rounded-2xl border border-border/60 bg-background/70 p-4 md:col-span-2"><p className="font-medium">Groups</p><div className="mt-3 flex flex-wrap gap-2">{(profile?.groups ?? []).map((group) => <span key={group} className="rounded-full border border-border/60 bg-secondary/70 px-3 py-1 text-xs font-medium text-foreground">{group}</span>)}{!(profile?.groups?.length) ? <span className="text-muted-foreground">No groups assigned</span> : null}</div></div></CardContent></Card>
      </section>
    </AppShell>
  );
}

