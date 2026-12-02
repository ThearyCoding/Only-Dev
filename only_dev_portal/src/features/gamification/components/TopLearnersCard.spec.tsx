import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TopLearnersCard } from './TopLearnersCard';

vi.mock('@/features/gamification/api/gamificationApi', () => ({
  useGetLeaderboardQuery: () => ({
    isLoading: false,
    data: [
      {
        _id: 'l1',
        total_lessons_completed: 18,
        longest_streak_days: 7,
        current_streak_days: 4,
        user_id: { _id: 'u1', full_name: 'Theary Chorn' },
      },
    ],
  }),
}));

describe('TopLearnersCard', () => {
  it('renders top learners with rank, lesson count, and streak', () => {
    render(<TopLearnersCard />);

    expect(screen.getByText('Top Learners')).toBeInTheDocument();
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('Theary Chorn')).toBeInTheDocument();
    expect(screen.getByText('4d')).toBeInTheDocument();
  });
});
