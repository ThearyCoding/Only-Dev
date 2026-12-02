import { Flame, Trophy } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useGetLeaderboardQuery } from '@/features/gamification/api/gamificationApi';

export function TopLearnersCard() {
  const { data: leaders = [], isLoading } = useGetLeaderboardQuery(5);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="text-base">Top Learners</CardTitle>
          <CardDescription>Most lessons completed and active streaks</CardDescription>
        </div>
        <Trophy className="h-5 w-5 text-amber-500" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading leaderboard...</p>
        ) : leaders.length === 0 ? (
          <p className="text-sm text-muted-foreground">No learner activity recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {leaders.map((entry, idx) => {
              const name = entry.user_id?.full_name ?? 'Learner';
              const initials = name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();
              return (
                <div
                  key={entry._id}
                  className="flex items-center justify-between gap-3 rounded-lg border p-2.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-5 text-center text-sm font-bold text-muted-foreground">
                      #{idx + 1}
                    </span>
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={entry.user_id?.avatar_url} alt={name} />
                      <AvatarFallback>{initials}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium leading-none">{name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {entry.total_lessons_completed} lessons • Best {entry.longest_streak_days}d
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="gap-1">
                    <Flame className="h-3.5 w-3.5 text-orange-500" />
                    {entry.current_streak_days}d
                  </Badge>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
