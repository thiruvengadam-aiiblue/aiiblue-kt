'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { AUTH_DEFAULT_REDIRECT, AUTH_ROUTES } from '../constants/auth.constants';
import { useAuth } from '../hooks/use-auth';
import { AuthLoading } from './ui/auth-loading';

export function RootRedirect() {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace(AUTH_DEFAULT_REDIRECT);
    } else if (status === 'unauthenticated') {
      router.replace(AUTH_ROUTES.LOGIN);
    }
  }, [status, router]);

  return <AuthLoading />;
}
