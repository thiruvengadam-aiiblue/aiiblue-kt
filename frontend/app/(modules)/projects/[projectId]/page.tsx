import type { Metadata } from 'next';

import { createMetadata } from '@/lib/seo/seo';
import { ProjectDetails } from '@/features/projects/components/project-details';

export const instant = false;

export const metadata: Metadata = createMetadata({
  title: 'Project details',
  description: 'View project details, files, team, and technical information.',
  path: '/projects',
  noIndex: true,
});

type ProjectDetailPageProps = {
  params: Promise<{ projectId: string }>;
};

export default async function ProjectDetailPage({
  params,
}: ProjectDetailPageProps) {
  const { projectId } = await params;
  return <ProjectDetails projectId={projectId} />;
}
