import { describe, expect, it } from 'vitest';
import {
  hasPermission,
  hasPortalAccess,
  PERMISSIONS,
  resolveEffectivePermissions,
} from '@/lib/permissions';

describe('permissions helpers', () => {
  it('blocks STUDENT role from portal access and allows instructor/admin roles', () => {
    expect(hasPortalAccess('STUDENT')).toBe(false);
    expect(hasPortalAccess(null)).toBe(false);
    expect(hasPortalAccess('INSTRUCTOR')).toBe(true);
    expect(hasPortalAccess('ADMIN')).toBe(true);
    expect(hasPortalAccess('SUPER_ADMIN')).toBe(true);
  });

  it('grants all permissions to SUPER_ADMIN or wildcard *', () => {
    expect(hasPermission([], PERMISSIONS.ROLES_MANAGE, 'SUPER_ADMIN')).toBe(true);
    expect(hasPermission(['*'], PERMISSIONS.USERS_BAN, 'CUSTOM')).toBe(true);
  });

  it('checks single and array permissions accurately', () => {
    const perms = [PERMISSIONS.COURSES_CREATE, PERMISSIONS.COURSES_UPDATE_OWN];
    expect(hasPermission(perms, PERMISSIONS.COURSES_CREATE, 'INSTRUCTOR')).toBe(true);
    expect(
      hasPermission(perms, [PERMISSIONS.USERS_READ, PERMISSIONS.COURSES_CREATE], 'INSTRUCTOR'),
    ).toBe(true);
    expect(hasPermission(perms, PERMISSIONS.USERS_BAN, 'INSTRUCTOR')).toBe(false);
  });

  it('merges role permissions with custom_permissions', () => {
    const resolved = resolveEffectivePermissions('INSTRUCTOR', [PERMISSIONS.COURSES_PUBLISH]);
    expect(resolved).toContain(PERMISSIONS.COURSES_CREATE);
    expect(resolved).toContain(PERMISSIONS.COURSES_PUBLISH);
  });
});
