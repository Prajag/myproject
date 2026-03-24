"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowRight, CircleCheckBig, Lock, Shield, Timer } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/apiClient";
import { cn } from "@/lib/utils";

type HealthResponse = {
  status: string;
  timestamp: string;
};

type UserPrincipal = {
  username: string;
  role: string;
  must_change_password: boolean;
};

type EndpointDef = {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  path: string;
  domain: "auth" | "work_orders" | "history" | "sfavi" | "system";
  protected: boolean;
};

const endpointDefs: EndpointDef[] = [
  { method: "POST", path: "/api/auth/login", domain: "auth", protected: false },
  { method: "POST", path: "/api/auth/refresh", domain: "auth", protected: false },
  { method: "GET", path: "/api/auth/me", domain: "auth", protected: true },
  { method: "GET", path: "/api/auth/audit-logs", domain: "auth", protected: true },
  { method: "GET", path: "/api/work-orders", domain: "work_orders", protected: true },
  { method: "POST", path: "/api/work-orders", domain: "work_orders", protected: true },
  { method: "PATCH", path: "/api/work-orders/:id/status", domain: "work_orders", protected: true },
  { method: "PATCH", path: "/api/work-orders/:id/assignee", domain: "work_orders", protected: true },
  { method: "DELETE", path: "/api/work-orders/:id", domain: "work_orders", protected: true },
  { method: "POST", path: "/api/historydetails/query", domain: "history", protected: true },
  { method: "GET", path: "/api/historydetails/lot-images/processes", domain: "history", protected: true },
  { method: "GET", path: "/api/historydetails/lot-images/filters", domain: "history", protected: true },
  { method: "GET", path: "/api/sfavi-killer-lot/processes", domain: "sfavi", protected: true },
  { method: "GET", path: "/api/sfavi-killer-lot/categories", domain: "sfavi", protected: true },
  { method: "GET", path: "/api/sfavi-killer-lot/hold-lots", domain: "sfavi", protected: true },
  { method: "GET", path: "/api/sfavi-killer-lot/release-lots", domain: "sfavi", protected: true },
  { method: "GET", path: "/api/sfavi-killer-lot/hold-lot/:lotId", domain: "sfavi", protected: true },
  { method: "GET", path: "/api/sfavi-killer-lot/release-lot/:lotId", domain: "sfavi", protected: true },
  { method: "GET", path: "/api/sfavi-killer-lot/lot/:lotId/images", domain: "sfavi", protected: true },
  { method: "GET", path: "/api/sfavi-killer-lot/defect-actions", domain: "sfavi", protected: true },
  { method: "GET", path: "/api/sfavi-killer-lot/defect-actions/keys", domain: "sfavi", protected: true },
  { method: "GET", path: "/api/sfavi-killer-lot/defect-actions/low-fpy", domain: "sfavi", protected: true },
  { method: "GET", path: "/api/health", domain: "system", protected: false },
];

const loadSeriesSeed = [
  { slot: "09:00", requests: 480, errors: 11 },
  { slot: "10:00", requests: 620, errors: 15 },
  { slot: "11:00", requests: 710, errors: 13 },
  { slot: "12:00", requests: 590, errors: 9 },
  { slot: "13:00", requests: 760, errors: 18 },
  { slot: "14:00", requests: 830, errors: 21 },
];

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Request failed";
}

function methodClass(method: EndpointDef["method"]): string {
  switch (method) {
    case "GET":
      return "bg-blue-100 text-blue-700";
    case "POST":
      return "bg-emerald-100 text-emerald-700";
    case "PATCH":
      return "bg-amber-100 text-amber-700";
    case "DELETE":
      return "bg-rose-100 text-rose-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

function domainLabel(domain: EndpointDef["domain"]): string {
  if (domain === "work_orders") {
    return "Work Orders";
  }
  if (domain === "history") {
    return "History";
  }
  if (domain === "sfavi") {
    return "SFAVI Killer";
  }
  if (domain === "system") {
    return "System";
  }
  return "Auth";
}

export function HomeClient() {
  const healthQuery = useQuery({
    queryKey: ["home-health"],
    queryFn: () => apiClient<HealthResponse>("/api/health", { cache: "no-store" }),
    refetchInterval: 30_000,
  });

  const meQuery = useQuery({
    queryKey: ["home-auth-me"],
    queryFn: () => apiClient<UserPrincipal>("/api/auth/me", { cache: "no-store" }),
    retry: false,
  });

  const moduleCoverage = useMemo(() => {
    const counts = new Map<EndpointDef["domain"], number>();
    for (const endpoint of endpointDefs) {
      counts.set(endpoint.domain, (counts.get(endpoint.domain) ?? 0) + 1);
    }
    return [
      { module: "Auth", endpoints: counts.get("auth") ?? 0 },
      { module: "Work Orders", endpoints: counts.get("work_orders") ?? 0 },
      { module: "History", endpoints: counts.get("history") ?? 0 },
      { module: "SFAVI Killer", endpoints: counts.get("sfavi") ?? 0 },
      { module: "System", endpoints: counts.get("system") ?? 0 },
    ];
  }, []);

  const loadSeries = useMemo(() => {
    const healthStatus = (healthQuery.data?.status ?? "").toLowerCase();
    const nowPoint = {
      slot: "Now",
      requests: healthStatus === "ok" ? 790 : 420,
      errors: healthStatus === "ok" ? 7 : 31,
    };
    return [...loadSeriesSeed, nowPoint];
  }, [healthQuery.data?.status]);

  const protectedCount = endpointDefs.filter((item) => item.protected).length;
  const publicCount = endpointDefs.length - protectedCount;

  const sessionLabel = meQuery.data
    ? `${meQuery.data.username} (${meQuery.data.role})`
    : meQuery.isError
      ? "Guest mode"
      : "Checking session...";

  const statusTone =
    healthQuery.isError || healthQuery.data?.status.toLowerCase() !== "ok"
      ? "text-rose-700 bg-rose-100 border-rose-200"
      : "text-emerald-700 bg-emerald-100 border-emerald-200";

  return (
    <section className="grid gap-6">
      <Card className="overflow-hidden border-slate-200 bg-white">
        <div className="bg-[linear-gradient(120deg,#111827_0%,#1d4ed8_48%,#0ea5e9_100%)] px-6 py-6">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-100">MyProject Platform</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">FastAPI + Next.js BFF Command Deck</h2>
          <p className="mt-2 max-w-3xl text-sm text-blue-100/95">
            App Router foundation with Tailwind, shadcn/ui, TanStack Query data sync, and Recharts observability.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild className="bg-white text-slate-900 hover:bg-white/90">
              <Link href="/login" className="gap-2">
                Sign in
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="secondary" className="bg-blue-100 text-blue-900 hover:bg-blue-200">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
            <Button asChild variant="secondary" className="bg-blue-100 text-blue-900 hover:bg-blue-200">
              <Link href="/work-orders">Work Orders</Link>
            </Button>
            <Button asChild variant="secondary" className="bg-blue-100 text-blue-900 hover:bg-blue-200">
              <Link href="/history/lot-images">History</Link>
            </Button>
            <Button asChild variant="secondary" className="bg-blue-100 text-blue-900 hover:bg-blue-200">
              <Link href="/sfavi-killer-lot">SFAVI Killer</Link>
            </Button>
            <Button asChild variant="secondary" className="bg-blue-100 text-blue-900 hover:bg-blue-200">
              <Link href="/admin">Admin</Link>
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">API Health</p>
            <p className={cn("mt-2 inline-flex rounded-md border px-2 py-0.5 text-sm font-semibold", statusTone)}>
              {healthQuery.isPending ? "Checking..." : healthQuery.isError ? "Unavailable" : healthQuery.data?.status ?? "unknown"}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {healthQuery.data?.timestamp ? new Date(healthQuery.data.timestamp).toLocaleString() : "No timestamp"}
            </p>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">Session</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">{sessionLabel}</p>
            {meQuery.isError ? (
              <p className="mt-2 text-xs text-amber-700">{getErrorMessage(meQuery.error)}</p>
            ) : (
              <p className="mt-2 text-xs text-slate-500">Auth status from TanStack Query cache</p>
            )}
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">Protected Endpoints</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{protectedCount}</p>
            <p className="mt-2 text-xs text-slate-500">{publicCount} public routes</p>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">Stack Coverage</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">App Router + BFF</p>
            <p className="mt-2 text-xs text-slate-500">Realtime queries, route guards, role-aware modules</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle>Traffic Overview</CardTitle>
            <CardDescription>Request load and errors trend (Recharts)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full rounded-xl border border-slate-200 bg-slate-50 p-3">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={loadSeries} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
                  <defs>
                    <linearGradient id="homeTrafficFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="#dbe4ef" />
                  <XAxis dataKey="slot" stroke="#64748b" />
                  <YAxis stroke="#64748b" />
                  <Tooltip />
                  <Area type="monotone" dataKey="requests" stroke="#2563eb" strokeWidth={2.2} fill="url(#homeTrafficFill)" />
                  <Area type="monotone" dataKey="errors" stroke="#ef4444" strokeWidth={1.8} fillOpacity={0} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle>Module Coverage</CardTitle>
            <CardDescription>Endpoint count per module</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full rounded-xl border border-slate-200 bg-slate-50 p-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={moduleCoverage} margin={{ top: 12, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="#dbe4ef" />
                  <XAxis dataKey="module" stroke="#64748b" />
                  <YAxis stroke="#64748b" />
                  <Tooltip />
                  <Bar dataKey="endpoints" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle>BFF Endpoint Matrix</CardTitle>
          <CardDescription>Single source view of active proxy surface</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-auto rounded-xl border border-slate-200">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-100/95">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-slate-700">Method</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-700">Path</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-700">Module</th>
                  <th className="px-3 py-2 text-left font-semibold text-slate-700">Security</th>
                </tr>
              </thead>
              <tbody>
                {endpointDefs.map((endpoint, index) => (
                  <tr key={`${endpoint.method}-${endpoint.path}`} className={cn("border-t border-slate-100", index % 2 === 0 ? "bg-white" : "bg-slate-50/60")}>
                    <td className="px-3 py-2">
                      <span className={cn("rounded-full px-2 py-1 text-xs font-semibold", methodClass(endpoint.method))}>
                        {endpoint.method}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-[13px] text-slate-700">{endpoint.path}</td>
                    <td className="px-3 py-2 text-slate-700">{domainLabel(endpoint.domain)}</td>
                    <td className="px-3 py-2">
                      {endpoint.protected ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-700">
                          <Lock className="h-3.5 w-3.5" />
                          Protected
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs text-emerald-700">
                          <CircleCheckBig className="h-3.5 w-3.5" />
                          Public
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-slate-200 bg-white">
          <CardContent className="flex items-start gap-3 p-4">
            <Activity className="mt-0.5 h-4 w-4 text-blue-700" />
            <div>
              <p className="font-semibold text-slate-900">TanStack Query Live Sync</p>
              <p className="text-xs text-slate-500">Health/session state is cached and auto refreshed with minimal network overhead.</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-white">
          <CardContent className="flex items-start gap-3 p-4">
            <Shield className="mt-0.5 h-4 w-4 text-blue-700" />
            <div>
              <p className="font-semibold text-slate-900">Role-aware Routes</p>
              <p className="text-xs text-slate-500">Proxy middleware enforces protected paths and admin-only sections.</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-white">
          <CardContent className="flex items-start gap-3 p-4">
            <Timer className="mt-0.5 h-4 w-4 text-blue-700" />
            <div>
              <p className="font-semibold text-slate-900">Fast Iteration Path</p>
              <p className="text-xs text-slate-500">Home now acts as launchpad for Work Orders, History Details, and Admin operations.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
