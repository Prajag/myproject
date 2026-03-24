export type CarrierMappingRejectCodeChoice = {
  value: string;
  label: string;
};

export type CarrierMappingRuntimeSnapshot = {
  soap?: Record<string, unknown>;
  image_db?: Record<string, unknown>;
};

export type CarrierMappingSummaryResponse = {
  module: string;
  migration_phase: string;
  legacy_path: string;
  capabilities: string[];
  next_steps: string[];
  reject_code_choices: CarrierMappingRejectCodeChoice[];
  runtime: CarrierMappingRuntimeSnapshot;
};

export type CarrierMappingOptionsResponse = {
  reject_code_choices: CarrierMappingRejectCodeChoice[];
  process_options: string[];
  category_options: string[];
  defaults: {
    image_process: string;
    image_category: string;
  };
  runtime: CarrierMappingRuntimeSnapshot;
};

export type CarrierMappingCell = {
  slider_key: string;
  qty: number;
  codes: string;
  reject_codes: string[];
  assys: string[];
  bar_ids: string[];
};

export type CarrierMappingRow = {
  bar_index: number;
  bar_label: string;
  primary_bar_id: string;
  bar_ids: string[];
  row_total: number;
  cells: CarrierMappingCell[];
};

export type CarrierMappingQueryResponse = {
  requested: {
    lot_ids: string[];
    assy_nums: string[];
    resolved_assy_nums: string[];
    reject_codes: string[];
    image_process: string;
    image_category: string;
  };
  lot_resolution: Array<{
    lot_id: string;
    assy_num: string;
    error: string | null;
  }>;
  assembly_rows: Array<{
    assy_num: string;
    process_name: string;
    accepted: boolean;
    error: string | null;
  }>;
  warnings: string[];
  process_name: string;
  reject_labels: string[];
  mapping: {
    columns: Array<{ key: string; label: string }>;
    rows: CarrierMappingRow[];
    totals: Record<string, number>;
    summary: {
      grand_total: number;
      worst_bar: string;
      worst_bar_qty: number;
      worst_slider: string;
      worst_slider_qty: number;
      bars: number;
      sliders: number;
    };
  };
  image_defaults: {
    process: string;
    category: string;
  };
};

export type CarrierMappingImageDefectOption = {
  defect_code: string;
  defect_name: string;
  count: number;
  last_datetime: string;
};

export type CarrierMappingImageRecord = {
  id: string;
  datetime?: string;
  lot_id?: string;
  bar_id?: string;
  hd_num?: string;
  category?: string;
  sbr?: string;
  product_name?: string;
  defect_code?: string;
  defect_name?: string;
  file_name?: string;
  url?: string;
  raw_url?: string;
};

export type CarrierMappingImagesResponse = {
  bar_index: number;
  slider_label: string;
  bar_id_candidates: string[];
  reject_codes: string[];
  selected_defect_code: string;
  chosen_candidate: {
    bar_id: string;
    hd_num: string;
    defects: CarrierMappingImageDefectOption[];
    defect_count: number;
  };
  candidates: Array<{
    bar_id: string;
    hd_num: string;
    defects: CarrierMappingImageDefectOption[];
    defect_count: number;
  }>;
  defect_options: CarrierMappingImageDefectOption[];
  images: CarrierMappingImageRecord[];
  image_count: number;
  category: string;
};
