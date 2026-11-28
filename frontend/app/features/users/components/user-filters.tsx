'use client';

import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  USER_PAGE_SIZE_OPTIONS,
  USER_ROLE_FILTER_OPTIONS,
  USER_SORT_OPTIONS,
  USER_SORT_ORDER_OPTIONS,
  USER_STATUS_FILTER_OPTIONS,
} from '../constants/users.constants';
import {
  userRoleSchema,
  userSortFieldSchema,
  userSortOrderSchema,
  type UserListFilters,
} from '../types/user.types';
import { hasActiveUserFilters } from '../utils/user-filters';

type UserFiltersProps = {
  filters: UserListFilters;
  initialSearch: string;
  isFetching: boolean;
  onSearchSubmit: (value: string) => void;
  onFiltersChange: (patch: Partial<UserListFilters>) => void;
  onReset: () => void;
};

export function UserFilters({
  filters,
  initialSearch,
  isFetching,
  onSearchSubmit,
  onFiltersChange,
  onReset,
}: UserFiltersProps) {
  const [searchValue, setSearchValue] = useState(initialSearch);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearchSubmit(searchValue.trim());
  }

  return (
    <section
      aria-label="User filters"
      aria-busy={isFetching || undefined}
      className="rounded-xl border border-border bg-surface p-4 shadow-sm shadow-foreground/[0.02] sm:p-5"
    >
      <form onSubmit={handleSubmit} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Input
            label="Search"
            placeholder="Search name or email"
            leftIcon={Search}
            value={searchValue}
            maxLength={320}
            onChange={(event) => setSearchValue(event.target.value)}
          />

          <Select
            label="Role"
            options={USER_ROLE_FILTER_OPTIONS}
            value={filters.role ?? ''}
            onValueChange={(value) => {
              const result = userRoleSchema.safeParse(value);
              onFiltersChange({ role: result.success ? result.data : null });
            }}
          />

          <Select
            label="Status"
            options={USER_STATUS_FILTER_OPTIONS}
            value={filters.isActive === null ? '' : String(filters.isActive)}
            onValueChange={(value) =>
              onFiltersChange({
                isActive: value === '' ? null : value === 'true',
              })
            }
          />

          <Select
            label="Sort by"
            options={USER_SORT_OPTIONS}
            value={filters.sortBy}
            onValueChange={(value) => {
              const result = userSortFieldSchema.safeParse(value);
              if (result.success) onFiltersChange({ sortBy: result.data });
            }}
          />
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <Select
            label="Order"
            options={USER_SORT_ORDER_OPTIONS}
            value={filters.sortOrder}
            className="min-w-36"
            onValueChange={(value) => {
              const result = userSortOrderSchema.safeParse(value);
              if (result.success) onFiltersChange({ sortOrder: result.data });
            }}
          />

          <Select
            label="Rows"
            options={USER_PAGE_SIZE_OPTIONS.map((size) => ({
              value: String(size),
              label: String(size),
            }))}
            value={String(filters.pageSize)}
            className="min-w-20"
            onValueChange={(value) => {
              const size = Number(value);
              onFiltersChange({
                pageSize: USER_PAGE_SIZE_OPTIONS.some((option) => option === size)
                  ? size
                  : 20,
              });
            }}
          />

          <Button type="submit" variant="secondary" leftIcon={Search}>
            Search
          </Button>

          {hasActiveUserFilters(filters) ? (
            <Button type="button" variant="ghost" onClick={onReset}>
              Clear
            </Button>
          ) : null}
        </div>
      </form>

      {isFetching ? (
        <p className="mt-3 text-xs text-muted-foreground" role="status">
          Updating results…
        </p>
      ) : null}
    </section>
  );
}
