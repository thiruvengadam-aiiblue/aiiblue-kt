import { describe, expect, it } from 'vitest';

import { DEFAULT_PROJECT_LIST_FILTERS } from '../constants/projects.constants';
import {
  hasActiveProjectFilters,
  parseProjectListFilters,
  projectFiltersToHref,
  projectFiltersToSearchParams,
} from './project-filters';

describe('project list filters', () => {
  it('uses safe defaults for missing and invalid query values', () => {
    expect(parseProjectListFilters(new URLSearchParams())).toEqual(
      DEFAULT_PROJECT_LIST_FILTERS,
    );

    const parsed = parseProjectListFilters(
      new URLSearchParams(
        'q=%20portal%20&status=UNKNOWN&type=%20web%20&page=0&page_size=500&sort_by=bad&sort_order=bad',
      ),
    );

    expect(parsed).toEqual({
      ...DEFAULT_PROJECT_LIST_FILTERS,
      search: 'portal',
      projectType: 'web',
    });
  });

  it('parses valid filters and serializes only non-default values', () => {
    const filters = parseProjectListFilters(
      new URLSearchParams(
        'q=portal&status=ACTIVE&type=platform&page=3&page_size=24&sort_by=name&sort_order=asc',
      ),
    );

    expect(filters).toEqual({
      search: 'portal',
      status: 'ACTIVE',
      projectType: 'platform',
      page: 3,
      pageSize: 24,
      sortBy: 'name',
      sortOrder: 'asc',
    });
    expect(projectFiltersToSearchParams(filters).toString()).toBe(
      'q=portal&status=ACTIVE&type=platform&page=3&page_size=24&sort_by=name&sort_order=asc',
    );
    expect(projectFiltersToHref(filters)).toBe(
      `/projects?q=portal&status=ACTIVE&type=platform&page=3&page_size=24&sort_by=name&sort_order=asc`,
    );
    expect(hasActiveProjectFilters(filters)).toBe(true);
    expect(hasActiveProjectFilters(DEFAULT_PROJECT_LIST_FILTERS)).toBe(false);
  });
});
