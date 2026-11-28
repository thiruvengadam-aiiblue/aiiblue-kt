import {
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { AUTH_ROLES } from './auth.constants';
import { hasPermission, PERMISSIONS, type Permission } from '../utils/permissions';
import type { UserRole } from '../types/auth.types';

export type AuthNavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  section: 'Workspace' | 'Administration';
  roles?: readonly UserRole[];
  permission?: Permission;
};

export type AuthNavigationGroup = {
  label: string;
  items: AuthNavigationItem[];
};

const NAVIGATION: readonly AuthNavigationItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    section: 'Workspace',
    roles: [AUTH_ROLES.ADMIN, AUTH_ROLES.EMPLOYEE],
  },
  {
    label: 'Projects',
    href: '/projects',
    icon: FolderKanban,
    section: 'Workspace',
    roles: [AUTH_ROLES.ADMIN, AUTH_ROLES.EMPLOYEE],
  },
  {
    label: 'Chat',
    href: '/chat',
    icon: MessageSquare,
    section: 'Workspace',
    roles: [AUTH_ROLES.ADMIN, AUTH_ROLES.EMPLOYEE],
  },
  {
    label: 'Settings',
    href: '/settings',
    icon: Settings,
    section: 'Workspace',
    roles: [AUTH_ROLES.ADMIN, AUTH_ROLES.EMPLOYEE],
  },
  {
    label: 'Users',
    href: '/users',
    icon: Users,
    section: 'Administration',
    permission: PERMISSIONS.MANAGE_USERS,
  },
];

export function getNavigationForRole(role: UserRole): AuthNavigationGroup[] {
  const visibleItems = NAVIGATION.filter((item) => {
    if (item.roles) return item.roles.includes(role);
    return item.permission ? hasPermission({ role }, item.permission) : false;
  });

  return ['Workspace', 'Administration']
    .map((section) => ({
      label: section,
      items: visibleItems.filter((item) => item.section === section),
    }))
    .filter((group) => group.items.length > 0);
}
