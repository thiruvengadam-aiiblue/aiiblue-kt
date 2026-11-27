import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { setTheme, state } = vi.hoisted(() => ({
  setTheme: vi.fn(),
  state: { theme: "system" as string },
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({
    theme: state.theme,
    setTheme,
    resolvedTheme: state.theme,
    themes: ["light", "dark", "system"],
  }),
}));

import { AppShell } from "./app-shell";

beforeEach(() => {
  setTheme.mockReset();
  state.theme = "system";
});

describe("App Shell", () => {
  it("renders the Topbar", () => {
    render(
      <AppShell><p>page content</p></AppShell>,
    );
    expect(
      screen.getByRole("link", { name: /AiiKT home/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /theme menu/i }),
    ).toBeInTheDocument();
  });

  it("renders children as page content", () => {
    render(
      <AppShell><p>page content</p></AppShell>,
    );
    expect(screen.getByText("page content")).toBeInTheDocument();
  });

  it("provides a main landmark", () => {
    render(
      <AppShell><p>page content</p></AppShell>,
    );
    const main = screen.getByRole("main");
    expect(main).toBeInTheDocument();
    expect(main).toHaveAttribute("id", "main-content");
  });

  it("has a skip-to-content link pointing to main content", () => {
    render(
      <AppShell><p>page content</p></AppShell>,
    );
    const skipLink = screen.getByRole("link", { name: "Skip to content" });
    expect(skipLink).toHaveAttribute("href", "#main-content");
  });

  it("uses semantic layout elements", () => {
    const { container } = render(
      <AppShell><p>page content</p></AppShell>,
    );
    expect(container.querySelector("header")).toBeInTheDocument();
    expect(container.querySelector("main")).toBeInTheDocument();
  });

  it("navigates to main content when skip link is activated", async () => {
    const user = userEvent.setup();
    render(
      <AppShell><p>page content</p></AppShell>,
    );
    const skipLink = screen.getByRole("link", { name: "Skip to content" });

    await user.click(skipLink);

    expect(window.location.hash).toBe("#main-content");
    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main-content");
  });
});
