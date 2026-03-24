export type LookupOption = {
  text: string;
  value: string;
};

export type LotImagesBreakdown = {
  label: string;
  count: number;
};

export type LotImageRecord = {
  row_id?: string;
  category: string;
  captured_at: string;
  display_image: string;
  raw_image: string;
  resize_image: string;
  defect_status: string;
  hd_num: string;
  defect_code: string;
  bc_num: string;
  attrs: Record<string, string>;
};

export type LotImagesSummary = {
  total_records: number;
  previewable_count: number;
  resize_image_count: number;
  raw_image_count: number;
  latest_captured_at: string | null;
  distinct_hd_num_count: number;
  distinct_bc_num_count: number;
  distinct_defect_code_count: number;
  available_attr_keys: string[];
  categories: LotImagesBreakdown[];
  statuses: LotImagesBreakdown[];
};

export type LotImagesCategoriesResponse = {
  lot_id: string;
  process: string;
  categories: string[];
};

export type LotImagesFilterValuesResponse = {
  lot_id: string;
  process: string;
  attr_name: string;
  category: string;
  values: string[];
};

export type LotImagesQueryResponse = {
  lot_id: string;
  process: string;
  category: string;
  filter_attr: string;
  filter_values: string[];
  summary: LotImagesSummary;
  available_attr_keys: string[];
  previewable_rows: number;
  notes: string[];
  rows: LotImageRecord[];
};
