import { AlertTriangle, FolderSearch, RefreshCw, ShieldAlert } from 'lucide-react';

import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { getProjectsErrorMessage } from '../utils/project-errors';

export function ProjectsSkeleton() {
  return (
    <PageContainer width="wide" aria-busy="true">
      <PageHeader
        title="Projects"
        description="Loading your project workspace..."
      />

      <Card className="p-4 sm:p-5" aria-label="Loading projects">
        <div role="status" aria-live="polite" aria-label="Loading projects">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <div
                key={index}
                className="rounded-xl border border-border/70 bg-surface/60 p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <Skeleton width="60%" height={18} />
                  <Skeleton width={72} height={22} shape="rect" />
                </div>
                <Skeleton width="90%" height={13} className="mt-4" />
                <Skeleton width="70%" height={13} className="mt-2" />
                <div className="mt-6 flex gap-2">
                  <Skeleton width={68} height={22} shape="rect" />
                  <Skeleton width={84} height={22} shape="rect" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </PageContainer>
  );
}

type ProjectsErrorStateProps = {
  error: unknown;
  onRetry: () => void;
  accessDenied?: boolean;
};

export function ProjectsErrorState({
  error,
  onRetry,
  accessDenied = false,
}: ProjectsErrorStateProps) {
  const message = getProjectsErrorMessage(error);

  return (
    <PageContainer width="wide">
      <PageHeader
        title="Projects"
        description={
          accessDenied
            ? 'Your account cannot view this project list.'
            : 'We could not load your project list.'
        }
      />
      <Card className="flex flex-col items-center px-6 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
          {accessDenied ? (
            <ShieldAlert className="size-5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="size-5" aria-hidden="true" />
          )}
        </span>
        <h2 className="mt-5 text-base font-semibold text-foreground" role="alert">
          {accessDenied ? 'Access denied' : 'We couldn’t load projects'}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          {message}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button leftIcon={RefreshCw} onClick={onRetry}>
            Try again
          </Button>
          <ButtonLink href="/dashboard" variant="outline">
            Back to dashboard
          </ButtonLink>
        </div>
      </Card>
    </PageContainer>
  );
}

export function ProjectDetailSkeleton() {
  return (
    <PageContainer width="wide" aria-busy="true">
      <PageHeader title="Project" description="Loading project details..." />
      <Card className="p-5 sm:p-6" aria-label="Loading project details">
        <div role="status" aria-live="polite" aria-label="Loading project details">
          <Skeleton width="40%" height={28} />
          <Skeleton width="70%" height={14} className="mt-4" />
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} height={88} shape="rect" />
            ))}
          </div>
          <Skeleton height={240} shape="rect" className="mt-6" />
        </div>
      </Card>
    </PageContainer>
  );
}

export function ProjectDetailErrorState({
  error,
  onRetry,
  accessDenied = false,
}: ProjectsErrorStateProps) {
  return (
    <PageContainer width="wide">
      <PageHeader
        title="Project"
        description="This project could not be opened."
      />
      <Card className="flex flex-col items-center px-6 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
          {accessDenied ? (
            <ShieldAlert className="size-5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="size-5" aria-hidden="true" />
          )}
        </span>
        <h2 className="mt-5 text-base font-semibold text-foreground" role="alert">
          {accessDenied ? 'Project access denied' : 'We couldn’t load this project'}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          {getProjectsErrorMessage(error)}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {!accessDenied ? (
            <Button leftIcon={RefreshCw} onClick={onRetry}>
              Try again
            </Button>
          ) : null}
          <ButtonLink href="/projects" variant="outline">
            Back to projects
          </ButtonLink>
        </div>
      </Card>
    </PageContainer>
  );
}

export function ProjectsEmptyState({
  onReset,
  canCreate,
  onCreate,
}: {
  onReset: () => void;
  canCreate: boolean;
  onCreate: () => void;
}) {
  return (
    <Card className="flex flex-col items-center px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary-hover">
        <FolderSearch className="size-5" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-base font-semibold text-foreground">
        No projects found
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        Try a different search or clear the filters. New projects appear here as
        soon as they are created.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={onReset}>
          Clear filters
        </Button>
        {canCreate ? (
          <Button onClick={onCreate}>Create a project</Button>
        ) : null}
      </div>
    </Card>
  );
}
