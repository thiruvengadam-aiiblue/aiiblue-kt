'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  X,
  type LucideIcon,
} from 'lucide-react';

import { Logo } from '@/components/layout/logo';
import { cn } from '@/lib/utils';

export type SidebarNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export type SidebarNavGroup = {
  label: string;
  items: SidebarNavItem[];
};

export type SidebarProps = {
  open?: boolean;
  collapsed?: boolean;
  onClose?: () => void;
  onCollapseToggle?: () => void;
  groups?: SidebarNavGroup[];
};

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({
  href,
  label,
  icon: Icon,
  isActive,
  collapsed,
  onClose,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  isActive: boolean;
  collapsed: boolean;
  onClose?: () => void;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <li>
      <Link
        href={href}
        onClick={onClose}
        aria-current={isActive ? 'page' : undefined}
        aria-label={collapsed ? label : undefined}
        className={cn(
          'group relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium',
          'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          collapsed && 'md:justify-center md:px-0',
          isActive
            ? 'bg-primary/10 text-primary-hover'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        )}
      >
        <AnimatePresence initial={false}>
          {isActive ? (
            <m.span
              aria-hidden="true"
              className="absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-r-full bg-primary"
              initial={{ opacity: 0, scaleY: 0.5 }}
              animate={{ opacity: 1, scaleY: 1 }}
              exit={{ opacity: 0, scaleY: 0.5 }}
              transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
            />
          ) : null}
        </AnimatePresence>
        <Icon className="size-[18px] shrink-0" aria-hidden="true" />
        <span className={cn('truncate', collapsed && 'md:hidden')}>{label}</span>
      </Link>
    </li>
  );
}

export function Sidebar({
  open = false,
  collapsed = false,
  onClose,
  onCollapseToggle,
  groups = [],
}: SidebarProps) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose?.();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  return (
    <>
      <AnimatePresence>
        {open ? (
          <m.div
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[2px] md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.16 }}
            onClick={onClose}
          />
        ) : null}
      </AnimatePresence>

      <aside
        id="app-sidebar"
        aria-label="Sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface',
          'transition-[width,transform] duration-200 ease-out md:static md:z-auto md:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
          collapsed ? 'md:w-[4.75rem]' : 'md:w-64',
          !open && 'invisible pointer-events-none md:visible md:pointer-events-auto',
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border px-4">
          <Logo compact={collapsed} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <nav
          aria-label="Main navigation"
          className={cn(
            'min-h-0 flex-1 overflow-y-auto px-3 py-5',
            collapsed && 'md:px-2',
          )}
        >
          {groups.map((group, groupIndex) => (
            <section
              key={group.label}
              aria-labelledby={`sidebar-section-${groupIndex}`}
              className={groupIndex > 0 ? 'mt-6' : undefined}
            >
              <h2
                id={`sidebar-section-${groupIndex}`}
                className={cn(
                  'mb-2 px-3 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground',
                  collapsed && 'md:hidden',
                )}
              >
                {group.label}
              </h2>
              <ul className="space-y-1" role="list">
                {group.items.map((item) => (
                  <NavLink
                    key={item.href}
                    href={item.href}
                    label={item.label}
                    icon={item.icon}
                    isActive={isActivePath(pathname, item.href)}
                    collapsed={collapsed}
                    onClose={onClose}
                  />
                ))}
              </ul>
            </section>
          ))}
        </nav>

        <div className="shrink-0 border-t border-border p-3">
          <div
            className={cn(
              'flex items-center gap-2 rounded-lg bg-muted/60 px-2.5 py-2',
              collapsed && 'md:justify-center md:px-0',
            )}
          >
            <span
              className="size-1.5 shrink-0 rounded-full bg-success"
              aria-hidden="true"
            />
            <div className={cn('min-w-0', collapsed && 'md:hidden')}>
              <p className="truncate text-xs font-medium text-foreground">
                AiiKT workspace
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                Internal access
              </p>
            </div>
          </div>
          {onCollapseToggle ? (
            <button
              type="button"
              onClick={onCollapseToggle}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              className={cn(
                'mt-2 hidden h-9 w-full items-center gap-2 rounded-lg px-2.5 text-xs font-medium text-muted-foreground md:flex',
                'transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                collapsed && 'md:justify-center md:px-0',
              )}
            >
              {collapsed ? (
                <ChevronRight className="size-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="size-4" aria-hidden="true" />
              )}
              {!collapsed ? <span>Collapse</span> : null}
            </button>
          ) : null}
        </div>
      </aside>
    </>
  );
}
