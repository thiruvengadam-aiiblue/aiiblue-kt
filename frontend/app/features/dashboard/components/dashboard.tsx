'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Mail,
  ShieldCheck,
} from 'lucide-react';

import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  getNavigationForRole,
  useAuth,
  type AuthNavigationItem,
  type UserRole,
} from '@/features/auth';

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrator',
  EMPLOYEE: 'Employee',
};

const DESTINATION_DESCRIPTIONS: Record<string, string> = {
  '/projects': 'Organize project work and knowledge in one place.',
  '/chat': 'Ask questions and continue workspace conversations.',
  '/settings': 'Update your preferences and application settings.',
  '/users': 'Manage teammates, roles, and access.',
};

function formatMemberSince(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Not available';

  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function destinationDescription(item: AuthNavigationItem): string {
  return (
    DESTINATION_DESCRIPTIONS[item.href] ?? `Open the ${item.label.toLowerCase()} area.`
  );
}

function DashboardSkeleton() {
  return (
    <PageContainer width="wide" aria-busy="true">
      <div
        className="space-y-3"
        role="status"
        aria-live="polite"
        aria-label="Loading dashboard"
      >
        <Skeleton width={160} height={12} />
        <Skeleton width={320} height={36} />
        <Skeleton width="min(100%, 32rem)" height={16} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="space-y-4 p-6">
          <Skeleton width={160} height={20} />
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex gap-4 border-t border-border pt-4">
              <Skeleton shape="circle" width={40} />
              <div className="flex-1 space-y-2">
                <Skeleton width="45%" height={16} />
                <Skeleton width="75%" height={14} />
              </div>
            </div>
          ))}
        </Card>

        <Card className="space-y-5 p-6">
          <div className="flex items-center gap-3">
            <Skeleton shape="circle" width={48} />
            <div className="flex-1 space-y-2">
              <Skeleton width="70%" height={16} />
              <Skeleton width="90%" height={12} />
            </div>
          </div>
          <Skeleton height={44} />
          <Skeleton height={36} />
        </Card>
      </div>
    </PageContainer>
  );
}

export function Dashboard() {
  const { user, status } = useAuth();

  if (status === 'loading' || !user) return <DashboardSkeleton />;

  const groups = getNavigationForRole(user.role);
  const destinations = groups
    .flatMap((group) => group.items)
    .filter((item) => item.href !== '/dashboard');
  const firstName = user.fullName.trim().split(/\s+/)[0] ?? user.fullName;
  const roleLabel = ROLE_LABELS[user.role];

  return (
    <PageContainer width="wide">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="A clear view of your account and the areas available in your workspace."
        breadcrumbs={[{ label: 'Workspace' }, { label: 'Dashboard' }]}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
        <Card aria-labelledby="dashboard-workspace-heading" className="overflow-hidden">
          <div className="border-b border-border px-5 py-5 sm:px-6">
            <h2
              id="dashboard-workspace-heading"
              className="text-base font-semibold text-foreground"
            >
              Your workspace
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Jump into the areas available to your role.
            </p>
          </div>

          <ul className="divide-y divide-border">
            {destinations.map((item) => {
              const Icon = item.icon;

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group flex items-start gap-4 px-5 py-4 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:px-6"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary-hover">
                      <Icon className="size-[18px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-sm font-medium text-foreground">
                          {item.label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {item.section}
                        </span>
                      </span>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        {destinationDescription(item)}
                      </span>
                    </span>
                    <ArrowUpRight
                      className="mt-1 size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card aria-labelledby="dashboard-account-heading" className="p-5 sm:p-6">
          <h2
            id="dashboard-account-heading"
            className="text-base font-semibold text-foreground"
          >
            Account
          </h2>

          <div className="mt-5 flex items-center gap-3">
            <Avatar name={user.fullName} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {user.fullName}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{user.email}</span>
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Badge variant="primary">{roleLabel}</Badge>
            <Badge>
              <span
                className="size-1.5 rounded-full bg-success"
                aria-hidden="true"
              />
              {user.isActive ? 'Active' : 'Inactive'}
            </Badge>
          </div>

          <dl className="mt-5 space-y-3 border-t border-border pt-5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-2 text-muted-foreground">
                <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                Access level
              </dt>
              <dd className="text-right font-medium text-foreground">
                {roleLabel}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-2 text-muted-foreground">
                <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
                Member since
              </dt>
              <dd className="text-right font-medium text-foreground">
                {formatMemberSince(user.createdAt)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-2 text-muted-foreground">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                Status
              </dt>
              <dd className="text-right font-medium text-foreground">
                {user.isActive ? 'Active' : 'Inactive'}
              </dd>
            </div>
          </dl>

          <ButtonLink
            href="/settings"
            variant="outline"
            size="sm"
            className="mt-6 w-full"
            rightIcon={ArrowUpRight}
          >
            Manage settings
          </ButtonLink>
        </Card>
      </div>
    </PageContainer>
  );
}
