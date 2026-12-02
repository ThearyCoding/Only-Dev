export interface DiscussionReplyRecord {
  _id: string;
  user_id?: {
    _id: string;
    full_name: string;
    role?: string;
  } | null;
  body: string;
  is_instructor_reply: boolean;
  created_at: string;
}

export interface DiscussionRecord {
  _id: string;
  course_id?: {
    _id: string;
    title: string;
  } | null;
  user_id?: {
    _id: string;
    full_name: string;
    email?: string;
    avatar_url?: string;
  } | null;
  title: string;
  body: string;
  is_resolved: boolean;
  is_pinned: boolean;
  replies: DiscussionReplyRecord[];
  created_at: string;
}

export interface DiscussionsListResponse {
  discussions: DiscussionRecord[];
  total: number;
  page: number;
  total_pages: number;
}
