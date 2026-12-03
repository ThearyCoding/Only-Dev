import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import authReducer from '@/features/auth/authSlice';
import { BundlesListPage } from './BundlesListPage';

vi.mock('@/features/bundles/api/bundlesApi', () => ({
  useGetManageBundlesQuery: () => ({
    isLoading: false,
    data: {
      total: 1,
      page: 1,
      total_pages: 1,
      bundles: [
        {
          _id: 'b1',
          title: 'Full-Stack Mobile Track',
          description: 'Flutter + NestJS',
          price: 79,
          discount_percent: 20,
          is_published: true,
          created_at: '2026-12-03T00:00:00.000Z',
          course_ids: [{ _id: 'c1', title: 'Flutter' }, { _id: 'c2', title: 'NestJS' }],
        },
      ],
    },
  }),
  useToggleBundlePublishMutation: () => [vi.fn()],
  useDeleteBundleMutation: () => [vi.fn(), { isLoading: false }],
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

describe('BundlesListPage', () => {
  it('renders bundles table with course count, price, and status', () => {
    renderWithStore(<BundlesListPage />);

    expect(screen.getByText('Course Bundles & Learning Paths')).toBeInTheDocument();
    expect(screen.getByText('Full-Stack Mobile Track')).toBeInTheDocument();
    expect(screen.getByText('2 courses')).toBeInTheDocument();
    expect(screen.getByText('Published')).toBeInTheDocument();
  });
});
