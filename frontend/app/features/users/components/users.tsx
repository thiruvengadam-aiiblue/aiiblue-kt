'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Plus, ShieldAlert } from 'lucide-react';

import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import {
  hasPermission,
  PERMISSIONS,
  useAuth,
} from '@/features/auth';

import { DEFAULT_USER_LIST_FILTERS } from '../constants/users.constants';
import { useUserListFilters, useUsers } from '../hooks/use-users';
import type { User, UserListFilters } from '../types/user.types';
import { userFiltersToHref } from '../utils/user-filters';
import {
  CreateUserDialog,
  EditUserDialog,
  RoleChangeDialog,
  StatusChangeDialog,
  UserDetailsDialog,
} from './user-dialogs';
import { UserFilters } from './user-filters';
import {
  UsersAccessDenied,
  UsersEmptyState,
  UsersErrorState,
  UsersSkeleton,
} from './users-states';
import { UsersPagination, UsersTable } from './users-table';

type ActiveDialog =
  | { type: 'create' }
  | { type: 'details'; user: User }
  | { type: 'edit'; user: User }
  | { type: 'role'; user: User }
  | { type: 'status'; user: User };

export function Users() {
  const router = useRouter();
  const { user, status, refreshSession } = useAuth();
  const filters = useUserListFilters();
  const canManage = hasPermission(user, PERMISSIONS.MANAGE_USERS);
  const usersQuery = useUsers(filters, { enabled: canManage });
  const [activeDialog, setActiveDialog] = useState<ActiveDialog | null>(null);

  function navigate(patch: Partial<UserListFilters>) {
    const nextFilters: UserListFilters = {
      ...filters,
      ...patch,
      page: patch.page ?? 1,
    };
    router.replace(userFiltersToHref(nextFilters), { scroll: false });
  }

  function closeDialog() {
    setActiveDialog(null);
  }

  function notifySuccess(title: string, description: string) {
    toast.success({ title, description });
  }

  function handleSelfUpdate(updated: User) {
    if (updated.id === user?.id) void refreshSession();
  }

  if (status === 'loading') return <UsersSkeleton />;
  if (!canManage) return <UsersAccessDenied />;

  if (usersQuery.isPending) return <UsersSkeleton />;

  if (usersQuery.isError) {
    return (
      <UsersErrorState
        error={usersQuery.error}
        onRetry={() => void usersQuery.refetch()}
      />
    );
  }

  const { items, total, page, pageSize } = usersQuery.data;
  const isEmpty = items.length === 0;

  return (
    <PageContainer width="wide">
      <PageHeader
        title="Users"
        description="Manage teammates, roles, and account access across your workspace."
        breadcrumbs={[{ label: 'Administration' }, { label: 'Users' }]}
        actions={
          <Button leftIcon={Plus} onClick={() => setActiveDialog({ type: 'create' })}>
            Create User
          </Button>
        }
      />

      <UserFilters
        key={filters.search}
        filters={filters}
        initialSearch={filters.search}
        isFetching={usersQuery.isFetching}
        onSearchSubmit={(value) => navigate({ search: value })}
        onFiltersChange={navigate}
        onReset={() => navigate({ ...DEFAULT_USER_LIST_FILTERS })}
      />

      {isEmpty ? (
        <UsersEmptyState
          onReset={() => navigate({ ...DEFAULT_USER_LIST_FILTERS })}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-2 text-sm text-muted-foreground">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>Role and status changes revoke the user’s active sessions. You can’t change your own role or status.</p>
          </div>

          <UsersTable
            users={items}
            canManage={canManage}
            currentUserId={user?.id}
            onView={(target) => setActiveDialog({ type: 'details', user: target })}
            onEdit={(target) => setActiveDialog({ type: 'edit', user: target })}
            onChangeRole={(target) => setActiveDialog({ type: 'role', user: target })}
            onChangeStatus={(target) => setActiveDialog({ type: 'status', user: target })}
          />

          <UsersPagination
            total={total}
            page={page}
            pageSize={pageSize}
            isFetching={usersQuery.isFetching}
            onPageChange={(nextPage) => navigate({ page: nextPage })}
          />
        </div>
      )}

      {activeDialog?.type === 'create' ? (
        <CreateUserDialog
          open
          onOpenChange={(open) => {
            if (!open) closeDialog();
          }}
          onSuccess={(created) => {
            closeDialog();
            notifySuccess(
              'User created',
              `${created.fullName} can now sign in to AiiKT.`,
            );
          }}
        />
      ) : null}

      {activeDialog?.type === 'details' ? (
        <UserDetailsDialog
          user={activeDialog.user}
          open
          onOpenChange={(open) => {
            if (!open) closeDialog();
          }}
          onEdit={(target) => setActiveDialog({ type: 'edit', user: target })}
        />
      ) : null}

      {activeDialog?.type === 'edit' ? (
        <EditUserDialog
          key={activeDialog.user.id}
          user={activeDialog.user}
          open
          onOpenChange={(open) => {
            if (!open) closeDialog();
          }}
          onSuccess={(updated) => {
            closeDialog();
            handleSelfUpdate(updated);
            notifySuccess('Profile updated', `${updated.fullName}’s details were saved.`);
          }}
        />
      ) : null}

      {activeDialog?.type === 'role' ? (
        <RoleChangeDialog
          key={activeDialog.user.id}
          user={activeDialog.user}
          open
          onOpenChange={(open) => {
            if (!open) closeDialog();
          }}
          onSuccess={(updated) => {
            closeDialog();
            handleSelfUpdate(updated);
            notifySuccess(
              'Role updated',
              `${updated.fullName} is now ${updated.role === 'ADMIN' ? 'an administrator' : 'an employee'}.`,
            );
          }}
        />
      ) : null}

      {activeDialog?.type === 'status' ? (
        <StatusChangeDialog
          key={activeDialog.user.id}
          user={activeDialog.user}
          open
          onOpenChange={(open) => {
            if (!open) closeDialog();
          }}
          onSuccess={(updated) => {
            closeDialog();
            handleSelfUpdate(updated);
            notifySuccess(
              updated.isActive ? 'User activated' : 'User deactivated',
              `${updated.fullName}’s account is now ${updated.isActive ? 'active' : 'inactive'}.`,
            );
          }}
        />
      ) : null}
    </PageContainer>
  );
}
