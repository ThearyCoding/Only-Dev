export type NotificationTargetType = 'all' | 'role' | 'user' | 'course';

export interface NotificationLogRecord {
  _id: string;
  title: string;
  body: string;
  target_type: NotificationTargetType;
  target_value?: string;
  tokens_count: number;
  success_count: number;
  sent_by?: {
    _id: string;
    full_name: string;
    email: string;
  } | null;
  created_at?: string;
}

export interface NotificationLogsResponse {
  logs: NotificationLogRecord[];
  total: number;
  page: number;
  total_pages: number;
}

export interface SendNotificationPayload {
  title: string;
  body: string;
  targetType: NotificationTargetType;
  targetValue?: string;
}
