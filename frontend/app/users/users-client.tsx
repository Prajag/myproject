"use client";

import { useQuery } from "@tanstack/react-query";
import { Search, UserCheck2, Users } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import { AppShell } from "@/components/dashboard/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/apiClient";
import type { UserAdminSummary } from "@/lib/business-types";

const statuses = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "inactive", label: "Inactive" },
  { key: "must_change", label: "Must Change" },
] as const;

export function UsersClient() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<(typeof statuses)[number]["key"]>("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const deferredQuery = useDeferredValue(query);

  const usersQuery = useQuery({
    queryKey: ["business-users-page"],
    queryFn: () => apiClient<UserAdminSummary[]>("/api/auth/users", { cache: "no-store" }),
  });

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const filteredUsers = useMemo(() => {
    const keyword = deferredQuery.trim().toLowerCase();
    return users.filter((user) => {
      if (keyword && !user.username.toLowerCase().includes(keyword)) return false;
      if (status === "active" && !user.is_active) return false;
      if (status === "inactive" && user.is_active) return false;
      if (status === "must_change" && !user.must_change_password) return false;
      if (roleFilter !== "all" && user.role !== roleFilter) return false;
      return true;
    });
  }, [users, deferredQuery, status, roleFilter]);

  const roles = Array.from(new Set(users.map((user) => user.role))).sort();

  return (
    <AppShell
      title="Users"
      description="This page now reads from the real user-management business endpoint so its role, status, and password-policy signals match the existing admin module."
    >
      <Card className="surface-panel border-border/60 bg-card/85">
        <CardHeader>
          <CardTitle>Directory Controls</CardTitle>
          <CardDescription>Filter the real auth/users dataset by search text, status, and role.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative max-w-xl flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search username" className="pl-10" />
          </div>
          <div className="flex flex-wrap gap-2">
            {statuses.map((item) => (
              <Button key={item.key} type="button" variant={status === item.key ? "default" : "outline"} className="rounded-full" onClick={() => setStatus(item.key)}>
                {item.label}
              </Button>
            ))}
            <select className="h-9 rounded-full border border-input bg-background px-3 text-sm" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
              <option value="all">All roles</option>
              {roles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      <section className="grid gap-4 md:grid-cols-4">
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader className="pb-3"><CardDescription>Total users</CardDescription><CardTitle className="text-3xl">{users.length}</CardTitle></CardHeader></Card>
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader className="pb-3"><CardDescription>Active</CardDescription><CardTitle className="text-3xl">{users.filter((user) => user.is_active).length}</CardTitle></CardHeader></Card>
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader className="pb-3"><CardDescription>Inactive</CardDescription><CardTitle className="text-3xl">{users.filter((user) => !user.is_active).length}</CardTitle></CardHeader></Card>
        <Card className="surface-panel border-border/60 bg-card/85"><CardHeader className="pb-3"><CardDescription>Must change password</CardDescription><CardTitle className="text-3xl">{users.filter((user) => user.must_change_password).length}</CardTitle></CardHeader></Card>
      </section>

      <Card className="surface-panel border-border/60 bg-card/85">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users className="h-4 w-4 text-primary" />Business User Directory</CardTitle>
          <CardDescription>Read-only view of the existing user-admin module. Use the legacy admin page for mutations until we migrate those actions too.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-2xl border border-border/60">
            <table className="min-w-full text-sm">
              <thead className="bg-secondary/70 text-left text-muted-foreground"><tr><th className="px-4 py-3 font-medium">Username</th><th className="px-4 py-3 font-medium">Role</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Password Policy</th></tr></thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.username} className="border-t border-border/60">
                    <td className="px-4 py-3 font-medium">{user.username}</td>
                    <td className="px-4 py-3">{user.role}</td>
                    <td className="px-4 py-3"><span className={user.is_active ? "text-emerald-600" : "text-rose-600"}>{user.is_active ? "Active" : "Inactive"}</span></td>
                    <td className="px-4 py-3 text-muted-foreground">{user.must_change_password ? "Must change on next login" : "Normal"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!filteredUsers.length ? <div className="mt-4 flex items-center gap-2 rounded-2xl border border-dashed border-border/70 bg-background/70 px-4 py-5 text-sm text-muted-foreground"><UserCheck2 className="h-4 w-4" />No users match the current filters.</div> : null}
        </CardContent>
      </Card>
    </AppShell>
  );
}
