import { beforeEach, describe, expect, it } from 'vitest';
import authReducer, { logout, setCredentials, setUser } from '@/features/auth/authSlice';

describe('authSlice', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores credentials and user on setCredentials', () => {
    const state = authReducer(
      undefined,
      setCredentials({
        accessToken: 'acc-123',
        refreshToken: 'ref-456',
        user: {
          email: 'admin@onlydev.com',
          full_name: 'Admin User',
          role: 'ADMIN',
        },
      }),
    );

    expect(state.isAuthenticated).toBe(true);
    expect(state.accessToken).toBe('acc-123');
    expect(state.refreshToken).toBe('ref-456');
    expect(state.user?.email).toBe('admin@onlydev.com');
    expect(localStorage.getItem('onlydev_portal_access_token')).toBe('acc-123');
  });

  it('updates user profile via setUser', () => {
    const initial = authReducer(
      undefined,
      setCredentials({
        accessToken: 'acc-123',
        user: { email: 'a@b.com', full_name: 'Old Name', role: 'INSTRUCTOR' },
      }),
    );

    const updated = authReducer(
      initial,
      setUser({ email: 'a@b.com', full_name: 'New Name', role: 'INSTRUCTOR' }),
    );

    expect(updated.user?.full_name).toBe('New Name');
  });

  it('clears state and localStorage on logout', () => {
    const loggedIn = authReducer(
      undefined,
      setCredentials({
        accessToken: 'acc-123',
        refreshToken: 'ref-456',
        user: { email: 'a@b.com', full_name: 'Test', role: 'ADMIN' },
      }),
    );

    const loggedOut = authReducer(loggedIn, logout());
    expect(loggedOut.isAuthenticated).toBe(false);
    expect(loggedOut.accessToken).toBeNull();
    expect(loggedOut.user).toBeNull();
    expect(localStorage.getItem('onlydev_portal_access_token')).toBeNull();
  });
});
