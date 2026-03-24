"use client";

import { useQuery } from "@tanstack/react-query";
import { Activity, BarChart3, Layers3, ShieldCheck } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { AppShell } from "@/components/dashboard/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/apiClient";
import type { AuditLogEntry, KillerLotListResponse, UserAdminSummary, WorkOrderListResponse } from "@/lib/business-types";

const chartColors = ["#0f766e", "#2563eb", "#f59e0b", "#7c3aed", "#ea580c", "#dc2626"];

export function AnalyticsClient() {
  const usersQuery = useQuery({ queryKey: ["analytics-users-business"], queryFn: () => apiClient<UserAdminSummary[]>("/api/auth/users", { cache: "no-store" }) });
  const auditQuery = useQuery({ queryKey: ["analytics-audit-business"], queryFn: () => apiClient<AuditLogEntry[]>("/api/auth/audit-logs?limit=100", { cache: "no-store" }) });
  const workOrdersQuery = useQuery({ queryKey: ["analytics-work-orders-business"], queryFn: () => apiClient<WorkOrderListResponse>("/api/work-orders?limit=100&offset=0", { cache: "no-store" }) });
  const holdLotsQuery = useQuery({ queryKey: ["analytics-hold-business"], queryFn: () => apiClient<KillerLotListResponse>("/api/sfavi-killer-lot/hold-lots?process=SFAVI&limit=120", { cache: "no-store" }) });

  const users = usersQuery.data ?? [];
  const auditLogs = auditQuery.data ?? [];
  const workOrders = workOrdersQuery.data?.items ?? [];
  const holdRows = holdLotsQuery.data?.rows ?? [];

  const roleBreakdown = Array.from(users.reduce((map, user) => map.set(user.role, (map.get(user.role) ?? 0) + 1), new Map<string, number>()).entries()).map(([name, value]) => ({ name, value }));
  const statusBreakdown = [
    { name: "Active", value: users.filter((user) => user.is_active).length },
    { name: "Inactive", value: users.filter((user) => !user.is_active).length },
    { name: "Must Change", value: users.filter((user) => user.must_change_password).length },
  ];
  const workOrderBreakdown = Array.from(workOrders.reduce((map, item) => map.set(item.status, (map.get(item.status) ?? 0) + 1), new Map<string, number>()).entries()).map(([name, value]) => ({ name, value }));
  const auditActionBreakdown = Array.from(auditLogs.reduce((map, item) => map.set(item.action, (map.get(item.action) ?? 0) + 1), new Map<string, number>()).entries()).map(([name, value]) => ({ name: name.length > 22 ? `${name.slice(0, 22)}...` : name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
  const sfaviStateBreakdown = Array.from(holdRows.reduce((map, row) => { const key = String(row.state ?? row.state_id ?? "UNKNOWN"); map.set(key, (map.get(key) ?? 0) + 1); return map; }, new Map<string, number>()).entries()).map(([name, value]) => ({ name: name.length > 18 ? `${name.slice(0, 18)}...` : name, value })).sort((a, b) => b.value - a.value).slice(0, 10);

  return (
    <AppShell title="Analytics" description="This analytics page now aggregates real business modules instead of only synthetic platform summaries.">
      <section className="grid gap-4 md:grid-cols-4">
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader className="pb-3"><CardDescription>User roles tracked</CardDescription><CardTitle className="flex items-center gap-2 text-3xl"><ShieldCheck className="h-5 w-5 text-primary" />{roleBreakdown.length}</CardTitle></CardHeader></Card>
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader className="pb-3"><CardDescription>Work order statuses</CardDescription><CardTitle className="flex items-center gap-2 text-3xl"><BarChart3 className="h-5 w-5 text-primary" />{workOrderBreakdown.length}</CardTitle></CardHeader></Card>
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader className="pb-3"><CardDescription>SFAVI states</CardDescription><CardTitle className="flex items-center gap-2 text-3xl"><Layers3 className="h-5 w-5 text-primary" />{sfaviStateBreakdown.length}</CardTitle></CardHeader></Card>
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader className="pb-3"><CardDescription>Audit action types</CardDescription><CardTitle className="flex items-center gap-2 text-3xl"><Activity className="h-5 w-5 text-primary" />{auditActionBreakdown.length}</CardTitle></CardHeader></Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader><CardTitle>Role Breakdown</CardTitle><CardDescription>Real user-admin endpoint grouped by role.</CardDescription></CardHeader><CardContent className="h-[320px]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={roleBreakdown} dataKey="value" nameKey="name" innerRadius={65} outerRadius={110} paddingAngle={4}>{roleBreakdown.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></CardContent></Card>
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader><CardTitle>Account States</CardTitle><CardDescription>Active, inactive, and must-change-password counts from the real auth module.</CardDescription></CardHeader><CardContent className="h-[320px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={statusBreakdown} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.20)" /><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} /><Tooltip /><Bar dataKey="value" radius={[10, 10, 0, 0]} fill="#0f766e" /></BarChart></ResponsiveContainer></CardContent></Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader><CardTitle>Work Order Statuses</CardTitle><CardDescription>Distribution from the existing work-orders module.</CardDescription></CardHeader><CardContent className="h-[320px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={workOrderBreakdown} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.20)" /><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} /><Tooltip /><Bar dataKey="value" radius={[10, 10, 0, 0]} fill="#2563eb" /></BarChart></ResponsiveContainer></CardContent></Card>
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader><CardTitle>SFAVI Hold State Mix</CardTitle><CardDescription>Aggregated from the current hold-lots business endpoint.</CardDescription></CardHeader><CardContent className="h-[320px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={sfaviStateBreakdown} layout="vertical" margin={{ top: 10, right: 10, left: 10, bottom: 10 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.20)" horizontal={false} /><XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} /><YAxis dataKey="name" type="category" width={110} tickLine={false} axisLine={false} /><Tooltip /><Bar dataKey="value" radius={[10, 10, 10, 10]} fill="#f59e0b" /></BarChart></ResponsiveContainer></CardContent></Card>
      </section>

      <Card className="surface-panel border-border/60 bg-card/85">
        <CardHeader><CardTitle>Top Audit Actions</CardTitle><CardDescription>Latest action volume from the real admin audit endpoint.</CardDescription></CardHeader>
        <CardContent className="h-[340px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={auditActionBreakdown} margin={{ top: 10, right: 16, left: 0, bottom: 30 }}><CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.20)" /><XAxis dataKey="name" angle={-18} textAnchor="end" height={70} tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} /><Tooltip /><Bar dataKey="value" radius={[10, 10, 0, 0]} fill="#7c3aed" /></BarChart></ResponsiveContainer></CardContent>
      </Card>
    </AppShell>
  );
}
