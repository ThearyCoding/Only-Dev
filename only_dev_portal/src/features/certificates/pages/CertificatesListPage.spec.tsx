import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import authReducer from '@/features/auth/authSlice';
import { CertificatesListPage } from './CertificatesListPage';

vi.mock('@/features/certificates/api/certificatesApi', () => ({
  useGetManageCertificatesQuery: () => ({
    isLoading: false,
    data: {
      total: 1,
      page: 1,
      total_pages: 1,
      certificates: [
        {
          _id: 'cert-1',
          certificate_code: 'OD-2026-A2B66E41',
          status: 'active',
          issued_by: 'admin',
          issued_at: '2026-12-02T00:00:00.000Z',
          user_id: { _id: 'u1', full_name: 'Theary Chorn', email: 'student@onlydev.com' },
          course_id: { _id: 'c1', title: 'Master Flutter' },
        },
      ],
    },
  }),
  useRevokeCertificateMutation: () => [vi.fn(), { isLoading: false }],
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

describe('CertificatesListPage', () => {
  it('renders certificates table with code, recipient, and status', () => {
    renderWithStore(<CertificatesListPage />);

    expect(screen.getByText('OD-2026-A2B66E41')).toBeInTheDocument();
    expect(screen.getByText('Theary Chorn')).toBeInTheDocument();
    expect(screen.getByText('Master Flutter')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
  });
});
