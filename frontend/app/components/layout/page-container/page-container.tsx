import type { ComponentPropsWithoutRef } from 'react';

import { cn } from '@/lib/utils';

export type PageWidth = 'default' | 'wide' | 'full';

export type PageContainerProps = ComponentPropsWithoutRef<'div'> & {
  /** Maximum content width. Use `full` for edge-to-edge pages such as Chat. */
  width?: PageWidth;
};

const WIDTH_CLASSES: Record<PageWidth, string> = {
  default: 'max-w-6xl',
  wide: 'max-w-7xl',
  full: 'max-w-none',
};

export function PageContainer({
  width = 'default',
  className,
  children,
  ...props
}: PageContainerProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full space-y-6 px-4 py-6 text-foreground sm:px-6 sm:py-8 lg:px-8',
        WIDTH_CLASSES[width],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
