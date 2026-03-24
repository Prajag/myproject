import type {
  OpYieldBreakdownModel,
  OpYieldDateGroup,
  OpYieldFocusChartModel,
  OpYieldFocusSeries,
  OpYieldGroupView,
  OpYieldKpiSnapshot,
  OpYieldMatrixSection,
  OpYieldPairPoint,
  OpYieldRow,
  OpYieldSelectionState,
  OpYieldStepAggregation,
  OpYieldTrendChartModel,
  OpYieldViewState,
} from "@/lib/op-yield-types";

const contamReasonCodes = [
  "088-Contam",
  "159-SRContam",
  "174-Imgblur",
  "195-PatternLine",
  "196-Stain",
  "201-StepLine",
  "909-Contam",
] as const;

const contamReasonSet = new Set<string>(contamReasonCodes);

type TableauOverallMeasureDef = {
  key: string;
  label: string;
  selector: "stepgroup" | "stepname";
  values: string[];
  reasons: string[];
  includeInOverall: boolean;
};

const tableauOverallMeasures: TableauOverallMeasureDef[] = [
  { key: "sg_100x_metal_insp", label: "SG_100X METAL INSP", selector: "stepgroup", values: ["100X METAL INSP"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_sfavi", label: "SG_SFAVI", selector: "stepname", values: ["SFAVI"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_30x", label: "SG_30X_", selector: "stepgroup", values: ["30X_"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_akl_bar_mount", label: "SG_AKL BAR MOUNT", selector: "stepgroup", values: ["AKL BAR MOUNT"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "mt_akl_lapping", label: "MT_AKL LAPPING", selector: "stepgroup", values: ["AKL LAPPING"], reasons: ["101-Metal"], includeInOverall: true },
  { key: "sg_ats", label: "SG_ATS", selector: "stepgroup", values: ["ATS_"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_composelot", label: "SG_ComposeLot", selector: "stepgroup", values: ["ComposeLot_"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_dlc", label: "SG_DLC", selector: "stepgroup", values: ["DLC_"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_eavs_backpad", label: "SG_EAVS BACKPAD", selector: "stepgroup", values: ["EAVS BACKPAD"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_free_bar_placement", label: "SG_FREE BAR PLACEMENT", selector: "stepgroup", values: ["FREE BAR PLACEMENT"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_hmr", label: "SG_HMR", selector: "stepgroup", values: ["HMR_"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_ipqa", label: "SG_IPQA", selector: "stepgroup", values: ["IPQA"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_lotsplitting", label: "SG_LotSplitting", selector: "stepgroup", values: ["LotSplitting"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_opica_te", label: "SG_OPICA_TE", selector: "stepgroup", values: ["OPICA_TE"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_packing", label: "SG_Packing", selector: "stepgroup", values: ["Packing"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_post_akl_3k_flatness", label: "SG_POST_AKL_3K_FLATNESS", selector: "stepgroup", values: ["POST_AKL_3K_FLATNESS"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_prefgi_pack", label: "SG_PREFGI PACK", selector: "stepgroup", values: ["PREFGI PACK"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_sfv_sliver_lot", label: "SG_SFV SLIVER LOT", selector: "stepgroup", values: ["SFV SLIVER LOT"], reasons: [...contamReasonCodes], includeInOverall: true },
  { key: "sg_te_qa_audit", label: "SG_TE QA AUDIT", selector: "stepname", values: ["TE QA AUDIT"], reasons: [...contamReasonCodes], includeInOverall: false },
];

type TableauMeasureModel = {
  overallSeries: Record<string, Record<string, number>>;
  overallByBucket: Record<string, number>;
  measureTotals: Array<{ key: string; label: string; includeInOverall: boolean; total: number }>;
};

type MatrixReasonRowDef = {
  key: string;
  label: string;
  reasons: string[];
  stepnames?: string[];
  excludedPairs?: Array<{ stepname: string; reasoncode: string }>;
  teOnly?: boolean;
};

const matrixReasonRows: MatrixReasonRowDef[] = [
  {
    key: "reason-088",
    label: "088-Contam",
    reasons: ["088-Contam"],
    excludedPairs: [{ stepname: "TE INSPECTION", reasoncode: "088-Contam" }],
  },
  {
    key: "reason-159",
    label: "159-SRContam",
    reasons: ["159-SRContam"],
  },
  {
    key: "reason-195",
    label: "195-PatternLine",
    reasons: ["195-PatternLine"],
  },
  {
    key: "reason-196",
    label: "196-Stain",
    reasons: ["196-Stain"],
  },
  {
    key: "reason-201",
    label: "201-StepLine",
    reasons: ["201-StepLine"],
  },
  {
    key: "contam-5-mode",
    label: "Contam 5 mode",
    reasons: ["088-Contam", "159-SRContam", "195-PatternLine", "196-Stain", "201-StepLine"],
    excludedPairs: [{ stepname: "TE INSPECTION", reasoncode: "088-Contam" }],
  },
  {
    key: "te-contam",
    label: "TE contam",
    reasons: ["088-Contam"],
    stepnames: ["TE INSPECTION"],
  },
];

export const OP_YIELD_PERIOD_OPTIONS = [7, 14, 30, 45, 60, 90, 180] as const;
export const OP_YIELD_DATE_GROUP_OPTIONS = ["daily", "weekly", "monthly", "quarterly"] as const;
export const OP_YIELD_GROUP_VIEW_OPTIONS = ["ALL", "PRODUCT", "CATEGORY"] as const;

export function toNumber(value: number | string | null | undefined) {
  const numeric = Number(value ?? 0);
  return Number.isFinite(numeric) ? numeric : 0;
}

export function formatPct(value: number, digits = 2) {
  return `${toNumber(value).toFixed(digits)}%`;
}

export function formatMatrix(value: number | null | undefined) {
  if (value == null || !Number.isFinite(Number(value))) {
    return "--";
  }
  return Number(value).toFixed(2);
}

export function formatQty(value: number) {
  return toNumber(value).toLocaleString();
}

export function availableProductsForGroups(rows: OpYieldRow[], selectedGroups: string[]) {
  const groupSet = new Set(selectedGroups);
  if (!groupSet.size) {
    return [];
  }
  return Array.from(
    new Set(
      rows
        .filter((row) => groupSet.has(row.product_group || "OTHER"))
        .map((row) => row.product || "UNKNOWN"),
    ),
  ).sort((left, right) => left.localeCompare(right));
}

export function filterOpYieldRows(
  rows: OpYieldRow[],
  selections: OpYieldSelectionState,
  viewState: Pick<OpYieldViewState, "category">,
) {
  const productGroupSet = new Set(selections.productGroups);
  const productSet = new Set(selections.products);
  const stepnameSet = new Set(selections.stepnames);
  const reasoncodeSet = new Set(selections.reasoncodes);
  const defCodeSet = new Set(selections.defCodes);

  return rows.filter((row) => {
    const categoryOk = viewState.category === "(All)" || row.category === viewState.category;
    return (
      productGroupSet.has(row.product_group || "OTHER") &&
      productSet.has(row.product || "UNKNOWN") &&
      stepnameSet.has(row.stepname || "UNKNOWN") &&
      reasoncodeSet.has(row.reasoncode || "UNKNOWN") &&
      defCodeSet.has(row.def_code || "UNKNOWN") &&
      categoryOk
    );
  });
}

function bucketOf(row: OpYieldRow, dateGroup: OpYieldDateGroup) {
  if (dateGroup === "weekly") return row.week || "UNKNOWN";
  if (dateGroup === "monthly") return row.month || "UNKNOWN";
  if (dateGroup === "quarterly") return row.quarter || "UNKNOWN";
  return row.day_label || "UNKNOWN";
}

function groupOf(row: OpYieldRow, groupView: OpYieldGroupView) {
  if (groupView === "PRODUCT") return row.product || "UNKNOWN";
  if (groupView === "CATEGORY") return row.category || "UNKNOWN";
  return "ALL";
}

export function buildStepAgg(rows: OpYieldRow[], dateGroup: OpYieldDateGroup, groupView: OpYieldGroupView): OpYieldStepAggregation {
  const buckets: string[] = [];
  const seenBuckets = new Set<string>();
  const groups = new Set<string>();
  const pairs = new Map<string, Omit<OpYieldPairPoint, "pct" | "contamPct">>();

  for (const row of rows) {
    const bucket = bucketOf(row, dateGroup);
    const group = groupOf(row, groupView);
    if (!seenBuckets.has(bucket)) {
      seenBuckets.add(bucket);
      buckets.push(bucket);
    }
    groups.add(group);

    const pairKey = [
      row.day_label || "UNKNOWN",
      bucket,
      group,
      row.stepgroup || "UNKNOWN",
      row.stepname || "UNKNOWN",
      row.reasoncode || "UNKNOWN",
    ].join("||");

    const current = pairs.get(pairKey) ?? {
      day: row.day_label || "UNKNOWN",
      bucket,
      group,
      stepgroup: row.stepgroup || "UNKNOWN",
      stepname: row.stepname || "UNKNOWN",
      reasoncode: row.reasoncode || "UNKNOWN",
      reasonStep: row.reason_step || `${row.stepname || "UNKNOWN"}, ${row.reasoncode || "UNKNOWN"}`,
      start: 0,
      total: 0,
    };

    current.start += toNumber(row.total_start_qty);
    current.total += toNumber(row.total_reason_qty);
    pairs.set(pairKey, current);
  }

  return {
    buckets,
    groups: Array.from(groups).sort((left, right) => left.localeCompare(right)),
    pairs: Array.from(pairs.values()).map((pair) => {
      const pct = pair.total > 0 && pair.start > 0 ? (pair.total / pair.start) * 100 : 0;
      return {
        ...pair,
        pct,
        contamPct: contamReasonSet.has(String(pair.reasoncode || "")) ? pct : 0,
      };
    }),
  };
}

function pairMatchesTableauMeasure(pair: OpYieldPairPoint, measure: TableauOverallMeasureDef) {
  const selectorValue = measure.selector === "stepname" ? String(pair.stepname || "").toUpperCase() : String(pair.stepgroup || "").toUpperCase();
  const valueSet = new Set(measure.values.map((value) => value.toUpperCase()));
  const reasonSet = new Set(measure.reasons.map((value) => value.toUpperCase()));
  return valueSet.has(selectorValue) && reasonSet.has(String(pair.reasoncode || "").toUpperCase());
}

export function buildTableauMeasureModel(stepAgg: OpYieldStepAggregation): TableauMeasureModel {
  const measureSeries: Record<string, Record<string, Record<string, number>>> = Object.fromEntries(
    tableauOverallMeasures.map((measure) => [
      measure.key,
      Object.fromEntries(
        stepAgg.groups.map((group) => [
          group,
          Object.fromEntries(stepAgg.buckets.map((bucket) => [bucket, 0])),
        ]),
      ),
    ]),
  );

  for (const pair of stepAgg.pairs) {
    for (const measure of tableauOverallMeasures) {
      if (!pairMatchesTableauMeasure(pair, measure)) {
        continue;
      }
      if (measureSeries[measure.key]?.[pair.group]?.[pair.bucket] === undefined) {
        continue;
      }
      measureSeries[measure.key][pair.group][pair.bucket] += toNumber(pair.pct);
    }
  }

  const overallSeries = Object.fromEntries(
    stepAgg.groups.map((group) => [
      group,
      Object.fromEntries(stepAgg.buckets.map((bucket) => [bucket, 0])),
    ]),
  ) as Record<string, Record<string, number>>;

  for (const measure of tableauOverallMeasures) {
    if (!measure.includeInOverall) {
      continue;
    }
    for (const group of stepAgg.groups) {
      for (const bucket of stepAgg.buckets) {
        overallSeries[group][bucket] += toNumber(measureSeries[measure.key]?.[group]?.[bucket]);
      }
    }
  }

  const overallByBucket = Object.fromEntries(
    stepAgg.buckets.map((bucket) => [
      bucket,
      stepAgg.groups.reduce((sum, group) => sum + toNumber(overallSeries[group]?.[bucket]), 0),
    ]),
  ) as Record<string, number>;

  const measureTotals = tableauOverallMeasures
    .map((measure) => ({
      key: measure.key,
      label: measure.label,
      includeInOverall: measure.includeInOverall,
      total: stepAgg.groups.reduce(
        (groupSum, group) =>
          groupSum + stepAgg.buckets.reduce((bucketSum, bucket) => bucketSum + toNumber(measureSeries[measure.key]?.[group]?.[bucket]), 0),
        0,
      ),
    }))
    .sort((left, right) => right.total - left.total);

  return {
    overallSeries,
    overallByBucket,
    measureTotals,
  };
}

export function buildTrendChartModel(
  stepAgg: OpYieldStepAggregation,
  trigger: number,
  limit = 12,
  seriesByGroup?: Record<string, Record<string, number>>,
): OpYieldTrendChartModel {
  const sourceGroups = seriesByGroup ? Object.keys(seriesByGroup) : stepAgg.groups;
  const trend = Object.fromEntries(
    sourceGroups.map((group) => [group, Object.fromEntries(stepAgg.buckets.map((bucket) => [bucket, 0]))]),
  ) as Record<string, Record<string, number>>;

  if (seriesByGroup) {
    for (const group of sourceGroups) {
      for (const bucket of stepAgg.buckets) {
        trend[group][bucket] = toNumber(seriesByGroup[group]?.[bucket]);
      }
    }
  } else {
    for (const pair of stepAgg.pairs) {
      if (!trend[pair.group] || trend[pair.group][pair.bucket] === undefined) {
        continue;
      }
      trend[pair.group][pair.bucket] += toNumber(pair.pct);
    }
  }

  const groupTotals = sourceGroups
    .map((group) => ({
      group,
      total: stepAgg.buckets.reduce((sum, bucket) => sum + toNumber(trend[group]?.[bucket]), 0),
    }))
    .sort((left, right) => right.total - left.total);

  const visibleGroups = groupTotals.slice(0, limit).map((entry) => entry.group);
  const otherGroups = groupTotals.slice(limit).map((entry) => entry.group);
  const groupKeys = otherGroups.length ? [...visibleGroups, "Other Selected"] : visibleGroups;

  const data = stepAgg.buckets.map((bucket) => {
    const point: Record<string, string | number> = {
      bucket,
      trigger,
    };

    for (const group of visibleGroups) {
      point[group] = toNumber(trend[group]?.[bucket]);
    }

    if (otherGroups.length) {
      point["Other Selected"] = otherGroups.reduce((sum, group) => sum + toNumber(trend[group]?.[bucket]), 0);
    }

    return point;
  });

  return { groups: groupKeys, data };
}

export function buildBreakdownChartModel(
  stepAgg: OpYieldStepAggregation,
  limit = 10,
  overallByBucket?: Record<string, number>,
): OpYieldBreakdownModel {
  const overallByBucketLocal = Object.fromEntries(stepAgg.buckets.map((bucket) => [bucket, 0]));
  const reasonAgg: Record<string, Record<string, number>> = {};

  for (const pair of stepAgg.pairs) {
    overallByBucketLocal[pair.bucket] += toNumber(pair.pct);
    if (!reasonAgg[pair.reasonStep]) {
      reasonAgg[pair.reasonStep] = Object.fromEntries(stepAgg.buckets.map((bucket) => [bucket, 0]));
    }
    reasonAgg[pair.reasonStep][pair.bucket] += toNumber(pair.pct);
  }

  const reasonTotals = Object.entries(reasonAgg)
    .map(([reasonStep, bucketMap]) => ({
      reasonStep,
      total: stepAgg.buckets.reduce((sum, bucket) => sum + toNumber(bucketMap[bucket]), 0),
    }))
    .sort((left, right) => right.total - left.total);

  const topKeys = reasonTotals.slice(0, limit).map((entry) => entry.reasonStep);
  const remainingKeys = reasonTotals.slice(limit).map((entry) => entry.reasonStep);
  const keys = remainingKeys.length ? [...topKeys, "Other Selected"] : topKeys;

  const data = stepAgg.buckets.map((bucket) => {
    const point: Record<string, string | number> = {
      bucket,
      overall: toNumber(overallByBucket?.[bucket] ?? overallByBucketLocal[bucket]),
    };

    for (const key of topKeys) {
      point[key] = toNumber(reasonAgg[key]?.[bucket]);
    }

    if (remainingKeys.length) {
      point["Other Selected"] = remainingKeys.reduce((sum, key) => sum + toNumber(reasonAgg[key]?.[bucket]), 0);
    }

    return point;
  });

  return { topKeys: keys, data };
}

export function buildFocus(
  stepAgg: OpYieldStepAggregation,
  overallByBucket?: Record<string, number>,
): OpYieldFocusSeries {
  const focus: OpYieldFocusSeries = {
    overall: Object.fromEntries(
      stepAgg.buckets.map((bucket) => [bucket, toNumber(overallByBucket?.[bucket])]),
    ),
    eavs: Object.fromEntries(stepAgg.buckets.map((bucket) => [bucket, 0])),
    opica: Object.fromEntries(stepAgg.buckets.map((bucket) => [bucket, 0])),
    other: Object.fromEntries(stepAgg.buckets.map((bucket) => [bucket, 0])),
  };

  for (const pair of stepAgg.pairs) {
    if (!overallByBucket) {
      focus.overall[pair.bucket] += toNumber(pair.pct);
    }
    if (!(toNumber(pair.contamPct) > 0)) {
      continue;
    }

    const stepgroup = String(pair.stepgroup || "").toUpperCase();
    const stepname = String(pair.stepname || "").toUpperCase();
    if (stepname === "SFAVI") {
      focus.eavs[pair.bucket] += toNumber(pair.contamPct);
    } else if (stepgroup === "OPICA_TE") {
      focus.opica[pair.bucket] += toNumber(pair.contamPct);
    } else {
      focus.other[pair.bucket] += toNumber(pair.contamPct);
    }
  }

  return focus;
}

export function buildFocusChartModel(stepAgg: OpYieldStepAggregation, focus: OpYieldFocusSeries, trigger: number): OpYieldFocusChartModel {
  return {
    data: stepAgg.buckets.map((bucket) => ({
      bucket,
      overall: toNumber(focus.overall[bucket]),
      eavs: toNumber(focus.eavs[bucket]),
      opica: toNumber(focus.opica[bucket]),
      other: toNumber(focus.other[bucket]),
      trigger,
    })),
  };
}

export function buildKpiSnapshot(
  stepAgg: OpYieldStepAggregation,
  focus: OpYieldFocusSeries,
  overallByBucket?: Record<string, number>,
): OpYieldKpiSnapshot {
  const latestBucket = stepAgg.buckets.length ? stepAgg.buckets[stepAgg.buckets.length - 1] : "-";
  return {
    latestBucket,
    overall: toNumber(overallByBucket?.[latestBucket] ?? focus.overall[latestBucket]),
    eavs: toNumber(focus.eavs[latestBucket]),
    opica: toNumber(focus.opica[latestBucket]),
    other: toNumber(focus.other[latestBucket]),
  };
}

function isTeStep(pair: { stepgroup?: string; stepname?: string }) {
  const stepgroup = String(pair.stepgroup || "").toUpperCase();
  const stepname = String(pair.stepname || "").toUpperCase();
  return stepgroup.includes("TE") || stepname.includes("TE") || stepname.includes("QA AUDIT");
}

function pairMatchesDefectRow(
  pair: { stepname?: string; stepgroup?: string; reasoncode?: string },
  defectRow: MatrixReasonRowDef,
) {
  const stepname = String(pair.stepname || "").toUpperCase();
  const reasoncode = String(pair.reasoncode || "").toUpperCase();

  if (defectRow.stepnames?.length) {
    const allowedStepnames = defectRow.stepnames.map((value) => String(value || "").toUpperCase());
    if (!allowedStepnames.includes(stepname)) {
      return false;
    }
  }

  if (defectRow.teOnly && !isTeStep(pair)) {
    return false;
  }

  const allowedReasons = defectRow.reasons.map((value) => String(value || "").toUpperCase());
  if (!allowedReasons.includes(reasoncode)) {
    return false;
  }

  if (defectRow.excludedPairs?.length) {
    const isExcluded = defectRow.excludedPairs.some(
      (item) =>
        String(item.stepname || "").toUpperCase() === stepname &&
        String(item.reasoncode || "").toUpperCase() === reasoncode,
    );
    if (isExcluded) {
      return false;
    }
  }

  return true;
}

function buildDailyStepMap(rows: OpYieldRow[]) {
  const byDay: Record<string, Record<string, Omit<OpYieldPairPoint, "bucket" | "group" | "reasonStep" | "contamPct" | "pct">>> = {};
  const dayWeeks: Record<string, string> = {};
  const dayQuarters: Record<string, string> = {};

  for (const row of rows) {
    const day = row.day_label || "UNKNOWN";
    if (!dayWeeks[day] && row.week) {
      dayWeeks[day] = row.week;
    }
    if (!dayQuarters[day] && row.quarter) {
      dayQuarters[day] = row.quarter;
    }

    const pairKey = [day, row.stepgroup || "UNKNOWN", row.stepname || "UNKNOWN", row.reasoncode || "UNKNOWN"].join("||");
    const current = byDay[day]?.[pairKey] ?? {
      day,
      stepgroup: row.stepgroup || "UNKNOWN",
      stepname: row.stepname || "UNKNOWN",
      reasoncode: row.reasoncode || "UNKNOWN",
      start: 0,
      total: 0,
    };

    current.start += toNumber(row.total_start_qty);
    current.total += toNumber(row.total_reason_qty);

    if (!byDay[day]) {
      byDay[day] = {};
    }
    byDay[day][pairKey] = current;
  }

  return {
    dayWeeks,
    dayQuarters,
    byDay: Object.fromEntries(
      Object.entries(byDay).map(([day, pairs]) => [
        day,
        Object.values(pairs).map((pair) => ({
          ...pair,
          pct: pair.total > 0 && pair.start > 0 ? (pair.total / pair.start) * 100 : 0,
        })),
      ]),
    ) as Record<string, Array<{ day: string; stepgroup: string; stepname: string; reasoncode: string; start: number; total: number; pct: number }>>,
  };
}

function weightedMean(entries: Array<{ value: number | null; weight: number }>) {
  const valid = entries
    .filter((entry) => entry.value != null && Number.isFinite(Number(entry.value)) && toNumber(entry.weight) > 0)
    .map((entry) => ({ value: Number(entry.value), weight: toNumber(entry.weight) }));

  if (!valid.length) {
    return null;
  }

  const totalWeight = valid.reduce((sum, entry) => sum + entry.weight, 0);
  if (totalWeight <= 0) {
    return null;
  }

  return valid.reduce((sum, entry) => sum + entry.value * entry.weight, 0) / totalWeight;
}

function weightedStddev(entries: Array<{ value: number | null; weight: number }>) {
  const avg = weightedMean(entries);
  const valid = entries
    .filter((entry) => entry.value != null && Number.isFinite(Number(entry.value)) && toNumber(entry.weight) > 0)
    .map((entry) => ({ value: Number(entry.value), weight: toNumber(entry.weight) }));

  if (avg == null || valid.length < 2) {
    return 0;
  }

  const totalWeight = valid.reduce((sum, entry) => sum + entry.weight, 0);
  if (totalWeight <= 0) {
    return 0;
  }

  const variance = valid.reduce((sum, entry) => sum + entry.weight * Math.pow(entry.value - avg, 2), 0) / totalWeight;
  return Math.sqrt(Math.max(variance, 0));
}

function buildMatrixSection(rows: OpYieldRow[], productGroupLabel: string, productLabel: string, note?: string): OpYieldMatrixSection {
  const dailyMap = buildDailyStepMap(rows);
  const allDates = Object.keys(dailyMap.byDay).sort((left, right) => left.localeCompare(right));
  const recentDates = allDates.slice(-7);
  const baselineDates = allDates.slice(0, Math.max(0, allDates.length - recentDates.length));
  const baselineAnchorDay = baselineDates.length ? baselineDates[baselineDates.length - 1] : recentDates[0];
  const distinctBaselineQuarters = baselineDates.reduce<string[]>((accumulator, day) => {
    const quarter = dailyMap.dayQuarters[day];
    if (quarter && !accumulator.includes(quarter)) {
      accumulator.push(quarter);
    }
    return accumulator;
  }, []);
  const latestQuarterLabels = distinctBaselineQuarters.slice(-4);
  const paddedQuarterLabels = [
    ...Array<string | null>(Math.max(0, 4 - latestQuarterLabels.length)).fill(null),
    ...latestQuarterLabels,
  ];

  const rowValues: Record<string, Record<string, number | null>> = {};
  const rowWeights: Record<string, Record<string, number>> = {};

  for (const defectRow of matrixReasonRows) {
    rowValues[defectRow.key] = Object.fromEntries(allDates.map((day) => [day, null]));
    rowWeights[defectRow.key] = Object.fromEntries(allDates.map((day) => [day, 0]));

    for (const day of allDates) {
      const pairs = dailyMap.byDay[day] || [];
      if (!pairs.length) {
        continue;
      }

      let totalPct = 0;
      let totalWeight = 0;
      let hasScopedPair = false;

      for (const pair of pairs) {
        if (defectRow.stepnames?.length) {
          const allowedStepnames = defectRow.stepnames.map((value) => String(value || "").toUpperCase());
          if (!allowedStepnames.includes(String(pair.stepname || "").toUpperCase())) {
            continue;
          }
        }

        if (defectRow.teOnly && !isTeStep(pair)) {
          continue;
        }

        hasScopedPair = true;
        if (!pairMatchesDefectRow(pair, defectRow)) {
          continue;
        }

        totalPct += toNumber(pair.pct);
        totalWeight += toNumber(pair.start);
      }

      if (hasScopedPair) {
        rowValues[defectRow.key][day] = totalPct;
        rowWeights[defectRow.key][day] = totalWeight;
      }
    }
  }

  return {
    productGroupLabel,
    productLabel,
    baselineWeekLabel: (baselineAnchorDay && dailyMap.dayWeeks[baselineAnchorDay]) || "FW",
    quarterHeaders: paddedQuarterLabels.map((quarterLabel, index) => quarterLabel ?? `Q${index + 1}`),
    recentDates,
    note,
    rows: matrixReasonRows.map((defectRow) => {
      const valuesByDay = rowValues[defectRow.key];
      const weightsByDay = rowWeights[defectRow.key];
      const recentEntries = recentDates.map((day) => ({ value: valuesByDay[day], weight: weightsByDay[day] }));
      const avg7 = weightedMean(recentEntries);
      const sigma = weightedStddev(recentEntries);
      const baselineWeek = baselineAnchorDay ? dailyMap.dayWeeks[baselineAnchorDay] || "" : "";
      const baselineWeekEntries = baselineDates
        .filter((day) => dailyMap.dayWeeks[day] === baselineWeek)
        .map((day) => ({ value: valuesByDay[day], weight: weightsByDay[day] }));

      return {
        key: defectRow.key,
        label: defectRow.label,
        quarterValues: paddedQuarterLabels.map((quarterLabel) => {
          if (!quarterLabel) {
            return null;
          }
          return weightedMean(
            baselineDates
              .filter((day) => dailyMap.dayQuarters[day] === quarterLabel)
              .map((day) => ({ value: valuesByDay[day], weight: weightsByDay[day] })),
          );
        }),
        baselineFw: weightedMean(baselineWeekEntries),
        avg7,
        lcl1: avg7 == null ? null : avg7 - sigma,
        ucl1: avg7 == null ? null : avg7 + sigma,
        ltl2: avg7 == null ? null : avg7 - 2 * sigma,
        utl2: avg7 == null ? null : avg7 + 2 * sigma,
        days: recentDates.map((day) => ({ day, value: valuesByDay[day] })),
      };
    }),
  };
}

export function buildMatrixSections(rows: OpYieldRow[], selectedProductGroups: string[], selectedProducts: string[]) {
  if (!rows.length) {
    return [];
  }

  const sections: OpYieldMatrixSection[] = [];
  const productGroupLabel = selectedProductGroups.length ? selectedProductGroups.join(", ") : "All";
  sections.push(buildMatrixSection(rows, productGroupLabel, "All", "All now respects the current selected products only."));

  const orderedProducts = selectedProducts.filter(Boolean);
  const explicitProducts = orderedProducts.length > 6 ? orderedProducts.slice(0, 5) : orderedProducts.slice(0, 6);
  const remainingProducts = orderedProducts.slice(explicitProducts.length);

  for (const product of explicitProducts) {
    const productRows = rows.filter((row) => (row.product || "UNKNOWN") === product);
    if (productRows.length) {
      sections.push(buildMatrixSection(productRows, productGroupLabel, product));
    }
  }

  if (remainingProducts.length) {
    const remainingSet = new Set(remainingProducts);
    const otherRows = rows.filter((row) => remainingSet.has(row.product || "UNKNOWN"));
    if (otherRows.length) {
      sections.push(
        buildMatrixSection(
          otherRows,
          productGroupLabel,
          "Other Selected",
          `Includes ${remainingProducts.length} additional selected products.`,
        ),
      );
    }
  }

  return sections;
}


