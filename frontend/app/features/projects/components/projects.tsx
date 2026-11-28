'use client';

import { useRouter } from 'next/navigation';

import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { m, useReducedMotion } from 'framer-motion';

import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  hasPermission,
  PERMISSIONS,
  useAuth,
} from '@/features/auth';

import { DEFAULT_PROJECT_LIST_FILTERS, PROJECTS_ROUTE } from '../constants/projects.constants';
import { useProjectListFilters, useProjects } from '../hooks/use-projects';
import type { ProjectListFilters } from '../types/project.types';
import { projectFiltersToHref } from '../utils/project-filters';
import { isForbiddenError, isUnauthorizedError } from '../utils/project-errors';
import { ProjectCard } from './project-card';
import { ProjectFilters } from './project-filters';
import {
  ProjectsEmptyState,
  ProjectsErrorState,
  ProjectsSkeleton,
} from './projects-states';

export function Projects() {
  const router = useRouter();
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const filters = useProjectListFilters();
  const canManage = hasPermission(user, PERMISSIONS.MANAGE_PROJECTS);
  const projectsQuery = useProjects(filters);

  function navigate(patch: Partial<ProjectListFilters>) {
    const next: ProjectListFilters = {
      ...filters,
      ...patch,
      page: patch.page ?? DEFAULT_PROJECT_LIST_FILTERS.page,
    };
    router.replace(projectFiltersToHref(next), { scroll: false });
  }

  function resetFilters() {
    router.replace(PROJECTS_ROUTE, { scroll: false });
  }

  if (projectsQuery.isPending) return <ProjectsSkeleton />;

  const accessDenied =
    projectsQuery.isError &&
    (isForbiddenError(projectsQuery.error) ||
      isUnauthorizedError(projectsQuery.error));

  if (projectsQuery.isError) {
    return (
      <ProjectsErrorState
        error={projectsQuery.error}
        onRetry={() => void projectsQuery.refetch()}
        accessDenied={accessDenied}
      />
    );
  }

  const { items, total, page, pageSize } = projectsQuery.data;
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <m.div
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.25, ease: 'easeOut' }}
    >
      <PageContainer width="wide">
        <PageHeader
          title="Projects"
          description={
            canManage
              ? 'Create projects, assign your team, and keep technical knowledge together.'
              : 'Projects assigned to you. Your workspace is managed by an administrator.'
          }
          breadcrumbs={[{ label: 'Workspace' }, { label: 'Projects' }]}
          actions={
            canManage ? (
              <Button
                leftIcon={Plus}
                onClick={() => router.push(`${PROJECTS_ROUTE}/new`)}
              >
                New project
              </Button>
            ) : undefined
          }
        />

        {!canManage ? (
          <Card className="border-info/20 bg-info/5 px-4 py-3 text-sm text-foreground">
            Access is limited to projects assigned to your account by an
            administrator.
          </Card>
        ) : null}

        <ProjectFilters
          key={`${filters.search}|${filters.projectType}`}
          filters={filters}
          isFetching={projectsQuery.isFetching}
          onSearchSubmit={(search, projectType) =>
            navigate({ search, projectType })
          }
          onFiltersChange={(patch) => navigate(patch)}
          onReset={resetFilters}
        />

        {items.length === 0 ? (
          <ProjectsEmptyState
            onReset={resetFilters}
            canCreate={canManage}
            onCreate={() => router.push(`${PROJECTS_ROUTE}/new`)}
          />
        ) : (
          <>
            <div
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
              aria-busy={projectsQuery.isFetching}
            >
              {items.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>

            <Card className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground" aria-live="polite">
                Showing <span className="font-medium text-foreground">{start}</span>
                -
                <span className="font-medium text-foreground">{end}</span> of{' '}
                <span className="font-medium text-foreground">{total}</span> projects
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={ChevronLeft}
                  aria-label="Previous page"
                  disabled={page <= 1 || projectsQuery.isFetching}
                  onClick={() => navigate({ page: page - 1 })}
                >
                  Previous
                </Button>
                <span className="min-w-16 text-center text-xs text-muted-foreground">
                  Page {page}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  rightIcon={ChevronRight}
                  aria-label="Next page"
                  disabled={end >= total || projectsQuery.isFetching}
                  onClick={() => navigate({ page: page + 1 })}
                >
                  Next
                </Button>
              </div>
            </Card>
          </>
        )}
      </PageContainer>
    </m.div>
  );
}
