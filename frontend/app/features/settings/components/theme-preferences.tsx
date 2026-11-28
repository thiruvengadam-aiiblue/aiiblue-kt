"use client";

import { m, useReducedMotion } from "framer-motion";
import { Check, Monitor, Moon, Sun, type LucideIcon } from "lucide-react";

import {
  useThemePreference,
  type ThemePreference,
} from "@/hooks/use-theme-preference";
import { cn } from "@/lib/utils";

type ThemeOption = {
  value: ThemePreference;
  label: string;
  description: string;
  icon: LucideIcon;
};

const THEME_OPTIONS: readonly ThemeOption[] = [
  {
    value: "system",
    label: "System",
    description: "Follow your device setting",
    icon: Monitor,
  },
  {
    value: "light",
    label: "Light",
    description: "Always use the light theme",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Dark",
    description: "Always use the dark theme",
    icon: Moon,
  },
];

export function ThemePreferences() {
  const { preference, setPreference } = useThemePreference();
  const reduceMotion = useReducedMotion();

  return (
    <fieldset>
      <legend className="text-base font-semibold text-foreground">Theme</legend>
      <p className="mt-1 text-sm text-muted-foreground">
        Choose how AiiKT appears on this device. Changes are saved automatically.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {THEME_OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = preference === option.value;

          return (
            <label
              key={option.value}
              className={cn(
                "relative flex cursor-pointer flex-col gap-2 rounded-xl border p-4 transition-colors",
                "focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
                selected
                  ? "border-primary/50 bg-primary/5"
                  : "border-border bg-surface-elevated hover:border-primary/30 hover:bg-muted/40",
              )}
            >
              <input
                type="radio"
                name="theme-preference"
                value={option.value}
                checked={selected}
                onChange={() => setPreference(option.value)}
                className="sr-only"
              />
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg",
                  selected
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-medium text-foreground">
                {option.label}
              </span>
              <span className="text-xs leading-relaxed text-muted-foreground">
                {option.description}
              </span>
              {selected ? (
                <m.span
                  aria-hidden="true"
                  className="absolute top-3 right-3 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground"
                  initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: reduceMotion ? 0 : 0.16, ease: "easeOut" }}
                >
                  <Check className="size-3" strokeWidth={3} />
                </m.span>
              ) : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
