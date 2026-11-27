'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain,
  LayoutDashboard,
  MessageSquare,
  Settings,
  type LucideIcon,
  Users,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/layout/logo';

type NavItem = {
  name: string;
  href: string;
  icon: LucideIcon;
};

type NavGroup = {
  group: string;
  items: NavItem[];
};

const NAVIGATION: NavGroup[] = [
  {
    group: 'Workspace',
    items: [
      { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { name: 'Chat', href: '/chat', icon: MessageSquare },
      { name: 'AI Knowledge', href: '/ai-knowledge', icon: Brain },
    ],
  },
  {
    group: 'Administration',
    items: [
      { name: 'Users', href: '/users', icon: Users },
      { name: 'Settings', href: '/settings', icon: Settings },
    ],
  },
];

export type SidebarProps = {
  open?: boolean;
  onClose?: () => void;
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0, transition: { type: 'spring' as const, stiffness: 100, damping: 15 } },
  exit: { opacity: 0, x: -10, transition: { duration: 0.15 } },
  hover: { x: 4 },
  tap: { scale: 0.98 },
};

const sectionVariants = {
  hidden: { opacity: 0, y: -10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  exit: { opacity: 0, y: -5, transition: { duration: 0.2 } },
};

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

function NavLink({
  href,
  children,
  isActive,
  delay,
  onClose,
}: {
  href: string;
  children: React.ReactNode;
  isActive: boolean;
  delay: number;
  onClose?: () => void;
}) {
  return (
    <motion.div
      variants={itemVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      whileHover="hover"
      whileTap="tap"
      transition={{ delay }}
      role="link"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          window.location.href = href;
        }
      }}
      onClick={() => {
        window.location.href = href;
        onClose?.();
      }}
      className={cn(
        'relative flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-all duration-200',
        isActive
          ? 'bg-primary/10 text-primary font-medium cursor-default'
          : 'text-muted-foreground hover:bg-surface-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface cursor-pointer',
      )}
      aria-current={isActive ? 'page' : undefined}
    >
      {children}
    </motion.div>
  );
}

export function Sidebar({ open = false, onClose }: SidebarProps) {
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose?.();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={overlayVariants}
            className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm md:hidden"
            onClick={onClose}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>
      <nav
        aria-label="Main navigation"
        className={cn(
          'flex flex-col w-64 border-r border-border bg-surface z-50',
          'md:relative md:flex-shrink-0',
          'fixed inset-y-0 left-0 -translate-x-full transition-transform duration-300 ease-in-out',
          open && 'translate-x-0',
          'md:translate-x-0 md:static',
          !open ? 'pointer-events-none' : 'pointer-events-auto',
          'md:pointer-events-auto',
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <Logo />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={open ? 'open' : 'closed'}
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={sectionVariants}
            className="flex-1 overflow-y-auto px-3 py-4 space-y-6"
            role="navigation"
            aria-label="Main menu"
          >
            {NAVIGATION.map((group, groupIndex) => (
              <section key={group.group}>
                <h2 className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.group}
                </h2>
                <ul className="space-y-1" role="list">
                  {group.items.map((item, itemIndex) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    const delay = (groupIndex * group.items.length + itemIndex) * 0.03;

                    return (
                      <li key={item.href}>
                        <NavLink
                          href={item.href}
                          isActive={isActive}
                          delay={delay}
                          onClose={onClose}
                        >
                          <span className="flex items-center justify-center size-5 shrink-0" aria-hidden="true">
                            <Icon className="size-5" />
                          </span>
                          <span className="truncate flex-1">{item.name}</span>
                          <AnimatePresence>
                            {isActive && (
                              <motion.span
                                initial={{ width: 0, opacity: 0 }}
                                animate={{ width: 3, opacity: 1 }}
                                exit={{ width: 0, opacity: 0 }}
                                transition={{ type: 'spring' as const, stiffness: 300, damping: 20 }}
                                className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-[3px] rounded-r-full bg-primary"
                                aria-hidden="true"
                              />
                            )}
                          </AnimatePresence>
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </motion.div>
        </AnimatePresence>

        <div className="border-t border-border p-4">
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-muted/50">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary" aria-hidden="true">
              <Brain className="size-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-foreground truncate">AiiKT Pro</p>
              <p className="text-[11px] text-muted-foreground truncate">Upgrade for unlimited access</p>
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-background transition-colors"
              aria-label="Upgrade to Pro"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </motion.button>
          </div>
        </div>
      </nav>
    </>
  );
}