"use client";

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type TabItem = {
  value: string;
  label: string;
  icon?: LucideIcon;
  disabled?: boolean;
  content: ReactNode;
};

export type TabsProps = {
  items: readonly TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  label?: string;
  className?: string;
};

function firstEnabledIndex(items: readonly TabItem[]): number {
  return items.findIndex((item) => !item.disabled);
}

function lastEnabledIndex(items: readonly TabItem[]): number {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    if (!items[index]?.disabled) return index;
  }
  return -1;
}

function initialValue(items: readonly TabItem[], value?: string): string {
  const match = items.find((item) => item.value === value && !item.disabled);
  if (match) return match.value;
  return items[firstEnabledIndex(items)]?.value ?? "";
}

export function Tabs({
  items,
  value: controlledValue,
  defaultValue,
  onValueChange,
  label = "Tabs",
  className,
}: TabsProps) {
  const generatedId = useId();
  const tabId = (index: number) => `${generatedId}-tab-${index}`;
  const panelId = (index: number) => `${generatedId}-panel-${index}`;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [uncontrolledValue, setUncontrolledValue] = useState(() =>
    initialValue(items, defaultValue),
  );
  const requestedValue = controlledValue ?? uncontrolledValue;
  const selectedValue = items.some(
    (item) => item.value === requestedValue && !item.disabled,
  )
    ? requestedValue
    : (items[firstEnabledIndex(items)]?.value ?? "");
  const selectedIndex = items.findIndex((item) => item.value === selectedValue);
  const currentIndex = selectedIndex >= 0 ? selectedIndex : firstEnabledIndex(items);

  function selectIndex(index: number) {
    const item = items[index];
    if (!item || item.disabled || item.value === selectedValue) return;

    if (controlledValue === undefined) setUncontrolledValue(item.value);
    onValueChange?.(item.value);
  }

  function focusAndSelect(index: number) {
    tabRefs.current[index]?.focus();
    selectIndex(index);
  }

  function move(direction: 1 | -1) {
    if (items.length === 0) return;

    let index = currentIndex;
    for (let step = 0; step < items.length; step += 1) {
      index = (index + direction + items.length) % items.length;
      if (!items[index]?.disabled) {
        focusAndSelect(index);
        return;
      }
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    switch (event.key) {
      case "ArrowRight":
        event.preventDefault();
        move(1);
        break;
      case "ArrowLeft":
        event.preventDefault();
        move(-1);
        break;
      case "Home":
        event.preventDefault();
        focusAndSelect(firstEnabledIndex(items));
        break;
      case "End":
        event.preventDefault();
        focusAndSelect(lastEnabledIndex(items));
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        selectIndex(index);
        break;
      default:
        break;
    }
  }

  return (
    <div className={cn("w-full", className)}>
      <div
        role="tablist"
        aria-label={label}
        aria-orientation="horizontal"
        className="flex gap-1 overflow-x-auto border-b border-border"
      >
        {items.map((item, index) => {
          const Icon = item.icon;
          const selected = item.value === selectedValue;

          return (
            <button
              key={item.value}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              id={tabId(index)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId(index)}
              aria-disabled={item.disabled || undefined}
              disabled={item.disabled}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectIndex(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground transition-colors",
                "hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
                selected && "border-primary text-foreground",
              )}
            >
              {Icon ? <Icon className="size-4 shrink-0" aria-hidden="true" /> : null}
              {item.label}
            </button>
          );
        })}
      </div>

      {items.map((item, index) => (
        <div
          key={item.value}
          id={panelId(index)}
          role="tabpanel"
          aria-labelledby={tabId(index)}
          hidden={item.value !== selectedValue}
          tabIndex={0}
          className="rounded-lg border border-border/70 bg-surface/60 p-5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}

Tabs.displayName = "Tabs";
