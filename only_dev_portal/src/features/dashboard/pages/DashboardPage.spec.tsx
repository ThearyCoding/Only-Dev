import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import authReducer from '@/features/auth/authSlice';
import { DashboardPage } from './DashboardPage';

vi.mock('@/features/dashboard/api/analyticsApi', () => ({
  useGetAnalyticsOverviewQuery: () => ({
    data: {
      total_courses: 12,
      published_courses: 10,
      total_enrollments: 45,
      total_revenue_usd: 1200,
      total_users: 30,
      total_quizzes: 6,
      total_quiz_attempts: 28,
      recent_enrollments: [],
    },
  }),
}));

vi.mock('@/features/gamification/api/gamificationApi', () => ({
  useGetLeaderboardQuery: () => ({
    isLoading: false,
    data: [
      {
        _id: 'l1',
        total_lessons_completed: 14,
        longest_streak_days: 7,
        current_streak_days: 5,
        user_id: { _id: 'u1', full_name: 'Theary Chorn' },
      },
    ],
  }),
}));

describe('DashboardPage', () => {
  it('renders welcome header, analytics cards, and Top Learners card', () => {
    const store = configureStore({
      reducer: { auth: authReducer },
      preloadedState: {
        auth: {
          isAuthenticated: true,
          accessToken: 'token',
          refreshToken: 'refresh',
          user: {
            email: 'admin@onlydev.com',
            full_name: 'Alex Thorne',
            role: 'SUPER_ADMIN',
            custom_permissions: [],
          },
        },
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </Provider>,
    );

    expect(screen.getByText('Welcome, Alex Thorne')).toBeInTheDocument();
    expect(screen.getByText('Top Learners')).toBeInTheDocument();
    expect(screen.getByText('Theary Chorn')).toBeInTheDocument();
  });
});
