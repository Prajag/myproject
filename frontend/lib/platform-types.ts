export type ActivityPoint = {
  label: string;
  count: number;
};

export type PlatformStat = {
  key: string;
  label: string;
  value: number;
  helper: string;
};

export type PlatformUser = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  profile_role: string;
  is_active: boolean;
  is_staff: boolean;
  last_login: string | null;
  date_joined: string;
  groups: string[];
};

export type PlatformOverviewResponse = {
  summary: {
    stats: PlatformStat[];
    admin_users: number;
  };
  activity: {
    joined: ActivityPoint[];
    logins: ActivityPoint[];
  };
  recent_users: PlatformUser[];
};

export type PlatformAnalyticsBreakdown = {
  name: string;
  value: number;
};

export type PlatformAnalyticsResponse = {
  role_breakdown: PlatformAnalyticsBreakdown[];
  group_breakdown: PlatformAnalyticsBreakdown[];
  joined_trend: ActivityPoint[];
  login_trend: ActivityPoint[];
};

export type PlatformUsersResponse = {
  count: number;
  results: PlatformUser[];
};

export type PlatformProfileResponse = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: string;
  phone: string;
  phone_ext: string;
  manager_gid: string;
  address: string;
  bio: string;
  groups: string[];
  must_change_password: boolean;
};

export type PlatformSettingsResponse = {
  project: {
    backend: string;
    frontend: string;
    database: string;
    auth: string;
  };
  security: {
    cors_enabled: boolean;
    jwt_access_minutes: number;
    jwt_refresh_days: number;
  };
  ui: {
    dark_mode_ready: boolean;
    theme_provider: string;
    chart_library: string;
  };
  user: {
    username: string;
    groups: string[];
  };
};

