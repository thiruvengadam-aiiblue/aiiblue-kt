import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";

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

import { ThemeToggle } from "./theme-toggle";

function renderToggle(className?: string) {
  return render(
    <AnimationProvider>
      <ThemeToggle className={className} />
    </AnimationProvider>,
  );
}

beforeEach(() => {
  setTheme.mockReset();
  state.theme = "system";
  state.resolvedTheme = "light";
});

describe("ThemeToggle", () => {
  it("renders an accessible two-state switch", () => {
    renderToggle();
    const toggle = screen.getByRole("switch", { name: /dark theme/i });

    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(toggle).toHaveAttribute("title", "Switch to dark theme");
  });

  it("shows both sun and moon icons", () => {
    const { container } = renderToggle();
    expect(container.querySelectorAll("svg")).toHaveLength(2);
  });

  it("reflects the resolved system theme", () => {
    state.theme = "system";
    state.resolvedTheme = "dark";
    renderToggle();

    const toggle = screen.getByRole("switch", { name: /dark theme/i });
    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect(toggle).toHaveAttribute("title", "Switch to light theme");
  });

  it("sets an explicit dark theme when System resolves to light", async () => {
    const user = userEvent.setup();
    renderToggle();

    await user.click(screen.getByRole("switch", { name: /dark theme/i }));
    expect(setTheme).toHaveBeenCalledWith("dark");
  });

  it("sets an explicit light theme when System resolves to dark", async () => {
    const user = userEvent.setup();
    state.resolvedTheme = "dark";
    renderToggle();

    await user.click(screen.getByRole("switch", { name: /dark theme/i }));
    expect(setTheme).toHaveBeenCalledWith("light");
  });

  it("supports keyboard activation", async () => {
    const user = userEvent.setup();
    renderToggle();
    screen.getByRole("switch", { name: /dark theme/i }).focus();

    await user.keyboard("{Enter}");
    expect(setTheme).toHaveBeenCalledWith("dark");
  });

  it("keeps focus styles and custom classes", () => {
    renderToggle("ml-2");
    const toggle = screen.getByRole("switch", { name: /dark theme/i });

    expect(toggle.className).toContain("focus-visible:ring-2");
    expect(toggle.className).toContain("ml-2");
  });

  it("renders stable markup on the server to avoid hydration mismatch", () => {
    const markup = renderToStaticMarkup(
      <AnimationProvider>
        <ThemeToggle />
      </AnimationProvider>,
    );

    expect(markup).toContain('role="switch"');
    expect(markup).toContain('aria-checked="false"');
  });
});
