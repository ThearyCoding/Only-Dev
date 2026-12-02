import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VerifyCertificatePage } from './VerifyCertificatePage';

const mockTrigger = vi.fn();
const mockState = {
  data: undefined as any,
  isFetching: false,
  isError: false,
  error: undefined as any,
};

vi.mock('@/features/certificates/api/certificatesApi', () => ({
  useLazyVerifyCertificateQuery: () => [mockTrigger, mockState],
}));

describe('VerifyCertificatePage', () => {
  beforeEach(() => {
    mockTrigger.mockReset();
    mockState.data = undefined;
    mockState.isFetching = false;
    mockState.isError = false;
    mockState.error = undefined;
  });

  it('triggers verification and renders valid certificate details from route param', () => {
    mockState.data = {
      _id: 'cert-1',
      certificate_code: 'OD-2026-A1B2C3D4',
      status: 'active',
      issued_by: 'admin',
      issued_at: '2026-12-02T00:00:00.000Z',
      user_id: { _id: 'u1', full_name: 'Theary Chorn', email: 'student@onlydev.com' },
      course_id: { _id: 'c1', title: 'Master Flutter' },
    };

    render(
      <MemoryRouter initialEntries={['/verify/OD-2026-A1B2C3D4']}>
        <Routes>
          <Route path="/verify/:code" element={<VerifyCertificatePage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(mockTrigger).toHaveBeenCalledWith('OD-2026-A1B2C3D4');
    expect(screen.getByText('Valid')).toBeInTheDocument();
    expect(screen.getByText('Theary Chorn')).toBeInTheDocument();
    expect(screen.getByText('Master Flutter')).toBeInTheDocument();
  });

  it('renders error banner when verification fails', () => {
    mockState.isError = true;
    mockState.error = { data: { message: 'Certificate not found' } };

    render(
      <MemoryRouter initialEntries={['/verify/INVALID-CODE']}>
        <Routes>
          <Route path="/verify/:code" element={<VerifyCertificatePage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Verification Failed')).toBeInTheDocument();
    expect(screen.getByText('Certificate not found')).toBeInTheDocument();
  });
});
