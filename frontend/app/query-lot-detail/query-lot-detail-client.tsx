"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertTriangle, Database, History, Search, Waypoints } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";

import { AppShell } from "@/components/dashboard/app-shell";
import { DataGridCard } from "@/components/dashboard/data-grid-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/apiClient";

const splitIds = (value: string) =>
  value
    .replaceAll(",", "\n")
    .split(/\r?\n/)
    .map((item) => item.trim().toUpperCase())
    .filter(Boolean);

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return "Request failed";
}

type SummaryFilterMeta = {
  label: string;
  supported: boolean;
  default: boolean;
  note: string;
};

type QueryLotDetailOptions = {
  query_types: string[];
  supported_query_types: string[];
  unsupported_query_types: string[];
  max_ids: number;
  lot_modes: string[];
  default_lot_mode: string;
  summary_filters: Record<string, SummaryFilterMeta>;
  notes: string[];
};

type QueryLotDetailSummaryResponse = {
  requested_lot_ids: string[];
  lot_mode: string;
  requested_filters: Record<string, boolean>;
  compatibility_notes: string[];
  focus_lot: string;
  summary_rows: Array<Record<string, unknown>>;
  detail_rows: Array<Record<string, unknown>>;
  summary_columns: string[];
  detail_columns: string[];
  summary_count: number;
  detail_count: number;
};

type QueryLotHistoryResponse = {
  lot_id: string;
  summary_row: Record<string, unknown>;
  detail_rows: Array<Record<string, unknown>>;
  detail_columns: string[];
  detail_count: number;
};

type QueryLotBarResponse = {
  query_type: string;
  requested_ids: string[];
  scrap_only: boolean;
  as_of_time: string;
  warning: string;
  result_headers: string[];
  result_rows: Array<Record<string, unknown>>;
  component_headers: string[];
  component_rows: Array<Record<string, unknown>>;
  result_count: number;
  component_count: number;
  supported_query_types: string[];
  max_ids: number;
};

const SUMMARY_FILTER_ORDER = [
  "exact_match",
  "active_children",
  "show_slice_slider_bo",
  "show_eval",
  "show_box_id",
] as const;

function renderCell(value: unknown): string {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function pickLotId(row: Record<string, unknown>) {
  const direct = String(row.lot_id ?? row.lotid ?? row.clotid ?? "").trim().toUpperCase();
  return direct || "";
}

function InlineBadge({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full border border-border/60 bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{children}</span>;
}

function renderLotLinkedCell(value: unknown, row: Record<string, unknown>, column: string, onLotClick?: (lotId: string) => void) {
  const lotId = ["lot_id", "lotid", "clotid"].includes(column) ? pickLotId(row) : "";
  if (onLotClick && lotId) {
    return (
      <button
        type="button"
        className="font-semibold text-primary underline-offset-2 hover:underline"
        onClick={() => onLotClick(lotId)}
      >
        {renderCell(value)}
      </button>
    );
  }
  return renderCell(value);
}

export function QueryLotDetailClient() {
  const [lotIdsInput, setLotIdsInput] = useState("");
  const [barIdsInput, setBarIdsInput] = useState("");
  const [queryType, setQueryType] = useState("");
  const [lotMode, setLotMode] = useState("");
  const [scrapOnly, setScrapOnly] = useState(false);
  const [summaryFilters, setSummaryFilters] = useState<Record<string, boolean>>({
    exact_match: true,
    active_children: false,
    show_slice_slider_bo: false,
    show_eval: false,
    show_box_id: false,
  });
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const optionsQuery = useQuery({
    queryKey: ["query-lot-detail-options"],
    queryFn: () => apiClient<QueryLotDetailOptions>("/api/query-lot-detail/options", { cache: "no-store" }),
    staleTime: 5 * 60 * 1000,
  });

  const effectiveLotMode = lotMode || optionsQuery.data?.default_lot_mode || "Lot ID";
  const effectiveQueryType =
    queryType || optionsQuery.data?.supported_query_types?.[0] || optionsQuery.data?.query_types?.[0] || "Bar ID";
  const unsupportedBarTypes = new Set(optionsQuery.data?.unsupported_query_types ?? []);

  const summaryMutation = useMutation({
    mutationFn: (payload: { lotIds: string[]; focusLot?: string }) =>
      apiClient<QueryLotDetailSummaryResponse>("/api/query-lot-detail/summary", {
        method: "POST",
        json: {
          lot_ids: payload.lotIds,
          focus_lot: payload.focusLot,
          lot_mode: effectiveLotMode,
          ...summaryFilters,
        },
      }),
    onSuccess: (result) => {
      setErrorMessage("");
      setMessage(`Loaded ${result.summary_count} lots. Focus lot: ${result.focus_lot}`);
    },
    onError: (error) => {
      setMessage("");
      setErrorMessage(getErrorMessage(error));
    },
  });

  const lotHistoryMutation = useMutation({
    mutationFn: (lotId: string) =>
      apiClient<QueryLotHistoryResponse>(`/api/query-lot-detail/lot/${encodeURIComponent(lotId)}/history`, { cache: "no-store" }),
    onSuccess: (result) => {
      setErrorMessage("");
      setMessage(`Loaded detailed history for ${result.lot_id}`);
    },
    onError: (error) => {
      setMessage("");
      setErrorMessage(getErrorMessage(error));
    },
  });

  const barQueryMutation = useMutation({
    mutationFn: (payload: { queryType: string; ids: string[]; scrapOnly: boolean }) =>
      apiClient<QueryLotBarResponse>("/api/query-lot-detail/bar-query", {
        method: "POST",
        json: { query_type: payload.queryType, ids: payload.ids, scrap_only: payload.scrapOnly },
      }),
    onSuccess: (result) => {
      setErrorMessage("");
      setMessage(`Bar query loaded ${result.result_count} rows`);
    },
    onError: (error) => {
      setMessage("");
      setErrorMessage(getErrorMessage(error));
    },
  });

  const summaryRows = summaryMutation.data?.summary_rows ?? [];
  const summaryColumns = summaryMutation.data?.summary_columns ?? [];
  const currentFocusLot = lotHistoryMutation.data?.lot_id ?? summaryMutation.data?.focus_lot ?? "";
  const detailRows = lotHistoryMutation.data?.detail_rows ?? summaryMutation.data?.detail_rows ?? [];
  const barRows = barQueryMutation.data?.result_rows ?? [];
  const componentRows = barQueryMutation.data?.component_rows ?? [];
  const summaryCompatibilityNotes = summaryMutation.data?.compatibility_notes ?? [];
  const barLotCandidates: string[] = [];
  const seenBarLots = new Set<string>();
  for (const row of barRows) {
    const lotId = pickLotId(row);
    if (!lotId || seenBarLots.has(lotId)) continue;
    seenBarLots.add(lotId);
    barLotCandidates.push(lotId);
  }

  const cards = [
    { label: "Lot summary rows", value: summaryMutation.data?.summary_count ?? summaryRows.length, icon: Search },
    { label: "Detail history rows", value: lotHistoryMutation.data?.detail_count ?? summaryMutation.data?.detail_count ?? detailRows.length, icon: History },
    { label: "Bar query rows", value: barQueryMutation.data?.result_count ?? barRows.length, icon: Database },
    { label: "Component rows", value: barQueryMutation.data?.component_count ?? componentRows.length, icon: Waypoints },
  ];

  function handleSummaryLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");
    if (effectiveLotMode !== "Lot ID") {
      setErrorMessage("Group ID mode is still legacy-only. Please switch to Lot ID in the new workspace.");
      return;
    }
    const lotIds = splitIds(lotIdsInput);
    summaryMutation.mutate({ lotIds });
  }

  function handleBarQuery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");
    barQueryMutation.mutate({ queryType: effectiveQueryType, ids: splitIds(barIdsInput), scrapOnly });
  }

  function resetSummary() {
    setLotIdsInput("");
    setMessage("");
    setErrorMessage("");
    summaryMutation.reset();
    lotHistoryMutation.reset();
  }

  function resetBarQuery() {
    setBarIdsInput("");
    setMessage("");
    setErrorMessage("");
    barQueryMutation.reset();
  }

  function loadLotHistory(lotId: string) {
    if (!lotId) return;
    lotHistoryMutation.mutate(lotId);
  }

  return (
    <AppShell
      title="Query Lot Detail"
      description="Parity-focused migration of the legacy lot-detail workspace, with Django REST APIs, operator-friendly guardrails, and direct lot-history drilldown."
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

      <section className="grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
        <Card className="surface-panel border-border/60 bg-card/85">
          <CardHeader>
            <CardTitle>Lot Summary + History</CardTitle>
            <CardDescription>Search lot IDs, keep the current focus lot in view, and drill into detailed history directly from the result set.</CardDescription>
          </CardHeader>
          <CardContent>
            {message ? (
              <p className="mb-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p>
            ) : null}
            {errorMessage ? (
              <p className="mb-3 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{errorMessage}</p>
            ) : null}
            {optionsQuery.data?.notes?.length ? (
              <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                <div className="mb-2 flex items-center gap-2 font-medium"><AlertTriangle className="h-4 w-4" /> Compatibility notes</div>
                <ul className="space-y-1">
                  {optionsQuery.data.notes.map((note) => (
                    <li key={note}>• {note}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <form className="grid gap-4" onSubmit={handleSummaryLookup}>
              <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
                <div className="space-y-3">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Lookup mode</label>
                    <div className="grid gap-2">
                      {(optionsQuery.data?.lot_modes ?? ["Lot ID"]).map((mode) => {
                        const supported = mode === "Lot ID";
                        return (
                          <label key={mode} className={`flex items-center justify-between rounded-2xl border px-3 py-2 text-sm ${effectiveLotMode === mode ? "border-primary bg-primary/5" : "border-border/60 bg-background/70"} ${supported ? "cursor-pointer" : "cursor-not-allowed opacity-70"}`}>
                            <span className="flex items-center gap-2">
                              <input
                                type="radio"
                                name="lot-mode"
                                value={mode}
                                checked={effectiveLotMode === mode}
                                disabled={!supported}
                                onChange={() => setLotMode(mode)}
                              />
                              {mode}
                            </span>
                            {!supported ? <InlineBadge>legacy only</InlineBadge> : null}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Summary options</label>
                    <div className="grid gap-2">
                      {SUMMARY_FILTER_ORDER.map((filterKey) => {
                        const meta = optionsQuery.data?.summary_filters?.[filterKey];
                        if (!meta) return null;
                        return (
                          <label key={filterKey} className={`rounded-2xl border px-3 py-2 text-sm ${meta.supported ? "border-border/60 bg-background/70" : "border-dashed border-border/60 bg-muted/40 opacity-80"}`}>
                            <div className="flex items-center justify-between gap-3">
                              <span className="flex items-center gap-2 font-medium">
                                <input
                                  type="checkbox"
                                  checked={summaryFilters[filterKey] ?? meta.default}
                                  disabled={!meta.supported}
                                  onChange={(event) => setSummaryFilters((current) => ({ ...current, [filterKey]: event.target.checked }))}
                                />
                                {meta.label}
                              </span>
                              {!meta.supported ? <InlineBadge>legacy only</InlineBadge> : null}
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground">{meta.note}</p>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <label className="text-sm font-medium">Lot IDs</label>
                    <span className="text-xs text-muted-foreground">{splitIds(lotIdsInput).length} IDs</span>
                  </div>
                  <textarea
                    className="min-h-[280px] w-full rounded-2xl border border-input bg-background/80 px-4 py-3 text-sm shadow-sm"
                    placeholder="Paste lot IDs, one per line"
                    value={lotIdsInput}
                    onChange={(event) => setLotIdsInput(event.target.value)}
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button type="submit" className="rounded-full" disabled={summaryMutation.isPending || effectiveLotMode !== "Lot ID"}>
                  {summaryMutation.isPending ? "Loading..." : "Load lot summary"}
                </Button>
                <Button type="button" variant="outline" className="rounded-full" onClick={resetSummary}>
                  Reset
                </Button>
                <Button asChild type="button" variant="ghost" className="rounded-full">
                  <a href="/query_lot_detail/LotFileQuery_bar.asp" target="_blank" rel="noreferrer">Open legacy page</a>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="surface-panel border-border/60 bg-card/85">
          <CardHeader>
            <CardTitle>Bar / Lot / Component Query</CardTitle>
            <CardDescription>Use the compatibility API for ODS-backed queries, with unsupported legacy-only types clearly marked and disabled.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-4" onSubmit={handleBarQuery}>
              <div className="space-y-2">
                <label className="text-sm font-medium">Query type</label>
                <select
                  className="flex h-10 w-full rounded-2xl border border-input bg-background/80 px-3 py-2 text-sm shadow-sm"
                  value={effectiveQueryType}
                  onChange={(event) => setQueryType(event.target.value)}
                >
                  {(optionsQuery.data?.query_types ?? []).map((item) => {
                    const supported = !unsupportedBarTypes.has(item);
                    return (
                      <option key={item} value={item} disabled={!supported}>
                        {supported ? item : `${item} (legacy only)`}
                      </option>
                    );
                  })}
                </select>
                {unsupportedBarTypes.size > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Legacy-only types currently disabled: {Array.from(unsupportedBarTypes).join(", ")}
                  </p>
                ) : null}
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-sm font-medium">IDs</label>
                  <span className="text-xs text-muted-foreground">{splitIds(barIdsInput).length} / {optionsQuery.data?.max_ids ?? 40}</span>
                </div>
                <textarea
                  className="min-h-[220px] w-full rounded-2xl border border-input bg-background/80 px-4 py-3 text-sm shadow-sm"
                  placeholder={`Paste IDs, up to ${optionsQuery.data?.max_ids ?? 40}`}
                  value={barIdsInput}
                  onChange={(event) => setBarIdsInput(event.target.value)}
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <input type="checkbox" checked={scrapOnly} onChange={(event) => setScrapOnly(event.target.checked)} /> Scrap Bar only
              </label>
              <div className="flex flex-wrap gap-3">
                <Button type="submit" className="rounded-full" disabled={barQueryMutation.isPending}>
                  {barQueryMutation.isPending ? "Loading..." : "Run bar query"}
                </Button>
                <Button type="button" variant="outline" className="rounded-full" onClick={resetBarQuery}>
                  Reset
                </Button>
                <Button asChild type="button" variant="ghost" className="rounded-full">
                  <a href="/query_lot_detail/bar_query.html" target="_blank" rel="noreferrer">Open legacy bar query</a>
                </Button>
              </div>
              {barQueryMutation.data?.warning ? <p className="text-sm text-amber-700">{barQueryMutation.data.warning}</p> : null}
              {barQueryMutation.data?.as_of_time ? <p className="text-xs text-muted-foreground">As of: {barQueryMutation.data.as_of_time}</p> : null}
            </form>
          </CardContent>
        </Card>
      </section>

      {summaryCompatibilityNotes.length > 0 ? (
        <Card className="surface-panel border-amber-200 bg-amber-50/70">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-amber-900">Legacy compatibility notes</CardTitle>
            <CardDescription className="text-amber-800">Some requested filters were acknowledged but not applied in the DRF workflow yet.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-amber-900">
            {summaryCompatibilityNotes.map((note) => (
              <p key={note}>• {note}</p>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {summaryRows.length > 0 ? (
        <DataGridCard
          title="Lot summary"
          description={`${summaryRows.length} rows • focus lot ${currentFocusLot || summaryMutation.data?.focus_lot || "-"}`}
          rows={summaryRows}
          columns={summaryColumns.length > 0 ? summaryColumns : Object.keys(summaryRows[0] ?? {})}
          emptyText="No summary rows"
          searchable
          exportable
          exportFilename="query-lot-detail-summary.csv"
          searchPlaceholder="Filter lot summary rows"
          rowKey={(row, rowIndex) => `${pickLotId(row) || "summary"}-${rowIndex}`}
          renderCell={(value, row, column) => renderLotLinkedCell(value, row, column, loadLotHistory)}
        />
      ) : null}

      {summaryRows.length > 0 ? (
        <Card className="surface-panel border-border/60 bg-card/85">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Focus lot shortcuts</CardTitle>
            <CardDescription>Switch detail context without leaving the current result set.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {summaryRows.slice(0, 24).map((row) => {
              const lotId = String(row.lot_id ?? "");
              const active = lotId === currentFocusLot;
              return (
                <Button key={lotId} type="button" variant={active ? "default" : "outline"} className="rounded-full" onClick={() => loadLotHistory(lotId)}>
                  {lotId}
                </Button>
              );
            })}
          </CardContent>
        </Card>
      ) : null}

      {detailRows.length > 0 ? (
        <DataGridCard
          title={`History detail${currentFocusLot ? ` • ${currentFocusLot}` : ""}`}
          description={`${detailRows.length} rows`}
          rows={detailRows}
          emptyText="Select a lot from the summary table or run a lot search."
          searchable
          exportable
          exportFilename="query-lot-detail-history-detail.csv"
          searchPlaceholder="Filter history detail rows"
          rowKey={(row, rowIndex) => `${pickLotId(row) || currentFocusLot || "detail"}-${rowIndex}`}
          renderCell={(value, row, column) => renderLotLinkedCell(value, row, column, loadLotHistory)}
        />
      ) : null}

      {barLotCandidates.length > 0 ? (
        <Card className="surface-panel border-border/60 bg-card/85">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Promote bar-query lots into summary</CardTitle>
            <CardDescription>Jump from bar-query results into the lot summary/history workflow.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button
              type="button"
              className="rounded-full"
              onClick={() => {
                setLotIdsInput(barLotCandidates.join("\n"));
                summaryMutation.mutate({ lotIds: barLotCandidates, focusLot: barLotCandidates[0] });
              }}
            >
              Load {barLotCandidates.length} lot IDs into summary
            </Button>
            {barLotCandidates.slice(0, 16).map((lotId) => (
              <Button key={lotId} type="button" variant="outline" className="rounded-full" onClick={() => loadLotHistory(lotId)}>
                {lotId}
              </Button>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {barRows.length > 0 ? (
        <DataGridCard
          title="Bar query results"
          description={`${barRows.length} rows`}
          rows={barRows}
          columns={barQueryMutation.data?.result_headers ?? Object.keys(barRows[0] ?? {})}
          emptyText="No bar query rows"
          searchable
          exportable
          exportFilename="query-lot-detail-bar-query.csv"
          searchPlaceholder="Filter bar query rows"
          rowKey={(row, rowIndex) => `${pickLotId(row) || "bar"}-${rowIndex}`}
          renderCell={(value, row, column) => renderLotLinkedCell(value, row, column, loadLotHistory)}
        />
      ) : null}

      {componentRows.length > 0 ? (
        <DataGridCard
          title="Component mapping"
          description={`${componentRows.length} rows`}
          rows={componentRows}
          columns={barQueryMutation.data?.component_headers ?? Object.keys(componentRows[0] ?? {})}
          emptyText="No component rows"
          searchable
          exportable
          exportFilename="query-lot-detail-component-mapping.csv"
          searchPlaceholder="Filter component rows"
          rowKey={(row, rowIndex) => `${pickLotId(row) || "component"}-${rowIndex}`}
          renderCell={(value, row, column) => renderLotLinkedCell(value, row, column, loadLotHistory)}
        />
      ) : null}
    </AppShell>
  );
}
