export const PERMISSIONS = {
  COURSES_READ_PUBLISHED: 'courses:read_published',
  COURSES_CREATE: 'courses:create',
  COURSES_UPDATE_OWN: 'courses:update_own',
  COURSES_UPDATE_ANY: 'courses:update_any',
  COURSES_PUBLISH: 'courses:publish',
  COURSES_DELETE_ANY: 'courses:delete_any',
  STORAGE_UPLOAD_VIDEO: 'storage:upload_video',
  STORAGE_UPLOAD_ATTACHMENT: 'storage:upload_attachment',
  ENROLLMENTS_CREATE: 'enrollments:create',
  ENROLLMENTS_MANAGE_ANY: 'enrollments:manage_any',
  QUIZZES_ATTEMPT: 'quizzes:attempt',
  QUIZZES_MANAGE_OWN: 'quizzes:manage_own',
  QUIZZES_GRADE: 'quizzes:grade',
  USERS_READ: 'users:read',
  USERS_MANAGE_ROLES: 'users:manage_roles',
  USERS_BAN: 'users:ban',
  ROLES_READ: 'roles:read',
  ROLES_MANAGE: 'roles:manage',
  ANALYTICS_VIEW: 'analytics:view',
} as const;

export const PORTAL_ALLOWED_ROLES = ['SUPER_ADMIN', 'ADMIN', 'INSTRUCTOR', 'ASSISTANT'] as const;

export function hasPortalAccess(role?: string | null): boolean {
  if (!role) return false;
  return role !== 'STUDENT';
}

export function hasPermission(
  userPermissions: string[] | undefined,
  required?: string | string[],
  role?: string | null,
): boolean {
  if (role === 'SUPER_ADMIN') return true;
  if (!required || (Array.isArray(required) && required.length === 0)) return true;
  if (!userPermissions || userPermissions.length === 0) return false;
  if (userPermissions.includes('*')) return true;

  const list = Array.isArray(required) ? required : [required];
  return list.some((perm) => userPermissions.includes(perm));
}

/**
 * Derive fallback permissions from system role when /auth/me does not expand role permissions.
 */
export function resolveEffectivePermissions(
  role?: string | null,
  customPermissions?: string[],
): string[] {
  const baseByRole: Record<string, string[]> = {
    SUPER_ADMIN: ['*'],
    ADMIN: [
      PERMISSIONS.COURSES_READ_PUBLISHED,
      PERMISSIONS.COURSES_CREATE,
      PERMISSIONS.COURSES_UPDATE_ANY,
      PERMISSIONS.COURSES_PUBLISH,
      PERMISSIONS.STORAGE_UPLOAD_VIDEO,
      PERMISSIONS.STORAGE_UPLOAD_ATTACHMENT,
      PERMISSIONS.QUIZZES_MANAGE_OWN,
      PERMISSIONS.QUIZZES_GRADE,
      PERMISSIONS.USERS_READ,
      PERMISSIONS.USERS_BAN,
      PERMISSIONS.ROLES_READ,
      PERMISSIONS.ROLES_MANAGE,
      PERMISSIONS.ANALYTICS_VIEW,
    ],
    INSTRUCTOR: [
      PERMISSIONS.COURSES_READ_PUBLISHED,
      PERMISSIONS.COURSES_CREATE,
      PERMISSIONS.COURSES_UPDATE_OWN,
      PERMISSIONS.STORAGE_UPLOAD_VIDEO,
      PERMISSIONS.STORAGE_UPLOAD_ATTACHMENT,
      PERMISSIONS.QUIZZES_MANAGE_OWN,
      PERMISSIONS.QUIZZES_GRADE,
    ],
    ASSISTANT: [PERMISSIONS.COURSES_READ_PUBLISHED, PERMISSIONS.QUIZZES_GRADE],
  };

  const rolePerms = role ? (baseByRole[role] ?? []) : [];
  return Array.from(new Set([...rolePerms, ...(customPermissions ?? [])]));
}
