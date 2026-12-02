export interface LeaderboardEntryRecord {
  _id: string;
  user_id?: {
    _id: string;
    full_name: string;
    avatar_url?: string;
  } | null;
  total_lessons_completed: number;
  longest_streak_days: number;
  current_streak_days: number;
}
