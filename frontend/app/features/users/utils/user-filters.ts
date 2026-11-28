import {
  DEFAULT_USER_LIST_FILTERS,
  USERS_ROUTE,
} from '../constants/users.constants';
import {
  userRoleSchema,
  userSortFieldSchema,
  userSortOrderSchema,
  type UserListFilters,
  type UserRole,
  type UserSortField,
  type UserSortOrder,
} from '../types/user.types';

type SearchParamsSource = {
  get(name: string): string | null;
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

type EnumSchema<T extends string> = {
  safeParse: (value: unknown) => { success: boolean; data?: T };
};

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

export function parseUserListFilters(params: SearchParamsSource): UserListFilters {
  const rawSearch = params.get('search')?.trim() ?? '';
  const rawStatus = params.get('is_active');

  return {
    search: rawSearch.slice(0, 320),
    role: readOptionalEnum<UserRole>(params, 'role', userRoleSchema),
    isActive:
      rawStatus === 'true' ? true : rawStatus === 'false' ? false : null,
    page: readInteger(params, 'page', DEFAULT_USER_LIST_FILTERS.page, 1, 1_000_000),
    pageSize: readInteger(
      params,
      'page_size',
      DEFAULT_USER_LIST_FILTERS.pageSize,
      1,
      100,
    ),
    sortBy: readEnum<UserSortField>(
      params,
      'sort_by',
      userSortFieldSchema,
      DEFAULT_USER_LIST_FILTERS.sortBy,
    ),
    sortOrder: readEnum<UserSortOrder>(
      params,
      'sort_order',
      userSortOrderSchema,
      DEFAULT_USER_LIST_FILTERS.sortOrder,
    ),
  };
}

export function userFiltersToSearchParams(
  filters: UserListFilters,
): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.search) params.set('search', filters.search);
  if (filters.role) params.set('role', filters.role);
  if (filters.isActive !== null) {
    params.set('is_active', String(filters.isActive));
  }
  if (filters.page !== DEFAULT_USER_LIST_FILTERS.page) {
    params.set('page', String(filters.page));
  }
  if (filters.pageSize !== DEFAULT_USER_LIST_FILTERS.pageSize) {
    params.set('page_size', String(filters.pageSize));
  }
  if (filters.sortBy !== DEFAULT_USER_LIST_FILTERS.sortBy) {
    params.set('sort_by', filters.sortBy);
  }
  if (filters.sortOrder !== DEFAULT_USER_LIST_FILTERS.sortOrder) {
    params.set('sort_order', filters.sortOrder);
  }

  return params;
}

export function userFiltersToHref(filters: UserListFilters): string {
  const query = userFiltersToSearchParams(filters).toString();
  return query ? `${USERS_ROUTE}?${query}` : USERS_ROUTE;
}

export function hasActiveUserFilters(filters: UserListFilters): boolean {
  return Boolean(
    filters.search ||
      filters.role ||
      filters.isActive !== null ||
      filters.page !== DEFAULT_USER_LIST_FILTERS.page ||
      filters.pageSize !== DEFAULT_USER_LIST_FILTERS.pageSize ||
      filters.sortBy !== DEFAULT_USER_LIST_FILTERS.sortBy ||
      filters.sortOrder !== DEFAULT_USER_LIST_FILTERS.sortOrder,
  );
}

export function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
