'use client';

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { m, useReducedMotion } from 'framer-motion';
import {
  Archive,
  CalendarDays,
  Code2,
  FileStack,
  LayoutDashboard,
  MessageSquare,
  Users,
} from 'lucide-react';

import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Tabs } from '@/components/ui/tabs';
import { toast } from '@/components/ui/toast';
import {
  hasPermission,
  PERMISSIONS,
  useAuth,
} from '@/features/auth';
import { cn } from '@/lib/utils';

import { useArchiveProject, useProject } from '../hooks/use-projects';
import type { ProjectDetail as ProjectDetailData } from '../types/project.types';
import {
  formatProjectDate,
  formatProjectDateTime,
  projectStatusLabel,
} from '../utils/project-format';
import {
  isForbiddenError,
  isUnauthorizedError,
  getProjectsErrorMessage,
} from '../utils/project-errors';
import { ProjectDocuments } from './project-documents';
import {
  ProjectDetailErrorState,
  ProjectDetailSkeleton,
} from './projects-states';
import { ProjectTeam } from './project-team';

const STATUS_CLASSES: Record<ProjectDetailData['status'], string> = {
  PLANNING: 'bg-muted text-muted-foreground',
  IN_DEVELOPMENT: 'bg-info/10 text-info',
  ACTIVE: 'bg-success/10 text-success',
  COMPLETED: 'bg-primary/10 text-primary-hover',
  ARCHIVED: 'bg-warning/10 text-warning',
};

function DetailItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm leading-relaxed text-foreground">
        {children || <span className="text-muted-foreground">Not provided</span>}
      </dd>
    </div>
  );
}

function TechnologyList({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      {items.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={title}>
          {items.map((item) => (
            <li key={item}>
              <Badge variant="outline">{item}</Badge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">Not provided</p>
      )}
    </div>
  );
}

function ProjectOverview({ project }: { project: ProjectDetailData }) {
  return (
    <div className="space-y-4">
      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-foreground">About this project</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
          {project.detailedDescription || project.shortDescription}
        </p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <DetailItem label="Project type">{project.projectType}</DetailItem>
        </Card>
        <Card className="p-4">
          <DetailItem label="Status">
            {projectStatusLabel(project.status)}
          </DetailItem>
        </Card>
        <Card className="p-4">
          <DetailItem label="Start date">
            {formatProjectDate(project.startDate)}
          </DetailItem>
        </Card>
        <Card className="p-4">
          <DetailItem label="Target date">
            {formatProjectDate(project.endDate)}
          </DetailItem>
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <dl className="grid gap-5 sm:grid-cols-2">
          <DetailItem label="Team members">
            {project.members.length} assigned
          </DetailItem>
          <DetailItem label="Created">
            {formatProjectDateTime(project.createdAt)}
          </DetailItem>
        </dl>
      </Card>
    </div>
  );
}

function ProjectTechnical({ project }: { project: ProjectDetailData }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <TechnologyList
          title="Frontend technologies"
          items={project.frontendTechnologies}
        />
        <TechnologyList
          title="Backend technologies"
          items={project.backendTechnologies}
        />
      </div>

      <dl className="mt-8 grid gap-6 border-t border-border/70 pt-6 sm:grid-cols-2 xl:grid-cols-3">
        <DetailItem label="Database">{project.database}</DetailItem>
        <DetailItem label="ORM">{project.orm}</DetailItem>
        <DetailItem label="Infrastructure">{project.infrastructure}</DetailItem>
        <DetailItem label="API type">{project.apiType}</DetailItem>
        <DetailItem label="Authentication">
          {project.authenticationMethod}
        </DetailItem>
        <DetailItem label="Architecture">
          {project.architectureDescription}
        </DetailItem>
      </dl>

      <div className="mt-6 border-t border-border/70 pt-6">
        <DetailItem label="Additional technical notes">
          {project.additionalTechnicalNotes}
        </DetailItem>
      </div>
    </Card>
  );
}

function ProjectChatPlaceholder() {
  return (
    <Card className="flex flex-col items-center px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary-hover">
        <MessageSquare className="size-5" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-base font-semibold text-foreground">
        Project chat is coming soon
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        Dedicated conversations for this project are not available yet. Use
        general project chat in the meantime.
      </p>
      <ButtonLink href="/chat/projects" variant="outline" className="mt-6">
        Open general chat
      </ButtonLink>
    </Card>
  );
}

export function ProjectDetails({ projectId }: { projectId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const query = useProject(projectId);
  const archive = useArchiveProject();
  const [archiveOpen, setArchiveOpen] = useState(false);
  const canManage = hasPermission(user, PERMISSIONS.MANAGE_PROJECTS);

  if (query.isPending) return <ProjectDetailSkeleton />;

  const accessDenied =
    query.isError &&
    (isForbiddenError(query.error) || isUnauthorizedError(query.error));

  if (query.isError || !query.data) {
    return (
      <ProjectDetailErrorState
        error={query.error}
        onRetry={() => void query.refetch()}
        accessDenied={accessDenied}
      />
    );
  }

  const project = query.data;

  async function handleArchive() {
    try {
      await archive.mutateAsync(projectId);
      toast.success({
        title: 'Project archived',
        description: `${project.name} is now archived.`,
      });
      setArchiveOpen(false);
      router.push('/projects');
    } catch (error) {
      toast.error({
        title: 'Could not archive project',
        description: getProjectsErrorMessage(error),
      });
    }
  }

  return (
    <m.div
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.25, ease: 'easeOut' }}
    >
      <PageContainer width="wide">
        <PageHeader
          title={project.name}
          description={project.shortDescription}
          breadcrumbs={[
            { label: 'Workspace' },
            { label: 'Projects', href: '/projects' },
            { label: project.name },
          ]}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                className={cn(
                  'border-transparent',
                  STATUS_CLASSES[project.status],
                )}
              >
                {projectStatusLabel(project.status)}
              </Badge>
              {canManage && project.status !== 'ARCHIVED' ? (
                <Button
                  variant="outline"
                  leftIcon={Archive}
                  onClick={() => setArchiveOpen(true)}
                >
                  Archive
                </Button>
              ) : null}
            </div>
          }
        />

        <Tabs
          label="Project sections"
          defaultValue="overview"
          items={[
            {
              value: 'overview',
              label: 'Overview',
              icon: LayoutDashboard,
              content: <ProjectOverview project={project} />,
            },
            {
              value: 'technical',
              label: 'Technical Details',
              icon: Code2,
              content: <ProjectTechnical project={project} />,
            },
            {
              value: 'documents',
              label: 'Documents & Assets',
              icon: FileStack,
              content: (
                <ProjectDocuments projectId={projectId} canManage={canManage} />
              ),
            },
            {
              value: 'team',
              label: 'Team',
              icon: Users,
              content: (
                <ProjectTeam
                  projectId={projectId}
                  members={project.members}
                  canManage={canManage}
                />
              ),
            },
            {
              value: 'chat',
              label: 'Chat',
              icon: MessageSquare,
              content: <ProjectChatPlaceholder />,
            },
          ]}
        />

        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarDays className="size-3.5" aria-hidden="true" />
          Last updated {formatProjectDateTime(project.updatedAt)}
        </p>
      </PageContainer>

      <Dialog
        open={archiveOpen}
        onOpenChange={(open) => {
          if (!archive.isPending) setArchiveOpen(open);
        }}
        title="Archive project"
        description={`${project.name} will be marked as archived. Project access remains unchanged.`}
        footer={
          <>
            <Button
              variant="outline"
              disabled={archive.isPending}
              onClick={() => setArchiveOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={archive.isPending}
              onClick={() => void handleArchive()}
            >
              Archive project
            </Button>
          </>
        }
      />
    </m.div>
  );
}
