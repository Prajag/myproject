"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/apiClient";

type UserPrincipal = {
  username: string;
  role: string;
  must_change_password: boolean;
};

type WorkOrder = {
  id: number;
  order_code: string;
  title: string;
  description: string | null;
  status: "new" | "in_progress" | "blocked" | "done";
  priority: "low" | "normal" | "high" | "urgent";
  created_by: string;
  assignee: string | null;
  created_at: string;
  updated_at: string;
};

type WorkOrderListResponse = {
  items: WorkOrder[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
};

type CreateWorkOrderPayload = {
  order_code: string;
  title: string;
  description?: string;
  priority: WorkOrder["priority"];
  assignee?: string;
};

type FilterState = {
  status: "all" | WorkOrder["status"];
  priority: "all" | WorkOrder["priority"];
  assignee: string;
  search: string;
};

const pageSize = 10;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Request failed";
}

function statusBadgeClass(status: WorkOrder["status"]): string {
  switch (status) {
    case "new":
      return "bg-slate-100 text-slate-700";
    case "in_progress":
      return "bg-blue-100 text-blue-800";
    case "blocked":
      return "bg-amber-100 text-amber-800";
    case "done":
      return "bg-emerald-100 text-emerald-800";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

function priorityBadgeClass(priority: WorkOrder["priority"]): string {
  switch (priority) {
    case "low":
      return "bg-slate-100 text-slate-700";
    case "normal":
      return "bg-blue-100 text-blue-800";
    case "high":
      return "bg-orange-100 text-orange-800";
    case "urgent":
      return "bg-red-100 text-red-800";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

export function WorkOrdersClient() {
  const queryClient = useQueryClient();
  const [orderCode, setOrderCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<WorkOrder["priority"]>("normal");
  const [assignee, setAssignee] = useState("");

  const [filterStatusInput, setFilterStatusInput] = useState<FilterState["status"]>("all");
  const [filterPriorityInput, setFilterPriorityInput] = useState<FilterState["priority"]>("all");
  const [filterAssigneeInput, setFilterAssigneeInput] = useState("");
  const [filterSearchInput, setFilterSearchInput] = useState("");
  const [filters, setFilters] = useState<FilterState>({
    status: "all",
    priority: "all",
    assignee: "",
    search: "",
  });
  const [page, setPage] = useState(1);

  const [statusDrafts, setStatusDrafts] = useState<Record<number, WorkOrder["status"]>>({});
  const [assigneeDrafts, setAssigneeDrafts] = useState<Record<number, string>>({});
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const meQuery = useQuery({
    queryKey: ["auth-me"],
    queryFn: () => apiClient<UserPrincipal>("/api/auth/me", { cache: "no-store" }),
  });

  const workOrdersQuery = useQuery({
    queryKey: ["work-orders", page, filters],
    queryFn: () => {
      const params = new URLSearchParams();
      params.set("limit", String(pageSize));
      params.set("offset", String((page - 1) * pageSize));
      if (filters.status !== "all") {
        params.set("status", filters.status);
      }
      if (filters.priority !== "all") {
        params.set("priority", filters.priority);
      }
      if (filters.assignee) {
        params.set("assignee", filters.assignee);
      }
      if (filters.search) {
        params.set("search", filters.search);
      }
      return apiClient<WorkOrderListResponse>(`/api/work-orders?${params.toString()}`, { cache: "no-store" });
    },
  });

  const canManageWorkOrders = meQuery.data?.role === "admin" || meQuery.data?.role === "operator";

  const createWorkOrderMutation = useMutation({
    mutationFn: (payload: CreateWorkOrderPayload) =>
      apiClient<WorkOrder>("/api/work-orders", {
        method: "POST",
        json: payload,
      }),
    onSuccess: (workOrder) => {
      setActionError("");
      setActionMessage(`Created work order ${workOrder.order_code}`);
      setOrderCode("");
      setTitle("");
      setDescription("");
      setPriority("normal");
      setAssignee("");
      queryClient.invalidateQueries({ queryKey: ["work-orders"] });
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: number; nextStatus: WorkOrder["status"] }) =>
      apiClient<WorkOrder>(`/api/work-orders/${id}/status`, {
        method: "PATCH",
        json: { status: nextStatus },
      }),
    onSuccess: (workOrder) => {
      setActionError("");
      setActionMessage(`Updated ${workOrder.order_code} -> ${workOrder.status}`);
      queryClient.invalidateQueries({ queryKey: ["work-orders"] });
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const updateAssigneeMutation = useMutation({
    mutationFn: ({ id, nextAssignee }: { id: number; nextAssignee: string }) =>
      apiClient<WorkOrder>(`/api/work-orders/${id}/assignee`, {
        method: "PATCH",
        json: {
          assignee: nextAssignee.trim() || null,
        },
      }),
    onSuccess: (workOrder) => {
      setActionError("");
      setActionMessage(`Updated assignee for ${workOrder.order_code}`);
      queryClient.invalidateQueries({ queryKey: ["work-orders"] });
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const deleteWorkOrderMutation = useMutation({
    mutationFn: (id: number) =>
      apiClient<void>(`/api/work-orders/${id}`, {
        method: "DELETE",
      }),
    onSuccess: (_, id) => {
      setActionError("");
      setActionMessage(`Deleted work order #${id}`);
      queryClient.invalidateQueries({ queryKey: ["work-orders"] });
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  function handleCreateWorkOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionMessage("");
    setActionError("");

    createWorkOrderMutation.mutate({
      order_code: orderCode.trim(),
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      assignee: assignee.trim() || undefined,
    });
  }

  function handleApplyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setFilters({
      status: filterStatusInput,
      priority: filterPriorityInput,
      assignee: filterAssigneeInput.trim(),
      search: filterSearchInput.trim(),
    });
  }

  const total = workOrdersQuery.data?.total ?? 0;
  const items = workOrdersQuery.data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const hasMore = workOrdersQuery.data?.has_more ?? false;

  return (
    <section className="grid gap-6">
      <Card className="border-white/80 bg-white/90">
        <CardHeader>
          <CardTitle>Work Orders</CardTitle>
          <CardDescription>Create and manage work orders with filters, search, and pagination.</CardDescription>
        </CardHeader>
        <CardContent>
          {actionMessage ? <p className="mb-3 text-sm text-emerald-700">{actionMessage}</p> : null}
          {actionError ? <p className="mb-3 text-sm text-red-600">{actionError}</p> : null}

          {!canManageWorkOrders ? (
            <p className="text-sm text-muted-foreground">
              You can view work orders. Create/update/delete requires role <code>admin</code> or <code>operator</code>.
            </p>
          ) : (
            <form className="grid gap-3 md:grid-cols-2" onSubmit={handleCreateWorkOrder}>
              <div className="space-y-2">
                <label className="text-sm font-medium">Order code</label>
                <Input
                  value={orderCode}
                  onChange={(event) => setOrderCode(event.target.value)}
                  placeholder="WO-2026-0001"
                  maxLength={40}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Title</label>
                <Input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Short title"
                  maxLength={200}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Priority</label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                  value={priority}
                  onChange={(event) => setPriority(event.target.value as WorkOrder["priority"])}
                >
                  <option value="low">low</option>
                  <option value="normal">normal</option>
                  <option value="high">high</option>
                  <option value="urgent">urgent</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Assignee (optional)</label>
                <Input
                  value={assignee}
                  onChange={(event) => setAssignee(event.target.value)}
                  placeholder="username"
                  maxLength={100}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">Description (optional)</label>
                <textarea
                  className="min-h-[96px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Description..."
                  maxLength={1000}
                />
              </div>
              <div className="md:col-span-2">
                <Button type="submit" disabled={createWorkOrderMutation.isPending}>
                  {createWorkOrderMutation.isPending ? "Creating..." : "Create work order"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Card className="border-white/80 bg-white/90">
        <CardHeader>
          <CardTitle>Search & Filters</CardTitle>
          <CardDescription>Filter by status, priority, assignee, and text search.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 md:grid-cols-4" onSubmit={handleApplyFilters}>
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                value={filterStatusInput}
                onChange={(event) => setFilterStatusInput(event.target.value as FilterState["status"])}
              >
                <option value="all">all</option>
                <option value="new">new</option>
                <option value="in_progress">in_progress</option>
                <option value="blocked">blocked</option>
                <option value="done">done</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Priority</label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                value={filterPriorityInput}
                onChange={(event) => setFilterPriorityInput(event.target.value as FilterState["priority"])}
              >
                <option value="all">all</option>
                <option value="low">low</option>
                <option value="normal">normal</option>
                <option value="high">high</option>
                <option value="urgent">urgent</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Assignee</label>
              <Input
                value={filterAssigneeInput}
                onChange={(event) => setFilterAssigneeInput(event.target.value)}
                placeholder="username"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Search</label>
              <Input
                value={filterSearchInput}
                onChange={(event) => setFilterSearchInput(event.target.value)}
                placeholder="code/title/description"
              />
            </div>
            <div className="md:col-span-4 flex gap-2">
              <Button type="submit">Apply filters</Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setFilterStatusInput("all");
                  setFilterPriorityInput("all");
                  setFilterAssigneeInput("");
                  setFilterSearchInput("");
                  setFilters({
                    status: "all",
                    priority: "all",
                    assignee: "",
                    search: "",
                  });
                  setPage(1);
                }}
              >
                Reset
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-white/80 bg-white/90">
        <CardHeader>
          <CardTitle>Current Work Orders</CardTitle>
          <CardDescription>
            {canManageWorkOrders ? "You can update status, assignee, and delete." : "Read-only access."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {workOrdersQuery.isPending ? (
            <p className="text-sm text-muted-foreground">Loading work orders...</p>
          ) : workOrdersQuery.isError ? (
            <p className="text-sm text-red-600">{getErrorMessage(workOrdersQuery.error)}</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-muted-foreground">No work orders found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="px-2 py-2 text-left font-semibold">Code</th>
                    <th className="px-2 py-2 text-left font-semibold">Title</th>
                    <th className="px-2 py-2 text-left font-semibold">Priority</th>
                    <th className="px-2 py-2 text-left font-semibold">Status</th>
                    <th className="px-2 py-2 text-left font-semibold">Assignee</th>
                    <th className="px-2 py-2 text-left font-semibold">Created by</th>
                    <th className="px-2 py-2 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((workOrder) => {
                    const nextStatus = statusDrafts[workOrder.id] ?? workOrder.status;
                    const nextAssignee = assigneeDrafts[workOrder.id] ?? (workOrder.assignee ?? "");
                    const isMutating =
                      updateStatusMutation.isPending ||
                      updateAssigneeMutation.isPending ||
                      deleteWorkOrderMutation.isPending;

                    return (
                      <tr key={workOrder.id} className="border-b align-top">
                        <td className="px-2 py-3 font-medium">{workOrder.order_code}</td>
                        <td className="px-2 py-3">
                          <p>{workOrder.title}</p>
                          {workOrder.description ? (
                            <p className="mt-1 max-w-[420px] text-xs text-muted-foreground">{workOrder.description}</p>
                          ) : null}
                        </td>
                        <td className="px-2 py-3">
                          <span className={`rounded-full px-2 py-1 text-xs ${priorityBadgeClass(workOrder.priority)}`}>
                            {workOrder.priority}
                          </span>
                        </td>
                        <td className="px-2 py-3">
                          <span className={`rounded-full px-2 py-1 text-xs ${statusBadgeClass(workOrder.status)}`}>
                            {workOrder.status}
                          </span>
                        </td>
                        <td className="px-2 py-3">{workOrder.assignee ?? "-"}</td>
                        <td className="px-2 py-3">{workOrder.created_by}</td>
                        <td className="px-2 py-3 text-right">
                          {canManageWorkOrders ? (
                            <div className="flex flex-wrap justify-end gap-2">
                              <select
                                className="h-8 rounded-md border border-input px-2 text-xs"
                                value={nextStatus}
                                onChange={(event) =>
                                  setStatusDrafts((previous) => ({
                                    ...previous,
                                    [workOrder.id]: event.target.value as WorkOrder["status"],
                                  }))
                                }
                                disabled={isMutating}
                              >
                                <option value="new">new</option>
                                <option value="in_progress">in_progress</option>
                                <option value="blocked">blocked</option>
                                <option value="done">done</option>
                              </select>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isMutating || nextStatus === workOrder.status}
                                onClick={() => updateStatusMutation.mutate({ id: workOrder.id, nextStatus })}
                              >
                                Status
                              </Button>
                              <Input
                                className="h-8 w-32"
                                value={nextAssignee}
                                onChange={(event) =>
                                  setAssigneeDrafts((previous) => ({
                                    ...previous,
                                    [workOrder.id]: event.target.value,
                                  }))
                                }
                                placeholder="assignee"
                                disabled={isMutating}
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isMutating || nextAssignee.trim() === (workOrder.assignee ?? "")}
                                onClick={() =>
                                  updateAssigneeMutation.mutate({
                                    id: workOrder.id,
                                    nextAssignee,
                                  })
                                }
                              >
                                Assign
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-red-700 hover:bg-red-50 hover:text-red-800"
                                disabled={isMutating}
                                onClick={() => {
                                  const confirmed = window.confirm(
                                    `Delete work order "${workOrder.order_code}"?`,
                                  );
                                  if (!confirmed) {
                                    return;
                                  }
                                  deleteWorkOrderMutation.mutate(workOrder.id);
                                }}
                              >
                                Delete
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Total: {total} items | Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || workOrdersQuery.isPending}
                onClick={() => setPage((previous) => Math.max(1, previous - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!hasMore || workOrdersQuery.isPending}
                onClick={() => setPage((previous) => previous + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
