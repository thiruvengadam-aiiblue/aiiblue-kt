import type { ComponentPropsWithoutRef } from 'react';

import { cn } from '@/lib/utils';

export type CardProps = ComponentPropsWithoutRef<'section'>;

export function Card({ className, ...props }: CardProps) {
  return (
    <section
      className={cn(
        'rounded-lg border border-border bg-surface-elevated shadow-sm shadow-foreground/[0.04]',
        className,
      )}
      {...props}
    />
  );
}
