export interface AnnouncementRecord {
  _id: string;
  course_id?: {
    _id: string;
    title: string;
  } | null;
  author_id?: {
    _id: string;
    full_name: string;
    email?: string;
  } | null;
  title: string;
  body: string;
  is_pinned: boolean;
  created_at: string;
}

export interface AnnouncementsListResponse {
  announcements: AnnouncementRecord[];
  total: number;
  page: number;
  total_pages: number;
}

export interface CreateAnnouncementPayload {
  courseId: string;
  title: string;
  body: string;
  isPinned?: boolean;
  notifyStudents?: boolean;
}
