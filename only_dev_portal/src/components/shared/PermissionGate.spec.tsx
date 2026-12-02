import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { PermissionGate } from '@/components/shared/PermissionGate';
import authReducer from '@/features/auth/authSlice';
import { PERMISSIONS } from '@/lib/permissions';

function renderWithUser(role: string, customPermissions: string[] = [], ui: React.ReactNode) {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        isAuthenticated: true,
        accessToken: 'token',
        refreshToken: 'refresh',
        user: {
          email: 'test@onlydev.com',
          full_name: 'Test User',
          role,
          custom_permissions: customPermissions,
        },
      },
    },
  });

  return render(<Provider store={store}>{ui}</Provider>);
}

describe('PermissionGate', () => {
  it('renders children when user role has required permission', () => {
    renderWithUser(
      'INSTRUCTOR',
      [],
      <PermissionGate permission={PERMISSIONS.COURSES_CREATE}>
        <button type="button">Create Course</button>
      </PermissionGate>,
    );

    expect(screen.getByRole('button', { name: 'Create Course' })).toBeInTheDocument();
  });

  it('renders fallback when user lacks required permission', () => {
    renderWithUser(
      'INSTRUCTOR',
      [],
      <PermissionGate
        permission={PERMISSIONS.USERS_BAN}
        fallback={<span>Restricted</span>}
      >
        <button type="button">Ban User</button>
      </PermissionGate>,
    );

    expect(screen.queryByRole('button', { name: 'Ban User' })).not.toBeInTheDocument();
    expect(screen.getByText('Restricted')).toBeInTheDocument();
  });

  it('grants access via custom_permissions override', () => {
    renderWithUser(
      'INSTRUCTOR',
      [PERMISSIONS.COURSES_PUBLISH],
      <PermissionGate permission={PERMISSIONS.COURSES_PUBLISH}>
        <button type="button">Publish</button>
      </PermissionGate>,
    );

    expect(screen.getByRole('button', { name: 'Publish' })).toBeInTheDocument();
  });
});
