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

import { Topbar } from "./topbar";

beforeEach(() => {
  setTheme.mockReset();
  state.theme = "system";
});

describe("Topbar", () => {
  it("renders AiiKT branding as a link to the home page", () => {
    render(<Topbar />);
    const branding = screen.getByRole("link", { name: /AiiKT home/i });
    expect(branding).toBeInTheDocument();
    expect(branding).toHaveAttribute("href", "/");
    expect(branding).toHaveTextContent("AiiKT");
  });

  it("renders the Theme Toggle", () => {
    render(<Topbar />);
    expect(
      screen.getByRole("button", { name: /theme menu/i }),
    ).toBeInTheDocument();
  });

  it("uses semantic header markup", () => {
    const { container } = render(<Topbar />);
    expect(container.querySelector("header")).toBeInTheDocument();
  });

  it("supports keyboard interaction through the theme toggle trigger", async () => {
    const user = userEvent.setup();
    render(<Topbar />);
    const trigger = screen.getByRole("button", { name: /theme menu/i });

    trigger.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menu", { name: "Theme" })).toBeInTheDocument();
  });
});
