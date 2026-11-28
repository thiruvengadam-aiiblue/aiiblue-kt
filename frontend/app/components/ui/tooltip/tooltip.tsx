"use client";

import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from "react";
import { m, useReducedMotion } from "framer-motion";

import { cn } from "@/lib/utils";
import { joinDescribedBy } from "../form/field";

export type TooltipSide = "top" | "bottom" | "left" | "right";

export type TooltipProps = {
  content: string;
  children: ReactElement<{ "aria-describedby"?: string }>;
  side?: TooltipSide;
  openDelay?: number;
  closeDelay?: number;
  className?: string;
};

const sideClasses: Record<TooltipSide, string> = {
  top: "bottom-full left-1/2 mb-2 -translate-x-1/2",
  bottom: "top-full left-1/2 mt-2 -translate-x-1/2",
  left: "right-full top-1/2 mr-2 -translate-y-1/2",
  right: "left-full top-1/2 ml-2 -translate-y-1/2",
};

export function Tooltip({
  content,
  children,
  side = "top",
  openDelay = 200,
  closeDelay = 100,
  className,
}: TooltipProps) {
  const generatedId = useId();
  const tooltipId = `${generatedId}-tooltip`;
  const [open, setOpen] = useState(false);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduceMotion = useReducedMotion();

  function clearTimers() {
    if (openTimer.current) clearTimeout(openTimer.current);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    openTimer.current = null;
    closeTimer.current = null;
  }

  function show(immediate = false) {
    clearTimers();
    if (immediate) {
      setOpen(true);
      return;
    }
    openTimer.current = setTimeout(() => setOpen(true), openDelay);
  }

  function hide(immediate = false) {
    clearTimers();
    if (immediate) {
      setOpen(false);
      return;
    }
    closeTimer.current = setTimeout(() => setOpen(false), closeDelay);
  }

  useEffect(
    () => () => {
      if (openTimer.current) clearTimeout(openTimer.current);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!open) return;

    function handleDocumentKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      if (openTimer.current) clearTimeout(openTimer.current);
      if (closeTimer.current) clearTimeout(closeTimer.current);
      openTimer.current = null;
      closeTimer.current = null;
      setOpen(false);
    }

    document.addEventListener("keydown", handleDocumentKeyDown);
    return () => document.removeEventListener("keydown", handleDocumentKeyDown);
  }, [open]);

  function handleKeyDown(event: KeyboardEvent<HTMLSpanElement>) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      hide(true);
    }
  }

  const trigger = cloneElement(children, {
    "aria-describedby": joinDescribedBy(
      children.props["aria-describedby"],
      open ? tooltipId : undefined,
    ),
  });

  return (
    <span
      className="relative inline-flex"
      onPointerEnter={() => show()}
      onPointerLeave={() => hide()}
      onFocus={() => show(true)}
      onBlur={() => hide()}
      onKeyDown={handleKeyDown}
    >
      {trigger}
      {open ? (
        <m.span
          id={tooltipId}
          role="tooltip"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.12, ease: "easeOut" }}
          className={cn(
            "absolute z-50 w-max max-w-64 rounded-md border border-border bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-foreground shadow-sm",
            sideClasses[side],
            className,
          )}
        >
          {content}
        </m.span>
      ) : null}
    </span>
  );
}

Tooltip.displayName = "Tooltip";
