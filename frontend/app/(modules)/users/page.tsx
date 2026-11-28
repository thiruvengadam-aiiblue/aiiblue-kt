import type { Metadata } from 'next';
import { Suspense } from 'react';

import { createMetadata } from '@/lib/seo/seo';
import { Users } from '@/features/users/components/users';
import { UsersSkeleton } from '@/features/users/components/users-states';

export const instant = false;

export const metadata: Metadata = createMetadata({
  title: 'Users',
  description: 'Manage users of the AiiKT platform.',
  path: '/users',
});

export default function UsersPage() {
  return (
    <Suspense fallback={<UsersSkeleton />}>
      <Users />
    </Suspense>
  );
}
