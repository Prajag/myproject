"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Boxes, DatabaseZap, Table2, Waypoints } from "lucide-react";

import { AppShell } from "@/components/dashboard/app-shell";
import { DataGridCard } from "@/components/dashboard/data-grid-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { apiClient } from "@/lib/apiClient";
import type { TablesWorkspaceResponse } from "@/lib/tables-workspace-types";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Request failed";
}

const relatedRoutes = [
  { href: "/query-lot-detail", label: "Query Lot Detail" },
  { href: "/step-history", label: "Step History" },
  { href: "/lot-future-activities", label: "Lot Future Activities" },
  { href: "/lot-images", label: "Lot Images" },
];

export function TablesWorkspaceClient() {
  const workspaceQuery = useQuery({
    queryKey: ["tables-workspace"],
    queryFn: () => apiClient<TablesWorkspaceResponse>("/api/tables/workspace", { cache: "no-store" }),
    staleTime: 60_000,
  });

  const data = workspaceQuery.data;
  const summary = data?.summary;

  const cards = [
    { label: "Tracked modules", value: summary?.total_modules ?? 0, icon: Table2 },
    { label: "Ready backend APIs", value: summary?.migrated_modules ?? 0, icon: DatabaseZap },
    { label: "Shared capabilities", value: summary?.shared_capabilities ?? 0, icon: Boxes },
    { label: "Planned shells", value: summary?.planned_shells ?? 0, icon: Waypoints },
  ];

  return (
    <AppShell
      title="Tables Workspace"
      description="Reusable data-grid migration shell for table-heavy modules, with a shared status matrix and quick links into the migrated read workflows."
    >
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="surface-panel border-border/60 bg-card/85">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-2 text-3xl font-semibold">{value}</p>
              </div>
              <div className="rounded-2xl border border-primary/20 bg-primary/10 p-3 text-primary">
                <Icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      {workspaceQuery.error ? (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="p-4 text-sm text-destructive">{getErrorMessage(workspaceQuery.error)}</CardContent>
        </Card>
      ) : null}

      {data?.notes?.length ? (
        <Card className="surface-panel border-border/60 bg-card/85">
          <CardContent className="space-y-2 p-5 text-sm text-muted-foreground">
            {data.notes.map((note) => (
              <p key={note}>• {note}</p>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <div className="flex flex-wrap gap-3">
        {relatedRoutes.map((route) => (
          <Button key={route.href} asChild variant="outline" className="rounded-full">
            <a href={route.href}>
              {route.label}
              <ArrowRight className="ml-2 h-4 w-4" />
            </a>
          </Button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <DataGridCard
          title="Migrated table-heavy modules"
          description="Current state of the shared table migration stream."
          rows={data?.modules ?? []}
          emptyText={workspaceQuery.isPending ? "Loading modules..." : "No module rows available."}
          searchable
          exportable
          exportFilename="tables_workspace_modules.csv"
          searchPlaceholder="Filter modules, routes, notes, or next steps"
          maxRows={20}
        />
        <DataGridCard
          title="Shared capabilities"
          description="Reusable table features that the migration stream is consolidating."
          rows={data?.capabilities ?? []}
          emptyText={workspaceQuery.isPending ? "Loading capabilities..." : "No capability rows available."}
          searchable
          exportable
          exportFilename="tables_workspace_capabilities.csv"
          searchPlaceholder="Filter capabilities, adopters, or status"
          maxRows={20}
        />
      </div>

      <DataGridCard
        title="Next migration steps"
        description="Operational follow-ups for the table-heavy migration stream."
        rows={(data?.next_steps ?? []).map((step, index) => ({ priority: index + 1, step }))}
        emptyText={workspaceQuery.isPending ? "Loading next steps..." : "No next steps available."}
        maxRows={12}
      />
    </AppShell>
  );
}
