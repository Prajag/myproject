export type UserAdminSummary = {
  username: string;
  role: string;
  is_active: boolean;
  must_change_password: boolean;
};

export type AuditLogEntry = {
  id: number;
  actor_username: string;
  actor_role: string;
  action: string;
  target_username: string | null;
  source_ip: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};

export type WorkOrder = {
  id: number;
  order_code: string;
  title: string;
  description: string | null;
  status: "new" | "in_progress" | "blocked" | "done";
  priority: "low" | "normal" | "high" | "urgent";
  created_by: string;
  assignee: string | null;
  created_at: string;
  updated_at: string;
};

export type WorkOrderListResponse = {
  items: WorkOrder[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
};

export type KillerLotListResponse = {
  kind: "hold" | "release";
  process: string | null;
  total: number;
  rows: Array<Record<string, unknown>>;
};
