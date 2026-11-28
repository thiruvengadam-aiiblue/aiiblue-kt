import type { Metadata } from 'next';
import { createMetadata } from '@/lib/seo/seo';
import { Chat } from '@/features/chat';

export const metadata: Metadata = createMetadata({
  title: 'Project chats',
  description: 'Project-specific conversations in AiiKT.',
  path: '/chat/projects',
});

export default function ProjectChatsPage() {
  return <Chat />;
}
