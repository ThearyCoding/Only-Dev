export interface AuditLogRecord {
  _id: string;
  actor_id?: {
    _id: string;
    full_name: string;
    email?: string;
    role?: string;
  } | null;
  action: string;
  resource_type: string;
  resource_id?: string;
  summary: string;
  created_at: string;
}

export interface AuditLogsListResponse {
  logs: AuditLogRecord[];
  total: number;
  page: number;
  total_pages: number;
}
