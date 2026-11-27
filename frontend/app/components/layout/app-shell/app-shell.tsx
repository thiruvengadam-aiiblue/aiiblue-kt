'use client';

import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Topbar } from '@/components/layout/topbar';
import { Sidebar } from '@/components/layout/sidebar';

export type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;

    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  return (
    <div className="flex flex-col min-h-dvh overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-md focus:bg-background focus:text-foreground focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      <header className="flex-shrink-0 w-full">
        <Topbar onMenuToggle={() => setDrawerOpen((open) => !open)} />
      </header>
      <div className="flex-1 flex w-full overflow-x-hidden">
        <Sidebar open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        <main id="main-content" className="flex-1 flex w-full overflow-x-hidden">
          <div className="flex-1 w-full overflow-y-auto p-4 sm:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
