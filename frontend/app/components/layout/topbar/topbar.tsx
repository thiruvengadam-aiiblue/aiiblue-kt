'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import {
  ChevronDown,
  LogOut,
  Menu,
  Settings,
  User,
  type LucideIcon,
} from 'lucide-react';

import { Logo } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { cn } from '@/lib/utils';

export type TopbarUser = {
  fullName: string;
  email: string;
};

export type TopbarProps = {
  onMenuToggle?: () => void;
  menuOpen?: boolean;
  user?: TopbarUser | null;
  onSignOut?: () => void;
};

type UserMenuItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
  onSelect?: () => void;
};

const dropdownVariants = {
  hidden: { opacity: 0, y: -6, scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -4, scale: 0.98 },
};

function getInitials(fullName: string): string {
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return initials || 'A';
}

function UserMenuLink({
  item,
  onSelect,
}: {
  item: UserMenuItem;
  onSelect: () => void;
}) {
  const classes = cn(
    'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground',
    'transition-colors hover:bg-muted hover:text-foreground',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
  );
  const Icon = item.icon;

  if (item.href) {
    return (
      <Link href={item.href} onClick={onSelect} className={classes} role="menuitem">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <span>{item.label}</span>
      </Link>
    );
  }

  return (
    <button type="button" onClick={onSelect} className={classes} role="menuitem">
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </button>
  );
}

function UserMenu({
  user,
  onSignOut,
}: {
  user?: TopbarUser | null;
  onSignOut?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const items: UserMenuItem[] = [
    { label: 'Profile', href: '/settings', icon: User },
    { label: 'Settings', href: '/settings', icon: Settings },
    ...(onSignOut
      ? [{ label: 'Sign out', icon: LogOut, onSelect: onSignOut }]
      : []),
  ];

  const displayName = user?.fullName ?? 'Account';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="User menu"
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          'flex h-9 items-center gap-2 rounded-lg pl-1 pr-1.5 text-sm text-foreground',
          'transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2',
          'focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        )}
      >
        <span
          className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-[11px] font-semibold text-primary"
          aria-hidden="true"
        >
          {getInitials(displayName)}
        </span>
        <span className="hidden max-w-32 truncate font-medium sm:block">
          {displayName}
        </span>
        <ChevronDown
          className={cn(
            'hidden size-3.5 text-muted-foreground transition-transform sm:block',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open ? (
          <m.div
            role="menu"
            aria-label="User menu"
            variants={dropdownVariants}
            initial={reduceMotion ? false : 'hidden'}
            animate="visible"
            exit="exit"
            transition={{ duration: reduceMotion ? 0 : 0.15, ease: 'easeOut' }}
            className={cn(
              'absolute right-0 top-[calc(100%+0.5rem)] z-50 w-60 rounded-xl border border-border',
              'bg-surface-elevated p-1.5 shadow-lg shadow-foreground/[0.04]',
            )}
          >
            <div className="border-b border-border px-2.5 pb-2 pt-1.5">
              <p className="truncate text-sm font-medium text-foreground">
                {displayName}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user?.email ?? ''}
              </p>
            </div>
            <ul className="pt-1.5" role="list">
              {items.map((item) => (
                <li key={item.label} role="none">
                  <UserMenuLink
                    item={item}
                    onSelect={() => {
                      item.onSelect?.();
                      setOpen(false);
                    }}
                  />
                </li>
              ))}
            </ul>
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function Topbar({ onMenuToggle, menuOpen = false, user, onSignOut }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border/70 bg-background/90 px-4 backdrop-blur-md sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        {onMenuToggle ? (
          <button
            type="button"
            onClick={onMenuToggle}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            aria-controls="app-sidebar"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        ) : null}
        <Link
          href="/"
          aria-label="AiiKT home"
          className="flex min-w-0 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Logo />
        </Link>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <ThemeToggle />
        <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden="true" />
        <UserMenu user={user} onSignOut={onSignOut} />
      </div>
    </header>
  );
}
