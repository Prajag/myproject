"use client";

import { useQuery } from "@tanstack/react-query";
import { Activity, AlertCircle, Boxes, Gauge, Layers3 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { AppShell } from "@/components/dashboard/app-shell";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/apiClient";
import {
  OP_YIELD_DATE_GROUP_OPTIONS,
  OP_YIELD_GROUP_VIEW_OPTIONS,
  OP_YIELD_PERIOD_OPTIONS,
  availableProductsForGroups,
  buildBreakdownChartModel,
  buildFocus,
  buildFocusChartModel,
  buildKpiSnapshot,
  buildMatrixSections,
  buildStepAgg,
  buildTableauMeasureModel,
  buildTrendChartModel,
  filterOpYieldRows,
  formatPct,
  formatQty,
  toNumber,
} from "@/lib/op-yield-logic";
import type {
  OpYieldDashboardResponse,
  OpYieldDateRequestState,
  OpYieldSelectionState,
  OpYieldViewState,
} from "@/lib/op-yield-types";

import { OpYieldControlMatrix } from "./_components/op-yield-control-matrix";
import { OpYieldFilterRail } from "./_components/op-yield-filter-rail";

const INITIAL_DATE_REQUEST: OpYieldDateRequestState = {
  lookbackDays: 45,
  startDate: "",
  endDate: "",
};

const INITIAL_VIEW_STATE: OpYieldViewState = {
  dateGroup: "daily",
  groupView: "ALL",
  category: "(All)",
  trigger: 0.15,
};

const EMPTY_SELECTIONS: OpYieldSelectionState = {
  productGroups: [],
  products: [],
  stepnames: [],
  reasoncodes: [],
  defCodes: [],
};

const chartColors = ["#0f766e", "#2563eb", "#7c3aed", "#ea580c", "#dc2626", "#0891b2", "#ca8a04", "#16a34a"];

type SearchParamReader = {
  get: (key: string) => string | null;
  getAll: (key: string) => string[];
};

type InitialSearchParams = Record<string, string | string[] | undefined>;

type OpYieldClientProps = {
  initialSearchParams?: InitialSearchParams;
};

function createSearchParamReader(initialSearchParams: InitialSearchParams): SearchParamReader {
  return {
    get(key: string) {
      const value = initialSearchParams[key];
      if (Array.isArray(value)) {
        return value[0] ?? null;
      }
      return value ?? null;
    },
    getAll(key: string) {
      const value = initialSearchParams[key];
      if (Array.isArray(value)) {
        return value;
      }
      return value ? [value] : [];
    },
  };
}

function buildDashboardPath(
  dateRequest: OpYieldDateRequestState,
  viewState?: OpYieldViewState | null,
  selections?: OpYieldSelectionState | null,
) {
  const params = buildUrlParams(
    dateRequest,
    viewState ?? INITIAL_VIEW_STATE,
    selections ?? EMPTY_SELECTIONS,
  );
  const query = params.toString();
  return query ? `/api/op-yield/dashboard?${query}` : "/api/op-yield/dashboard";
}

function hasAnyQueryValue(searchParams: SearchParamReader, keys: string[]) {
  return keys.some((key) => searchParams.getAll(key).some((value) => value.trim() !== ""));
}

function normalizeLookbackDays(rawValue: string | null) {
  const numeric = Number(rawValue ?? INITIAL_DATE_REQUEST.lookbackDays);
  return OP_YIELD_PERIOD_OPTIONS.includes(numeric as (typeof OP_YIELD_PERIOD_OPTIONS)[number])
    ? numeric
    : INITIAL_DATE_REQUEST.lookbackDays;
}

function parseDateRequest(searchParams: SearchParamReader): OpYieldDateRequestState {
  return {
    lookbackDays: normalizeLookbackDays(searchParams.get("dsp_days")),
    startDate: searchParams.get("dsp_start_date")?.trim() ?? "",
    endDate: searchParams.get("dsp_end_date")?.trim() ?? "",
  };
}

function parseInitialViewState(searchParams: SearchParamReader): OpYieldViewState | null {
  if (!hasAnyQueryValue(searchParams, ["dsp_date_group", "dsp_group_view", "dsp_category", "dsp_trigger"])) {
    return null;
  }

  const dateGroup = searchParams.get("dsp_date_group")?.toLowerCase() ?? INITIAL_VIEW_STATE.dateGroup;
  const groupView = searchParams.get("dsp_group_view")?.toUpperCase() ?? INITIAL_VIEW_STATE.groupView;
  const trigger = Number(searchParams.get("dsp_trigger") ?? INITIAL_VIEW_STATE.trigger);

  return {
    dateGroup: OP_YIELD_DATE_GROUP_OPTIONS.includes(dateGroup as OpYieldViewState["dateGroup"])
      ? (dateGroup as OpYieldViewState["dateGroup"])
      : INITIAL_VIEW_STATE.dateGroup,
    groupView: OP_YIELD_GROUP_VIEW_OPTIONS.includes(groupView as OpYieldViewState["groupView"])
      ? (groupView as OpYieldViewState["groupView"])
      : INITIAL_VIEW_STATE.groupView,
    category: searchParams.get("dsp_category")?.trim() || INITIAL_VIEW_STATE.category,
    trigger: Number.isFinite(trigger) ? trigger : INITIAL_VIEW_STATE.trigger,
  };
}

function parseInitialSelections(searchParams: SearchParamReader): OpYieldSelectionState | null {
  const productGroups = searchParams.getAll("dsp_pg").map((value) => value.trim()).filter(Boolean);
  const products = searchParams.getAll("dsp_prod").map((value) => value.trim()).filter(Boolean);
  const stepnames = searchParams.getAll("dsp_step").map((value) => value.trim()).filter(Boolean);
  const reasoncodes = searchParams.getAll("dsp_reason").map((value) => value.trim()).filter(Boolean);
  const defCodes = searchParams.getAll("dsp_def").map((value) => value.trim()).filter(Boolean);

  if (![productGroups, products, stepnames, reasoncodes, defCodes].some((values) => values.length > 0)) {
    return null;
  }

  return {
    productGroups,
    products,
    stepnames,
    reasoncodes,
    defCodes,
  };
}

function buildUrlParams(
  dateRequest: OpYieldDateRequestState,
  viewState: OpYieldViewState,
  selections: OpYieldSelectionState,
) {
  const params = new URLSearchParams();
  params.set("dsp_days", String(dateRequest.lookbackDays));

  if (dateRequest.startDate) {
    params.set("dsp_start_date", dateRequest.startDate);
  }
  if (dateRequest.endDate) {
    params.set("dsp_end_date", dateRequest.endDate);
  }
  if (viewState.dateGroup !== INITIAL_VIEW_STATE.dateGroup) {
    params.set("dsp_date_group", viewState.dateGroup);
  }
  if (viewState.groupView !== INITIAL_VIEW_STATE.groupView) {
    params.set("dsp_group_view", viewState.groupView);
  }
  if (viewState.category !== INITIAL_VIEW_STATE.category) {
    params.set("dsp_category", viewState.category);
  }
  if (viewState.trigger !== INITIAL_VIEW_STATE.trigger) {
    params.set("dsp_trigger", String(viewState.trigger));
  }

  for (const value of selections.productGroups) {
    params.append("dsp_pg", value);
  }
  for (const value of selections.products) {
    params.append("dsp_prod", value);
  }
  for (const value of selections.stepnames) {
    params.append("dsp_step", value);
  }
  for (const value of selections.reasoncodes) {
    params.append("dsp_reason", value);
  }
  for (const value of selections.defCodes) {
    params.append("dsp_def", value);
  }

  return params;
}

export function OpYieldClient({ initialSearchParams = {} }: OpYieldClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const initialSearchReader = createSearchParamReader(initialSearchParams);

  const [dateRequest, setDateRequest] = useState<OpYieldDateRequestState>(() => parseDateRequest(initialSearchReader));
  const [localDraftDateRequest, setLocalDraftDateRequest] = useState<OpYieldDateRequestState | null>(() =>
    hasAnyQueryValue(initialSearchReader, ["dsp_days", "dsp_start_date", "dsp_end_date"]) ? parseDateRequest(initialSearchReader) : null,
  );
  const [localViewState, setLocalViewState] = useState<OpYieldViewState | null>(() => parseInitialViewState(initialSearchReader));
  const [localSelections, setLocalSelections] = useState<OpYieldSelectionState | null>(() => parseInitialSelections(initialSearchReader));

  const dashboardRequestPath = useMemo(
    () => buildDashboardPath(dateRequest, localViewState, localSelections),
    [dateRequest, localSelections, localViewState],
  );

  const dashboardQuery = useQuery({
    queryKey: ["op-yield-dashboard", dashboardRequestPath],
    queryFn: () => apiClient<OpYieldDashboardResponse>(dashboardRequestPath, { cache: "no-store" }),
    refetchOnWindowFocus: false,
    placeholderData: (previous) => previous,
  });

  const data = dashboardQuery.data;
  const rows = useMemo(() => data?.rows ?? [], [data?.rows]);
  const analytics = data?.analytics;

  const defaultDateRequest = useMemo<OpYieldDateRequestState>(() => {
    if (!data) {
      return INITIAL_DATE_REQUEST;
    }
    return {
      lookbackDays: data.controls.lookback_days,
      startDate: data.controls.start_date ?? "",
      endDate: data.controls.end_date ?? "",
    };
  }, [data]);

  const defaultViewState = useMemo<OpYieldViewState>(() => {
    if (!data) {
      return INITIAL_VIEW_STATE;
    }
    return {
      dateGroup: data.controls.date_group,
      groupView: data.controls.group_view,
      category: data.controls.category ?? "(All)",
      trigger: Number(data.controls.trigger ?? 0.15),
    };
  }, [data]);

  const defaultSelections = useMemo<OpYieldSelectionState>(() => {
    if (!data) {
      return EMPTY_SELECTIONS;
    }
    return {
      productGroups: data.selection.product_groups ?? [],
      products: data.selection.products ?? [],
      stepnames: data.selection.stepnames ?? [],
      reasoncodes: data.selection.reasoncodes ?? [],
      defCodes: data.selection.def_codes ?? [],
    };
  }, [data]);

  const draftDateRequest = localDraftDateRequest ?? defaultDateRequest;
  const viewState = localViewState ?? defaultViewState;
  const selections = localSelections ?? defaultSelections;

  const productOptions = useMemo(
    () => availableProductsForGroups(rows, selections.productGroups),
    [rows, selections.productGroups],
  );

  const filteredRows = useMemo(
    () => filterOpYieldRows(rows, selections, { category: viewState.category }),
    [rows, selections, viewState.category],
  );

  const stepAgg = useMemo(
    () => buildStepAgg(filteredRows, viewState.dateGroup, viewState.groupView),
    [filteredRows, viewState.dateGroup, viewState.groupView],
  );

  const tableauMeasureModel = useMemo(() => buildTableauMeasureModel(stepAgg), [stepAgg]);
  const trendModel = useMemo(
    () => buildTrendChartModel(stepAgg, viewState.trigger, 12, tableauMeasureModel.overallSeries),
    [stepAgg, tableauMeasureModel.overallSeries, viewState.trigger],
  );
  const focusSeries = useMemo(
    () => buildFocus(stepAgg, tableauMeasureModel.overallByBucket),
    [stepAgg, tableauMeasureModel.overallByBucket],
  );
  const focusModel = useMemo(
    () => buildFocusChartModel(stepAgg, focusSeries, viewState.trigger),
    [stepAgg, focusSeries, viewState.trigger],
  );
  const breakdownModel = useMemo(
    () => buildBreakdownChartModel(stepAgg, 10, tableauMeasureModel.overallByBucket),
    [stepAgg, tableauMeasureModel.overallByBucket],
  );
  const kpis = useMemo(
    () => buildKpiSnapshot(stepAgg, focusSeries, tableauMeasureModel.overallByBucket),
    [stepAgg, focusSeries, tableauMeasureModel.overallByBucket],
  );
  const matrixSections = useMemo(
    () => buildMatrixSections(filteredRows, selections.productGroups, selections.products),
    [filteredRows, selections.productGroups, selections.products],
  );

  const scopeSummary = useMemo(() => {
    const uniqueProducts = new Set(filteredRows.map((row) => row.product));
    const uniqueReasonSteps = new Set(filteredRows.map((row) => row.reason_step));
    const uniqueBuckets = new Set(stepAgg.buckets);
    const totalReasonQty = filteredRows.reduce((sum, row) => sum + toNumber(row.total_reason_qty), 0);
    const totalStartQty = filteredRows.reduce((sum, row) => sum + toNumber(row.total_start_qty), 0);
    return {
      products: uniqueProducts.size,
      reasonSteps: uniqueReasonSteps.size,
      buckets: uniqueBuckets.size,
      totalReasonQty,
      totalStartQty,
      blendedPct: totalStartQty > 0 ? (totalReasonQty / totalStartQty) * 100 : 0,
    };
  }, [filteredRows, stepAgg.buckets]);

  const recentRows = useMemo(
    () =>
      [...filteredRows]
        .sort((left, right) => {
          const dayCompare = right.day_label.localeCompare(left.day_label);
          if (dayCompare !== 0) {
            return dayCompare;
          }
          return toNumber(right.defect_pct) - toNumber(left.defect_pct);
        })
        .slice(0, 12),
    [filteredRows],
  );

  const trendChartModel = analytics?.trend ?? trendModel;
  const focusDisplayModel = analytics?.focus
    ? {
        data: (
          analytics.trend?.data?.map((point) => String(point.bucket)) ??
          Object.keys(analytics.focus.overall ?? {})
        ).map((bucket) => ({
          bucket,
          overall: toNumber(analytics.focus.overall?.[bucket]),
          eavs: toNumber(analytics.focus.eavs?.[bucket]),
          opica: toNumber(analytics.focus.opica?.[bucket]),
          other: toNumber(analytics.focus.other?.[bucket]),
          trigger: viewState.trigger,
        })),
      }
    : focusModel;
  const breakdownChartModel = analytics?.breakdown ?? breakdownModel;
  const kpiSnapshot = analytics?.kpis ?? kpis;
  const matrixDisplaySections = analytics?.matrix_sections ?? matrixSections;
  const scopeDisplaySummary = analytics?.scope_summary ?? scopeSummary;
  const recentDisplayRows = analytics?.recent_rows ?? recentRows;

  const trendKeys = trendChartModel.groups;
  const breakdownKeys = breakdownChartModel.topKeys;
  const exportHref = useMemo(() => {
    const params = buildUrlParams(dateRequest, viewState, selections);
    const query = params.toString();
    return query ? `/api/op-yield/export?${query}` : "/api/op-yield/export";
  }, [dateRequest, viewState, selections]);
  const legacyHref = useMemo(() => {
    const params = buildUrlParams(dateRequest, viewState, selections);
    const query = params.toString();
    const legacyPath = data?.meta.legacy_path ?? "/charts/op-yield/";
    return query ? `${legacyPath}?${query}` : legacyPath;
  }, [data?.meta.legacy_path, dateRequest, viewState, selections]);

  function syncUrl(nextDateRequest: OpYieldDateRequestState, nextViewState: OpYieldViewState, nextSelections: OpYieldSelectionState) {
    const params = buildUrlParams(nextDateRequest, nextViewState, nextSelections);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function handleDateApply() {
    const nextDateRequest = draftDateRequest;
    setDateRequest(nextDateRequest);
    syncUrl(nextDateRequest, viewState, selections);
  }

  function handleDateReset() {
    const nextDateRequest = INITIAL_DATE_REQUEST;
    setLocalDraftDateRequest(null);
    setDateRequest(nextDateRequest);
    syncUrl(nextDateRequest, viewState, selections);
  }

  function handleViewStateChange(next: Partial<OpYieldViewState>) {
    const nextViewState = { ...viewState, ...next };
    setLocalViewState(nextViewState);
    syncUrl(dateRequest, nextViewState, selections);
  }

  function handleProductGroupsChange(next: string[]) {
    const nextSelections = {
      ...selections,
      productGroups: next,
      products: availableProductsForGroups(rows, next),
    };
    setLocalSelections(nextSelections);
    syncUrl(dateRequest, viewState, nextSelections);
  }

  function handleProductsChange(next: string[]) {
    const nextSelections = { ...selections, products: next };
    setLocalSelections(nextSelections);
    syncUrl(dateRequest, viewState, nextSelections);
  }

  function handleStepnamesChange(next: string[]) {
    const nextSelections = { ...selections, stepnames: next };
    setLocalSelections(nextSelections);
    syncUrl(dateRequest, viewState, nextSelections);
  }

  function handleReasoncodesChange(next: string[]) {
    const nextSelections = { ...selections, reasoncodes: next };
    setLocalSelections(nextSelections);
    syncUrl(dateRequest, viewState, nextSelections);
  }

  function handleDefCodesChange(next: string[]) {
    const nextSelections = { ...selections, defCodes: next };
    setLocalSelections(nextSelections);
    syncUrl(dateRequest, viewState, nextSelections);
  }

  if (dashboardQuery.isLoading && !data) {
    return (
      <AppShell title="OP Yield" description="Loading the dedicated Django API over the gold mart.">
        <Card className="surface-panel border-border/60 bg-card/85">
          <CardContent className="flex min-h-[320px] items-center justify-center text-sm text-muted-foreground">
            Loading OP Yield dashboard data...
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  if (dashboardQuery.isError) {
    return (
      <AppShell title="OP Yield" description="The Next.js route is connected to the dedicated Django OP Yield API.">
        <Card className="surface-panel border-destructive/40 bg-card/85">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              Unable to load OP Yield
            </CardTitle>
            <CardDescription>
              {dashboardQuery.error instanceof Error ? dashboardQuery.error.message : "Request failed."}
            </CardDescription>
          </CardHeader>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="OP Yield"
      description="The new Next.js route now consumes a Django analytics snapshot built from the same parity helpers used for SG-aware Tableau alignment."
    >
      <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <OpYieldFilterRail
          isFetching={dashboardQuery.isFetching}
          draftDateRequest={draftDateRequest}
          onDraftDateRequestChange={(next) => setLocalDraftDateRequest((current) => ({ ...(current ?? defaultDateRequest), ...next }))}
          onApplyDateFilters={handleDateApply}
          onResetDateFilters={handleDateReset}
          viewState={viewState}
          onViewStateChange={handleViewStateChange}
          options={data?.options ?? { product_groups: [], products: [], stepnames: [], reasoncodes: [], categories: [], reason_steps: [], def_codes: [] }}
          selections={selections}
          productOptions={productOptions}
          onProductGroupsChange={handleProductGroupsChange}
          onProductsChange={handleProductsChange}
          onStepnamesChange={handleStepnamesChange}
          onReasoncodesChange={handleReasoncodesChange}
          onDefCodesChange={handleDefCodesChange}
          summary={data?.summary}
          exportHref={exportHref}
          legacyHref={legacyHref}
        />

        <div className="grid gap-6">
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard label={`Overall (${kpiSnapshot.latestBucket})`} value={formatPct(kpiSnapshot.overall)} helper="Worksheet-driven SG_* rollup across the active bucket" icon={Gauge} />
            <StatCard label="Contam EAVS" value={formatPct(kpiSnapshot.eavs)} helper="Contamination pairs scoped to SFAVI" icon={Layers3} />
            <StatCard label="Contam OPICA" value={formatPct(kpiSnapshot.opica)} helper="Contamination pairs scoped to OPICA_TE" icon={Activity} />
            <StatCard label="Contam Other" value={formatPct(kpiSnapshot.other)} helper="Remaining contamination contribution" icon={Boxes} />
          </section>

          <Card className="surface-panel border-border/60 bg-card/85">
            <CardHeader>
              <CardTitle>Current Slice Summary</CardTitle>
              <CardDescription>
                Product, step, reason, and defect filters are resolved in Django parity helpers first, while the raw date-window rows stay available for traceability and option lists.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-[1.4rem] border border-border/60 bg-background/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Products</p>
                  <p className="mt-2 text-2xl font-semibold">{scopeDisplaySummary.products}</p>
                </div>
                <div className="rounded-[1.4rem] border border-border/60 bg-background/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Reason-Step Pairs</p>
                  <p className="mt-2 text-2xl font-semibold">{scopeDisplaySummary.reasonSteps}</p>
                </div>
                <div className="rounded-[1.4rem] border border-border/60 bg-background/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Visible Buckets</p>
                  <p className="mt-2 text-2xl font-semibold">{scopeDisplaySummary.buckets}</p>
                </div>
                <div className="rounded-[1.4rem] border border-border/60 bg-background/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Ratio of Sums</p>
                  <p className="mt-2 text-2xl font-semibold">{formatPct(scopeDisplaySummary.blendedPct)}</p>
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-primary/15 bg-[linear-gradient(135deg,rgba(15,118,110,0.12),rgba(37,99,235,0.08))] p-5">
                <div className="flex flex-wrap items-center gap-2">
                  {selections.productGroups.map((value) => (
                    <span key={value} className="rounded-full border border-primary/20 bg-card/70 px-3 py-1 text-xs font-semibold text-foreground">
                      {value}
                    </span>
                  ))}
                  <span className="rounded-full border border-border/60 bg-card/70 px-3 py-1 text-xs font-semibold text-foreground">
                    {viewState.dateGroup[0].toUpperCase() + viewState.dateGroup.slice(1)}
                  </span>
                  <span className="rounded-full border border-border/60 bg-card/70 px-3 py-1 text-xs font-semibold text-foreground">
                    {viewState.groupView}
                  </span>
                </div>
                <p className="mt-4 text-sm text-muted-foreground">
                  Total reason qty <span className="font-semibold text-foreground">{formatQty(scopeDisplaySummary.totalReasonQty)}</span>
                  {" "}across start qty <span className="font-semibold text-foreground">{formatQty(scopeDisplaySummary.totalStartQty)}</span>.
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Source: <code className="rounded bg-background/70 px-1.5 py-0.5 text-[11px]">{data?.meta.source_relation}</code>
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="surface-panel border-border/60 bg-card/85">
            <CardHeader>
              <CardTitle>OP Yield Loss Trend</CardTitle>
              <CardDescription>
                The trend now uses the same worksheet-driven SG_* rollup as the parity report, grouped over the active {viewState.dateGroup} buckets with the trigger line overlaid for comparison.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[360px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendChartModel.data} margin={{ top: 12, right: 18, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.20)" />
                    <XAxis dataKey="bucket" tickLine={false} axisLine={false} minTickGap={18} />
                    <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => formatPct(Number(value))} />
                    <Tooltip formatter={(value: number) => formatPct(Number(value))} />
                    <Legend />
                    {trendKeys.map((key, index) => (
                      <Line
                        key={key}
                        type="monotone"
                        dataKey={key}
                        stroke={chartColors[index % chartColors.length]}
                        strokeWidth={2.4}
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                    ))}
                    <Line type="monotone" dataKey="trigger" stroke="#ef4444" strokeDasharray="7 5" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
            <Card className="surface-panel border-border/60 bg-card/85">
              <CardHeader>
                <CardTitle>Contamination Focus</CardTitle>
                <CardDescription>
                  Mirrors the legacy focus logic, with the overall line now following the same SG_* rollup used by the parity report while EAVS, OPICA, and Other stay on the contamination split.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[340px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={focusDisplayModel.data} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                      <XAxis dataKey="bucket" tickLine={false} axisLine={false} minTickGap={18} />
                      <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => formatPct(Number(value))} />
                      <Tooltip formatter={(value: number) => formatPct(Number(value))} />
                      <Legend />
                      <Line type="monotone" dataKey="overall" name="% Defect Overall" stroke="#0f172a" strokeWidth={2.6} dot={false} />
                      <Line type="monotone" dataKey="eavs" name="% Contam EAVS" stroke="#14b8a6" strokeWidth={2.4} dot={false} />
                      <Line type="monotone" dataKey="opica" name="% Contam OPICA" stroke="#2563eb" strokeWidth={2.4} dot={false} />
                      <Line type="monotone" dataKey="other" name="% Contam Other" stroke="#f59e0b" strokeWidth={2.4} dot={false} />
                      <Line type="monotone" dataKey="trigger" name="% Trigger" stroke="#ef4444" strokeDasharray="7 5" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="surface-panel border-border/60 bg-card/85">
              <CardHeader>
                <CardTitle>Top Reason-Step Contribution</CardTitle>
                <CardDescription>
                  The stacked contribution view keeps the highest-impact reason-step series visible, while the overall line now follows the SG-aware worksheet rollup.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[340px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={breakdownChartModel.data} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                      <XAxis dataKey="bucket" tickLine={false} axisLine={false} minTickGap={18} />
                      <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => formatPct(Number(value))} />
                      <Tooltip formatter={(value: number) => formatPct(Number(value))} />
                      <Legend />
                      {breakdownKeys.map((key, index) => (
                        <Bar key={key} dataKey={key} stackId="reason" fill={chartColors[index % chartColors.length]} radius={[6, 6, 0, 0]} />
                      ))}
                      <Line type="monotone" dataKey="overall" name="% Defect Overall" stroke="#0f172a" strokeWidth={2.4} dot={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </section>

          <Card className="surface-panel border-border/60 bg-card/85">
            <CardHeader>
              <CardTitle>Baseline Control Matrix</CardTitle>
              <CardDescription>
                This matrix ports the weighted baseline, 7-day average, sigma limits, and defect-row logic from the legacy Django page while keeping Product = All aligned to the current selected products.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OpYieldControlMatrix sections={matrixDisplaySections} />
            </CardContent>
          </Card>

          <Card className="surface-panel border-border/60 bg-card/85">
            <CardHeader>
              <CardTitle>Recent OP Yield Rows</CardTitle>
              <CardDescription>
                Fresh rows from the active slice help validate the matrix and charts against the underlying reason-step facts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto rounded-[1.25rem] border border-border/60">
                <table className="min-w-full text-sm">
                  <thead className="bg-secondary/70 text-left text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Day</th>
                      <th className="px-4 py-3 font-medium">Product</th>
                      <th className="px-4 py-3 font-medium">Step</th>
                      <th className="px-4 py-3 font-medium">Reason</th>
                      <th className="px-4 py-3 font-medium">DEF</th>
                      <th className="px-4 py-3 font-medium text-right">% Defect</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentDisplayRows.map((row) => (
                      <tr key={`${row.day_label}-${row.product}-${row.stepname}-${row.reasoncode}-${row.def_code}`} className="border-t border-border/60">
                        <td className="px-4 py-3 font-medium">{row.day_label}</td>
                        <td className="px-4 py-3">{row.product}</td>
                        <td className="px-4 py-3 text-muted-foreground">{row.stepname}</td>
                        <td className="px-4 py-3 text-muted-foreground">{row.reasoncode}</td>
                        <td className="px-4 py-3">{row.def_code}</td>
                        <td className="px-4 py-3 text-right font-medium">{formatPct(toNumber(row.defect_pct))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!recentDisplayRows.length ? (
                <div className="mt-4 rounded-[1.25rem] border border-dashed border-border/70 bg-background/60 px-4 py-5 text-sm text-muted-foreground">
                  No OP Yield rows match the current selection.
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

