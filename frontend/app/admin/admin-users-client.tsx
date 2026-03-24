"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Shield, UserCog, UserPlus, Users } from "lucide-react";
import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/apiClient";
import { cn } from "@/lib/utils";

type UserPrincipal = {
  username: string;
  role: string;
  must_change_password: boolean;
};

type UserAdminSummary = {
  username: string;
  role: string;
  is_active: boolean;
  must_change_password: boolean;
};

type CreateUserPayload = {
  username: string;
  password: string;
  role: string;
  is_active: boolean;
  must_change_password: boolean;
};

type ResetPasswordPayload = {
  targetUsername: string;
  newPassword: string;
  forceChangeOnNextLogin: boolean;
};

type AuditLogEntry = {
  id: number;
  actor_username: string;
  actor_role: string;
  action: string;
  target_username: string | null;
  source_ip: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};

type StatusFilter = "all" | "active" | "inactive" | "must_change";

const roleColors = ["#2563eb", "#0ea5e9", "#16a34a", "#f59e0b"];

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Request failed";
}

function prettyRole(role: string): string {
  if (role === "admin") return "Admin";
  if (role === "operator") return "Operator";
  if (role === "user") return "User";
  return role;
}

export function AdminUsersClient() {
  const queryClient = useQueryClient();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [isActive, setIsActive] = useState(true);
  const [mustChangeOnCreate, setMustChangeOnCreate] = useState(false);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [roleDrafts, setRoleDrafts] = useState<Record<string, string>>({});

  const [resetTarget, setResetTarget] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [resetForceChange, setResetForceChange] = useState(true);

  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const meQuery = useQuery({
    queryKey: ["auth-me"],
    queryFn: () => apiClient<UserPrincipal>("/api/auth/me", { cache: "no-store" }),
  });

  const usersQuery = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => apiClient<UserAdminSummary[]>("/api/auth/users", { cache: "no-store" }),
  });

  const auditLogsQuery = useQuery({
    queryKey: ["admin-audit-logs"],
    queryFn: () => apiClient<AuditLogEntry[]>("/api/auth/audit-logs?limit=100", { cache: "no-store" }),
    refetchInterval: 45_000,
  });

  const createUserMutation = useMutation({
    mutationFn: (payload: CreateUserPayload) =>
      apiClient<UserAdminSummary>("/api/auth/users", { method: "POST", json: payload }),
    onSuccess: (user) => {
      setActionError("");
      setActionMessage(`Created user: ${user.username}`);
      setUsername("");
      setPassword("");
      setRole("user");
      setIsActive(true);
      setMustChangeOnCreate(false);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ targetUsername, active }: { targetUsername: string; active: boolean }) =>
      apiClient<UserAdminSummary>(`/api/auth/users/${encodeURIComponent(targetUsername)}/status`, {
        method: "PATCH",
        json: { is_active: active },
      }),
    onSuccess: (user) => {
      setActionError("");
      setActionMessage(`Status updated: ${user.username} (${user.is_active ? "active" : "inactive"})`);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ targetUsername, nextRole }: { targetUsername: string; nextRole: string }) =>
      apiClient<UserAdminSummary>(`/api/auth/users/${encodeURIComponent(targetUsername)}/role`, {
        method: "PATCH",
        json: { role: nextRole },
      }),
    onSuccess: (user) => {
      setActionError("");
      setActionMessage(`Role updated: ${user.username} -> ${user.role}`);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: (targetUsername: string) =>
      apiClient<void>(`/api/auth/users/${encodeURIComponent(targetUsername)}`, { method: "DELETE" }),
    onSuccess: (_, targetUsername) => {
      setActionError("");
      setActionMessage(`Deleted user: ${targetUsername}`);
      if (resetTarget === targetUsername) {
        setResetTarget("");
        setResetPassword("");
      }
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: ({ targetUsername, newPassword, forceChangeOnNextLogin }: ResetPasswordPayload) =>
      apiClient<UserAdminSummary>(`/api/auth/users/${encodeURIComponent(targetUsername)}/reset-password`, {
        method: "POST",
        json: { new_password: newPassword, force_change_on_next_login: forceChangeOnNextLogin },
      }),
    onSuccess: (user) => {
      setActionError("");
      setActionMessage(
        `Password reset: ${user.username} (${user.must_change_password ? "must change on next login" : "normal"})`,
      );
      setResetPassword("");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const auditLogs = useMemo(() => auditLogsQuery.data ?? [], [auditLogsQuery.data]);
  const selfUsername = meQuery.data?.username ?? "";

  const filteredUsers = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return [...users]
      .filter((user) => {
        if (keyword && !user.username.toLowerCase().includes(keyword)) return false;
        if (roleFilter !== "all" && user.role !== roleFilter) return false;
        if (statusFilter === "active" && !user.is_active) return false;
        if (statusFilter === "inactive" && user.is_active) return false;
        if (statusFilter === "must_change" && !user.must_change_password) return false;
        return true;
      })
      .sort((a, b) => a.username.localeCompare(b.username));
  }, [users, search, roleFilter, statusFilter]);

  const roleChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const user of users) map.set(user.role, (map.get(user.role) ?? 0) + 1);
    return Array.from(map.entries()).map(([name, value]) => ({ name: prettyRole(name), value }));
  }, [users]);

  const statusChartData = useMemo(() => {
    let active = 0;
    let inactive = 0;
    let mustChange = 0;
    for (const user of users) {
      if (user.is_active) active += 1;
      else inactive += 1;
      if (user.must_change_password) mustChange += 1;
    }
    return [
      { name: "Active", value: active },
      { name: "Inactive", value: inactive },
      { name: "Must Change", value: mustChange },
    ];
  }, [users]);

  const actionChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of auditLogs) map.set(log.action, (map.get(log.action) ?? 0) + 1);
    return Array.from(map.entries())
      .map(([action, count]) => ({ action: action.length > 24 ? `${action.slice(0, 24)}...` : action, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [auditLogs]);

  const anyMutationPending =
    createUserMutation.isPending ||
    updateStatusMutation.isPending ||
    updateRoleMutation.isPending ||
    deleteUserMutation.isPending ||
    resetPasswordMutation.isPending;

  function handleCreateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionMessage("");
    setActionError("");
    createUserMutation.mutate({
      username: username.trim(),
      password,
      role,
      is_active: isActive,
      must_change_password: mustChangeOnCreate,
    });
  }

  function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionMessage("");
    setActionError("");
    if (!resetTarget) return setActionError("Please select target user");
    if (!resetPassword.trim()) return setActionError("Please enter temporary password");
    resetPasswordMutation.mutate({
      targetUsername: resetTarget,
      newPassword: resetPassword,
      forceChangeOnNextLogin: resetForceChange,
    });
  }

  return (
    <section className="grid gap-6">
      <Card className="overflow-hidden border-slate-200 bg-white">
        <div className="bg-[linear-gradient(120deg,#0f172a_0%,#1d4ed8_55%,#22c55e_100%)] px-6 py-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-100">Admin Console</p>
          <h2 className="mt-2 text-3xl font-bold text-white">Identity & Access Control Center</h2>
          <p className="mt-2 max-w-3xl text-sm text-blue-100/95">Manage users, roles, status, resets, and audit visibility in one place.</p>
        </div>
        <CardContent className="grid gap-4 p-6 md:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="text-xs text-slate-500">Admin</p><p className="mt-1 text-sm font-semibold text-slate-900">{selfUsername || "..."}</p></div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="text-xs text-slate-500">Users</p><p className="mt-1 text-2xl font-bold text-slate-900">{users.length}</p></div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="text-xs text-slate-500">Active</p><p className="mt-1 text-2xl font-bold text-emerald-700">{statusChartData[0]?.value ?? 0}</p></div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="text-xs text-slate-500">Audit Events</p><p className="mt-1 text-2xl font-bold text-blue-700">{auditLogs.length}</p></div>
        </CardContent>
      </Card>

      {actionMessage ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{actionMessage}</p> : null}
      {actionError ? <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</p> : null}

      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <Card className="border-slate-200 bg-white">
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><UserPlus className="h-4 w-4 text-blue-700" />Create User</CardTitle><CardDescription>Provision account with role and password policy flags.</CardDescription></CardHeader>
          <CardContent>
            <form className="grid gap-3 md:grid-cols-2" onSubmit={handleCreateUser}>
              <div className="space-y-2"><label className="text-sm font-medium">Username</label><Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="new username" required minLength={3} /></div>
              <div className="space-y-2"><label className="text-sm font-medium">Temporary Password</label><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="strong password" required minLength={10} /></div>
              <div className="space-y-2"><label className="text-sm font-medium">Role</label><select className="flex h-9 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-sm" value={role} onChange={(e) => setRole(e.target.value)}><option value="user">user</option><option value="operator">operator</option><option value="admin">admin</option></select></div>
              <div className="flex items-end"><label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 rounded border border-input" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />Active account</label></div>
              <div className="flex items-end md:col-span-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 rounded border border-input" checked={mustChangeOnCreate} onChange={(e) => setMustChangeOnCreate(e.target.checked)} />Force password change on first login</label></div>
              <div className="md:col-span-2"><Button type="submit" disabled={createUserMutation.isPending}>{createUserMutation.isPending ? "Creating..." : "Create user"}</Button></div>
            </form>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><UserCog className="h-4 w-4 text-blue-700" />Reset Password Console</CardTitle><CardDescription>Target user + temporary password + force change flag.</CardDescription></CardHeader>
          <CardContent>
            <form className="grid gap-3" onSubmit={handleResetPassword}>
              <div className="space-y-2"><label className="text-sm font-medium">Target Username</label><select className="flex h-9 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-sm" value={resetTarget} onChange={(e) => setResetTarget(e.target.value)}><option value="">Select user</option>{users.map((user) => <option key={user.username} value={user.username}>{user.username}</option>)}</select></div>
              <div className="space-y-2"><label className="text-sm font-medium">New Temporary Password</label><Input type="password" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} placeholder="policy enforced" minLength={10} /></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 rounded border border-input" checked={resetForceChange} onChange={(e) => setResetForceChange(e.target.checked)} />Force change on next login</label>
              <div><Button type="submit" disabled={resetPasswordMutation.isPending || !resetTarget}>{resetPasswordMutation.isPending ? "Resetting..." : "Reset password"}</Button></div>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="border-slate-200 bg-white">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Users className="h-4 w-4 text-blue-700" />Role Distribution</CardTitle></CardHeader>
          <CardContent><div className="h-[260px]">{roleChartData.length === 0 ? <p className="text-sm text-muted-foreground">No user data.</p> : <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={roleChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={82} label>{roleChartData.map((entry, idx) => <Cell key={entry.name} fill={roleColors[idx % roleColors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>}</div></CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Shield className="h-4 w-4 text-blue-700" />Account States</CardTitle></CardHeader>
          <CardContent><div className="h-[260px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={statusChartData} margin={{ top: 10, right: 8, left: 0, bottom: 8 }}><CartesianGrid strokeDasharray="4 4" stroke="#dbe4ef" /><XAxis dataKey="name" stroke="#64748b" /><YAxis stroke="#64748b" /><Tooltip /><Bar dataKey="value" radius={[6, 6, 0, 0]} fill="#2563eb" /></BarChart></ResponsiveContainer></div></CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Activity className="h-4 w-4 text-blue-700" />Top Audit Actions</CardTitle></CardHeader>
          <CardContent><div className="h-[260px]">{actionChartData.length === 0 ? <p className="text-sm text-muted-foreground">No audit data.</p> : <ResponsiveContainer width="100%" height="100%"><BarChart data={actionChartData} margin={{ top: 10, right: 8, left: 0, bottom: 20 }}><CartesianGrid strokeDasharray="4 4" stroke="#dbe4ef" /><XAxis dataKey="action" angle={-25} interval={0} textAnchor="end" height={80} stroke="#64748b" /><YAxis stroke="#64748b" /><Tooltip /><Bar dataKey="count" radius={[6, 6, 0, 0]} fill="#0ea5e9" /></BarChart></ResponsiveContainer>}</div></CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 bg-white">
        <CardHeader><CardTitle>Current Users</CardTitle><CardDescription>Filter, edit role, activate/deactivate, reset, and delete accounts.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr]">
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search username" />
            <select className="flex h-9 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-sm" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}><option value="all">All roles</option><option value="admin">admin</option><option value="operator">operator</option><option value="user">user</option></select>
            <select className="flex h-9 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}><option value="all">All status</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="must_change">Must change password</option></select>
          </div>

          {usersQuery.isPending ? (
            <p className="text-sm text-muted-foreground">Loading users...</p>
          ) : usersQuery.isError ? (
            <p className="text-sm text-red-600">{getErrorMessage(usersQuery.error)}</p>
          ) : filteredUsers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No users matched your filter.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead><tr className="border-b border-slate-200 bg-slate-50"><th className="px-2 py-2 text-left font-semibold">Username</th><th className="px-2 py-2 text-left font-semibold">Role</th><th className="px-2 py-2 text-left font-semibold">Status</th><th className="px-2 py-2 text-left font-semibold">Password State</th><th className="px-2 py-2 text-right font-semibold">Actions</th></tr></thead>
                <tbody>
                  {filteredUsers.map((user, index) => {
                    const isSelf = selfUsername === user.username;
                    const draftedRole = roleDrafts[user.username] ?? user.role;
                    const selfDemotion = isSelf && draftedRole !== "admin";
                    return (
                      <tr key={user.username} className={cn("border-b border-slate-100", index % 2 === 0 ? "bg-white" : "bg-slate-50/50")}>
                        <td className="px-2 py-3">{user.username}</td>
                        <td className="px-2 py-3"><div className="flex items-center gap-2"><select className="h-8 rounded-md border border-input px-2 text-xs" value={draftedRole} onChange={(e) => setRoleDrafts((prev) => ({ ...prev, [user.username]: e.target.value }))} disabled={anyMutationPending}><option value="user">user</option><option value="operator">operator</option><option value="admin">admin</option></select><Button variant="outline" size="sm" disabled={anyMutationPending || draftedRole === user.role || selfDemotion} onClick={() => updateRoleMutation.mutate({ targetUsername: user.username, nextRole: draftedRole })}>Set role</Button></div></td>
                        <td className="px-2 py-3"><span className={user.is_active ? "rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-800" : "rounded-full bg-slate-200 px-2 py-1 text-xs text-slate-700"}>{user.is_active ? "active" : "inactive"}</span></td>
                        <td className="px-2 py-3"><span className={user.must_change_password ? "rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-800" : "rounded-full bg-slate-200 px-2 py-1 text-xs text-slate-700"}>{user.must_change_password ? "must-change" : "normal"}</span></td>
                        <td className="px-2 py-3 text-right"><div className="flex justify-end gap-2"><Button variant="outline" size="sm" disabled={anyMutationPending || (isSelf && user.is_active)} onClick={() => updateStatusMutation.mutate({ targetUsername: user.username, active: !user.is_active })}>{user.is_active ? "Deactivate" : "Activate"}</Button><Button variant="outline" size="sm" disabled={anyMutationPending} onClick={() => { setResetTarget(user.username); setResetForceChange(true); }}>Reset...</Button><Button variant="ghost" size="sm" className="text-red-700 hover:bg-red-50 hover:text-red-800" disabled={anyMutationPending || isSelf} onClick={() => { const ok = window.confirm(`Delete user \"${user.username}\"?`); if (ok) deleteUserMutation.mutate(user.username); }}>Delete</Button></div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-white">
        <CardHeader><CardTitle>Recent Admin Audit Logs</CardTitle><CardDescription>who / when / what for admin actions</CardDescription></CardHeader>
        <CardContent>
          {auditLogsQuery.isPending ? (
            <p className="text-sm text-muted-foreground">Loading audit logs...</p>
          ) : auditLogsQuery.isError ? (
            <p className="text-sm text-red-600">{getErrorMessage(auditLogsQuery.error)}</p>
          ) : auditLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No audit logs.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead><tr className="border-b border-slate-200 bg-slate-50"><th className="px-2 py-2 text-left font-semibold">Time</th><th className="px-2 py-2 text-left font-semibold">Actor</th><th className="px-2 py-2 text-left font-semibold">Action</th><th className="px-2 py-2 text-left font-semibold">Target</th><th className="px-2 py-2 text-left font-semibold">Source IP</th><th className="px-2 py-2 text-left font-semibold">Details</th></tr></thead>
                <tbody>
                  {auditLogs.map((log, index) => (
                    <tr key={log.id} className={cn("border-b border-slate-100", index % 2 === 0 ? "bg-white" : "bg-slate-50/50")}>
                      <td className="whitespace-nowrap px-2 py-3">{new Date(log.created_at).toLocaleString()}</td>
                      <td className="px-2 py-3">{log.actor_username}</td>
                      <td className="px-2 py-3">{log.action}</td>
                      <td className="px-2 py-3">{log.target_username ?? "-"}</td>
                      <td className="px-2 py-3">{log.source_ip ?? "-"}</td>
                      <td className="px-2 py-3 text-xs text-muted-foreground">{log.details ? JSON.stringify(log.details) : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
