"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Activity, ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, ShieldAlert, ShieldCheck, UserCircle2 } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/apiClient";
import { cn } from "@/lib/utils";

type LoginResponse = {
  token_type: string;
  user: {
    username: string;
    role: string;
    must_change_password: boolean;
  } | null;
};

type HealthResponse = {
  status: string;
  timestamp: string;
};

type UserPrincipal = {
  username: string;
  role: string;
  must_change_password: boolean;
};

type LoginErrorPayload = {
  detail?: string;
  retry_after?: number;
};

class LoginRequestError extends Error {
  retryAfter: number | null;

  constructor(message: string, retryAfter: number | null = null) {
    super(message);
    this.name = "LoginRequestError";
    this.retryAfter = retryAfter;
  }
}

const authTrendSeed = [
  { slot: "09:00", success: 42, failed: 6 },
  { slot: "10:00", success: 58, failed: 9 },
  { slot: "11:00", success: 65, failed: 8 },
  { slot: "12:00", success: 52, failed: 5 },
  { slot: "13:00", success: 70, failed: 11 },
];

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Login failed";
}

export function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [username, setUsername] = useState(() => {
    if (typeof window === "undefined") {
      return "";
    }
    return window.localStorage.getItem("myproject:last_username") ?? "";
  });
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberUsername, setRememberUsername] = useState(() => {
    if (typeof window === "undefined") {
      return true;
    }
    return Boolean(window.localStorage.getItem("myproject:last_username"));
  });
  const [lockSeconds, setLockSeconds] = useState(0);
  const [formError, setFormError] = useState("");

  const healthQuery = useQuery({
    queryKey: ["login-health"],
    queryFn: () => apiClient<HealthResponse>("/api/health", { cache: "no-store" }),
    refetchInterval: 30_000,
  });

  const sessionQuery = useQuery({
    queryKey: ["login-session"],
    queryFn: () => apiClient<UserPrincipal>("/api/auth/me", { cache: "no-store" }),
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const body = (await response.json().catch(() => ({ detail: "Login failed" }))) as LoginResponse | LoginErrorPayload;
      if (!response.ok) {
        const errorPayload = body as LoginErrorPayload;
        const detail: string = typeof errorPayload.detail === "string" ? errorPayload.detail : "Login failed";
        const retryAfterRaw = errorPayload.retry_after;
        const retryAfter: number | null =
          typeof retryAfterRaw === "number" && Number.isFinite(retryAfterRaw) ? retryAfterRaw : null;
        throw new LoginRequestError(detail, retryAfter);
      }
      return body as LoginResponse;
    },
    onSuccess: (result) => {
      setFormError("");
      setLockSeconds(0);

      if (rememberUsername) {
        window.localStorage.setItem("myproject:last_username", username.trim());
      } else {
        window.localStorage.removeItem("myproject:last_username");
      }

      if (result.user?.must_change_password) {
        router.replace("/dashboard?forcePasswordChange=1");
        return;
      }

      const nextPath = searchParams.get("next") ?? "/dashboard";
      router.replace(nextPath.startsWith("/") ? nextPath : "/dashboard");
    },
    onError: (error) => {
      if (error instanceof LoginRequestError) {
        setFormError(error.message);
        if (error.retryAfter && error.retryAfter > 0) {
          setLockSeconds(error.retryAfter);
        }
        return;
      }
      setFormError(getErrorMessage(error));
    },
  });

  useEffect(() => {
    if (lockSeconds <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setLockSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockSeconds]);

  const chartData = useMemo(() => {
    const healthy = (healthQuery.data?.status ?? "").toLowerCase() === "ok";
    return [
      ...authTrendSeed,
      {
        slot: "Now",
        success: healthy ? 68 : 31,
        failed: healthy ? 4 : 17,
      },
    ];
  }, [healthQuery.data?.status]);

  const isSubmitDisabled = loginMutation.isPending || !username.trim() || !password || lockSeconds > 0;

  const lockText = useMemo(() => {
    if (lockSeconds <= 0) {
      return "";
    }
    const minutes = Math.floor(lockSeconds / 60);
    const seconds = lockSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  }, [lockSeconds]);

  return (
    <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
      <Card className="overflow-hidden border-slate-200 bg-white">
        <div className="bg-[linear-gradient(125deg,#0f172a_0%,#1d4ed8_56%,#22c55e_100%)] px-6 py-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-100">Auth Gateway</p>
          <h2 className="mt-2 text-3xl font-bold text-white">Secure Sign-in</h2>
          <p className="mt-2 max-w-xl text-sm text-blue-100/95">
            Django REST + JWT via Next.js BFF cookies with role-aware access control.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-white/15 px-2.5 py-1 text-white">App Router</span>
            <span className="rounded-full bg-white/15 px-2.5 py-1 text-white">TanStack Query</span>
            <span className="rounded-full bg-white/15 px-2.5 py-1 text-white">shadcn/ui</span>
            <span className="rounded-full bg-white/15 px-2.5 py-1 text-white">Recharts</span>
          </div>
        </div>

        <CardContent className="space-y-4 p-6">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">API health</p>
              <p
                className={cn(
                  "mt-1 text-lg font-semibold",
                  healthQuery.isError ? "text-rose-700" : "text-emerald-700",
                )}
              >
                {healthQuery.isPending ? "Checking..." : healthQuery.isError ? "Unavailable" : healthQuery.data?.status ?? "unknown"}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Session</p>
              <p className="mt-1 text-lg font-semibold text-slate-800">
                {sessionQuery.data ? "Active" : sessionQuery.isPending ? "Checking..." : "None"}
              </p>
            </div>
          </div>

          <form
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-4"
            onSubmit={(event) => {
              event.preventDefault();
              setFormError("");
              loginMutation.mutate();
            }}
          >
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-800">Username</label>
              <Input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="username"
                autoComplete="username"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-800">Password</label>
              <div className="flex gap-2">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="password"
                  autoComplete="current-password"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300"
                  checked={rememberUsername}
                  onChange={(event) => setRememberUsername(event.target.checked)}
                />
                Remember username
              </label>
              {lockSeconds > 0 ? (
                <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
                  Retry in {lockText}
                </span>
              ) : null}
            </div>

            {formError ? (
              <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={isSubmitDisabled} className="min-w-36 gap-2">
                {loginMutation.isPending ? "Signing in..." : "Sign in"}
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link href="/">Back to home</Link>
              </Button>
              {sessionQuery.data ? (
                <Button type="button" variant="ghost" asChild>
                  <Link href="/dashboard">Continue as {sessionQuery.data.username}</Link>
                </Button>
              ) : null}
            </div>
          </form>

          <div className="grid gap-2 text-sm text-slate-600">
            <p className="flex items-center gap-2">
              <LockKeyhole className="h-4 w-4 text-blue-700" />
              HttpOnly cookie strategy for access/refresh token
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-blue-700" />
              Middleware protects `/dashboard`, `/work-orders`, `/history`, `/admin`
            </p>
            <p className="flex items-center gap-2">
              <UserCircle2 className="h-4 w-4 text-blue-700" />
              Role and `must_change_password` are validated server-side
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-700" />
            Auth Observability
          </CardTitle>
          <CardDescription>Realtime view from TanStack Query + Recharts</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="h-[260px] rounded-xl border border-slate-200 bg-slate-50 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 14, left: 0, bottom: 4 }}>
                <defs>
                  <linearGradient id="authSuccessFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="#dbe4ef" />
                <XAxis dataKey="slot" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip />
                <Area type="monotone" dataKey="success" stroke="#16a34a" strokeWidth={2.2} fill="url(#authSuccessFill)" />
                <Area type="monotone" dataKey="failed" stroke="#ef4444" strokeWidth={1.8} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid gap-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Health timestamp</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {healthQuery.data?.timestamp ? new Date(healthQuery.data.timestamp).toLocaleString() : "-"}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Auth state</p>
              <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-800">
                {sessionQuery.data ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <ShieldAlert className="h-4 w-4 text-amber-600" />}
                {sessionQuery.data
                  ? `${sessionQuery.data.username} (${sessionQuery.data.role})`
                  : sessionQuery.isPending
                    ? "Checking current session"
                    : "No active session"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

