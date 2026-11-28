import "@testing-library/jest-dom/vitest";
import type { ComponentProps } from "react";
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

import { Topbar } from "./topbar";

function renderTopbar(props: ComponentProps<typeof Topbar> = {}) {
  return render(
    <AnimationProvider>
      <Topbar {...props} />
    </AnimationProvider>,
  );
}

beforeEach(() => {
  setTheme.mockReset();
  state.theme = "system";
  state.resolvedTheme = "light";
});

describe("Topbar", () => {
  it("renders AiiKT branding as a link to the home page", () => {
    renderTopbar();

    const branding = screen.getByRole("link", { name: /AiiKT home/i });
    expect(branding).toHaveAttribute("href", "/");
    expect(branding).toHaveTextContent("AiiKT");
  });

  it("renders a two-state theme switch", () => {
    renderTopbar();
    expect(screen.getByRole("switch", { name: /dark theme/i })).toBeInTheDocument();
    expect(screen.queryByRole("menu", { name: /theme/i })).not.toBeInTheDocument();
  });

  it("reflects the resolved dark theme when System is selected", () => {
    state.theme = "system";
    state.resolvedTheme = "dark";
    renderTopbar();

    expect(screen.getByRole("switch", { name: /dark theme/i })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("changes to an explicit theme when the switch is activated", async () => {
    const user = userEvent.setup();
    renderTopbar();

    await user.click(screen.getByRole("switch", { name: /dark theme/i }));
    expect(setTheme).toHaveBeenCalledWith("dark");
  });

  it("uses semantic header markup", () => {
    const { container } = renderTopbar();
    expect(container.querySelector("header")).toBeInTheDocument();
  });

  it("reports the mobile navigation state accurately", () => {
    const onMenuToggle = vi.fn();
    const { rerender } = renderTopbar({ onMenuToggle });

    const button = screen.getByRole("button", { name: /open navigation menu/i });
    expect(button).toHaveAttribute("aria-expanded", "false");

    rerender(
      <AnimationProvider>
        <Topbar onMenuToggle={onMenuToggle} menuOpen />
      </AnimationProvider>,
    );
    expect(
      screen.getByRole("button", { name: /open navigation menu/i }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("keeps sign out available from the user menu", async () => {
    const user = userEvent.setup();
    const onSignOut = vi.fn();
    renderTopbar({
      user: { fullName: "Ada Administrator", email: "admin@example.com" },
      onSignOut,
    });

    await user.click(screen.getByRole("button", { name: /user menu/i }));
    await user.click(screen.getByRole("menuitem", { name: /sign out/i }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});
