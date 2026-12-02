import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DiscussionsListPage } from './DiscussionsListPage';

vi.mock('@/features/discussions/api/discussionsApi', () => ({
  useGetManageDiscussionsQuery: () => ({
    isLoading: false,
    data: {
      total: 2,
      page: 1,
      total_pages: 1,
      discussions: [
        {
          _id: 'd1',
          title: 'How does Riverpod autoDispose work?',
          body: 'When is state disposed?',
          is_resolved: false,
          is_pinned: false,
          replies: [],
          created_at: '2026-12-02T00:00:00.000Z',
          course_id: { _id: 'c1', title: 'Flutter Course' },
          user_id: { _id: 'u1', full_name: 'Student One', email: 's1@onlydev.com' },
        },
        {
          _id: 'd2',
          title: 'Setup MongoDB locally',
          body: 'Which command starts local DB?',
          is_resolved: true,
          is_pinned: false,
          replies: [{ _id: 'r1', body: 'npm run db:local', is_instructor_reply: true, created_at: '2026-12-02T00:00:00.000Z' }],
          created_at: '2026-12-02T00:00:00.000Z',
          course_id: { _id: 'c2', title: 'NestJS Course' },
          user_id: { _id: 'u2', full_name: 'Student Two', email: 's2@onlydev.com' },
        },
      ],
    },
  }),
  useReplyDiscussionMutation: () => [vi.fn(), { isLoading: false }],
  useToggleDiscussionResolvedMutation: () => [vi.fn()],
  useDeleteDiscussionMutation: () => [vi.fn(), { isLoading: false }],
}));

describe('DiscussionsListPage', () => {
  it('renders student questions and status badges', () => {
    render(<DiscussionsListPage />);

    expect(screen.getByText('Student Q&A Discussions')).toBeInTheDocument();
    expect(screen.getByText('How does Riverpod autoDispose work?')).toBeInTheDocument();
    expect(screen.getByText('Setup MongoDB locally')).toBeInTheDocument();
    expect(screen.getByText('Open')).toBeInTheDocument();
    expect(screen.getByText('Resolved')).toBeInTheDocument();
  });
});
