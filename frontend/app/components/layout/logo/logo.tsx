'use client';

import { BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

export type LogoProps = {
  iconOnly?: boolean;
  className?: string;
};

export function Logo({ iconOnly = false, className }: LogoProps) {
  return (
    <span className={cn("flex items-center gap-2 font-semibold text-foreground", className)}>
      {iconOnly ? null : (
        <BookOpen className="size-5" aria-hidden="true" />
      )}
      {!iconOnly && <span>AiiKT</span>}
    </span>
  );
}
