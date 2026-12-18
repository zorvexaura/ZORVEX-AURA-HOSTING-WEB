export type Runtime = 'python' | 'nodejs';

export type ProjectStatus =
  | 'running'
  | 'stopped'
  | 'building'
  | 'deploying'
  | 'restarting'
  | 'failed'
  | 'unknown';

export type DeploymentStatus = 'building' | 'deploying' | 'live' | 'failed' | 'unknown';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: 'user' | 'admin';
  banned: boolean;
  storage_used_bytes: number;
  storage_quota_bytes: number;
  max_projects: number;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  runtime: Runtime;
  status: ProjectStatus;
  deployment_url: string;
  provider_service_id: string;
  provider_deployment_id: string;
  storage_used_bytes: number;
  created_at: string;
  updated_at: string;
}

export interface Deployment {
  id: string;
  project_id: string;
  user_id: string;
  status: DeploymentStatus;
  provider_deployment_id: string;
  commit_message: string;
  log_excerpt: string;
  error_message: string;
  created_at: string;
  finished_at: string | null;
}

export interface ProjectFile {
  id: string;
  project_id: string;
  user_id: string;
  path: string;
  size_bytes: number;
  content_type: string;
  storage_key: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectLog {
  id: string;
  project_id: string;
  user_id: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  created_at: string;
}

export interface UploadHistoryEntry {
  id: string;
  project_id: string | null;
  user_id: string;
  file_name: string;
  file_size_bytes: number;
  runtime: '' | Runtime;
  status: 'pending' | 'completed' | 'failed';
  created_at: string;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface AdminLog {
  id: string;
  admin_id: string;
  action: string;
  target_user_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface AnalyticsDay {
  date: string;
  page_views: number;
  unique_visitors: number;
  registrations: number;
}

export interface PlatformSettings {
  id: number;
  registration_enabled: boolean;
  maintenance_mode: boolean;
  announcement: string;
  default_storage_quota_bytes: number;
  default_max_projects: number;
  build_timeout_seconds: number;
  total_visits: number;
}

export interface PlatformStats {
  totalUsers: number;
  totalProjects: number;
  runningProjects: number;
  stoppedProjects: number;
  failedProjects: number;
  totalStorageBytes: number;
  totalVisits: number;
  registrationsToday: number;
  activeUsersToday: number;
}
