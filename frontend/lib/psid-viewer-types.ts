export type PsidViewerProcessesResponse = {
  processes: string[];
  notes: string[];
};

export type PsidViewerPagination = {
  page_number: number;
  total_pages: number;
  has_previous: boolean;
  has_next: boolean;
  previous_page_number: number | null;
  next_page_number: number | null;
  total_rows: number;
};

export type PsidViewerPsidsResponse = {
  process: string;
  rows: string[][];
  width: number;
  message: string;
  level: "info" | "success" | "warning" | "danger" | string;
  pagination: PsidViewerPagination;
};

export type PsidViewerFlowRow = Record<string, unknown>;

export type PsidViewerFlowResponse = {
  psid: string;
  rows: PsidViewerFlowRow[];
  columns: string[];
  title: string;
  message: string;
  level: "info" | "success" | "warning" | "danger" | string;
};
