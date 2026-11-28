"use client";

import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircle,
  AlertTriangle,
  CircleCheck,
  Info,
  X,
  type LucideIcon,
} from "lucide-react";
import { Toaster, toast as sonnerToast, type ExternalToast } from "sonner";

import "sonner/dist/styles.css";

import { useThemePreference } from "@/hooks/use-theme-preference";
import { cn } from "@/lib/utils";

export type ToastVariant = "success" | "error" | "warning" | "info";
export type ToastHandle = string | number;
export type ToastPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "top-center"
  | "bottom-center";

export type ToastOptions = {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
  className?: string;
};

export type ToastProps = {
  position?: ToastPosition;
  visibleToasts?: number;
  className?: string;
};

export const DEFAULT_TOAST_DURATION = 4000;

type VariantStyle = {
  icon: LucideIcon;
  iconClasses: string;
};

const variantStyles: Record<ToastVariant, VariantStyle> = {
  success: {
    icon: CircleCheck,
    iconClasses: "bg-success text-success-foreground",
  },
  error: {
    icon: AlertCircle,
    iconClasses: "bg-danger text-danger-foreground",
  },
  warning: {
    icon: AlertTriangle,
    iconClasses: "bg-warning text-warning-foreground",
  },
  info: {
    icon: Info,
    iconClasses: "bg-info text-info-foreground",
  },
};

export type ToastCardProps = ToastOptions & {
  id: ToastHandle;
  onDismiss?: (id: ToastHandle) => void;
};

/**
 * Visible toast body. Sonner owns the portal, stack and live region; this
 * component adds the AiiKT styling and a timer that can pause on hover/focus.
 */
export function ToastCard({
  id,
  title,
  description,
  variant = "info",
  duration = DEFAULT_TOAST_DURATION,
  className,
  onDismiss = sonnerToast.dismiss,
}: ToastCardProps) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const remainingRef = useRef(duration);
  const startedAtRef = useRef<number | null>(null);
  const paused = hovered || focused;
  const { icon: Icon, iconClasses } = variantStyles[variant];

  useEffect(() => {
    remainingRef.current = duration;
  }, [duration]);

  useEffect(() => {
    if (duration === Infinity || paused) return;

    startedAtRef.current = Date.now();
    const timer = setTimeout(() => {
      startedAtRef.current = null;
      onDismiss(id);
    }, remainingRef.current);

    return () => {
      clearTimeout(timer);
      if (startedAtRef.current !== null) {
        remainingRef.current = Math.max(
          0,
          remainingRef.current - (Date.now() - startedAtRef.current),
        );
        startedAtRef.current = null;
      }
    };
  }, [duration, id, onDismiss, paused]);

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    const next = event.relatedTarget instanceof Node ? event.relatedTarget : null;
    if (!event.currentTarget.contains(next)) setFocused(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onDismiss(id);
    }
  }

  return (
    <div
      data-variant={variant}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border border-border bg-surface-elevated p-4 shadow-lg shadow-foreground/[0.04]",
        "transition-colors motion-reduce:transition-none",
        className,
      )}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={handleBlur}
      onKeyDown={handleKeyDown}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-lg",
          iconClasses,
        )}
      >
        <Icon className="size-4" />
      </span>

      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm font-semibold leading-snug text-foreground">
          {title}
        </p>
        {description ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>

      <button
        type="button"
        aria-label={`Dismiss notification: ${title}`}
        onClick={() => onDismiss(id)}
        className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function show(options: ToastOptions): ToastHandle {
  const { variant = "info", duration = DEFAULT_TOAST_DURATION, ...rest } = options;
  const sonnerOptions: ExternalToast = {
    duration: Infinity,
    unstyled: true,
    closeButton: false,
    dismissible: true,
  };

  return sonnerToast.custom(
    (id) => (
      <ToastCard
        id={id}
        variant={variant}
        duration={duration}
        {...rest}
      />
    ),
    sonnerOptions,
  );
}

type VariantToast = (options: Omit<ToastOptions, "variant">) => ToastHandle;

function withVariant(variant: ToastVariant): VariantToast {
  return (options) => show({ ...options, variant });
}

export const toast = {
  show,
  success: withVariant("success"),
  error: withVariant("error"),
  warning: withVariant("warning"),
  info: withVariant("info"),
  dismiss: (id?: ToastHandle) => sonnerToast.dismiss(id),
};

/** Mount once near the root. Sonner handles the portal, stack and live region. */
export function Toast({
  position = "bottom-right",
  visibleToasts = 3,
  className,
}: ToastProps) {
  const { resolved } = useThemePreference();

  return (
    <Toaster
      theme={resolved}
      position={position}
      visibleToasts={visibleToasts}
      closeButton={false}
      gap={10}
      offset={16}
      mobileOffset={16}
      containerAriaLabel="Notifications"
      toastOptions={{
        unstyled: true,
        duration: Infinity,
        classNames: { toast: "w-full" },
      }}
      className={cn("font-sans", className)}
    />
  );
}

Toast.displayName = "Toast";
ToastCard.displayName = "ToastCard";
