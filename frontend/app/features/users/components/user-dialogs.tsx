import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle } from 'lucide-react';

import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';


import {
  USER_ROLE_OPTIONS,
  USER_STATUS_LABELS,
} from '../constants/users.constants';
import {
  useChangeUserRole,
  useChangeUserStatus,
  useCreateUser,
  useUpdateUser,
  useUser,
} from '../hooks/use-users';
import {
  createUserFormSchema,
  updateUserFormSchema,
  userRoleSchema,
  type CreateUserFormValues,
  type UpdateUserFormValues,
  type User,
  type UserRole,
} from '../types/user.types';
import { getUsersErrorMessage } from '../utils/user-errors';
import { formatCreatedAt } from '../utils/user-filters';

type BaseDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type MutationDialogProps = BaseDialogProps & {
  onSuccess: (user: User) => void;
};

function DialogError({ message }: { message: string | null }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="mt-4 flex items-start gap-2 rounded-lg border border-danger/20 bg-danger/5 px-3 py-2.5 text-sm text-danger"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

function roleLabel(role: UserRole): string {
  return USER_ROLE_OPTIONS.find((option) => option.value === role)?.label ?? role;
}

export function CreateUserDialog({
  open,
  onOpenChange,
  onSuccess,
}: MutationDialogProps) {
  const form = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: { email: '', fullName: '', password: '', role: 'EMPLOYEE' },
  });
  const { mutateAsync, isPending } = useCreateUser();
  const [apiError, setApiError] = useState<string | null>(null);

  async function onSubmit(values: CreateUserFormValues) {
    setApiError(null);
    try {
      const user = await mutateAsync(values);
      onSuccess(user);
    } catch (error) {
      setApiError(getUsersErrorMessage(error));
    }
  }

  const { errors, isSubmitting } = form.formState;
  const busy = isSubmitting || isPending;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
      title="Create user"
      description="Add a teammate and choose their initial access level."
      size="md"
      footer={
        <>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-user-form"
            loading={busy}
          >
            Create user
          </Button>
        </>
      }
    >
      <form
        id="create-user-form"
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4"
      >
        <Input
          label="Full name"
          autoComplete="name"
          placeholder="Ada Lovelace"
          error={errors.fullName?.message}
          {...form.register('fullName')}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="ada@example.com"
          error={errors.email?.message}
          {...form.register('email')}
        />
        <PasswordInput
          label="Password"
          autoComplete="new-password"
          error={errors.password?.message}
          helperText="At least 12 characters, with a letter and a number."
          {...form.register('password')}
        />
        <Controller
          control={form.control}
          name="role"
          render={({ field }) => (
            <Select
              label="Role"
              options={USER_ROLE_OPTIONS}
              value={field.value}
              error={errors.role?.message}
              onValueChange={(value) => {
                const result = userRoleSchema.safeParse(value);
                if (result.success) field.onChange(result.data);
              }}
            />
          )}
        />
        <DialogError message={apiError} />
      </form>
    </Dialog>
  );
}

type SelectedUserDialogProps = MutationDialogProps & {
  user: User;
};

export function EditUserDialog({
  user,
  open,
  onOpenChange,
  onSuccess,
}: SelectedUserDialogProps) {
  const form = useForm<UpdateUserFormValues>({
    resolver: zodResolver(updateUserFormSchema),
    defaultValues: { email: user.email, fullName: user.fullName },
  });
  const { mutateAsync, isPending } = useUpdateUser();
  const [apiError, setApiError] = useState<string | null>(null);

  async function onSubmit(values: UpdateUserFormValues) {
    setApiError(null);
    try {
      const updated = await mutateAsync({ userId: user.id, values });
      onSuccess(updated);
    } catch (error) {
      setApiError(getUsersErrorMessage(error));
    }
  }

  const { errors, isSubmitting } = form.formState;
  const busy = isSubmitting || isPending;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
      title="Edit profile"
      description={`Update ${user.fullName}’s name and email address.`}
      size="md"
      footer={
        <>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="edit-user-form" loading={busy}>
            Save changes
          </Button>
        </>
      }
    >
      <form
        id="edit-user-form"
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4"
      >
        <Input
          label="Full name"
          autoComplete="name"
          error={errors.fullName?.message}
          {...form.register('fullName')}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...form.register('email')}
        />
        <DialogError message={apiError} />
      </form>
    </Dialog>
  );
}

type DetailsDialogProps = BaseDialogProps & {
  user: User;
  onEdit: (user: User) => void;
};

export function UserDetailsDialog({
  user,
  open,
  onOpenChange,
  onEdit,
}: DetailsDialogProps) {
  const { data, isPending, isError, error, refetch } = useUser(
    open ? user.id : null,
  );
  const details = data ?? user;

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="User details"
      description="Profile and access information for this account."
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={() => onEdit(details)}>Edit profile</Button>
        </>
      }
    >
      {isPending ? (
        <div className="space-y-4" role="status" aria-label="Loading user details">
          <div className="flex items-center gap-3">
            <Skeleton shape="circle" width={48} />
            <div className="flex-1 space-y-2">
              <Skeleton width="45%" height={16} />
              <Skeleton width="60%" height={12} />
            </div>
          </div>
          <Skeleton height={1} />
          <Skeleton width="70%" height={14} />
          <Skeleton width="55%" height={14} />
        </div>
      ) : isError ? (
        <div role="alert" className="space-y-3">
          <p className="text-sm text-danger">{getUsersErrorMessage(error)}</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <Avatar name={details.fullName} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-foreground">
                {details.fullName}
              </p>
              <p className="truncate text-sm text-muted-foreground">
                {details.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant={details.role === 'ADMIN' ? 'primary' : 'outline'}>
              {roleLabel(details.role)}
            </Badge>
            <Badge variant={details.isActive ? 'primary' : 'outline'}>
              <span
                className={`size-1.5 rounded-full ${
                  details.isActive ? 'bg-success' : 'bg-muted-foreground'
                }`}
                aria-hidden="true"
              />
              {details.isActive ? USER_STATUS_LABELS.active : USER_STATUS_LABELS.inactive}
            </Badge>
          </div>

          <dl className="space-y-3 border-t border-border pt-5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">User ID</dt>
              <dd className="truncate font-mono text-xs text-foreground">
                {details.id}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Created</dt>
              <dd className="text-right font-medium text-foreground">
                <time dateTime={details.createdAt}>
                  {formatCreatedAt(details.createdAt)}
                </time>
              </dd>
            </div>
          </dl>
        </div>
      )}
    </Dialog>
  );
}

export function RoleChangeDialog({
  user,
  open,
  onOpenChange,
  onSuccess,
}: SelectedUserDialogProps) {
  const [role, setRole] = useState<UserRole>(
    user.role === 'ADMIN' ? 'EMPLOYEE' : 'ADMIN',
  );
  const [apiError, setApiError] = useState<string | null>(null);
  const { mutateAsync, isPending } = useChangeUserRole();

  async function onSubmit() {
    setApiError(null);
    try {
      const updated = await mutateAsync({ userId: user.id, role });
      onSuccess(updated);
    } catch (error) {
      setApiError(getUsersErrorMessage(error));
    }
  }

  const busy = isPending;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
      title="Change role"
      description={`Choose the new access level for ${user.fullName}.`}
      size="sm"
      footer={
        <>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={busy}
            disabled={role === user.role}
            onClick={() => void onSubmit()}
          >
            Change role
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Select
          label="New role"
          options={USER_ROLE_OPTIONS}
          value={role}
          onValueChange={(value) => {
            const result = userRoleSchema.safeParse(value);
            if (result.success) setRole(result.data);
          }}
        />
        <p className="text-sm leading-relaxed text-muted-foreground">
          Changing the role revokes all active sessions for this user. They will
          need to sign in again to receive their new permissions.
        </p>
        {user.role === 'ADMIN' && role === 'EMPLOYEE' ? (
          <p className="flex items-start gap-2 text-sm text-warning">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            The last active administrator cannot be demoted.
          </p>
        ) : null}
        <DialogError message={apiError} />
      </div>
    </Dialog>
  );
}

export function StatusChangeDialog({
  user,
  open,
  onOpenChange,
  onSuccess,
}: SelectedUserDialogProps) {
  const [apiError, setApiError] = useState<string | null>(null);
  const { mutateAsync, isPending } = useChangeUserStatus();
  const nextActive = !user.isActive;
  const isDeactivating = !nextActive;

  async function onSubmit() {
    setApiError(null);
    try {
      const updated = await mutateAsync({
        userId: user.id,
        isActive: nextActive,
      });
      onSuccess(updated);
    } catch (error) {
      setApiError(getUsersErrorMessage(error));
    }
  }

  const busy = isPending;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
      title={isDeactivating ? 'Deactivate user' : 'Activate user'}
      description={
        isDeactivating
          ? `This will immediately sign out ${user.fullName} and block new sessions.`
          : `This will restore sign-in access for ${user.fullName}.`
      }
      size="sm"
      footer={
        <>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant={isDeactivating ? 'destructive' : 'primary'}
            loading={busy}
            onClick={() => void onSubmit()}
          >
            {isDeactivating ? 'Deactivate' : 'Activate'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-sm">
          <span className="text-muted-foreground">Current status</span>
          <span className="font-medium text-foreground">
            {user.isActive ? USER_STATUS_LABELS.active : USER_STATUS_LABELS.inactive}
          </span>
        </div>
        {isDeactivating && user.role === 'ADMIN' ? (
          <p className="flex items-start gap-2 text-sm text-warning">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            The last active administrator cannot be deactivated.
          </p>
        ) : null}
        <DialogError message={apiError} />
      </div>
    </Dialog>
  );
}
