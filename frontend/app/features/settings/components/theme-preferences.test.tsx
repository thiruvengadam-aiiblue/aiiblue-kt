import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AnimationProvider } from "@/components/ui/animation-provider";

const { setTheme, state } = vi.hoisted(() => ({
  setTheme: vi.fn(),
  state: { theme: "system" as string, resolvedTheme: "light" as string },
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({
    theme: state.theme,
    resolvedTheme: state.resolvedTheme,
    setTheme,
    themes: ["light", "dark", "system"],
  }),
}));

import { ThemePreferences } from "./theme-preferences";

function renderPreferences() {
  return render(
    <AnimationProvider>
      <ThemePreferences />
    </AnimationProvider>,
  );
}

beforeEach(() => {
  setTheme.mockReset();
  state.theme = "system";
  state.resolvedTheme = "light";
});

describe("ThemePreferences", () => {
  it("renders System, Light and Dark preferences", () => {
    renderPreferences();

    expect(screen.getByRole("radio", { name: /system/i })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /light/i })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /dark/i })).toBeInTheDocument();
  });

  it("marks the stored preference as selected", () => {
    state.theme = "dark";
    state.resolvedTheme = "dark";
    renderPreferences();

    expect(screen.getByRole("radio", { name: /system/i })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: /dark/i })).toBeChecked();
  });

  it("persists a new preference through next-themes", async () => {
    const user = userEvent.setup();
    renderPreferences();

    await user.click(screen.getByRole("radio", { name: /light/i }));
    expect(setTheme).toHaveBeenCalledWith("light");
  });

  it("allows returning to System mode", async () => {
    const user = userEvent.setup();
    state.theme = "dark";
    state.resolvedTheme = "dark";
    renderPreferences();

    await user.click(screen.getByRole("radio", { name: /system/i }));
    expect(setTheme).toHaveBeenCalledWith("system");
  });
});
