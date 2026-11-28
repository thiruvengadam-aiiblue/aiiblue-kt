import type { ComponentPropsWithoutRef } from 'react';

import { cn } from '@/lib/utils';

export type BadgeVariant = 'neutral' | 'primary' | 'outline';

export type BadgeProps = ComponentPropsWithoutRef<'span'> & {
  variant?: BadgeVariant;
};

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'border-border bg-muted text-foreground',
  primary: 'border-primary/20 bg-primary/10 text-primary-hover',
  outline: 'border-border bg-transparent text-muted-foreground',
};

export function Badge({
  variant = 'neutral',
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}
