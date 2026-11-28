"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

function subscribe() {
  return () => {};
}

function getClientSnapshot() {
  return true;
}

function getServerSnapshot() {
  return false;
}

function isThemePreference(value: string | undefined): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

/**
 * Shared theme state for the top-bar switch and the settings preference panel.
 * System mode follows next-themes; `resolved` is always an explicit light/dark
 * value so the switch can reflect the active OS preference.
 */
export function useThemePreference() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const preference: ThemePreference =
    mounted && isThemePreference(theme) ? theme : "system";
  const resolved: ResolvedTheme =
    mounted && resolvedTheme === "dark" ? "dark" : "light";

  function setPreference(next: ThemePreference) {
    setTheme(next);
  }

  function toggle() {
    setPreference(resolved === "dark" ? "light" : "dark");
  }

  return { mounted, preference, resolved, setPreference, toggle };
}
