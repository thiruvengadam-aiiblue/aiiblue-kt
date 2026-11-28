import { describe, expect, it } from 'vitest';

import { DEFAULT_USER_LIST_FILTERS } from '../constants/users.constants';
import {
  formatCreatedAt,
  hasActiveUserFilters,
  parseUserListFilters,
  userFiltersToHref,
} from './user-filters';

describe('user list filters', () => {
  it('uses backend defaults for an empty query string', () => {
    expect(parseUserListFilters(new URLSearchParams())).toEqual(
      DEFAULT_USER_LIST_FILTERS,
    );
  });

  it('parses and validates every supported query parameter', () => {
    const params = new URLSearchParams({
      search: '  ada  ',
      role: 'ADMIN',
      is_active: 'false',
      page: '3',
      page_size: '50',
      sort_by: 'full_name',
      sort_order: 'desc',
    });

    expect(parseUserListFilters(params)).toEqual({
      search: 'ada',
      role: 'ADMIN',
      isActive: false,
      page: 3,
      pageSize: 50,
      sortBy: 'full_name',
      sortOrder: 'desc',
    });
  });

  it('falls back to safe values for invalid parameters', () => {
    const params = new URLSearchParams({
      search: 'x'.repeat(400),
      role: 'MANAGER',
      is_active: 'yes',
      page: '0',
      page_size: '101',
      sort_by: 'unknown',
      sort_order: 'sideways',
    });

    expect(parseUserListFilters(params)).toEqual({
      ...DEFAULT_USER_LIST_FILTERS,
      search: 'x'.repeat(320),
    });
  });

  it('writes only non-default filters into a URL and detects active filters', () => {
    const href = userFiltersToHref({
      ...DEFAULT_USER_LIST_FILTERS,
      search: 'grace',
      role: 'EMPLOYEE',
      page: 2,
      pageSize: 10,
    });

    expect(href).toBe('/users?search=grace&role=EMPLOYEE&page=2&page_size=10');
    expect(
      hasActiveUserFilters({
        ...DEFAULT_USER_LIST_FILTERS,
        search: 'grace',
      }),
    ).toBe(true);
    expect(hasActiveUserFilters(DEFAULT_USER_LIST_FILTERS)).toBe(false);
  });

  it('formats created dates consistently', () => {
    expect(formatCreatedAt('2026-01-12T09:30:00Z')).toBe('Jan 12, 2026');
    expect(formatCreatedAt('not-a-date')).toBe('Not available');
  });
});
