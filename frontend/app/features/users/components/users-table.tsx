import {
  Eye,
  MoreHorizontal,
  Pencil,
  ShieldCheck,
  UserCheck,
  UserX,
} from 'lucide-react';

import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DropdownMenu } from '@/components/ui/dropdown-menu';

import { USER_ROLE_OPTIONS, USER_STATUS_LABELS } from '../constants/users.constants';
import type { User } from '../types/user.types';
import { formatCreatedAt } from '../utils/user-filters';

type UsersTableProps = {
  users: User[];
  canManage: boolean;
  currentUserId?: string;
  onView: (user: User) => void;
  onEdit: (user: User) => void;
  onChangeRole: (user: User) => void;
  onChangeStatus: (user: User) => void;
};

function roleLabel(role: User['role']): string {
  return USER_ROLE_OPTIONS.find((option) => option.value === role)?.label ?? role;
}

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <Badge variant={isActive ? 'primary' : 'outline'}>
      <span
        className={`size-1.5 rounded-full ${isActive ? 'bg-success' : 'bg-muted-foreground'}`}
        aria-hidden="true"
      />
      {isActive ? USER_STATUS_LABELS.active : USER_STATUS_LABELS.inactive}
    </Badge>
  );
}

function RowActions({
  user,
  canManage,
  isSelf,
  onView,
  onEdit,
  onChangeRole,
  onChangeStatus,
}: {
  user: User;
  canManage: boolean;
  isSelf: boolean;
  onView: (user: User) => void;
  onEdit: (user: User) => void;
  onChangeRole: (user: User) => void;
  onChangeStatus: (user: User) => void;
}) {
  const items = [
    { label: 'View details', icon: Eye, onSelect: () => onView(user) },
    ...(canManage
      ? [
          { label: 'Edit profile', icon: Pencil, onSelect: () => onEdit(user) },
          {
            label: 'Change role',
            icon: ShieldCheck,
            disabled: isSelf,
            onSelect: () => onChangeRole(user),
          },
          {
            label: user.isActive ? 'Deactivate' : 'Activate',
            icon: user.isActive ? UserX : UserCheck,
            destructive: user.isActive,
            disabled: isSelf,
            onSelect: () => onChangeStatus(user),
          },
        ]
      : []),
  ];

  return (
    <DropdownMenu
      label={`Actions for ${user.fullName}`}
      align="end"
      trigger={<MoreHorizontal className="size-4" aria-hidden="true" />}
      items={items}
    />
  );
}

export function UsersTable({
  users,
  canManage,
  currentUserId,
  onView,
  onEdit,
  onChangeRole,
  onChangeStatus,
}: UsersTableProps) {
  return (
    <Card className="overflow-hidden">
      <div className="hidden md:block">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Users in this workspace</caption>
          <thead className="bg-muted/40 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">
                User
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Role
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Created
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((user) => (
              <tr key={user.id} className="transition-colors hover:bg-muted/40">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={user.fullName} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {user.fullName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <Badge variant={user.role === 'ADMIN' ? 'primary' : 'outline'}>
                    {roleLabel(user.role)}
                  </Badge>
                </td>
                <td className="px-4 py-4">
                  <StatusBadge isActive={user.isActive} />
                </td>
                <td className="px-4 py-4 text-muted-foreground">
                  <time dateTime={user.createdAt}>
                    {formatCreatedAt(user.createdAt)}
                  </time>
                </td>
                <td className="px-4 py-4 text-right">
                  <RowActions
                    user={user}
                    canManage={canManage}
                    isSelf={user.id === currentUserId}
                    onView={onView}
                    onEdit={onEdit}
                    onChangeRole={onChangeRole}
                    onChangeStatus={onChangeStatus}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-border md:hidden">
        {users.map((user) => (
          <li key={user.id} className="flex items-start gap-3 px-4 py-4">
            <Avatar name={user.fullName} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-foreground">{user.fullName}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant={user.role === 'ADMIN' ? 'primary' : 'outline'}>
                  {roleLabel(user.role)}
                </Badge>
                <StatusBadge isActive={user.isActive} />
                <span className="text-xs text-muted-foreground">
                  Joined {formatCreatedAt(user.createdAt)}
                </span>
              </div>
            </div>
            <RowActions
              user={user}
              canManage={canManage}
              isSelf={user.id === currentUserId}
              onView={onView}
              onEdit={onEdit}
              onChangeRole={onChangeRole}
              onChangeStatus={onChangeStatus}
            />
          </li>
        ))}
      </ul>
    </Card>
  );
}

type UsersPaginationProps = {
  total: number;
  page: number;
  pageSize: number;
  isFetching: boolean;
  onPageChange: (page: number) => void;
};

export function UsersPagination({
  total,
  page,
  pageSize,
  isFetching,
  onPageChange,
}: UsersPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total === 0
          ? 'No users'
          : `Showing ${start}–${end} of ${total} users`}
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1 || isFetching}
          aria-label="Previous page"
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <span className="min-w-24 text-center text-sm text-muted-foreground">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages || isFetching}
          aria-label="Next page"
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
