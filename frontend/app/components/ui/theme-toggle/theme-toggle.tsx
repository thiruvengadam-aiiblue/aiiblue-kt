"use client";

import { m, useReducedMotion } from "framer-motion";
import { Moon, Sun } from "lucide-react";

import {
  useThemePreference,
  type ThemePreference,
} from "@/hooks/use-theme-preference";
import { cn } from "@/lib/utils";

export type ThemeOption = ThemePreference;

export type ThemeToggleProps = {
  className?: string;
};

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolved, toggle } = useThemePreference();
  const reduceMotion = useReducedMotion();
  const isDark = resolved === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark theme"
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggle}
      className={cn(
        "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border border-border bg-muted p-0.5",
        "text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "active:scale-[0.97]",
        className,
      )}
    >
      <m.span
        aria-hidden="true"
        className="absolute top-0.5 left-0.5 size-6 rounded-full bg-surface-elevated shadow-sm ring-1 ring-border/60"
        animate={{ x: isDark ? 24 : 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.18, ease: "easeOut" }}
      />
      <span
        className={cn(
          "relative z-10 flex size-6 items-center justify-center rounded-full transition-colors",
          !isDark && "text-foreground",
        )}
      >
        <Sun className="size-3.5" aria-hidden="true" />
      </span>
      <span
        className={cn(
          "relative z-10 flex size-6 items-center justify-center rounded-full transition-colors",
          isDark && "text-foreground",
        )}
      >
        <Moon className="size-3.5" aria-hidden="true" />
      </span>
    </button>
  );
}
