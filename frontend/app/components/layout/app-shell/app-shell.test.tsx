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

import { AppShell } from "./app-shell";

function renderShell() {
  return render(
    <AnimationProvider>
      <AppShell>
        <p>page content</p>
      </AppShell>
    </AnimationProvider>,
  );
}

beforeEach(() => {
  setTheme.mockReset();
  state.theme = "system";
  state.resolvedTheme = "light";
});

describe("App Shell", () => {
  it("renders the Topbar with branding and theme switch", () => {
    renderShell();

    expect(
      screen.getByRole("link", { name: /AiiKT home/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: /dark theme/i }),
    ).toBeInTheDocument();
  });

  it("renders children as page content", () => {
    renderShell();
    expect(screen.getByText("page content")).toBeInTheDocument();
  });

  it("provides a main landmark", () => {
    renderShell();
    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main-content");
  });

  it("has a skip-to-content link pointing to main content", () => {
    renderShell();
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute(
      "href",
      "#main-content",
    );
  });

  it("uses semantic layout elements", () => {
    const { container } = renderShell();
    expect(container.querySelector("header")).toBeInTheDocument();
    expect(container.querySelector("main")).toBeInTheDocument();
  });

  it("toggles the desktop sidebar between expanded and collapsed", async () => {
    const user = userEvent.setup();
    renderShell();

    const collapse = screen.getByRole("button", { name: /collapse sidebar/i });
    expect(collapse).toHaveAttribute("aria-expanded", "true");

    await user.click(collapse);
    expect(
      screen.getByRole("button", { name: /expand sidebar/i }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("toggles the mobile navigation drawer", async () => {
    const user = userEvent.setup();
    renderShell();

    const menu = screen.getByRole("button", { name: /open navigation menu/i });
    expect(menu).toHaveAttribute("aria-expanded", "false");

    await user.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
  });

  it("navigates to main content when the skip link is activated", async () => {
    const user = userEvent.setup();
    renderShell();

    await user.click(screen.getByRole("link", { name: "Skip to content" }));

    expect(window.location.hash).toBe("#main-content");
  });
});
