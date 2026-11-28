'use client';

import { FormEvent, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

import {
  PROJECT_PAGE_SIZE_OPTIONS,
  PROJECT_SORT_OPTIONS,
  PROJECT_SORT_ORDER_OPTIONS,
  PROJECT_STATUS_OPTIONS,
} from '../constants/projects.constants';
import type {
  ProjectListFilters,
  ProjectSortField,
  ProjectSortOrder,
  ProjectStatus,
} from '../types/project.types';
import { hasActiveProjectFilters } from '../utils/project-filters';

type ProjectFiltersProps = {
  filters: ProjectListFilters;
  isFetching: boolean;
  onSearchSubmit: (search: string, projectType: string) => void;
  onFiltersChange: (patch: Partial<ProjectListFilters>) => void;
  onReset: () => void;
};

export function ProjectFilters({
  filters,
  isFetching,
  onSearchSubmit,
  onFiltersChange,
  onReset,
}: ProjectFiltersProps) {
  const [search, setSearch] = useState(filters.search);
  const [projectType, setProjectType] = useState(filters.projectType);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearchSubmit(search, projectType);
  }

  return (
    <Card className="p-4 sm:p-5">
      <form
        onSubmit={handleSubmit}
        className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Search projects"
            placeholder="Name or description"
            leftIcon={Search}
            value={search}
            maxLength={320}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Input
            label="Project type"
            placeholder="e.g. Knowledge platform"
            value={projectType}
            maxLength={64}
            onChange={(event) => setProjectType(event.target.value)}
          />
        </div>
        <div className="flex items-end">
          <Button type="submit" variant="secondary" className="w-full sm:w-auto">
            Apply
          </Button>
        </div>
      </form>

      <div className="mt-4 grid gap-4 border-t border-border/70 pt-4 sm:grid-cols-2 xl:grid-cols-4">
        <Select
          label="Status"
          options={PROJECT_STATUS_OPTIONS}
          value={filters.status ?? ''}
          onValueChange={(value) =>
            onFiltersChange({
              status: (value || null) as ProjectStatus | null,
            })
          }
        />
        <Select
          label="Sort by"
          options={PROJECT_SORT_OPTIONS}
          value={filters.sortBy}
          onValueChange={(value) =>
            onFiltersChange({ sortBy: value as ProjectSortField })
          }
        />
        <Select
          label="Order"
          options={PROJECT_SORT_ORDER_OPTIONS}
          value={filters.sortOrder}
          onValueChange={(value) =>
            onFiltersChange({ sortOrder: value as ProjectSortOrder })
          }
        />
        <Select
          label="Per page"
          options={PROJECT_PAGE_SIZE_OPTIONS.map((size) => ({
            value: String(size),
            label: `${size} projects`,
          }))}
          value={String(filters.pageSize)}
          onValueChange={(value) =>
            onFiltersChange({ pageSize: Number(value), page: 1 })
          }
        />
      </div>

      <div className="mt-4 flex min-h-5 flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span aria-live="polite">
          {isFetching ? 'Updating results...' : 'Results are up to date'}
        </span>
        {hasActiveProjectFilters(filters) ? (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={RotateCcw}
            onClick={onReset}
          >
            Clear filters
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
