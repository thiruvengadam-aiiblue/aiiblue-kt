import {
  DEFAULT_PROJECT_LIST_FILTERS,
  PROJECTS_ROUTE,
} from '../constants/projects.constants';
import {
  projectSortFieldSchema,
  projectSortOrderSchema,
  projectStatusSchema,
  type ProjectListFilters,
  type ProjectSortField,
  type ProjectSortOrder,
  type ProjectStatus,
} from '../types/project.types';

type SearchParamsSource = {
  get(name: string): string | null;
};

type EnumSchema<T extends string> = {
  safeParse: (value: unknown) => { success: boolean; data?: T };
};

function readInteger(
  params: SearchParamsSource,
  name: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const raw = params.get(name);
  if (!raw) return fallback;

  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) return fallback;

  return value;
}

function readEnum<T extends string>(
  params: SearchParamsSource,
  name: string,
  schema: EnumSchema<T>,
  fallback: T,
): T {
  const raw = params.get(name);
  if (!raw) return fallback;

  const result = schema.safeParse(raw);
  return result.success && result.data !== undefined ? result.data : fallback;
}

function readOptionalEnum<T extends string>(
  params: SearchParamsSource,
  name: string,
  schema: EnumSchema<T>,
): T | null {
  const raw = params.get(name);
  if (!raw) return null;

  const result = schema.safeParse(raw);
  return result.success && result.data !== undefined ? result.data : null;
}

export function parseProjectListFilters(
  params: SearchParamsSource,
): ProjectListFilters {
  return {
    search: (params.get('q') ?? '').trim().slice(0, 320),
    status: readOptionalEnum<ProjectStatus>(params, 'status', projectStatusSchema),
    projectType: (params.get('type') ?? '').trim().slice(0, 64),
    page: readInteger(params, 'page', DEFAULT_PROJECT_LIST_FILTERS.page, 1, 1_000_000),
    pageSize: readInteger(
      params,
      'page_size',
      DEFAULT_PROJECT_LIST_FILTERS.pageSize,
      1,
      100,
    ),
    sortBy: readEnum<ProjectSortField>(
      params,
      'sort_by',
      projectSortFieldSchema,
      DEFAULT_PROJECT_LIST_FILTERS.sortBy,
    ),
    sortOrder: readEnum<ProjectSortOrder>(
      params,
      'sort_order',
      projectSortOrderSchema,
      DEFAULT_PROJECT_LIST_FILTERS.sortOrder,
    ),
  };
}

export function projectFiltersToSearchParams(
  filters: ProjectListFilters,
): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.search) params.set('q', filters.search);
  if (filters.status) params.set('status', filters.status);
  if (filters.projectType) params.set('type', filters.projectType);
  if (filters.page !== DEFAULT_PROJECT_LIST_FILTERS.page) {
    params.set('page', String(filters.page));
  }
  if (filters.pageSize !== DEFAULT_PROJECT_LIST_FILTERS.pageSize) {
    params.set('page_size', String(filters.pageSize));
  }
  if (filters.sortBy !== DEFAULT_PROJECT_LIST_FILTERS.sortBy) {
    params.set('sort_by', filters.sortBy);
  }
  if (filters.sortOrder !== DEFAULT_PROJECT_LIST_FILTERS.sortOrder) {
    params.set('sort_order', filters.sortOrder);
  }

  return params;
}

export function projectFiltersToHref(filters: ProjectListFilters): string {
  const query = projectFiltersToSearchParams(filters).toString();
  return query ? `${PROJECTS_ROUTE}?${query}` : PROJECTS_ROUTE;
}

export function hasActiveProjectFilters(filters: ProjectListFilters): boolean {
  return Boolean(
    filters.search ||
      filters.status ||
      filters.projectType ||
      filters.page !== DEFAULT_PROJECT_LIST_FILTERS.page ||
      filters.pageSize !== DEFAULT_PROJECT_LIST_FILTERS.pageSize ||
      filters.sortBy !== DEFAULT_PROJECT_LIST_FILTERS.sortBy ||
      filters.sortOrder !== DEFAULT_PROJECT_LIST_FILTERS.sortOrder,
  );
}
