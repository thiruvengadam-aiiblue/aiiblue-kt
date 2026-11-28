'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { Logo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { getApiErrorMessage } from '@/lib/api/api-error';

import { getSafeRedirectTarget } from '../../utils/redirect';
import { useAuth } from '../../hooks/use-auth';
import { loginSchema } from '../../schemas/auth.schema';
import type { LoginCredentials } from '../../types/auth.types';
import { AuthLoading } from './auth-loading';

export function LoginForm() {
  const router = useRouter();
  const { status, login } = useAuth();
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginCredentials>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace(getSafeRedirectTarget(window.location.search));
    }
  }, [status, router]);

  const redirectToAuthenticatedRoute = () => {
    router.replace(getSafeRedirectTarget(window.location.search));
  };

  if (status === 'loading') {
    return <AuthLoading label="Checking your session" />;
  }

  if (status === 'authenticated') {
    return <AuthLoading label="Redirecting to AiiKT" />;
  }

  const onSubmit = async (credentials: LoginCredentials) => {
    setApiError(null);

    try {
      await login(credentials);
      redirectToAuthenticatedRoute();
    } catch (error) {
      setApiError(getApiErrorMessage(error));
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-lg border border-border bg-surface-elevated shadow-sm lg:grid-cols-[1.05fr_1fr]">
        <section
          aria-label="About AiiKT"
          className="hidden flex-col justify-between border-r border-border bg-surface p-10 lg:flex"
        >
          <Logo />

          <div className="max-w-sm space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
              Internal workspace
            </span>
            <p className="text-3xl font-semibold tracking-tight text-foreground">
              Your team&apos;s project knowledge, in one place.
            </p>
            <p className="text-sm leading-6 text-muted-foreground">
              Access projects, documents, and conversations with role-based
              permissions designed for your team.
            </p>
          </div>

          <p className="text-xs text-muted-foreground">
            Authorized company employees only.
          </p>
        </section>

        <section className="px-6 py-10 sm:px-10 lg:px-12">
          <div className="mx-auto flex w-full max-w-sm flex-col">
            <div className="mb-8 space-y-2">
              <div className="lg:hidden">
                <Logo />
              </div>
              <h1 id="login-title" className="text-2xl font-semibold tracking-tight text-foreground">
                Sign in to AiiKT
              </h1>
              <p className="text-sm text-muted-foreground">
                Enter your company credentials to continue.
              </p>
            </div>

            <form
              noValidate
              aria-labelledby="login-title"
              onSubmit={handleSubmit(onSubmit)}
              className="flex flex-col gap-5"
            >
              {apiError ? (
                <div
                  role="alert"
                  className="rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
                >
                  {apiError}
                </div>
              ) : null}

              <Input
                {...register('email')}
                label="Email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                leftIcon={Mail}
                error={errors.email?.message}
                disabled={isSubmitting}
                required
              />

              <PasswordInput
                {...register('password')}
                label="Password"
                autoComplete="current-password"
                placeholder="Enter your password"
                leftIcon={Lock}
                error={errors.password?.message}
                disabled={isSubmitting}
                required
              />

              <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
                {isSubmitting ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>

            <p className="mt-8 text-center text-xs leading-5 text-muted-foreground">
              Need access? Contact your workspace administrator.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
