export type OpstReportChoice = {
  value: string;
  label: string;
};

export type OpstReportDisplayOption = {
  key: string;
  label: string;
  default: boolean;
  supported: boolean;
  note: string;
};

export type OpstReportOptionsResponse = {
  query_types: OpstReportChoice[];
  default_query_type: string;
  selection_types: OpstReportChoice[];
  default_selection_type: string;
  display_options: OpstReportDisplayOption[];
  supported_filters: string[];
  supported_display_options: string[];
  notes: string[];
};

export type OpstReportSummary = {
  row_count: number;
  column_count: number;
  distinct_lot_count: number;
  distinct_step_count: number;
  distinct_owner_count: number;
  total_curqty: number;
  first_lot: string;
};

export type OpstReportQueryResponse = {
  rows: Array<Record<string, unknown>>;
  headers: string[];
  summary: OpstReportSummary;
  row_count: number;
  compatibility_notes: string[];
  submitted: Record<string, unknown>;
};
