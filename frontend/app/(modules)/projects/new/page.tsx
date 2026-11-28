import type { Metadata } from 'next';

import { createMetadata } from '@/lib/seo/seo';
import { ProjectWizard } from '@/features/projects/components/project-wizard';

export const instant = false;

export const metadata: Metadata = createMetadata({
  title: 'Create project',
  description: 'Create a new AiiKT project workspace.',
  path: '/projects/new',
  noIndex: true,
});

export default function NewProjectPage() {
  return <ProjectWizard />;
}
