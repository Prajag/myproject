"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Download,
  Flame,
  Play,
  RefreshCcw,
  Workflow,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { AppShell } from "@/components/dashboard/app-shell";
import { DataGridCard } from "@/components/dashboard/data-grid-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/apiClient";
import {
  AQF_DATE_GROUP_OPTIONS,
  AQF_GROUP_VIEW_OPTIONS,
  AQF_LOOKBACK_OPTIONS,
  applyPointFilters,
  buildDashboardPath,
  buildPointKey,
  buildStationChartModel,
  buildTopStations,
  buildUrlParams,
  filterSeries,
  formatDateTime,
  formatQty,
} from "@/lib/aqf-monitor-logic";
import type {
  AqfBurnTotalInBasis,
  AqfMonitorDashboardResponse,
  AqfMonitorDateField,
  AqfMonitorDateGroup,
  AqfMonitorGroupView,
  AqfMonitorManualEtlStatus,
  AqfMonitorRequestState,
} from "@/lib/aqf-monitor-types";

const INITIAL_REQUEST: AqfMonitorRequestState = {
  lookbackDays: 30,
  startDate: "",
  endDate: "",
  groupView: "daily",
  missingDateGroup: "daily",
  burnDateGroup: "daily",
  missingDateField: "date_out",
  burnDateField: "date_out",
  burnTotalInBasis: "aqbp",
  missingTrigger: 0.1,
  burnTrigger: 0.2,
};

const CHART_COLORS = ["#0f766e", "#2563eb", "#7c3aed", "#ea580c", "#dc2626", "#0891b2"];

type InitialSearchParams = Record<string, string | string[] | undefined>;
type SearchParamReader = { get: (key: string) => string | null };
type AqfMonitorClientProps = { initialSearchParams?: InitialSearchParams };
type PointDataset = "missing" | "burn";
type PointActionMode = "keep" | "exclude";

type FilterListProps = {
  title: string;
  items: string[];
  selectedItems: string[];
  onToggle: (value: string) => void;
  onSelectAll: () => void;
  onClear: () => void;
};

type TrendCardProps = {
  title: string;
  description: string;
  data: Array<Record<string, string | number>>;
  lines: string[];
  trigger: number;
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
  };
}

function parseInitialRequest(searchParams: SearchParamReader): AqfMonitorRequestState {
  return {
    lookbackDays:
      Number(searchParams.get("days") ?? INITIAL_REQUEST.lookbackDays) || INITIAL_REQUEST.lookbackDays,
    startDate: searchParams.get("start_date")?.trim() ?? "",
    endDate: searchParams.get("end_date")?.trim() ?? "",
    groupView:
      (searchParams.get("group_view")?.toLowerCase() as AqfMonitorGroupView) || INITIAL_REQUEST.groupView,
    missingDateGroup:
      (searchParams.get("missing_date_group")?.toLowerCase() as AqfMonitorDateGroup) ||
      INITIAL_REQUEST.missingDateGroup,
    burnDateGroup:
      (searchParams.get("burn_date_group")?.toLowerCase() as AqfMonitorDateGroup) ||
      INITIAL_REQUEST.burnDateGroup,
    missingDateField:
      (searchParams.get("missing_date_field")?.toLowerCase() as AqfMonitorDateField) ||
      INITIAL_REQUEST.missingDateField,
    burnDateField:
      (searchParams.get("burn_date_field")?.toLowerCase() as AqfMonitorDateField) ||
      INITIAL_REQUEST.burnDateField,
    burnTotalInBasis:
      (searchParams.get("burn_total_in_basis")?.toLowerCase() as AqfBurnTotalInBasis) ||
      INITIAL_REQUEST.burnTotalInBasis,
    missingTrigger:
      Number(searchParams.get("missing_trigger") ?? INITIAL_REQUEST.missingTrigger) ||
      INITIAL_REQUEST.missingTrigger,
    burnTrigger:
      Number(searchParams.get("burn_trigger") ?? INITIAL_REQUEST.burnTrigger) || INITIAL_REQUEST.burnTrigger,
  };
}

function FilterList({
  title,
  items,
  selectedItems,
  onToggle,
  onSelectAll,
  onClear,
}: FilterListProps) {
  const selectedSet = useMemo(() => new Set(selectedItems), [selectedItems]);

  return (
    <Card className="border-border/60 bg-background/70">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">{title}</CardTitle>
            <CardDescription>
              {selectedItems.length === 0 ? `All ${items.length} selected` : `${selectedItems.length} selected`}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={onClear}>
              Clear
            </Button>
            <Button type="button" size="sm" className="rounded-full" onClick={onSelectAll}>
              All
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="max-h-56 space-y-2 overflow-auto pr-1">
          {items.map((item) => (
            <label
              key={item}
              className="flex items-center gap-3 rounded-2xl border border-border/50 bg-background/70 px-3 py-2 text-sm"
            >
              <input
                type="checkbox"
                checked={selectedSet.has(item)}
                onChange={() => onToggle(item)}
                className="h-4 w-4 accent-primary"
              />
              <span className="truncate">{item}</span>
            </label>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function TrendCard({ title, description, data, lines, trigger }: TrendCardProps) {
  return (
    <Card className="surface-panel border-border/60 bg-card/85">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="text-sm text-muted-foreground">No chart data available for the current filters.</p>
        ) : (
          <div className="h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.24)" />
                <XAxis dataKey="bucket" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(value) => `${Number(value).toFixed(1)}%`} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <ReferenceLine y={trigger} stroke="#dc2626" strokeDasharray="5 5" />
                {lines.map((lineKey, index) => (
                  <Line
                    key={lineKey}
                    type="monotone"
                    dataKey={lineKey}
                    stroke={CHART_COLORS[index % CHART_COLORS.length]}
                    strokeWidth={2.4}
                    dot={false}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function updatePointKeySet(
  dataset: PointDataset,
  key: string,
  mode: PointActionMode,
  current: { missing: string[]; burn: string[] },
) {
  if (mode === "keep") {
    return { ...current, [dataset]: [key] };
  }
  const existing = current[dataset];
  return {
    ...current,
    [dataset]: existing.includes(key) ? existing : [...existing, key],
  };
}

export function AqfMonitorClient({ initialSearchParams = {} }: AqfMonitorClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const initialReader = createSearchParamReader(initialSearchParams);

  const [requestState, setRequestState] = useState<AqfMonitorRequestState>(() => parseInitialRequest(initialReader));
  const [draftState, setDraftState] = useState<AqfMonitorRequestState>(() => parseInitialRequest(initialReader));
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [selectedStations, setSelectedStations] = useState<string[]>([]);
  const [missingPointBucket, setMissingPointBucket] = useState("");
  const [missingPointStation, setMissingPointStation] = useState("");
  const [burnPointBucket, setBurnPointBucket] = useState("");
  const [burnPointStation, setBurnPointStation] = useState("");
  const [keptPointKeys, setKeptPointKeys] = useState<{ missing: string[]; burn: string[] }>({
    missing: [],
    burn: [],
  });
  const [excludedPointKeys, setExcludedPointKeys] = useState<{ missing: string[]; burn: string[] }>({
    missing: [],
    burn: [],
  });
  const [pointActionMessage, setPointActionMessage] = useState("");
  const [etlStatus, setEtlStatus] = useState<AqfMonitorManualEtlStatus | null>(null);
  const [etlMessage, setEtlMessage] = useState("");
  const [manualEtlLoading, setManualEtlLoading] = useState(false);

  const dashboardPath = useMemo(() => buildDashboardPath(requestState), [requestState]);
  const query = useQuery({
    queryKey: ["aqf-monitor-dashboard", dashboardPath],
    queryFn: () => apiClient<AqfMonitorDashboardResponse>(dashboardPath),
  });

  const data = query.data;
  const allProducts = useMemo(() => data?.products ?? [], [data?.products]);
  const allStations = useMemo(() => data?.stations ?? [], [data?.stations]);
  const activeProducts = useMemo(
    () => selectedProducts.filter((value) => allProducts.includes(value)),
    [allProducts, selectedProducts],
  );
  const activeStations = useMemo(
    () => selectedStations.filter((value) => allStations.includes(value)),
    [allStations, selectedStations],
  );

  const scopedMissing = useMemo(
    () => filterSeries(data?.missing_series ?? [], activeProducts, activeStations),
    [activeProducts, activeStations, data?.missing_series],
  );
  const scopedBurn = useMemo(
    () => filterSeries(data?.burn_series ?? [], activeProducts, activeStations),
    [activeProducts, activeStations, data?.burn_series],
  );

  useEffect(() => {
    const allowed = new Set(scopedMissing.map((row) => buildPointKey(row.bucket, row.station_id)));
    setKeptPointKeys((current) => ({
      ...current,
      missing: current.missing.filter((value) => allowed.has(value)),
    }));
    setExcludedPointKeys((current) => ({
      ...current,
      missing: current.missing.filter((value) => allowed.has(value)),
    }));
  }, [scopedMissing]);

  useEffect(() => {
    const allowed = new Set(scopedBurn.map((row) => buildPointKey(row.bucket, row.station_id)));
    setKeptPointKeys((current) => ({
      ...current,
      burn: current.burn.filter((value) => allowed.has(value)),
    }));
    setExcludedPointKeys((current) => ({
      ...current,
      burn: current.burn.filter((value) => allowed.has(value)),
    }));
  }, [scopedBurn]);

  const filteredMissing = useMemo(
    () => applyPointFilters(scopedMissing, keptPointKeys.missing, excludedPointKeys.missing),
    [excludedPointKeys.missing, keptPointKeys.missing, scopedMissing],
  );
  const filteredBurn = useMemo(
    () => applyPointFilters(scopedBurn, keptPointKeys.burn, excludedPointKeys.burn),
    [excludedPointKeys.burn, keptPointKeys.burn, scopedBurn],
  );

  const missingChart = useMemo(() => buildStationChartModel(filteredMissing), [filteredMissing]);
  const burnChart = useMemo(() => buildStationChartModel(filteredBurn), [filteredBurn]);
  const missingStations = useMemo(() => buildTopStations(filteredMissing), [filteredMissing]);
  const burnStations = useMemo(() => buildTopStations(filteredBurn), [filteredBurn]);
  const missingBuckets = useMemo(() => Array.from(new Set(scopedMissing.map((row) => row.bucket))), [scopedMissing]);
  const burnBuckets = useMemo(() => Array.from(new Set(scopedBurn.map((row) => row.bucket))), [scopedBurn]);
  const missingPointStations = useMemo(
    () => Array.from(new Set(scopedMissing.map((row) => row.station_id))),
    [scopedMissing],
  );
  const burnPointStations = useMemo(
    () => Array.from(new Set(scopedBurn.map((row) => row.station_id))),
    [scopedBurn],
  );
  const visibleMissingRows = useMemo(() => {
    return (data?.latest_missing ?? []).filter((row) => {
      const pointKey = buildPointKey(row.bucket, row.station_id);
      const productAllowed = activeProducts.length === 0 || activeProducts.includes(row.product);
      const stationAllowed = activeStations.length === 0 || activeStations.includes(row.station_id);
      const keptAllowed = keptPointKeys.missing.length === 0 || keptPointKeys.missing.includes(pointKey);
      const excluded = excludedPointKeys.missing.includes(pointKey);
      return productAllowed && stationAllowed && keptAllowed && !excluded;
    });
  }, [
    activeProducts,
    activeStations,
    data?.latest_missing,
    excludedPointKeys.missing,
    keptPointKeys.missing,
  ]);

  const visibleBurnRows = useMemo(() => {
    return (data?.latest_burn ?? []).filter((row) => {
      const pointKey = buildPointKey(row.bucket, row.station_id);
      const productAllowed = activeProducts.length === 0 || activeProducts.includes(row.product);
      const stationAllowed = activeStations.length === 0 || activeStations.includes(row.station_id);
      const keptAllowed = keptPointKeys.burn.length === 0 || keptPointKeys.burn.includes(pointKey);
      const excluded = excludedPointKeys.burn.includes(pointKey);
      return productAllowed && stationAllowed && keptAllowed && !excluded;
    });
  }, [activeProducts, activeStations, data?.latest_burn, excludedPointKeys.burn, keptPointKeys.burn]);

  function syncUrl(nextState: AqfMonitorRequestState) {
    const params = buildUrlParams(nextState).toString();
    router.replace(params ? `${pathname}?${params}` : pathname);
  }

  function applyServerFilters() {
    setRequestState(draftState);
    syncUrl(draftState);
  }

  function toggleSelection(current: string[], value: string, setter: (values: string[]) => void) {
    const exists = current.includes(value);
    setter(exists ? current.filter((item) => item !== value) : [...current, value]);
  }

  function getSelectedPoint(dataset: PointDataset) {
    if (dataset === "missing") {
      return { bucket: missingPointBucket, station: missingPointStation };
    }
    return { bucket: burnPointBucket, station: burnPointStation };
  }

  function applyPointAction(dataset: PointDataset, mode: PointActionMode) {
    const { bucket, station } = getSelectedPoint(dataset);
    if (!bucket || !station) {
      setPointActionMessage(`Select both ${dataset === "missing" ? "Missing" : "Burn"} bucket and station first.`);
      return;
    }

    const pointKey = buildPointKey(bucket, station);
    setKeptPointKeys((current) => {
      if (mode === "exclude") {
        return { ...current, [dataset]: current[dataset].filter((value) => value !== pointKey) };
      }
      return updatePointKeySet(dataset, pointKey, mode, current);
    });
    setExcludedPointKeys((current) => {
      if (mode === "keep") {
        return { ...current, [dataset]: current[dataset].filter((value) => value !== pointKey) };
      }
      return updatePointKeySet(dataset, pointKey, mode, current);
    });
    setPointActionMessage(
      mode === "keep"
        ? `Keeping only ${dataset} point ${bucket} / ${station}.`
        : `Excluding ${dataset} point ${bucket} / ${station}.`,
    );
  }

  function clearPointActions(dataset: PointDataset) {
    setKeptPointKeys((current) => ({ ...current, [dataset]: [] }));
    setExcludedPointKeys((current) => ({ ...current, [dataset]: [] }));
    setPointActionMessage(`Cleared ${dataset} point actions.`);
  }

  function openExport(kind: "missing" | "burn" | "monitor" | "point", dataset?: PointDataset) {
    const params = buildUrlParams(requestState);
    activeProducts.forEach((value) => {
      if (dataset === "missing") {
        params.append("missing_prod", value);
      } else {
        params.append("burn_prod", value);
      }
    });
    activeStations.forEach((value) => {
      if (dataset === "missing") {
        params.append("missing_st", value);
      } else {
        params.append("burn_st", value);
      }
    });

    if (kind === "point" && dataset === "missing") {
      if (!missingPointBucket || !missingPointStation) {
        setPointActionMessage("Select both Missing bucket and station before exporting point detail.");
        return;
      }
      params.set("dataset", "missing");
      params.set("bucket", missingPointBucket);
      params.set("point_station", missingPointStation);
    }

    if (kind === "point" && dataset === "burn") {
      if (!burnPointBucket || !burnPointStation) {
        setPointActionMessage("Select both Burn bucket and station before exporting point detail.");
        return;
      }
      params.set("dataset", "burn");
      params.set("bucket", burnPointBucket);
      params.set("point_station", burnPointStation);
    }

    const queryString = params.toString();
    const target =
      kind === "point"
        ? `/api/aqf-monitor/export/point?${queryString}`
        : `/api/aqf-monitor/export/${kind}?${queryString}`;
    window.location.href = target;
  }

  async function checkManualEtlStatus() {
    try {
      const status = await apiClient<AqfMonitorManualEtlStatus>("/api/aqf-monitor/manual-etl/status");
      setEtlStatus(status);
      setEtlMessage(
        status.running ? `Manual ETL is running${status.pid ? ` (PID ${status.pid})` : ""}.` : "Manual ETL is idle.",
      );
    } catch (error) {
      setEtlMessage(error instanceof Error ? error.message : "Failed to check manual ETL status.");
    }
  }

  async function runManualEtl() {
    setManualEtlLoading(true);
    try {
      const status = await apiClient<AqfMonitorManualEtlStatus>("/api/aqf-monitor/manual-etl/run", {
        method: "POST",
      });
      setEtlStatus(status);
      setEtlMessage(status.message ?? "Manual ETL request completed.");
    } catch (error) {
      setEtlMessage(error instanceof Error ? error.message : "Failed to start manual ETL.");
    } finally {
      setManualEtlLoading(false);
    }
  }

  const summary = data?.summary;
  const controls = data?.controls;

  return (
    <AppShell
      title="AQF Monitor"
      description="Modern AQF monitoring slice for Missing and Burn, with station-aware trends, recent issue streams, ETL activity, exports, and manual ETL controls."
    >
      <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card className="surface-panel border-border/60 bg-card/90">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Server controls</CardTitle>
              <CardDescription>Apply these controls to refetch the AQF monitor slice from Django.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Period</label>
                <select
                  value={draftState.lookbackDays}
                  onChange={(event) =>
                    setDraftState((current) => ({ ...current, lookbackDays: Number(event.target.value) }))
                  }
                  className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                >
                  {AQF_LOOKBACK_OPTIONS.map((option) => (
                    <option key={option} value={option}>{`Last ${option} days`}</option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Start date</label>
                  <Input
                    type="date"
                    value={draftState.startDate}
                    onChange={(event) => setDraftState((current) => ({ ...current, startDate: event.target.value }))}
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">End date</label>
                  <Input
                    type="date"
                    value={draftState.endDate}
                    onChange={(event) => setDraftState((current) => ({ ...current, endDate: event.target.value }))}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Missing date group</label>
                  <select
                    value={draftState.missingDateGroup}
                    onChange={(event) =>
                      setDraftState((current) => ({
                        ...current,
                        missingDateGroup: event.target.value as AqfMonitorDateGroup,
                      }))
                    }
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    {AQF_DATE_GROUP_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Burn date group</label>
                  <select
                    value={draftState.burnDateGroup}
                    onChange={(event) =>
                      setDraftState((current) => ({
                        ...current,
                        burnDateGroup: event.target.value as AqfMonitorDateGroup,
                      }))
                    }
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    {AQF_DATE_GROUP_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Missing date field</label>
                  <select
                    value={draftState.missingDateField}
                    onChange={(event) =>
                      setDraftState((current) => ({
                        ...current,
                        missingDateField: event.target.value as AqfMonitorDateField,
                      }))
                    }
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    <option value="date_out">Date Time</option>
                    <option value="date_sh">Date Shift</option>
                  </select>
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Burn date field</label>
                  <select
                    value={draftState.burnDateField}
                    onChange={(event) =>
                      setDraftState((current) => ({
                        ...current,
                        burnDateField: event.target.value as AqfMonitorDateField,
                      }))
                    }
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    <option value="date_out">Date Time</option>
                    <option value="date_sh">Date Shift</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Burn denominator</label>
                  <select
                    value={draftState.burnTotalInBasis}
                    onChange={(event) =>
                      setDraftState((current) => ({
                        ...current,
                        burnTotalInBasis: event.target.value as AqfBurnTotalInBasis,
                      }))
                    }
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    <option value="aqbp">AQBP (7003/7013)</option>
                    <option value="eavs_backpad">EAVS BACKPAD</option>
                    <option value="sfavi">SFAVI</option>
                  </select>
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Group view</label>
                  <select
                    value={draftState.groupView}
                    onChange={(event) =>
                      setDraftState((current) => ({
                        ...current,
                        groupView: event.target.value as AqfMonitorGroupView,
                      }))
                    }
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    {AQF_GROUP_VIEW_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Missing trigger</label>
                  <Input
                    value={draftState.missingTrigger}
                    onChange={(event) =>
                      setDraftState((current) => ({
                        ...current,
                        missingTrigger: Number(event.target.value) || 0,
                      }))
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Burn trigger</label>
                  <Input
                    value={draftState.burnTrigger}
                    onChange={(event) =>
                      setDraftState((current) => ({
                        ...current,
                        burnTrigger: Number(event.target.value) || 0,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button type="button" className="rounded-full" onClick={applyServerFilters} disabled={query.isFetching}>
                  Apply filters
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => {
                    setDraftState(INITIAL_REQUEST);
                    setRequestState(INITIAL_REQUEST);
                    setKeptPointKeys({ missing: [], burn: [] });
                    setExcludedPointKeys({ missing: [], burn: [] });
                    setPointActionMessage("");
                    router.replace(pathname);
                  }}
                >
                  Reset
                </Button>
                <Button type="button" variant="outline" className="rounded-full" asChild>
                  <Link href={data?.meta.legacy_path ?? "/charts/monitor/aqf/"}>Open legacy</Link>
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  className="justify-start rounded-full"
                  onClick={() => openExport("missing", "missing")}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export Missing
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="justify-start rounded-full"
                  onClick={() => openExport("burn", "burn")}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export Burn
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="justify-start rounded-full sm:col-span-2"
                  onClick={() => openExport("monitor", "burn")}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export Combined Monitor
                </Button>
              </div>

              <div className="rounded-2xl border border-border/60 bg-background/70 px-4 py-3 text-sm text-muted-foreground">
                <div className="font-medium text-foreground">Current burn basis</div>
                <div className="mt-1">{controls?.burn_total_in_label ?? "AQBP (7003/7013) In Qty"}</div>
              </div>
            </CardContent>
          </Card>

          <FilterList
            title="Products"
            items={allProducts}
            selectedItems={selectedProducts}
            onToggle={(value) => toggleSelection(selectedProducts, value, setSelectedProducts)}
            onSelectAll={() => setSelectedProducts(allProducts)}
            onClear={() => setSelectedProducts([])}
          />

          <FilterList
            title="Stations"
            items={allStations}
            selectedItems={selectedStations}
            onToggle={(value) => toggleSelection(selectedStations, value, setSelectedStations)}
            onSelectAll={() => setSelectedStations(allStations)}
            onClear={() => setSelectedStations([])}
          />

          <Card className="border-border/60 bg-background/70">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Point actions</CardTitle>
              <CardDescription>
                Apply keep-only and exclude actions to a specific bucket + station using the same selectors that drive point-detail export.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-border/60 bg-background/70 px-4 py-3 text-sm text-muted-foreground">
                  <div className="font-medium text-foreground">Missing point filters</div>
                  <div className="mt-1">kept {keptPointKeys.missing.length} | excluded {excludedPointKeys.missing.length}</div>
                  <Button
                    type="button"
                    variant="ghost"
                    className="mt-2 h-8 rounded-full px-0 text-primary"
                    onClick={() => clearPointActions("missing")}
                  >
                    Clear Missing point actions
                  </Button>
                </div>
                <div className="rounded-2xl border border-border/60 bg-background/70 px-4 py-3 text-sm text-muted-foreground">
                  <div className="font-medium text-foreground">Burn point filters</div>
                  <div className="mt-1">kept {keptPointKeys.burn.length} | excluded {excludedPointKeys.burn.length}</div>
                  <Button
                    type="button"
                    variant="ghost"
                    className="mt-2 h-8 rounded-full px-0 text-primary"
                    onClick={() => clearPointActions("burn")}
                  >
                    Clear Burn point actions
                  </Button>
                </div>
              </div>
              {pointActionMessage ? (
                <div className="rounded-2xl border border-border/60 bg-background px-4 py-3 text-sm text-muted-foreground">
                  {pointActionMessage}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-background/70">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Point exports</CardTitle>
              <CardDescription>
                Choose a bucket and station to export the exact point detail without going back to the legacy chart click-menu.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Missing bucket</label>
                  <select
                    value={missingPointBucket}
                    onChange={(event) => setMissingPointBucket(event.target.value)}
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    <option value="">Select bucket</option>
                    {missingBuckets.map((bucket) => (
                      <option key={bucket} value={bucket}>
                        {bucket}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Missing station</label>
                  <select
                    value={missingPointStation}
                    onChange={(event) => setMissingPointStation(event.target.value)}
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    <option value="">Select station</option>
                    {missingPointStations.map((station) => (
                      <option key={station} value={station}>
                        {station}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  className="justify-start rounded-full"
                  onClick={() => applyPointAction("missing", "keep")}
                >
                  Keep only Missing point
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="justify-start rounded-full"
                  onClick={() => applyPointAction("missing", "exclude")}
                >
                  Exclude Missing point
                </Button>
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full justify-start rounded-full"
                onClick={() => openExport("point", "missing")}
              >
                <Download className="mr-2 h-4 w-4" />
                Export Missing Point Detail
              </Button>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Burn bucket</label>
                  <select
                    value={burnPointBucket}
                    onChange={(event) => setBurnPointBucket(event.target.value)}
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    <option value="">Select bucket</option>
                    {burnBuckets.map((bucket) => (
                      <option key={bucket} value={bucket}>
                        {bucket}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Burn station</label>
                  <select
                    value={burnPointStation}
                    onChange={(event) => setBurnPointStation(event.target.value)}
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    <option value="">Select station</option>
                    {burnPointStations.map((station) => (
                      <option key={station} value={station}>
                        {station}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  className="justify-start rounded-full"
                  onClick={() => applyPointAction("burn", "keep")}
                >
                  Keep only Burn point
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="justify-start rounded-full"
                  onClick={() => applyPointAction("burn", "exclude")}
                >
                  Exclude Burn point
                </Button>
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full justify-start rounded-full"
                onClick={() => openExport("point", "burn")}
              >
                <Download className="mr-2 h-4 w-4" />
                Export Burn Point Detail
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-background/70">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Manual ETL</CardTitle>
              <CardDescription>
                Operational controls are proxied through Django so the Next workspace can monitor and trigger AQF refresh jobs.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-3">
                <Button type="button" variant="outline" className="rounded-full" onClick={checkManualEtlStatus}>
                  <RefreshCcw className="mr-2 h-4 w-4" />
                  Check status
                </Button>
                <Button
                  type="button"
                  className="rounded-full"
                  disabled={!data?.meta.manual_etl.can_run || manualEtlLoading}
                  onClick={runManualEtl}
                >
                  <Play className="mr-2 h-4 w-4" />
                  {manualEtlLoading ? "Starting..." : "Run manual ETL"}
                </Button>
              </div>
              <div className="rounded-2xl border border-border/60 bg-background px-4 py-3 text-sm text-muted-foreground">
                <div className="font-medium text-foreground">
                  {etlStatus?.running ? "Manual ETL is running" : "Manual ETL is idle"}
                </div>
                <div className="mt-1">
                  {etlMessage ||
                    (data?.meta.manual_etl.can_run
                      ? "You can run manual ETL from this workspace."
                      : "Only staff users can start manual ETL.")}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Missing lots"
              value={summary ? formatQty(summary.missing_count) : "-"}
              helper={`${filteredMissing.length} visible series rows`}
              icon={AlertTriangle}
            />
            <StatCard
              label="Burn lots"
              value={summary ? formatQty(summary.burn_count) : "-"}
              helper={`${filteredBurn.length} visible series rows`}
              icon={Flame}
            />
            <StatCard
              label="Visible stations"
              value={activeStations.length === 0 ? allStations.length : activeStations.length}
              helper={`${activeProducts.length === 0 ? allProducts.length : activeProducts.length} products in scope`}
              icon={Workflow}
            />
            <StatCard
              label="Last refresh"
              value={summary?.last_loaded_at ? formatDateTime(summary.last_loaded_at) : "-"}
              helper={query.isFetching ? "Refreshing from Django..." : "Source: PostgreSQL marts"}
              icon={RefreshCcw}
            />
          </div>

          <div className="grid gap-6 2xl:grid-cols-2">
            <TrendCard
              title="Missing Trend by station"
              description="Top stations by visible missing percentage across the selected date window."
              data={missingChart.data}
              lines={missingChart.lines}
              trigger={requestState.missingTrigger}
            />
            <TrendCard
              title="Burn Trend by station"
              description="Top stations by visible burn percentage using the selected denominator basis."
              data={burnChart.data}
              lines={burnChart.lines}
              trigger={requestState.burnTrigger}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <DataGridCard
              title="Missing station leaderboard"
              description="Stations ranked by cumulative visible missing percentage."
              rows={missingStations}
              emptyText="No missing rows available for the current filters."
              maxRows={8}
            />
            <DataGridCard
              title="Burn station leaderboard"
              description="Stations ranked by cumulative visible burn percentage."
              rows={burnStations}
              emptyText="No burn rows available for the current filters."
              maxRows={8}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <DataGridCard
              title="Latest missing incidents"
              description="Most recent non-zero missing lots within the current visibility slice."
              rows={visibleMissingRows}
              emptyText="No missing incidents matched the current filters."
              maxRows={20}
            />
            <DataGridCard
              title="Latest burn incidents"
              description="Most recent non-zero burn lots within the current visibility slice."
              rows={visibleBurnRows}
              emptyText="No burn incidents matched the current filters."
              maxRows={20}
            />
          </div>

          <DataGridCard
            title="ETL activity"
            description="Recent AQF ETL runs from PostgreSQL for missing, burn, and OP Yield refresh jobs."
            rows={data?.etl_runs ?? []}
            emptyText="No ETL run log rows are available."
            maxRows={20}
          />
        </div>
      </div>
    </AppShell>
  );
}
