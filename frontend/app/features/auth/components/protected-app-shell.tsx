'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';

import { AppShell } from '@/components/layout/app-shell';

import { AUTH_REDIRECT_PARAM, AUTH_ROUTES, AUTH_DEFAULT_REDIRECT } from '../constants/auth.constants';
import { getNavigationForRole } from '../constants/navigation';
import { useAuth } from '../hooks/use-auth';
import { canAccessRoute } from '../utils/permissions';
import { AuthLoading } from './ui/auth-loading';

export function ProtectedAppShell({ children }: { children: ReactNode }) {
  const { status, user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const redirected = useRef(false);

  const allowed = user ? canAccessRoute(pathname, user.role) : false;

  useEffect(() => {
    if (redirected.current) return;

    if (status === 'unauthenticated') {
      redirected.current = true;
      const search = window.location.search;
      const destination = `${pathname}${search}`;
      router.replace(
        `${AUTH_ROUTES.LOGIN}?${AUTH_REDIRECT_PARAM}=${encodeURIComponent(destination)}`,
      );
      return;
    }

    if (status === 'authenticated' && user && !allowed) {
      redirected.current = true;
      router.replace(AUTH_DEFAULT_REDIRECT);
    }
  }, [status, user, allowed, pathname, router]);

  if (status !== 'authenticated' || !user || !allowed) {
    return <AuthLoading label={status === 'authenticated' ? 'Checking access' : 'Loading AiiKT'} />;
  }

  const handleSignOut = async () => {
    await logout();
    router.replace(AUTH_ROUTES.LOGIN);
  };

  return (
    <AppShell
      groups={getNavigationForRole(user.role)}
      user={{ fullName: user.fullName, email: user.email }}
      onSignOut={() => {
        void handleSignOut();
      }}
    >
      {children}
    </AppShell>
  );
}
