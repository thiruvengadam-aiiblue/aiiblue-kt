import { ArrowUpRight, CalendarDays, Layers3 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

import type { Project } from '../types/project.types';
import {
  formatProjectDate,
  formatProjectDateTime,
  projectStatusLabel,
} from '../utils/project-format';

const STATUS_CLASSES: Record<Project['status'], string> = {
  PLANNING: 'bg-muted text-muted-foreground',
  IN_DEVELOPMENT: 'bg-info/10 text-info',
  ACTIVE: 'bg-success/10 text-success',
  COMPLETED: 'bg-primary/10 text-primary-hover',
  ARCHIVED: 'bg-warning/10 text-warning',
};

export function ProjectCard({ project }: { project: Project }) {
  const technologies = [
    ...project.frontendTechnologies,
    ...project.backendTechnologies,
  ].slice(0, 3);

  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {project.projectType}
            </p>
            <h3 className="mt-2 truncate text-base font-semibold text-foreground">
              {project.name}
            </h3>
          </div>
          <Badge
            className={cn('shrink-0 border-transparent', STATUS_CLASSES[project.status])}
          >
            {projectStatusLabel(project.status)}
          </Badge>
        </div>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {project.shortDescription}
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-3 text-xs">
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <CalendarDays className="size-3.5" aria-hidden="true" />
              Started
            </dt>
            <dd className="mt-1 truncate font-medium text-foreground">
              {formatProjectDate(project.startDate)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <Layers3 className="size-3.5" aria-hidden="true" />
              Updated
            </dt>
            <dd className="mt-1 truncate font-medium text-foreground">
              {formatProjectDateTime(project.updatedAt)}
            </dd>
          </div>
        </dl>

        {technologies.length > 0 ? (
          <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Technologies">
            {technologies.map((technology) => (
              <li
                key={technology}
                className="rounded-md border border-border/70 bg-surface px-2 py-1 text-[11px] font-medium text-muted-foreground"
              >
                {technology}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="flex items-center justify-between border-t border-border/70 bg-surface/50 px-5 py-3.5">
        <span className="text-[11px] text-muted-foreground">
          {formatProjectDate(project.endDate)} target
        </span>
        <ButtonLink
          href={`/projects/${project.id}`}
          variant="ghost"
          size="sm"
          rightIcon={ArrowUpRight}
          aria-label={`Open ${project.name}`}
        >
          Open
        </ButtonLink>
      </div>
    </Card>
  );
}
