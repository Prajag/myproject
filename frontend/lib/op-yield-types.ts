export type OpYieldDateGroup = "daily" | "weekly" | "monthly" | "quarterly";
export type OpYieldGroupView = "ALL" | "PRODUCT" | "CATEGORY";

export type OpYieldRow = {
  day_label: string;
  week: string;
  month: string;
  quarter: string;
  product_group: string;
  product: string;
  family: string;
  category: string;
  stepgroup: string;
  stepname: string;
  reasoncode: string;
  def_code: string;
  reason_step: string;
  total_reason_qty: number;
  total_start_qty: number;
  defect_pct: number;
};

export type OpYieldScopeSummary = {
  products: number;
  reasonSteps: number;
  buckets: number;
  totalReasonQty: number;
  totalStartQty: number;
  blendedPct: number;
};

export type OpYieldMeasureTotal = {
  key: string;
  label: string;
  includeInOverall: boolean;
  total: number;
};

export type OpYieldDateRequestState = {
  lookbackDays: number;
  startDate: string;
  endDate: string;
};

export type OpYieldViewState = {
  dateGroup: OpYieldDateGroup;
  groupView: OpYieldGroupView;
  category: string;
  trigger: number;
};

export type OpYieldSelectionState = {
  productGroups: string[];
  products: string[];
  stepnames: string[];
  reasoncodes: string[];
  defCodes: string[];
};

export type OpYieldPairPoint = {
  day: string;
  bucket: string;
  group: string;
  stepgroup: string;
  stepname: string;
  reasoncode: string;
  reasonStep: string;
  start: number;
  total: number;
  pct: number;
  contamPct: number;
};

export type OpYieldStepAggregation = {
  buckets: string[];
  groups: string[];
  pairs: OpYieldPairPoint[];
};

export type OpYieldTrendChartModel = {
  groups: string[];
  data: Array<Record<string, string | number>>;
};

export type OpYieldBreakdownModel = {
  topKeys: string[];
  data: Array<Record<string, string | number>>;
};

export type OpYieldFocusSeries = {
  overall: Record<string, number>;
  eavs: Record<string, number>;
  opica: Record<string, number>;
  other: Record<string, number>;
};

export type OpYieldFocusChartModel = {
  data: Array<Record<string, string | number>>;
};

export type OpYieldKpiSnapshot = {
  latestBucket: string;
  overall: number;
  eavs: number;
  opica: number;
  other: number;
};

export type OpYieldMatrixDayValue = {
  day: string;
  value: number | null;
};

export type OpYieldMatrixRow = {
  key: string;
  label: string;
  quarterValues: Array<number | null>;
  baselineFw: number | null;
  avg7: number | null;
  lcl1: number | null;
  ucl1: number | null;
  ltl2: number | null;
  utl2: number | null;
  days: OpYieldMatrixDayValue[];
};

export type OpYieldMatrixSection = {
  productGroupLabel: string;
  productLabel: string;
  baselineWeekLabel: string;
  quarterHeaders: string[];
  recentDates: string[];
  rows: OpYieldMatrixRow[];
  note?: string;
};

export type OpYieldDiagnostics = {
  latest_overall_pct: number;
  tableau_latest_overall_pct: number;
  generic_latest_overall_pct: number;
  ratio_of_sums_pct: number;
  overall_minus_ratio_pct: number;
  generic_minus_ratio_pct: number;
  top_reason_step: string | null;
  top_tableau_measure: string | null;
  matrix_product_all_respects_selected_products: boolean;
  tableau_default_pairs_only: boolean;
  notes: string[];
};

export type OpYieldAnalytics = {
  filtered_row_count: number;
  scope_summary: OpYieldScopeSummary;
  kpis: OpYieldKpiSnapshot;
  trend: OpYieldTrendChartModel;
  focus: OpYieldFocusSeries;
  breakdown: OpYieldBreakdownModel;
  tableau_measure_totals: OpYieldMeasureTotal[];
  matrix_sections: OpYieldMatrixSection[];
  recent_rows: OpYieldRow[];
  diagnostics: OpYieldDiagnostics;
};

export type OpYieldDashboardResponse = {
  meta: {
    source_relation: string;
    legacy_path: string;
  };
  controls: {
    lookback_days: number;
    date_group: OpYieldDateGroup;
    group_view: OpYieldGroupView;
    category: string;
    trigger: number;
    start_date: string;
    end_date: string;
  };
  summary: {
    row_count: number;
    last_loaded_at: string | null;
    min_day: string | null;
    max_day: string | null;
  };
  options: {
    product_groups: string[];
    products: string[];
    stepnames: string[];
    reasoncodes: string[];
    categories: string[];
    reason_steps: string[];
    def_codes: string[];
  };
  selection: {
    product_groups: string[];
    products: string[];
    stepnames: string[];
    reasoncodes: string[];
    reason_steps: string[];
    def_codes: string[];
  };
  analytics: OpYieldAnalytics;
  rows: OpYieldRow[];
};
