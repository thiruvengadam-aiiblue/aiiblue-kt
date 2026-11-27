'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Bell, ChevronDown, LogOut, User, Settings } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Logo } from '@/components/layout/logo';
import { cn } from '@/lib/utils';

type TopbarProps = {
  onMenuToggle?: () => void;
};

const dropdownVariants = {
  hidden: { opacity: 0, y: -8, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring' as const, stiffness: 300, damping: 25 } },
  exit: { opacity: 0, y: -4, scale: 0.95, transition: { duration: 0.15 } },
};

const itemVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: { opacity: 1, x: 0, transition: { type: 'spring' as const, stiffness: 100, damping: 15 } },
  exit: { opacity: 0, x: -5, transition: { duration: 0.1 } },
};

function DropdownItem({
  children,
  delay,
  onClick,
  className,
}: {
  children: React.ReactNode;
  delay: number;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <motion.button
      variants={itemVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      transition={{ delay }}
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors',
        'hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        className,
      )}
      role="menuitem"
    >
      {children}
    </motion.button>
  );
}

function NotificationItem({
  notification,
  delay,
}: {
  notification: { title: string; description: string; time: string; unread: boolean };
  delay: number;
}) {
  return (
    <motion.div
      variants={itemVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      transition={{ delay }}
      className={cn(
        'flex items-start gap-3 px-3 py-3 rounded-lg transition-colors',
        notification.unread ? 'bg-primary/5' : 'hover:bg-muted/50',
      )}
      role="menuitem"
    >
      <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', notification.unread ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground')}>
        <Bell className="size-4" aria-hidden="true" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn('text-sm font-medium truncate', notification.unread ? 'text-foreground' : 'text-muted-foreground')}>
          {notification.title}
        </p>
        <p className="text-xs text-muted-foreground truncate">{notification.description}</p>
        <p className="text-[11px] text-muted-foreground/70 mt-1">{notification.time}</p>
      </div>
      {notification.unread && (
        <span className="flex h-2 w-2 shrink-0 mt-2 rounded-full bg-primary" aria-label="Unread" />
      )}
    </motion.div>
  );
}

export function Topbar({ onMenuToggle }: TopbarProps) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const userButtonRef = useRef<HTMLButtonElement>(null);
  const notificationsButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setUserMenuOpen(false);
        setNotificationsOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const userMenuItems = [
    { label: 'Profile', href: '/settings', icon: User },
    { label: 'Settings', href: '/settings', icon: Settings },
    { label: 'Sign out', action: 'signout', icon: LogOut },
  ];

  const notificationItems = [
    { title: 'Welcome to AiiKT', description: 'Get started with your new workspace', time: 'Just now', unread: true },
    { title: 'AI Knowledge updated', description: 'New documents added to your project', time: '2 hours ago', unread: true },
    { title: 'Chat history synced', description: 'Your conversations are now backed up', time: 'Yesterday', unread: false },
  ];

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border/50 bg-background/80 backdrop-blur-lg px-4 text-sm text-foreground sm:px-6 lg:px-8">
      <div className="flex items-center gap-4">
        {onMenuToggle ? (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onMenuToggle}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface transition-colors md:hidden"
            aria-label="Open navigation menu"
            aria-expanded={false}
          >
            <Menu className="size-5" aria-hidden="true" />
          </motion.button>
        ) : null}

        <Link href="/" className="flex items-center gap-2" aria-label="AiiKT home">
          <Logo />
        </Link>
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />

        <AnimatePresence>
          {notificationsOpen && (
            <motion.div
              initial="hidden"
              animate="visible"
              exit="exit"
              variants={dropdownVariants}
              ref={notificationsRef}
              className="absolute right-0 z-50 mt-2 w-80 min-w-[20rem] rounded-lg border border-border bg-surface-elevated shadow-lg p-2 dark:border-white/[.145]"
              role="menu"
              aria-label="Notifications"
            >
              <div className="flex items-center justify-between px-2 py-2">
                <h3 className="font-semibold text-foreground">Notifications</h3>
                <button className="text-xs text-muted-foreground hover:text-foreground">Mark all read</button>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {notificationItems.map((notification, index) => (
                  <NotificationItem key={index} notification={notification} delay={index * 0.05} />
                ))}
              </div>
              <Link
                href="/notifications"
                className="block w-full text-center px-3 py-2 text-sm text-primary hover:bg-primary/5 rounded-lg transition-colors"
              >
                View all notifications
              </Link>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          ref={notificationsButtonRef}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setNotificationsOpen((open) => !open)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface transition-colors relative"
          aria-label="Notifications"
          aria-expanded={notificationsOpen}
          aria-haspopup="menu"
        >
          <Bell className="size-5" aria-hidden="true" />
          <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-danger text-[10px] font-medium text-danger-foreground">
            2
          </span>
        </motion.button>

        <AnimatePresence>
          {userMenuOpen && (
            <motion.div
              initial="hidden"
              animate="visible"
              exit="exit"
              variants={dropdownVariants}
              ref={userMenuRef}
              className="absolute right-0 z-50 mt-2 w-56 min-w-[12rem] rounded-lg border border-border bg-surface-elevated shadow-lg p-1 dark:border-white/[.145]"
              role="menu"
              aria-label="User menu"
            >
              <div className="px-3 py-2 border-b border-border">
                <p className="text-sm font-medium text-foreground truncate">Alex Johnson</p>
                <p className="text-xs text-muted-foreground truncate">alex@aiikt.com</p>
              </div>
              {userMenuItems.map((item, index) => (
                <DropdownItem
                  key={index}
                  delay={index * 0.05}
                  onClick={() => {
                    if (item.action === 'signout') {
                      // Handle sign out
                    } else if (item.href) {
                      window.location.href = item.href;
                    }
                    setUserMenuOpen(false);
                  }}
                >
                  <item.icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1 text-left">{item.label}</span>
                </DropdownItem>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          ref={userButtonRef}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setUserMenuOpen((open) => !open)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface transition-colors hidden md:flex"
          aria-label="User menu"
          aria-expanded={userMenuOpen}
          aria-haspopup="menu"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <User className="size-4" aria-hidden="true" />
          </div>
          <ChevronDown className="ml-1 size-4 text-muted-foreground" aria-hidden="true" />
        </motion.button>
      </div>
    </header>
  );
}