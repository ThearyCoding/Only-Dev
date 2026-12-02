import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import authReducer from '@/features/auth/authSlice';
import { CouponsListPage } from './CouponsListPage';

vi.mock('@/features/coupons/api/couponsApi', () => ({
  useGetManageCouponsQuery: () => ({
    isLoading: false,
    data: {
      total: 1,
      page: 1,
      total_pages: 1,
      coupons: [
        {
          _id: 'cp-1',
          code: 'LAUNCH25',
          discount_percent: 25,
          used_count: 3,
          max_uses: 50,
          is_active: true,
          created_at: '2026-12-02T00:00:00.000Z',
          course_id: { _id: 'c1', title: 'Master Flutter' },
        },
      ],
    },
  }),
  useToggleCouponMutation: () => [vi.fn()],
  useDeleteCouponMutation: () => [vi.fn(), { isLoading: false }],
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

describe('CouponsListPage', () => {
  it('renders promo codes table with discount and usage', () => {
    renderWithStore(<CouponsListPage />);

    expect(screen.getByText('Promo Codes & Coupons')).toBeInTheDocument();
    expect(screen.getByText('LAUNCH25')).toBeInTheDocument();
    expect(screen.getByText('25% OFF')).toBeInTheDocument();
    expect(screen.getByText('3 / 50')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
  });
});
