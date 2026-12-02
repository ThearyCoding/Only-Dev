import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import authReducer from '@/features/auth/authSlice';
import { AnnouncementsListPage } from './AnnouncementsListPage';

vi.mock('@/features/announcements/api/announcementsApi', () => ({
  useGetManageAnnouncementsQuery: () => ({
    isLoading: false,
    data: {
      total: 1,
      page: 1,
      total_pages: 1,
      announcements: [
        {
          _id: 'ann-1',
          title: 'Bonus Module Live!',
          body: 'Check out the new Riverpod section.',
          is_pinned: true,
          created_at: '2026-12-02T00:00:00.000Z',
          course_id: { _id: 'c1', title: 'Master Flutter' },
          author_id: { _id: 'u1', full_name: 'Alex Thorne' },
        },
      ],
    },
  }),
  useDeleteAnnouncementMutation: () => [vi.fn(), { isLoading: false }],
}));

function renderWithStore(ui: React.ReactNode) {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        isAuthenticated: true,
        accessToken: 'token',
        refreshToken: 'refresh',
        user: {
          email: 'admin@onlydev.com',
          full_name: 'Admin',
          role: 'SUPER_ADMIN',
          custom_permissions: [],
        },
      },
    },
  });
  return render(
    <Provider store={store}>
      <MemoryRouter>{ui}</MemoryRouter>
    </Provider>,
  );
}

describe('AnnouncementsListPage', () => {
  it('renders announcements table with title, course, and author', () => {
    renderWithStore(<AnnouncementsListPage />);

    expect(screen.getByText('Course Announcements')).toBeInTheDocument();
    expect(screen.getByText('Bonus Module Live!')).toBeInTheDocument();
    expect(screen.getByText('Master Flutter')).toBeInTheDocument();
    expect(screen.getByText('Alex Thorne')).toBeInTheDocument();
  });
});
