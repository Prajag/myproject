export type TablesWorkspaceSummary = {
  total_modules: number;
  migrated_modules: number;
  shared_capabilities: number;
  planned_shells: number;
};

export type TablesWorkspaceModule = {
  module: string;
  status: string;
  route: string;
  backend_api: string;
  use_case: string;
  notes: string;
  next_step: string;
};

export type TablesWorkspaceCapability = {
  capability: string;
  adopted_by: string;
  reusable_for: string;
  status: string;
};

export type TablesWorkspaceResponse = {
  summary: TablesWorkspaceSummary;
  modules: TablesWorkspaceModule[];
  capabilities: TablesWorkspaceCapability[];
  notes: string[];
  next_steps: string[];
};
