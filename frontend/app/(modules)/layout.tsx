import type { ReactNode } from 'react';

import { ProtectedAppShell } from '@/features/auth';

export default function ModulesLayout({ children }: { children: ReactNode }) {
  return <ProtectedAppShell>{children}</ProtectedAppShell>;
}
