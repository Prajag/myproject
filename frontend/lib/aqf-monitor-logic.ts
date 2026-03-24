import type {
  AqfMonitorRequestState,
  AqfMonitorSeriesRow,
} from "@/lib/aqf-monitor-types";

export const AQF_LOOKBACK_OPTIONS = [7, 14, 30, 60, 90] as const;
export const AQF_GROUP_VIEW_OPTIONS = ["daily", "weekly"] as const;
export const AQF_DATE_GROUP_OPTIONS = ["daily", "weekly", "monthly", "quarterly"] as const;
export const AQF_DATE_FIELD_OPTIONS = ["date_out", "date_sh"] as const;
export const AQF_BURN_BASIS_OPTIONS = ["aqbp", "eavs_backpad", "sfavi"] as const;

export function toNumber(value: unknown, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

export function formatQty(value: unknown) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(toNumber(value));
}

export function formatPct(value: unknown, digits = 2) {
  return `${toNumber(value).toFixed(digits)}%`;
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

export function buildPointKey(bucket: unknown, station: unknown) {
  return `${String(bucket ?? "").trim()}||${String(station ?? "").trim()}`;
}

export function buildUrlParams(request: AqfMonitorRequestState) {
  const params = new URLSearchParams();
  params.set("days", String(request.lookbackDays));
  if (request.startDate) params.set("start_date", request.startDate);
  if (request.endDate) params.set("end_date", request.endDate);
  params.set("group_view", request.groupView);
  params.set("missing_date_group", request.missingDateGroup);
  params.set("burn_date_group", request.burnDateGroup);
  params.set("missing_date_field", request.missingDateField);
  params.set("burn_date_field", request.burnDateField);
  params.set("burn_total_in_basis", request.burnTotalInBasis);
  params.set("missing_trigger", String(request.missingTrigger));
  params.set("burn_trigger", String(request.burnTrigger));
  return params;
}

export function buildDashboardPath(request: AqfMonitorRequestState) {
  const query = buildUrlParams(request).toString();
  return query ? `/api/aqf-monitor/dashboard?${query}` : "/api/aqf-monitor/dashboard";
}

export function filterSeries(
  rows: AqfMonitorSeriesRow[],
  selectedProducts: string[],
  selectedStations: string[],
) {
  const productSet = new Set(selectedProducts);
  const stationSet = new Set(selectedStations);
  return rows.filter((row) => {
    const productAllowed = productSet.size === 0 || productSet.has(row.product);
    const stationAllowed = stationSet.size === 0 || stationSet.has(row.station_id);
    return productAllowed && stationAllowed;
  });
}

export function applyPointFilters(rows: AqfMonitorSeriesRow[], keptPointKeys: string[], excludedPointKeys: string[]) {
  const keptSet = new Set(keptPointKeys);
  const excludedSet = new Set(excludedPointKeys);
  return rows.filter((row) => {
    const key = buildPointKey(row.bucket, row.station_id);
    if (keptSet.size > 0 && !keptSet.has(key)) {
      return false;
    }
    return !excludedSet.has(key);
  });
}

export function buildStationChartModel(rows: AqfMonitorSeriesRow[], topN = 5) {
  const totals = new Map<string, number>();
  for (const row of rows) {
    totals.set(row.station_id, toNumber(totals.get(row.station_id), 0) + toNumber(row.pct));
  }

  const rankedStations = Array.from(totals.entries())
    .sort((left, right) => right[1] - left[1])
    .map(([station]) => station);

  const focusStations = rankedStations.slice(0, topN);
  const overflowStations = new Set(rankedStations.slice(topN));
  const includeOther = overflowStations.size > 0;
  const visibleStations = includeOther ? [...focusStations, "Other"] : focusStations;
  const buckets = new Map<string, Record<string, string | number>>();

  for (const row of rows) {
    const bucket = row.bucket;
    const stationKey = overflowStations.has(row.station_id) ? "Other" : row.station_id;
    if (!visibleStations.includes(stationKey)) continue;
    if (!buckets.has(bucket)) {
      buckets.set(bucket, { bucket });
    }
    const current = buckets.get(bucket)!;
    current[stationKey] = toNumber(current[stationKey], 0) + toNumber(row.pct);
  }

  return {
    lines: visibleStations,
    data: Array.from(buckets.values()),
  };
}

export function buildTopStations(rows: AqfMonitorSeriesRow[], limit = 6) {
  const agg = new Map<string, { station_id: string; qty: number; pct: number; products: Set<string> }>();
  for (const row of rows) {
    const current = agg.get(row.station_id) ?? { station_id: row.station_id, qty: 0, pct: 0, products: new Set<string>() };
    current.qty += toNumber(row.qty);
    current.pct += toNumber(row.pct);
    current.products.add(row.product);
    agg.set(row.station_id, current);
  }

  return Array.from(agg.values())
    .sort((left, right) => right.pct - left.pct)
    .slice(0, limit)
    .map((row) => ({
      station_id: row.station_id,
      qty: row.qty,
      pct: row.pct,
      product_count: row.products.size,
    }));
}
