"use client";

import { useQuery } from "@tanstack/react-query";
import { Activity, Boxes, ClipboardList, ShieldCheck, Users } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { AppShell } from "@/components/dashboard/app-shell";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/apiClient";
import type { AuditLogEntry, KillerLotListResponse, UserAdminSummary, WorkOrderListResponse } from "@/lib/business-types";

const chartColors = ["#0f766e", "#f59e0b", "#2563eb", "#7c3aed", "#ea580c", "#dc2626"];

function groupAuditByDay(entries: AuditLogEntry[]) {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    const key = new Date(entry.created_at).toLocaleDateString();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([label, count]) => ({ label, count }));
}

export function DashboardClient() {
  const usersQuery = useQuery({
    queryKey: ["dashboard-users-business"],
    queryFn: () => apiClient<UserAdminSummary[]>("/api/auth/users", { cache: "no-store" }),
  });

  const auditQuery = useQuery({
    queryKey: ["dashboard-audit-business"],
    queryFn: () => apiClient<AuditLogEntry[]>("/api/auth/audit-logs?limit=100", { cache: "no-store" }),
  });

  const workOrdersQuery = useQuery({
    queryKey: ["dashboard-work-orders-business"],
    queryFn: () => apiClient<WorkOrderListResponse>("/api/work-orders?limit=100&offset=0", { cache: "no-store" }),
  });

  const holdLotsQuery = useQuery({
    queryKey: ["dashboard-hold-lots-business"],
    queryFn: () => apiClient<KillerLotListResponse>("/api/sfavi-killer-lot/hold-lots?process=SFAVI&limit=120", { cache: "no-store" }),
  });

  const releaseLotsQuery = useQuery({
    queryKey: ["dashboard-release-lots-business"],
    queryFn: () => apiClient<KillerLotListResponse>("/api/sfavi-killer-lot/release-lots?process=SFAVI&limit=120", { cache: "no-store" }),
  });

  const users = usersQuery.data ?? [];
  const auditLogs = auditQuery.data ?? [];
  const workOrders = workOrdersQuery.data?.items ?? [];
  const holdRows = holdLotsQuery.data?.rows ?? [];

  const openWorkOrders = workOrders.filter((item) => item.status !== "done").length;
  const activeUsers = users.filter((item) => item.is_active).length;
  const roleMix = Array.from(users.reduce((map, user) => map.set(user.role, (map.get(user.role) ?? 0) + 1), new Map<string, number>()).entries()).map(([name, value]) => ({ name, value }));
  const workOrderStatus = Array.from(workOrders.reduce((map, item) => map.set(item.status, (map.get(item.status) ?? 0) + 1), new Map<string, number>()).entries()).map(([name, value]) => ({ name, value }));
  const auditSeries = groupAuditByDay(auditLogs).slice(-10);
  const recentWorkOrders = [...workOrders].sort((left, right) => right.updated_at.localeCompare(left.updated_at)).slice(0, 6);

  return (
    <AppShell
      title="Dashboard"
      description="This view now pulls from real business modules first: user management, audit logs, work orders, and SFAVI killer lot operations."
    >
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Users" value={users.length} helper="Real auth/user admin module" icon={Users} />
        <StatCard label="Active Users" value={activeUsers} helper="Enabled accounts" icon={ShieldCheck} />
        <StatCard label="Open Work Orders" value={openWorkOrders} helper="Statuses not done" icon={ClipboardList} />
        <StatCard label="Hold Lots" value={holdLotsQuery.data?.total ?? 0} helper="SFAVI hold queue" icon={Boxes} />
        <StatCard label="Audit Events" value={auditLogs.length} helper="Latest 100 admin events" icon={Activity} />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.35fr_0.9fr]">
        <Card className="surface-panel border-border/60 bg-card/85">
          <CardHeader>
            <CardTitle>Audit Activity</CardTitle>
            <CardDescription>Latest event volume from the real audit log business endpoint.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={auditSeries} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="auditGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0f766e" stopOpacity={0.42} />
                      <stop offset="100%" stopColor="#0f766e" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.24)" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#0f766e" fill="url(#auditGradient)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="surface-panel border-border/60 bg-card/85">
          <CardHeader>
            <CardTitle>Role Mix</CardTitle>
            <CardDescription>Distribution of accounts from the real auth/users module.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 lg:grid-cols-[1fr_180px]">
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={roleMix} dataKey="value" nameKey="name" innerRadius={62} outerRadius={90} paddingAngle={4}>
                    {roleMix.map((entry, index) => (
                      <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-3">
              {roleMix.map((item, index) => (
                <div key={item.name} className="rounded-2xl border border-border/60 bg-background/70 p-3">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                    {item.name}
                  </div>
                  <p className="mt-2 text-2xl font-semibold">{item.value}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="surface-panel border-border/60 bg-card/85">
          <CardHeader>
            <CardTitle>Recent Work Orders</CardTitle>
            <CardDescription>Latest rows from the real work order module.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-2xl border border-border/60">
              <table className="min-w-full text-sm">
                <thead className="bg-secondary/70 text-left text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Code</th>
                    <th className="px-4 py-3 font-medium">Title</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Priority</th>
                    <th className="px-4 py-3 font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {recentWorkOrders.map((item) => (
                    <tr key={item.id} className="border-t border-border/60">
                      <td className="px-4 py-3 font-medium">{item.order_code}</td>
                      <td className="px-4 py-3 text-muted-foreground">{item.title}</td>
                      <td className="px-4 py-3">{item.status}</td>
                      <td className="px-4 py-3">{item.priority}</td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(item.updated_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card className="surface-panel border-border/60 bg-card/85">
          <CardHeader>
            <CardTitle>Work Order Status</CardTitle>
            <CardDescription>Aggregated from the real work orders list endpoint.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workOrderStatus} margin={{ top: 8, right: 10, left: 10, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.20)" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[10, 10, 0, 0]} fill="#0f766e" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-muted-foreground">
              <div className="rounded-2xl border border-border/60 bg-background/70 p-3">Release candidates: <span className="font-medium text-foreground">{releaseLotsQuery.data?.total ?? 0}</span></div>
              <div className="rounded-2xl border border-border/60 bg-background/70 p-3">Visible hold rows: <span className="font-medium text-foreground">{holdRows.length}</span></div>
            </div>
          </CardContent>
        </Card>
      </section>
    </AppShell>
  );
}


