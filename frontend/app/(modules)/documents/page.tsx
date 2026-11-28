import type { Metadata } from 'next';
import { createMetadata } from '@/lib/seo/seo';
import { AIKnowledge } from '@/features/ai-knowledge';

export const metadata: Metadata = createMetadata({
  title: 'Documents',
  description: 'Manage project documents in AiiKT.',
  path: '/documents',
});

export default function DocumentsPage() {
  return <AIKnowledge />;
}
