import { describe, expect, it } from 'vitest';

import { getNavigationForRole } from '../constants/navigation';
import { AUTH_ROLES } from '../constants/auth.constants';
import { canAccessRoute, hasPermission, PERMISSIONS } from './permissions';
import { getSafeRedirectTarget } from './redirect';

describe('auth permissions and navigation', () => {
  it('grants all UI permissions to ADMIN and general chat to EMPLOYEE', () => {
    expect(hasPermission({ role: AUTH_ROLES.ADMIN }, PERMISSIONS.MANAGE_USERS)).toBe(true);
    expect(hasPermission({ role: AUTH_ROLES.EMPLOYEE }, PERMISSIONS.MANAGE_USERS)).toBe(false);
    expect(
      hasPermission({ role: AUTH_ROLES.EMPLOYEE }, PERMISSIONS.ACCESS_GENERAL_CHAT),
    ).toBe(true);
    expect(hasPermission(null, PERMISSIONS.ACCESS_GENERAL_CHAT)).toBe(false);
  });

  it('checks role-restricted routes including nested paths', () => {
    expect(canAccessRoute('/users', AUTH_ROLES.ADMIN)).toBe(true);
    expect(canAccessRoute('/users/create', AUTH_ROLES.EMPLOYEE)).toBe(false);
    expect(canAccessRoute('/documents/recent', AUTH_ROLES.EMPLOYEE)).toBe(false);
    expect(canAccessRoute('/chat/projects', AUTH_ROLES.EMPLOYEE)).toBe(true);
  });

  it('builds the exact role-specific navigation', () => {
    const adminItems = getNavigationForRole(AUTH_ROLES.ADMIN).flatMap((group) =>
      group.items.map((item) => item.label),
    );
    const employeeItems = getNavigationForRole(AUTH_ROLES.EMPLOYEE).flatMap((group) =>
      group.items.map((item) => item.label),
    );

    expect(adminItems).toEqual([
      'Dashboard',
      'Projects',
      'Chat',
      'Settings',
      'Users',
    ]);
    expect(employeeItems).toEqual(['Dashboard', 'Projects', 'Chat', 'Settings']);
  });
});

describe('getSafeRedirectTarget', () => {
  it('accepts same-origin absolute paths', () => {
    expect(getSafeRedirectTarget('?next=%2Fprojects%3Ftab%3Dall')).toBe('/projects?tab=all');
  });

  it('rejects external, protocol-relative and unsafe paths', () => {
    expect(getSafeRedirectTarget('?next=https%3A%2F%2Fexample.com')).toBe('/dashboard');
    expect(getSafeRedirectTarget('?next=%2F%2Fexample.com')).toBe('/dashboard');
    expect(getSafeRedirectTarget('?next=%2F%5Cexample.com')).toBe('/dashboard');
    expect(getSafeRedirectTarget('?next=%2Flogin')).toBe('/dashboard');
    expect(getSafeRedirectTarget('')).toBe('/dashboard');
  });
});
