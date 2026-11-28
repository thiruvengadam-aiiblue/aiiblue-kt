'use client';

import { useMemo, useState } from 'react';
import { UserPlus, Users, X } from 'lucide-react';

import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';

import {
  useAddProjectMembers,
  useAssignableEmployees,
  useRemoveProjectMember,
} from '../hooks/use-projects';
import type { ProjectMember } from '../types/project.types';
import { formatProjectDateTime } from '../utils/project-format';
import { getProjectsErrorMessage } from '../utils/project-errors';

type ProjectTeamProps = {
  projectId: string;
  members: ProjectMember[];
  canManage: boolean;
};

export function ProjectTeam({ projectId, members, canManage }: ProjectTeamProps) {
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [removeTarget, setRemoveTarget] = useState<ProjectMember | null>(null);

  const usersQuery = useAssignableEmployees({ enabled: canManage && addOpen });
  const addMembers = useAddProjectMembers();
  const removeMember = useRemoveProjectMember();

  const existingIds = useMemo(
    () => new Set(members.map((member) => member.userId)),
    [members],
  );

  const candidates = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (usersQuery.data?.items ?? []).filter((user) => {
      if (existingIds.has(user.id)) return false;
      if (!term) return true;
      return (
        user.fullName.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term)
      );
    });
  }, [existingIds, search, usersQuery.data]);

  async function handleAdd() {
    if (selected.length === 0) return;

    try {
      const added = await addMembers.mutateAsync({
        projectId,
        userIds: selected,
      });
      toast.success({
        title: `${added.length} member${added.length === 1 ? '' : 's'} assigned`,
        description: 'The project team has been updated.',
      });
      setSelected([]);
      setAddOpen(false);
    } catch (error) {
      toast.error({
        title: 'Could not assign members',
        description: getProjectsErrorMessage(error),
      });
    }
  }

  async function handleRemove() {
    if (!removeTarget) return;

    try {
      await removeMember.mutateAsync({
        projectId,
        userId: removeTarget.userId,
      });
      toast.success({
        title: 'Member removed',
        description: `${removeTarget.fullName} no longer has access to this project.`,
      });
      setRemoveTarget(null);
    } catch (error) {
      toast.error({
        title: 'Could not remove member',
        description: getProjectsErrorMessage(error),
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Team</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {canManage
              ? 'Assign active employees. Administrators already have access to every project.'
              : 'People assigned to this project can view its details and files.'}
          </p>
        </div>
        {canManage ? (
          <Button
            leftIcon={UserPlus}
            onClick={() => {
              setSelected([]);
              setSearch('');
              setAddOpen(true);
            }}
          >
            Assign employees
          </Button>
        ) : null}
      </div>

      <Card className="p-4 sm:p-5">
        {members.length === 0 ? (
          <div className="flex flex-col items-center rounded-lg border border-dashed border-border px-6 py-12 text-center">
            <Users className="size-5 text-muted-foreground" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-foreground">
              No employees assigned
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {canManage
                ? 'Assign team members to give them access to this project.'
                : 'An administrator has not assigned anyone yet.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border/70" aria-label="Project members">
            {members.map((member) => (
              <li
                key={member.id}
                className="flex flex-wrap items-center gap-3 py-3.5 first:pt-0"
              >
                <Avatar name={member.fullName} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {member.fullName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {member.email}
                  </p>
                </div>
                <Badge variant={member.role === 'ADMIN' ? 'primary' : 'outline'}>
                  {member.role === 'ADMIN' ? 'Administrator' : 'Employee'}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Assigned {formatProjectDateTime(member.assignedAt)}
                </span>
                {canManage && member.role === 'EMPLOYEE' ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove ${member.fullName}`}
                    onClick={() => setRemoveTarget(member)}
                  >
                    <X className="size-4 text-danger" aria-hidden="true" />
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Dialog
        open={addOpen}
        onOpenChange={(open) => {
          if (!addMembers.isPending) {
            setAddOpen(open);
            if (!open) setSelected([]);
          }
        }}
        title="Assign employees"
        description="Only active employees can be assigned. Existing members are hidden."
        footer={
          <>
            <Button
              variant="outline"
              disabled={addMembers.isPending}
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </Button>
            <Button
              loading={addMembers.isPending}
              disabled={selected.length === 0}
              onClick={() => void handleAdd()}
            >
              Assign {selected.length || ''}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input
            label="Find an employee"
            placeholder="Name or email"
            leftIcon={Users}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {usersQuery.isPending ? (
            <div className="space-y-2" role="status" aria-label="Loading employees">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} height={44} shape="rect" />
              ))}
            </div>
          ) : usersQuery.isError ? (
            <div
              role="alert"
              className="rounded-lg border border-danger/20 bg-danger/5 px-3 py-2.5 text-sm text-danger"
            >
              {getProjectsErrorMessage(usersQuery.error)}
            </div>
          ) : candidates.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              No available employees match this search.
            </p>
          ) : (
            <ul
              className="max-h-72 space-y-2 overflow-y-auto pr-1"
              aria-label="Available employees"
            >
              {candidates.map((user) => (
                <li
                  key={user.id}
                  className="flex items-center gap-3 rounded-lg border border-border/70 bg-surface/60 px-3 py-2.5"
                >
                  <Checkbox
                    checked={selected.includes(user.id)}
                    label={user.fullName}
                    onCheckedChange={(checked) =>
                      setSelected((current) =>
                        checked
                          ? [...current, user.id]
                          : current.filter((id) => id !== user.id),
                      )
                    }
                  />
                  <span className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Dialog>

      <Dialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => {
          if (!open && !removeMember.isPending) setRemoveTarget(null);
        }}
        title="Remove team member"
        description={
          removeTarget
            ? `${removeTarget.fullName} will lose access to this project.`
            : undefined
        }
        footer={
          <>
            <Button
              variant="outline"
              disabled={removeMember.isPending}
              onClick={() => setRemoveTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={removeMember.isPending}
              onClick={() => void handleRemove()}
            >
              Remove member
            </Button>
          </>
        }
      />
    </div>
  );
}
