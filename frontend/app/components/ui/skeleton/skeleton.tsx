"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import { m } from "framer-motion";

import { cn } from "@/lib/utils";

export type SkeletonShape = "text" | "circle" | "rect";

export type SkeletonProps = {
  width?: number | string;
  height?: number | string;
  shape?: SkeletonShape;
  className?: string;
  label?: string;
};

const shapeClasses: Record<SkeletonShape, string> = {
  text: "h-4 w-full rounded",
  circle: "size-10 rounded-full",
  rect: "h-24 w-full rounded-lg",
};

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia(reducedMotionQuery).matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

function cssLength(value: number | string | undefined) {
  return typeof value === "number" ? `${value}px` : value;
}

export function Skeleton({
  width,
  height,
  shape = "text",
  className,
  label,
}: SkeletonProps) {
  const reduceMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
  const style: CSSProperties = {
    width: cssLength(width),
    height: cssLength(height ?? (shape === "circle" ? width : undefined)),
  };

  return (
    <m.div
      aria-hidden={label ? undefined : true}
      role={label ? "status" : undefined}
      style={style}
      initial={false}
      animate={
        reduceMotion ? { opacity: 0.7 } : { opacity: [0.55, 1, 0.55] }
      }
      transition={
        reduceMotion
          ? { duration: 0 }
          : { duration: 1.6, ease: "easeInOut", repeat: Infinity }
      }
      className={cn("bg-muted", shapeClasses[shape], className)}
    >
      {label ? <span className="sr-only">{label}</span> : null}
    </m.div>
  );
}

Skeleton.displayName = "Skeleton";
