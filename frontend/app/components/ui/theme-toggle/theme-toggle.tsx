"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react";
import { useTheme } from "next-themes";
import { Check, Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ThemeOption = "light" | "dark" | "system";

export interface ThemeToggleProps {
  className?: string;
}

interface ThemeOptionConfig {
  value: ThemeOption;
  label: string;
  icon: LucideIcon;
}

const THEME_OPTIONS: ThemeOptionConfig[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

function subscribeToMount() {
  return () => {};
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribeToMount,
    () => true,
    () => false,
  );
  const [open, setOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pendingFocus = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (!open || pendingFocus.current === null) return;
    itemRefs.current[pendingFocus.current]?.focus();
    pendingFocus.current = null;
  }, [open]);

  const selected: ThemeOption = mounted
    ? (theme as ThemeOption | undefined) ?? "system"
    : "system";
  const selectedConfig =
    THEME_OPTIONS.find((option) => option.value === selected) ?? THEME_OPTIONS[2];
  const SelectedIcon = selectedConfig.icon;

  function select(value: ThemeOption) {
    setTheme(value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const index = event.key === "ArrowDown" ? 0 : THEME_OPTIONS.length - 1;
      if (open) {
        itemRefs.current[index]?.focus();
      } else {
        pendingFocus.current = index;
        setOpen(true);
      }
    }
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = itemRefs.current.findIndex(
      (element) => element === document.activeElement,
    );

    switch (event.key) {
      case "Escape":
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        break;
      case "ArrowDown":
        event.preventDefault();
        itemRefs.current[
          (currentIndex + 1) % THEME_OPTIONS.length
        ]?.focus();
        break;
      case "ArrowUp":
        event.preventDefault();
        itemRefs.current[
          (currentIndex - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length
        ]?.focus();
        break;
      case "Home":
        event.preventDefault();
        itemRefs.current[0]?.focus();
        break;
      case "End":
        event.preventDefault();
        itemRefs.current[THEME_OPTIONS.length - 1]?.focus();
        break;
      default:
        break;
    }
  }

  return (
    <div ref={containerRef} className={cn("relative inline-block", className)}>
      <Button
        ref={triggerRef}
        variant="outline"
        size="md"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Open theme menu (current: ${selectedConfig.label})`}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={handleTriggerKeyDown}
        className="w-10 px-0"
      >
        {mounted ? (
          <SelectedIcon size={18} aria-hidden="true" />
        ) : (
          <Sun size={18} aria-hidden="true" />
        )}
      </Button>

      {open ? (
        <div
          role="menu"
          aria-label="Theme"
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 z-50 mt-2 min-w-[10rem] rounded-md border border-black/[.08] bg-surface-elevated p-1 shadow-sm dark:border-white/[.145]"
        >
          {THEME_OPTIONS.map((option, index) => {
            const Icon = option.icon;
            const isSelected = selected === option.value;
            return (
              <Button
                key={option.value}
                ref={(element) => {
                  itemRefs.current[index] = element;
                }}
                variant="ghost"
                size="sm"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => select(option.value)}
                className="w-full justify-start gap-2 px-2"
              >
                <Icon size={16} aria-hidden="true" />
                <span className="flex-1 text-left">{option.label}</span>
                {isSelected ? (
                  <Check size={16} aria-hidden="true" className="text-primary" />
                ) : null}
              </Button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}