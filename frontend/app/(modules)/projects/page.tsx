import type { Metadata } from 'next';
import { Suspense } from 'react';

import { createMetadata } from '@/lib/seo/seo';
import { Projects } from '@/features/projects/components/projects';
import { ProjectsSkeleton } from '@/features/projects/components/projects-states';

export const instant = false;

export const metadata: Metadata = createMetadata({
  title: 'Projects',
  description: 'Manage and follow AiiKT projects.',
  path: '/projects',
});

export default function ProjectsPage() {
  return (
    <Suspense fallback={<ProjectsSkeleton />}>
      <Projects />
    </Suspense>
  );
}
