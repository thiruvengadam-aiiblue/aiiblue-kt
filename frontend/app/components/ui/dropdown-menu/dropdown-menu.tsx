"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { ChevronDown, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type DropdownMenuItem = {
  label: string;
  icon?: LucideIcon;
  href?: string;
  onSelect?: () => void;
  disabled?: boolean;
  destructive?: boolean;
};

export type DropdownMenuProps = {
  label: string;
  trigger: ReactNode;
  items: readonly DropdownMenuItem[];
  align?: "start" | "end";
  className?: string;
};

const menuVariants = {
  hidden: { opacity: 0, y: -6, scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -4, scale: 0.98 },
};

function firstEnabledIndex(items: readonly DropdownMenuItem[]): number {
  return items.findIndex((item) => !item.disabled);
}

function lastEnabledIndex(items: readonly DropdownMenuItem[]): number {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    if (!items[index]?.disabled) return index;
  }
  return -1;
}

function nextEnabledIndex(
  items: readonly DropdownMenuItem[],
  current: number,
  direction: 1 | -1,
): number {
  if (items.length === 0) return -1;

  let index = current;
  for (let step = 0; step < items.length; step += 1) {
    index = (index + direction + items.length) % items.length;
    if (!items[index]?.disabled) return index;
  }
  return -1;
}

export function DropdownMenu({
  label,
  trigger,
  items,
  align = "start",
  className,
}: DropdownMenuProps) {
  const generatedId = useId();
  const menuId = `${generatedId}-menu`;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => firstEnabledIndex(items));
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    (itemRefs.current[activeIndex] ?? menuRef.current)?.focus();
  }, [open, activeIndex]);

  function close(restoreFocus: boolean) {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }

  function openAt(index: number) {
    setActiveIndex(index);
    setOpen(true);
  }

  function move(direction: 1 | -1) {
    const index = nextEnabledIndex(items, activeIndex, direction);
    if (index >= 0) setActiveIndex(index);
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (open) move(1);
      else openAt(firstEnabledIndex(items));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (open) move(-1);
      else openAt(lastEnabledIndex(items));
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        move(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        move(-1);
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(firstEnabledIndex(items));
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(lastEnabledIndex(items));
        break;
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        close(true);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        break;
    }
  }

  return (
    <div ref={rootRef} className={cn("relative inline-block text-left", className)}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          if (open) close(false);
          else openAt(firstEnabledIndex(items));
        }}
        onKeyDown={handleTriggerKeyDown}
        className="inline-flex h-10 items-center gap-2 rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"
      >
        {trigger}
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open ? (
          <m.div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            tabIndex={-1}
            variants={menuVariants}
            initial={reduceMotion ? false : "hidden"}
            animate="visible"
            exit="exit"
            transition={{ duration: reduceMotion ? 0 : 0.15, ease: "easeOut" }}
            onKeyDown={handleMenuKeyDown}
            className={cn(
              "absolute z-50 mt-2 min-w-52 rounded-xl border border-border bg-surface-elevated p-1.5 shadow-lg shadow-foreground/[0.04] focus:outline-none",
              align === "end" ? "right-0" : "left-0",
            )}
          >
            {items.map((item, index) => {
              const Icon = item.icon;
              const itemClasses = cn(
                "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
                item.destructive
                  ? "text-danger hover:bg-danger/10"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              );
              const content = (
                <>
                  {Icon ? <Icon className="size-4 shrink-0" aria-hidden="true" /> : null}
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                </>
              );
              const tabIndex = item.disabled || index !== activeIndex ? -1 : 0;

              if (item.href) {
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    role="menuitem"
                    aria-disabled={item.disabled || undefined}
                    tabIndex={tabIndex}
                    ref={(node) => {
                      itemRefs.current[index] = node;
                    }}
                    onClick={(event) => {
                      if (item.disabled) {
                        event.preventDefault();
                        return;
                      }
                      item.onSelect?.();
                      close(true);
                    }}
                    className={itemClasses}
                  >
                    {content}
                  </Link>
                );
              }

              return (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  aria-disabled={item.disabled || undefined}
                  tabIndex={tabIndex}
                  ref={(node) => {
                    itemRefs.current[index] = node;
                  }}
                  onClick={() => {
                    item.onSelect?.();
                    close(true);
                  }}
                  className={itemClasses}
                >
                  {content}
                </button>
              );
            })}
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

DropdownMenu.displayName = "DropdownMenu";
