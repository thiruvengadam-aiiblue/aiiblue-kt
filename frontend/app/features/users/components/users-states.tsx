import { AlertTriangle, RefreshCw, SearchX, ShieldAlert } from 'lucide-react';

import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { getUsersErrorMessage } from '../utils/user-errors';

function UsersHeading() {
  return (
    <PageHeader
      title="Users"
      description="Manage teammates, roles, and account access across your workspace."
      breadcrumbs={[{ label: 'Administration' }, { label: 'Users' }]}
    />
  );
}

export function UsersSkeleton() {
  return (
    <PageContainer width="wide" aria-busy="true">
      <UsersHeading />

      <Card className="overflow-hidden" aria-label="Loading users">
        <div className="border-b border-border p-5">
          <div className="flex flex-wrap gap-3">
            <Skeleton width={220} height={40} />
            <Skeleton width={140} height={40} />
            <Skeleton width={140} height={40} />
          </div>
        </div>

        <div role="status" aria-live="polite" aria-label="Loading users">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="flex items-center gap-4 border-b border-border px-5 py-4 last:border-b-0"
            >
              <Skeleton shape="circle" width={40} />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton width="35%" height={14} />
                <Skeleton width="50%" height={12} />
              </div>
              <Skeleton width={96} height={24} />
              <Skeleton width={80} height={24} />
              <Skeleton width={110} height={14} />
              <Skeleton width={32} height={32} />
            </div>
          ))}
        </div>
      </Card>
    </PageContainer>
  );
}

type UsersErrorStateProps = {
  error: unknown;
  onRetry: () => void;
};

export function UsersErrorState({ error, onRetry }: UsersErrorStateProps) {
  return (
    <PageContainer width="wide">
      <UsersHeading />

      <Card className="flex flex-col items-center px-6 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
          <AlertTriangle className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-base font-semibold text-foreground">
          We couldn’t load users
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          {getUsersErrorMessage(error)}
        </p>
        <Button
          className="mt-6"
          leftIcon={RefreshCw}
          onClick={onRetry}
        >
          Try again
        </Button>
      </Card>
    </PageContainer>
  );
}

export function UsersEmptyState({ onReset }: { onReset: () => void }) {
  return (
    <Card className="flex flex-col items-center px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <SearchX className="size-5" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-base font-semibold text-foreground">
        No users found
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        Try a different search term or clear the filters to see everyone in the
        workspace.
      </p>
      <Button className="mt-6" variant="outline" onClick={onReset}>
        Clear filters
      </Button>
    </Card>
  );
}

export function UsersAccessDenied() {
  return (
    <PageContainer width="wide">
      <UsersHeading />

      <Card className="flex flex-col items-center px-6 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-warning/10 text-warning">
          <ShieldAlert className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-base font-semibold text-foreground">
          Administrator access required
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          User management is available to administrators only. Contact an
          administrator if you need access.
        </p>
      </Card>
    </PageContainer>
  );
}
