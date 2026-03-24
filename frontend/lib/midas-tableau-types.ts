export type MidasTableauChoice = {
  value: string;
  label: string;
};

export type MidasTableauFieldMeta = {
  label: string;
  placeholder: string;
  rows: number;
  required: boolean;
};

export type MidasTableauOptionsResponse = {
  query_modes: MidasTableauChoice[];
  default_query_mode: string;
  fields: {
    assy_nums: MidasTableauFieldMeta;
  };
  notes: string[];
};

export type MidasTableauSummary = {
  row_count: number;
  column_count: number;
  missing_count: number;
  distinct_assy_count: number;
  distinct_station_count: number;
  distinct_product_count: number;
  distinct_build_count: number;
  first_assy: string;
};

export type MidasTableauQueryResponse = {
  rows: Array<Record<string, unknown>>;
  headers: string[];
  row_count: number;
  summary: MidasTableauSummary;
  uses_shared_pool: boolean;
  submitted: {
    assy_nums: string[];
  };
  notes: string[];
};
