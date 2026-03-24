"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Activity, Database, ImageIcon, Search, ShieldAlert } from "lucide-react";
import Image from "next/image";
import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/apiClient";

type LookupOption = {
  text: string;
  value: string;
};

type KillerLotListResponse = {
  kind: "hold" | "release";
  process: string | null;
  total: number;
  rows: Array<Record<string, unknown>>;
};

type KillerLotDetailResponse = {
  kind: "hold" | "release";
  lot_id: string;
  row: Record<string, unknown> | null;
};

type KillerLotImagesResponse = {
  lot_id: string;
  process: string | null;
  process_name: string | null;
  image_process: string | null;
  category: string | null;
  total: number;
  rows: Array<Record<string, unknown>>;
};

type DefectActionResponse = {
  requested_defect_name: string | null;
  matched_defect_name: string | null;
  exact_match: boolean;
  selections: Array<{
    type: string;
    shn_reason: string;
    shn_reason_description: string;
    actions: Array<{
      method_description: string;
      method_name: string;
      new_lot_template_steps: Array<{
        sequence: string;
        process: string;
        state: string;
        station_id: string;
        reply: string;
        proc_info_1: string;
        proc_info_2: string;
        proc_info_3: string;
      }>;
    }>;
  }>;
  available_defect_names: string[];
  low_fpy_selections: Array<Record<string, unknown>>;
};

type Mode = "hold" | "release";

const TABLE_LIMIT = 200;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Request failed";
}

function getHeaders(rows: Array<Record<string, unknown>>): string[] {
  const keys = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      keys.add(key);
    }
  }
  return Array.from(keys);
}

function renderCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "-";
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function toColumnLabel(key: string): string {
  return key.replaceAll("_", " ").toUpperCase();
}

export function SfaviKillerLotClient() {
  const [mode, setMode] = useState<Mode>("hold");
  const [processValue, setProcessValue] = useState("SFAVI");
  const [categoryValue, setCategoryValue] = useState("OutProcessedAbs");
  const [limitValue, setLimitValue] = useState(120);
  const [lotInput, setLotInput] = useState("");
  const [selectedDefectName, setSelectedDefectName] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const processQuery = useQuery({
    queryKey: ["sfavi-killer-lot", "processes"],
    queryFn: () => apiClient<LookupOption[]>("/api/sfavi-killer-lot/processes", { cache: "no-store" }),
    staleTime: 5 * 60 * 1000,
  });

  const categoriesQuery = useQuery({
    queryKey: ["sfavi-killer-lot", "categories"],
    queryFn: () => apiClient<LookupOption[]>("/api/sfavi-killer-lot/categories", { cache: "no-store" }),
    staleTime: 5 * 60 * 1000,
  });

  const defectKeysQuery = useQuery({
    queryKey: ["sfavi-killer-lot", "defect-actions", "keys"],
    queryFn: () => apiClient<string[]>("/api/sfavi-killer-lot/defect-actions/keys", { cache: "no-store" }),
    staleTime: 5 * 60 * 1000,
  });

  const listQuery = useQuery({
    queryKey: ["sfavi-killer-lot", "list", mode, processValue, limitValue],
    queryFn: () => {
      const params = new URLSearchParams();
      if (processValue.trim()) {
        params.set("process", processValue.trim());
      }
      params.set("limit", String(limitValue));
      return apiClient<KillerLotListResponse>(
        `/api/sfavi-killer-lot/${mode === "hold" ? "hold-lots" : "release-lots"}?${params.toString()}`,
        { cache: "no-store" },
      );
    },
  });

  const detailMutation = useMutation({
    mutationFn: (payload: { lotId: string; type: Mode }) => {
      const params = new URLSearchParams();
      if (processValue.trim()) {
        params.set("process", processValue.trim());
      }
      return apiClient<KillerLotDetailResponse>(
        `/api/sfavi-killer-lot/${payload.type === "hold" ? "hold-lot" : "release-lot"}/${encodeURIComponent(payload.lotId)}?${params.toString()}`,
        { cache: "no-store" },
      );
    },
    onSuccess: (result) => {
      setActionError("");
      if (result.row) {
        setActionMessage(`${result.kind.toUpperCase()} detail loaded: ${result.lot_id}`);
      } else {
        setActionMessage(`Lot ${result.lot_id} not found in ${result.kind} flow`);
      }
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const imagesMutation = useMutation({
    mutationFn: (lotId: string) => {
      const params = new URLSearchParams();
      if (processValue.trim()) {
        params.set("process", processValue.trim());
      }
      if (categoryValue.trim()) {
        params.set("category", categoryValue.trim());
      }
      params.set("limit", "120");
      return apiClient<KillerLotImagesResponse>(`/api/sfavi-killer-lot/lot/${encodeURIComponent(lotId)}/images?${params.toString()}`, {
        cache: "no-store",
      });
    },
    onSuccess: (result) => {
      setActionError("");
      setActionMessage(`Loaded ${result.total} images for lot ${result.lot_id}`);
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const defectActionMutation = useMutation({
    mutationFn: (defectName: string) =>
      apiClient<DefectActionResponse>(`/api/sfavi-killer-lot/defect-actions?defect_name=${encodeURIComponent(defectName)}`, {
        cache: "no-store",
      }),
    onSuccess: (result) => {
      setActionError("");
      setActionMessage(`Action flow loaded: ${result.matched_defect_name ?? "DEFAULT"}`);
    },
    onError: (error) => {
      setActionMessage("");
      setActionError(getErrorMessage(error));
    },
  });

  const listRows = useMemo(() => listQuery.data?.rows ?? [], [listQuery.data]);
  const detailRow = detailMutation.data?.row ?? null;
  const imageRows = useMemo(() => imagesMutation.data?.rows ?? [], [imagesMutation.data]);
  const defectActionData = defectActionMutation.data;

  const listHeaders = useMemo(() => getHeaders(listRows), [listRows]);
  const visibleRows = listRows.slice(0, TABLE_LIMIT);

  const stateDistribution = useMemo(() => {
    const countMap = new Map<string, number>();
    for (const row of listRows) {
      const state = String(row.state ?? row.state_id ?? "UNKNOWN");
      countMap.set(state, (countMap.get(state) ?? 0) + 1);
    }
    return Array.from(countMap.entries())
      .map(([state, count]) => ({
        state: state.length > 28 ? `${state.slice(0, 28)}...` : state,
        count,
      }))
      .sort((left, right) => right.count - left.count)
      .slice(0, 12);
  }, [listRows]);

  const eventTrend = useMemo(() => {
    const countMap = new Map<string, number>();
    for (const row of listRows) {
      const eventTime = String(row.event_time ?? "");
      const day = eventTime.split(" ")[0] || "N/A";
      countMap.set(day, (countMap.get(day) ?? 0) + 1);
    }
    return Array.from(countMap.entries())
      .map(([day, count]) => ({ day, count }))
      .slice(0, 20);
  }, [listRows]);

  const defectDistribution = useMemo(() => {
    const countMap = new Map<string, number>();
    for (const row of imageRows) {
      const defect = String(row.defect_code ?? row.defect_name ?? "UNKNOWN");
      countMap.set(defect, (countMap.get(defect) ?? 0) + 1);
    }
    return Array.from(countMap.entries())
      .map(([defect, count]) => ({
        defect: defect.length > 18 ? `${defect.slice(0, 18)}...` : defect,
        count,
      }))
      .sort((left, right) => right.count - left.count)
      .slice(0, 8);
  }, [imageRows]);

  const isActionRunning = detailMutation.isPending || imagesMutation.isPending || defectActionMutation.isPending;

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionMessage("");
    setActionError("");
    const lotId = lotInput.trim();
    if (!lotId) {
      setActionError("Please enter lot ID");
      return;
    }
    detailMutation.mutate({ lotId, type: mode });
    imagesMutation.mutate(lotId);
  }

  function openFromList(lotId: string, row: Record<string, unknown>) {
    const maybeDefect = String(row.killer_defect ?? row.proc_info_1 ?? "").trim();
    if (maybeDefect) {
      setSelectedDefectName(maybeDefect);
    }
    setLotInput(lotId);
    detailMutation.mutate({ lotId, type: mode });
    imagesMutation.mutate(lotId);
  }

  function loadDefectAction() {
    const defect = selectedDefectName.trim();
    if (!defect) {
      setActionError("Please select defect name");
      return;
    }
    defectActionMutation.mutate(defect);
  }

  return (
    <section className="grid gap-6">
      <Card className="overflow-hidden border-slate-200 bg-white">
        <div className="bg-[linear-gradient(120deg,#00143d_0%,#0059d6_45%,#00b37e_100%)] px-6 py-6">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-100">SFAVI Killer Lot</p>
          <h2 className="mt-2 text-3xl font-bold text-white">Hold / Release Command Center</h2>
          <p className="mt-2 text-sm text-blue-100/95">
            FastAPI app inspired by legacy ASP workflow: list, search, detail, and image inspection.
          </p>
        </div>
        <CardContent className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Mode</p>
            <p className="text-2xl font-semibold text-slate-900">{mode === "hold" ? "On Hold" : "Release"}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Rows</p>
            <p className="text-2xl font-semibold text-slate-900">{listQuery.data?.total ?? 0}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Selected Lot</p>
            <p className="text-lg font-semibold text-slate-900">{detailMutation.data?.lot_id ?? "-"}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Images</p>
            <p className="text-2xl font-semibold text-slate-900">{imagesMutation.data?.total ?? 0}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-4 w-4 text-blue-700" />
              Search & Filters
            </CardTitle>
            <CardDescription>Same core controls as legacy SFAVI KillerLot screens.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button variant={mode === "hold" ? "default" : "outline"} onClick={() => setMode("hold")}>
                On Hold Lot
              </Button>
              <Button variant={mode === "release" ? "default" : "outline"} onClick={() => setMode("release")}>
                Release Lot
              </Button>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div className="space-y-2">
                <label className="text-sm font-medium">Process</label>
                <select
                  className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
                  value={processValue}
                  onChange={(event) => setProcessValue(event.target.value)}
                >
                  {processQuery.data?.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.text}
                    </option>
                  )) ?? <option value="SFAVI">SFAVI</option>}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Image Category</label>
                <select
                  className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
                  value={categoryValue}
                  onChange={(event) => setCategoryValue(event.target.value)}
                >
                  {categoriesQuery.data?.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.text}
                    </option>
                  )) ?? <option value="OutProcessedAbs">OutProcessedAbs</option>}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">List Limit</label>
                <select
                  className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
                  value={String(limitValue)}
                  onChange={(event) => setLimitValue(Number(event.target.value))}
                >
                  <option value="50">50</option>
                  <option value="120">120</option>
                  <option value="200">200</option>
                  <option value="500">500</option>
                </select>
              </div>
            </div>

            <form className="grid gap-3 md:grid-cols-[1fr_auto_auto]" onSubmit={handleSearch}>
              <Input
                value={lotInput}
                onChange={(event) => setLotInput(event.target.value)}
                placeholder="LOT ID (example: DL726BNX)"
                autoComplete="off"
              />
              <Button type="submit" disabled={isActionRunning}>
                {detailMutation.isPending ? "Searching..." : "Search Lot"}
              </Button>
              <Button type="button" variant="outline" onClick={() => listQuery.refetch()} disabled={listQuery.isFetching}>
                Refresh List
              </Button>
            </form>

            <div className="grid gap-3 md:grid-cols-[1fr_auto]">
              <select
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
                value={selectedDefectName}
                onChange={(event) => setSelectedDefectName(event.target.value)}
              >
                <option value="">Select defect action key</option>
                {defectKeysQuery.data?.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <Button type="button" variant="outline" onClick={loadDefectAction} disabled={defectActionMutation.isPending}>
                {defectActionMutation.isPending ? "Loading flow..." : "Load Action Flow"}
              </Button>
            </div>

            {actionMessage ? <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{actionMessage}</p> : null}
            {actionError ? <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</p> : null}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-blue-700" />
              Detail Snapshot
            </CardTitle>
            <CardDescription>Latest selected lot detail from {mode.toUpperCase()} flow.</CardDescription>
          </CardHeader>
          <CardContent>
            {!detailRow ? (
              <p className="text-sm text-muted-foreground">No lot selected.</p>
            ) : (
              <div className="grid gap-2 text-sm">
                {Object.entries(detailRow).map(([key, value]) => (
                  <div key={key} className="grid grid-cols-[150px_1fr] gap-2 border-b border-slate-100 py-1.5">
                    <span className="font-semibold text-slate-600">{toColumnLabel(key)}</span>
                    <span className="break-all text-slate-800">{renderCell(value)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-4 w-4 text-blue-700" />
              State Distribution
            </CardTitle>
            <CardDescription>Top states in current {mode} result set.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] rounded-xl border border-slate-200 bg-slate-50 p-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stateDistribution} margin={{ top: 8, right: 8, left: 0, bottom: 28 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="#dbe4ef" />
                  <XAxis dataKey="state" angle={-20} textAnchor="end" interval={0} height={70} stroke="#64748b" />
                  <YAxis stroke="#64748b" />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-700" />
              Event Trend
            </CardTitle>
            <CardDescription>Event count by event date.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] rounded-xl border border-slate-200 bg-slate-50 p-3">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={eventTrend} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <defs>
                    <linearGradient id="sfaviTrendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="#dbe4ef" />
                  <XAxis dataKey="day" stroke="#64748b" />
                  <YAxis stroke="#64748b" />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#0ea5e9" fill="url(#sfaviTrendFill)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle>{mode === "hold" ? "On Hold Lot List" : "Release Lot List"}</CardTitle>
          <CardDescription>
            {listQuery.isError ? getErrorMessage(listQuery.error) : `${listQuery.data?.total ?? 0} rows`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {listQuery.isPending ? (
            <p className="text-sm text-muted-foreground">Loading list...</p>
          ) : visibleRows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data.</p>
          ) : (
            <div className="overflow-auto rounded-xl border border-slate-200">
              <table className="min-w-full text-xs">
                <thead className="sticky top-0 z-10 bg-slate-100/95">
                  <tr>
                    <th className="border-b border-slate-200 px-2 py-2 text-left">ACTION</th>
                    {listHeaders.map((header) => (
                      <th key={header} className="whitespace-nowrap border-b border-slate-200 px-2 py-2 text-left">
                        {toColumnLabel(header)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row, index) => {
                    const lotId = String(row.lot_id ?? "");
                    return (
                      <tr key={`${lotId}-${index}`} className={index % 2 === 0 ? "bg-white" : "bg-slate-50/60"}>
                        <td className="border-b border-slate-100 px-2 py-2">
                          {lotId ? (
                            <Button size="sm" variant="outline" onClick={() => openFromList(lotId, row)} disabled={isActionRunning}>
                              Open
                            </Button>
                          ) : (
                            "-"
                          )}
                        </td>
                        {listHeaders.map((header) => (
                          <td key={`${index}-${header}`} className="max-w-[280px] border-b border-slate-100 px-2 py-2 font-mono text-[11px]">
                            {renderCell(row[header])}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-blue-700" />
              Lot Images
            </CardTitle>
            <CardDescription>
              Lot {imagesMutation.data?.lot_id ?? "-"} | {imagesMutation.data?.total ?? 0} records
            </CardDescription>
          </CardHeader>
          <CardContent>
            {imagesMutation.isPending ? (
              <p className="text-sm text-muted-foreground">Loading images...</p>
            ) : imageRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">No images.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {imageRows.slice(0, 24).map((row, index) => {
                  const imageUrl = String(row.url ?? "");
                  return (
                    <div key={`${imageUrl}-${index}`} className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                      <div className="relative aspect-[4/3] bg-slate-200">
                        {imageUrl ? (
                          <Image
                            src={imageUrl}
                            alt={`lot image ${index + 1}`}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                            unoptimized
                            className="object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="grid gap-1 p-2 text-xs">
                        <p className="font-semibold text-slate-700">{String(row.defect_code ?? row.defect_name ?? "N/A")}</p>
                        <p className="text-slate-500">{String(row.hd_num ?? "HD-N/A")}</p>
                        <p className="truncate text-slate-500">{String(row.run_datetime ?? "-")}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle>Image Defect Mix</CardTitle>
            <CardDescription>Top defect codes from current image result.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] rounded-xl border border-slate-200 bg-slate-50 p-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={defectDistribution} margin={{ top: 8, right: 8, left: 0, bottom: 28 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="#dbe4ef" />
                  <XAxis dataKey="defect" angle={-20} textAnchor="end" interval={0} height={70} stroke="#64748b" />
                  <YAxis stroke="#64748b" />
                  <Tooltip />
                  <Bar dataKey="count" fill="#16a34a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle>Defect Action Flow (XML)</CardTitle>
          <CardDescription>
            Matched key: {defectActionData?.matched_defect_name ?? "-"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {defectActionMutation.isPending ? (
            <p className="text-sm text-muted-foreground">Loading action flow...</p>
          ) : !defectActionData ? (
            <p className="text-sm text-muted-foreground">Select defect and click Load Action Flow.</p>
          ) : defectActionData.selections.length === 0 ? (
            <p className="text-sm text-muted-foreground">No actions configured for this defect key.</p>
          ) : (
            <div className="grid gap-4">
              {defectActionData.selections.map((selection, index) => (
                <div key={`${selection.type}-${index}`} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-sm font-semibold text-slate-900">{selection.type}</p>
                  <p className="mt-1 text-xs text-slate-600">SHN reason: {selection.shn_reason || "-"}</p>
                  <p className="text-xs text-slate-600">SHN reason description: {selection.shn_reason_description || "-"}</p>
                  <div className="mt-3 grid gap-3">
                    {selection.actions.map((action, actionIndex) => (
                      <div key={`${action.method_name}-${actionIndex}`} className="rounded-md border border-slate-200 bg-white p-3">
                        <p className="text-sm font-semibold text-slate-800">{action.method_description}</p>
                        <p className="text-xs text-slate-500">Method: {action.method_name}</p>
                        {action.new_lot_template_steps.length === 0 ? (
                          <p className="mt-2 text-xs text-slate-500">No NewLotData template steps.</p>
                        ) : (
                          <div className="mt-2 overflow-auto rounded-md border border-slate-200">
                            <table className="min-w-full text-xs">
                              <thead className="bg-slate-100">
                                <tr>
                                  <th className="px-2 py-1.5 text-left">SEQ</th>
                                  <th className="px-2 py-1.5 text-left">PROCESS</th>
                                  <th className="px-2 py-1.5 text-left">STATE</th>
                                  <th className="px-2 py-1.5 text-left">STATION</th>
                                  <th className="px-2 py-1.5 text-left">PROC_INFO_1</th>
                                  <th className="px-2 py-1.5 text-left">PROC_INFO_2</th>
                                  <th className="px-2 py-1.5 text-left">PROC_INFO_3</th>
                                </tr>
                              </thead>
                              <tbody>
                                {action.new_lot_template_steps.map((step) => (
                                  <tr key={`${step.sequence}-${step.process}`} className="border-t border-slate-100">
                                    <td className="px-2 py-1.5">{step.sequence}</td>
                                    <td className="px-2 py-1.5">{step.process || "-"}</td>
                                    <td className="px-2 py-1.5">{step.state || "-"}</td>
                                    <td className="px-2 py-1.5">{step.station_id || "-"}</td>
                                    <td className="px-2 py-1.5">{step.proc_info_1 || "-"}</td>
                                    <td className="px-2 py-1.5">{step.proc_info_2 || "-"}</td>
                                    <td className="px-2 py-1.5">{step.proc_info_3 || "-"}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
