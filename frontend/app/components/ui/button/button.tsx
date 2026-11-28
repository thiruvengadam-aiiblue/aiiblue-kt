import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import Link from 'next/link';
import { Loader2, type LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive';

type ButtonSize = 'sm' | 'md' | 'lg';

type SharedButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: LucideIcon;
  rightIcon?: LucideIcon;
  children?: ReactNode;
};

export type ButtonProps = ComponentPropsWithoutRef<'button'> &
  SharedButtonProps & {
    loading?: boolean;
  };

export type ButtonLinkProps = Omit<
  ComponentPropsWithoutRef<typeof Link>,
  'className'
> &
  SharedButtonProps & {
    className?: string;
  };

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-primary-foreground hover:bg-primary-pressed active:bg-primary-pressed',
  secondary: 'bg-muted text-foreground hover:bg-muted/80 active:bg-muted/80',
  outline: 'border border-border bg-transparent hover:bg-muted active:bg-muted/80',
  ghost: 'bg-transparent hover:bg-muted active:bg-muted/80',
  destructive:
    'bg-danger text-danger-foreground hover:bg-danger-hover active:bg-danger-hover focus-visible:ring-danger',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
};

const iconSizeClasses: Record<ButtonSize, number> = {
  sm: 16,
  md: 18,
  lg: 20,
};

function buttonClassName({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  return cn(
    'inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50',
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      leftIcon: LeftIcon,
      rightIcon: RightIcon,
      children,
      className,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={buttonClassName({ variant, size, className })}
        {...props}
      >
        {loading ? (
          <Loader2
            className="animate-spin"
            size={iconSizeClasses[size]}
            aria-hidden="true"
          />
        ) : LeftIcon ? (
          <LeftIcon size={iconSizeClasses[size]} aria-hidden="true" />
        ) : null}
        {children}
        {RightIcon && !loading ? (
          <RightIcon size={iconSizeClasses[size]} aria-hidden="true" />
        ) : null}
      </button>
    );
  },
);

Button.displayName = 'Button';

export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      leftIcon: LeftIcon,
      rightIcon: RightIcon,
      children,
      className,
      ...props
    },
    ref,
  ) => {
    return (
      <Link
        ref={ref}
        className={buttonClassName({ variant, size, className })}
        {...props}
      >
        {LeftIcon ? (
          <LeftIcon size={iconSizeClasses[size]} aria-hidden="true" />
        ) : null}
        {children}
        {RightIcon ? (
          <RightIcon size={iconSizeClasses[size]} aria-hidden="true" />
        ) : null}
      </Link>
    );
  },
);

ButtonLink.displayName = 'ButtonLink';
