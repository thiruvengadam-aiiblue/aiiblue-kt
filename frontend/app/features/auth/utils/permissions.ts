import { AUTH_ROLES } from '../constants/auth.constants';
import type { UserRole } from '../types/auth.types';

/**
 * UI-only permissions mirroring the backend role matrix. Authorization is
 * enforced by the API; these checks only control what is rendered and routed.
 */
export const PERMISSIONS = {
  MANAGE_PROJECTS: 'projects:manage',
  MANAGE_DOCUMENTS: 'documents:manage',
  MANAGE_USERS: 'users:manage',
  ACCESS_GENERAL_CHAT: 'chat:general:read',
  ACCESS_ALL_CHATS: 'chat:read:all',
  ACCESS_ALL_PROJECTS: 'projects:read:all',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  [AUTH_ROLES.ADMIN]: Object.values(PERMISSIONS),
  [AUTH_ROLES.EMPLOYEE]: [PERMISSIONS.ACCESS_GENERAL_CHAT],
};

export function hasPermission(
  user: { role: UserRole } | null,
  permission: Permission,
): boolean {
  if (!user) return false;
  return (ROLE_PERMISSIONS[user.role] ?? []).includes(permission);
}

const RESTRICTED_ROUTES: ReadonlyArray<{
  prefix: string;
  permission: Permission;
}> = [
  { prefix: '/documents', permission: PERMISSIONS.MANAGE_DOCUMENTS },
  { prefix: '/users', permission: PERMISSIONS.MANAGE_USERS },
];

function matchesRoute(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function canAccessRoute(pathname: string, role: UserRole): boolean {
  return RESTRICTED_ROUTES.every(
    ({ prefix, permission }) =>
      !matchesRoute(pathname, prefix) || hasPermission({ role }, permission),
  );
}
