'use client';

import { BookOpen } from 'lucide-react';

import { cn } from '@/lib/utils';

export type LogoProps = {
  iconOnly?: boolean;
  compact?: boolean;
  className?: string;
};

export function Logo({ iconOnly = false, compact = false, className }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15"
        aria-hidden="true"
      >
        <BookOpen className="size-4" strokeWidth={2.1} />
      </span>
      {iconOnly ? null : (
        <span
          className={cn(
            'text-[15px] font-semibold tracking-[-0.02em] text-foreground',
            compact && 'hidden md:inline',
          )}
        >
          AiiKT
        </span>
      )}
    </span>
  );
}
