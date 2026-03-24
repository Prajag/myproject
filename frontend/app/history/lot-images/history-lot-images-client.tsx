"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { BarChart3, Database, ImageIcon, Search, Table2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/apiClient";
import { cn } from "@/lib/utils";

type LookupOption = {
  text: string;
  value: string;
};

type QueryType = "lot" | "assy";

type HistoryLookupResponse = {
  query_type: QueryType;
  requested_ids: string[];
  rows: Array<Record<string, unknown>>;
};

type LotHistoryResponse = {
  lot_id: string;
  rows: Array<Record<string, unknown>>;
};

type AssemblyHistoryResponse = {
  assy_num: string;
  rows: Array<Record<string, unknown>>;
};

type TopTabId = "properties" | "attributes" | "images" | "future" | "history";

const topTabs: Array<{ id: TopTabId; label: string }> = [
  { id: "properties", label: "Properties" },
  { id: "attributes", label: "Attributes" },
  { id: "images", label: "Images" },
  { id: "future", label: "Future Activities" },
  { id: "history", label: "History Details" },
];

const TABLE_RENDER_LIMIT = 300;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Request failed";
}

function getHeaders(rows: Array<Record<string, unknown>>): string[] {
  const ordered = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      ordered.add(key);
    }
  }
  return Array.from(ordered);
}

function toColumnLabel(key: string): string {
  return key.replaceAll("_", " ").toUpperCase();
}

function parseNumeric(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value !== "string") {
    return null;
  }

  const cleaned = value.replaceAll(",", "").trim();
  if (!cleaned) {
    return null;
  }
  const numeric = Number(cleaned);
  return Number.isFinite(numeric) ? numeric : null;
}

function renderCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "-";
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function ResultTable({
  title,
  rows,
  emptyText,
}: {
  title: string;
  rows: Array<Record<string, unknown>>;
  emptyText: string;
}) {
  const headers = useMemo(() => getHeaders(rows), [rows]);
  const visibleRows = rows.slice(0, TABLE_RENDER_LIMIT);

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>
          {rows.length} rows{rows.length > TABLE_RENDER_LIMIT ? ` (showing first ${TABLE_RENDER_LIMIT})` : ""}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          <div className="overflow-auto rounded-xl border border-slate-200">
            <table className="min-w-full text-xs">
              <thead className="sticky top-0 z-10 bg-slate-100/95 backdrop-blur">
                <tr>
                  {headers.map((header) => (
                    <th key={header} className="whitespace-nowrap border-b border-slate-200 px-2 py-2 text-left font-semibold text-slate-700">
                      {toColumnLabel(header)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row, rowIndex) => (
                  <tr key={rowIndex} className={cn("border-b border-slate-100 align-top", rowIndex % 2 === 0 ? "bg-white" : "bg-slate-50/60")}>
                    {headers.map((header) => (
                      <td key={`${rowIndex}-${header}`} className="max-w-[360px] whitespace-pre-wrap break-words px-2 py-2 font-mono text-[11px] text-slate-700">
                        {renderCell(row[header])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function HistoryLotImagesClient() {
  const [queryType, setQueryType] = useState<QueryType>("assy");
  const [activeTab, setActiveTab] = useState<TopTabId>("history");
  const [idsInput, setIdsInput] = useState("");
  const [lotDetailInput, setLotDetailInput] = useState("");
  const [assyDetailInput, setAssyDetailInput] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const processQuery = useQuery({
    queryKey: ["historydetails", "lot-images", "processes"],
    queryFn: () => apiClient<LookupOption[]>("/api/historydetails/lot-images/processes", { cache: "no-store" }),
    staleTime: 5 * 60 * 1000,
  });

  const filtersQuery = useQuery({
    queryKey: ["historydetails", "lot-images", "filters"],
    queryFn: () => apiClient<LookupOption[]>("/api/historydetails/lot-images/filters", { cache: "no-store" }),
    staleTime: 5 * 60 * 1000,
  });

  const lookupMutation = useMutation({
    mutationFn: (payload: { query_type: QueryType; ids: string[] }) =>
      apiClient<HistoryLookupResponse>("/api/historydetails/query", {
        method: "POST",
        json: payload,
      }),
    onSuccess: (result) => {
      setActionError("");
      setActionMessage(`Lookup done: ${result.rows.length} rows`);
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const lotHistoryMutation = useMutation({
    mutationFn: (lotId: string) =>
      apiClient<LotHistoryResponse>(`/api/historydetails/lot/${encodeURIComponent(lotId)}/history`, {
        cache: "no-store",
      }),
    onSuccess: (result) => {
      setActionError("");
      setActionMessage(`Lot ${result.lot_id}: ${result.rows.length} rows`);
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const assemblyHistoryMutation = useMutation({
    mutationFn: (assyNum: string) =>
      apiClient<AssemblyHistoryResponse>(`/api/historydetails/assembly/${encodeURIComponent(assyNum)}/history`, {
        cache: "no-store",
      }),
    onSuccess: (result) => {
      setActionError("");
      setActionMessage(`Assembly ${result.assy_num}: ${result.rows.length} rows`);
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const lookupRows = useMemo(() => lookupMutation.data?.rows ?? [], [lookupMutation.data]);
  const lotHistoryRows = useMemo(() => lotHistoryMutation.data?.rows ?? [], [lotHistoryMutation.data]);
  const assemblyHistoryRows = useMemo(() => assemblyHistoryMutation.data?.rows ?? [], [assemblyHistoryMutation.data]);
  const detailRows = useMemo(
    () => (assemblyHistoryRows.length > 0 ? assemblyHistoryRows : lotHistoryRows),
    [assemblyHistoryRows, lotHistoryRows],
  );

  const processDistribution = useMemo(() => {
    const sourceRows = detailRows.length > 0 ? detailRows : lookupRows;
    const processCounter = new Map<string, number>();
    for (const row of sourceRows) {
      const processName = String(row.process ?? row.next_process ?? "UNKNOWN");
      processCounter.set(processName, (processCounter.get(processName) ?? 0) + 1);
    }

    return Array.from(processCounter.entries())
      .map(([process, count]) => ({
        process: process.length > 24 ? `${process.slice(0, 24)}...` : process,
        count,
      }))
      .sort((left, right) => right.count - left.count)
      .slice(0, 10);
  }, [detailRows, lookupRows]);

  const quantityTrend = useMemo(() => {
    const sourceRows = detailRows.length > 0 ? detailRows : lookupRows;
    return sourceRows
      .slice(0, 80)
      .map((row, index) => {
        const outQty = parseNumeric(row.out_qty ?? row.quantity);
        const inQty = parseNumeric(row.in_qty);
        return {
          seq: index + 1,
          out_qty: outQty ?? 0,
          in_qty: inQty ?? 0,
        };
      })
      .filter((item) => item.out_qty > 0 || item.in_qty > 0);
  }, [detailRows, lookupRows]);

  const isAnyRunning = lookupMutation.isPending || lotHistoryMutation.isPending || assemblyHistoryMutation.isPending;

  function handleLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionMessage("");
    setActionError("");

    const ids = idsInput
      .replaceAll(",", "\n")
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);

    lookupMutation.mutate({
      query_type: queryType,
      ids,
    });
  }

  function handleLotHistory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionMessage("");
    setActionError("");

    const lotId = lotDetailInput.trim();
    if (!lotId) {
      setActionError("Please enter lot ID");
      return;
    }
    lotHistoryMutation.mutate(lotId);
  }

  function handleAssemblyHistory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionMessage("");
    setActionError("");

    const assyNum = assyDetailInput.trim();
    if (!assyNum) {
      setActionError("Please enter assembly number");
      return;
    }
    assemblyHistoryMutation.mutate(assyNum);
  }

  function resetWorkspace() {
    setActionMessage("");
    setActionError("");
    setIdsInput("");
    setLotDetailInput("");
    setAssyDetailInput("");
    lookupMutation.reset();
    lotHistoryMutation.reset();
    assemblyHistoryMutation.reset();
  }

  return (
    <section className="grid gap-6">
      <Card className="overflow-hidden border-slate-200 bg-white">
        <div className="border-b border-blue-200 bg-[linear-gradient(120deg,#0f172a_0%,#0b4ad9_45%,#22c55e_100%)] px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-100">History Operations</p>
          <h2 className="mt-1 text-2xl font-bold text-white">History Details Control Center</h2>
          <p className="mt-1 text-sm text-blue-100/95">FastAPI-first workspace with high-density query, analytics, and table views.</p>
        </div>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap gap-2">
            {topTabs.map((tab) => (
              <Button
                key={tab.id}
                type="button"
                variant={activeTab === tab.id ? "default" : "outline"}
                className={cn(
                  "h-8 rounded-md px-3 text-xs",
                  activeTab === tab.id ? "bg-blue-700 hover:bg-blue-700" : "text-slate-600",
                )}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </Button>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Lookup Rows</p>
              <p className="text-2xl font-semibold text-slate-900">{lookupRows.length}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Lot History Rows</p>
              <p className="text-2xl font-semibold text-slate-900">{lotHistoryRows.length}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Assembly History Rows</p>
              <p className="text-2xl font-semibold text-slate-900">{assemblyHistoryRows.length}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Source</p>
              <p className="text-lg font-semibold text-blue-700">
                {assemblyHistoryRows.length > 0 ? "Assembly" : lotHistoryRows.length > 0 ? "Lot" : "Lookup"}
              </p>
            </div>
          </div>

          {actionMessage ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{actionMessage}</p> : null}
          {actionError ? <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</p> : null}
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Search className="h-4 w-4 text-blue-700" />
              Query Workspace
            </CardTitle>
            <CardDescription>Run latest lookup and full history queries in one panel.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form className="grid gap-3 rounded-xl border border-slate-200 p-4" onSubmit={handleLookup}>
              <p className="text-sm font-semibold text-slate-800">Latest Lookup</p>
              <div className="grid gap-3 md:grid-cols-[140px_1fr]">
                <select
                  className="h-10 rounded-md border border-input bg-white px-3 text-sm shadow-sm"
                  value={queryType}
                  onChange={(event) => setQueryType(event.target.value as QueryType)}
                >
                  <option value="assy">Assembly</option>
                  <option value="lot">Lot</option>
                </select>
                <textarea
                  className="min-h-[110px] w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-sm"
                  value={idsInput}
                  onChange={(event) => setIdsInput(event.target.value)}
                  placeholder={queryType === "lot" ? "LOT12345, LOT12346" : "507937, DL726BNX"}
                  required
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={isAnyRunning}>
                  {lookupMutation.isPending ? "Querying..." : "Run lookup"}
                </Button>
                <Button type="button" variant="outline" onClick={resetWorkspace} disabled={isAnyRunning}>
                  Clear
                </Button>
              </div>
            </form>

            <div className="grid gap-4 md:grid-cols-2">
              <form className="grid gap-3 rounded-xl border border-slate-200 p-4" onSubmit={handleLotHistory}>
                <p className="text-sm font-semibold text-slate-800">Lot Full History</p>
                <Input
                  value={lotDetailInput}
                  onChange={(event) => setLotDetailInput(event.target.value)}
                  placeholder="LOT ID"
                  autoComplete="off"
                />
                <Button type="submit" variant="outline" disabled={isAnyRunning}>
                  {lotHistoryMutation.isPending ? "Loading..." : "Load lot history"}
                </Button>
              </form>

              <form className="grid gap-3 rounded-xl border border-slate-200 p-4" onSubmit={handleAssemblyHistory}>
                <p className="text-sm font-semibold text-slate-800">Assembly Full History</p>
                <Input
                  value={assyDetailInput}
                  onChange={(event) => setAssyDetailInput(event.target.value)}
                  placeholder="Assembly number"
                  autoComplete="off"
                />
                <Button type="submit" variant="outline" disabled={isAnyRunning}>
                  {assemblyHistoryMutation.isPending ? "Loading..." : "Load assembly history"}
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Database className="h-4 w-4 text-blue-700" />
              Runtime Config
            </CardTitle>
            <CardDescription>Loaded through TanStack Query from FastAPI BFF.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                <ImageIcon className="h-4 w-4 text-slate-600" />
                Processes
              </p>
              {processQuery.isPending ? (
                <p className="text-sm text-muted-foreground">Loading process options...</p>
              ) : processQuery.isError ? (
                <p className="text-sm text-red-600">{getErrorMessage(processQuery.error)}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {processQuery.data?.map((item) => (
                    <span key={item.value} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700">
                      {item.text}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Table2 className="h-4 w-4 text-slate-600" />
                Filters
              </p>
              {filtersQuery.isPending ? (
                <p className="text-sm text-muted-foreground">Loading filter options...</p>
              ) : filtersQuery.isError ? (
                <p className="text-sm text-red-600">{getErrorMessage(filtersQuery.error)}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {filtersQuery.data?.map((item) => (
                    <span key={item.value} className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs text-blue-700">
                      {item.text}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <p className="text-xs text-slate-500">
              This page calls only BFF routes under <code>/api/historydetails/*</code>.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <BarChart3 className="h-4 w-4 text-blue-700" />
            Operational Analytics
          </CardTitle>
          <CardDescription>Realtime summary from current result set (Recharts).</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 xl:grid-cols-2">
          <div className="h-[300px] rounded-xl border border-slate-200 bg-slate-50 p-3">
            {processDistribution.length === 0 ? (
              <p className="text-sm text-muted-foreground">No data for process distribution yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={processDistribution} margin={{ top: 12, right: 16, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dbe4ef" />
                  <XAxis dataKey="process" interval={0} angle={-25} textAnchor="end" height={70} stroke="#64748b" />
                  <YAxis stroke="#64748b" />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="h-[300px] rounded-xl border border-slate-200 bg-slate-50 p-3">
            {quantityTrend.length === 0 ? (
              <p className="text-sm text-muted-foreground">No quantity trend found in current rows.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={quantityTrend} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
                  <defs>
                    <linearGradient id="qtyOut" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dbe4ef" />
                  <XAxis dataKey="seq" stroke="#64748b" />
                  <YAxis stroke="#64748b" />
                  <Tooltip />
                  <Area type="monotone" dataKey="out_qty" stroke="#0ea5e9" fill="url(#qtyOut)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6">
        <ResultTable
          title="Latest Lookup Result"
          rows={lookupRows}
          emptyText="Run lookup query to display result rows."
        />
        <ResultTable
          title="Detailed History Result"
          rows={detailRows}
          emptyText="Load lot or assembly full history to display detailed rows."
        />
      </div>
    </section>
  );
}
