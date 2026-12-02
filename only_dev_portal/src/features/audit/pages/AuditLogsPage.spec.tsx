import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuditLogsPage } from './AuditLogsPage';

vi.mock('@/features/audit/api/auditApi', () => ({
  useGetAuditLogsQuery: () => ({
    isLoading: false,
    data: {
      total: 1,
      page: 1,
      total_pages: 1,
      logs: [
        {
          _id: 'log-1',
          action: 'certificate.issued',
          resource_type: 'certificate',
          summary: 'Admin issued certificate OD-2026-A2B66E41',
          created_at: '2026-12-02T00:00:00.000Z',
          actor_id: {
            _id: 'u1',
            full_name: 'Alex Thorne',
            email: 'admin@onlydev.com',
          },
        },
      ],
    },
  }),
}));

describe('AuditLogsPage', () => {
  it('renders audit log entries with action badge and summary', () => {
    render(<AuditLogsPage />);

    expect(screen.getByText('Audit Logs')).toBeInTheDocument();
    expect(screen.getByText('certificate.issued')).toBeInTheDocument();
    expect(screen.getByText('Alex Thorne')).toBeInTheDocument();
    expect(screen.getByText('Admin issued certificate OD-2026-A2B66E41')).toBeInTheDocument();
  });
});
