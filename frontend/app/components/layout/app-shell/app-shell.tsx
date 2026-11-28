'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

import { Sidebar } from '@/components/layout/sidebar';
import { Topbar } from '@/components/layout/topbar';

export type AppShellNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export type AppShellNavGroup = {
  label: string;
  items: AppShellNavItem[];
};

export type AppShellUser = {
  fullName: string;
  email: string;
};

export type AppShellProps = {
  children: ReactNode;
  groups?: AppShellNavGroup[];
  user?: AppShellUser | null;
  onSignOut?: () => void;
};

export function AppShell({ children, groups, user, onSignOut }: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-60 focus:rounded-md focus:bg-surface-elevated focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-md focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>

      <div className="shrink-0">
        <Topbar
          onMenuToggle={() => setDrawerOpen((open) => !open)}
          menuOpen={drawerOpen}
          user={user}
          onSignOut={onSignOut}
        />
      </div>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          groups={groups}
          open={drawerOpen}
          collapsed={collapsed}
          onClose={() => setDrawerOpen(false)}
          onCollapseToggle={() => setCollapsed((value) => !value)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 overflow-y-auto focus:outline-none"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
