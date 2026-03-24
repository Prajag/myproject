export type AqfMonitorGroupView = "daily" | "weekly";
export type AqfMonitorDateGroup = "daily" | "weekly" | "monthly" | "quarterly";
export type AqfMonitorDateField = "date_out" | "date_sh";
export type AqfBurnTotalInBasis = "aqbp" | "eavs_backpad" | "sfavi";

export type AqfMonitorRequestState = {
  lookbackDays: number;
  startDate: string;
  endDate: string;
  groupView: AqfMonitorGroupView;
  missingDateGroup: AqfMonitorDateGroup;
  burnDateGroup: AqfMonitorDateGroup;
  missingDateField: AqfMonitorDateField;
  burnDateField: AqfMonitorDateField;
  burnTotalInBasis: AqfBurnTotalInBasis;
  missingTrigger: number;
  burnTrigger: number;
};

export type AqfMonitorSummary = {
  missing_count: number;
  burn_count: number;
  last_loaded_at: string | null;
};

export type AqfMonitorSeriesRow = {
  bucket: string;
  station_id: string;
  product: string;
  qty: number;
  pct: number;
};

export type AqfMonitorLatestMissingRow = {
  bucket: string;
  lot_id: string;
  product: string;
  station_id: string;
  date_out: string | null;
  missing_qty: number;
  loaded_at: string | null;
};

export type AqfMonitorLatestBurnRow = {
  bucket: string;
  lot_id: string;
  product: string;
  mach_id: string | null;
  date_time: string | null;
  station_id: string;
  burnse: number;
  loaded_at: string | null;
};

export type AqfMonitorEtlRun = {
  id: number;
  run_started_at: string | null;
  run_finished_at: string | null;
  status: string;
  missing_upserted: number;
  burn_upserted: number;
  dsp_op_yield_upserted: number;
  missing_null_ratio_pct: number | null;
  burn_null_ratio_pct: number | null;
};

export type AqfMonitorDashboardResponse = {
  meta: {
    legacy_path: string;
    op_yield_path: string;
    export_urls: {
      missing: string;
      burn: string;
      monitor: string;
      point: string;
    };
    manual_etl: {
      status_url: string;
      run_url: string;
      can_run: boolean;
    };
  };
  controls: {
    group_view: AqfMonitorGroupView;
    burn_date_group: AqfMonitorDateGroup;
    missing_date_group: AqfMonitorDateGroup;
    missing_date_field: AqfMonitorDateField;
    burn_date_field: AqfMonitorDateField;
    burn_total_in_basis: AqfBurnTotalInBasis;
    burn_total_in_label: string;
    lookback_days: number;
    start_date: string;
    end_date: string;
    missing_trigger: number;
    burn_trigger: number;
  };
  summary: AqfMonitorSummary;
  products: string[];
  stations: string[];
  missing_series: AqfMonitorSeriesRow[];
  burn_series: AqfMonitorSeriesRow[];
  latest_burn: AqfMonitorLatestBurnRow[];
  latest_missing: AqfMonitorLatestMissingRow[];
  etl_runs: AqfMonitorEtlRun[];
};

export type AqfMonitorManualEtlStatus = {
  running: boolean;
  stale_cleared?: boolean;
  pid?: number;
  ok?: boolean;
  message?: string;
};
