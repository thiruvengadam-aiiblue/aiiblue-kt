import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";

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

import { ThemeToggle } from "./theme-toggle";

const TRIGGER_NAME = /theme menu/i;

function triggerIconClass(container: HTMLElement): string {
  return container.querySelector("svg")?.getAttribute("class") ?? "";
}

beforeEach(() => {
  setTheme.mockReset();
  state.theme = "system";
});

describe("ThemeToggle", () => {
  describe("Rendering", () => {
    it("renders the theme toggle button", () => {
      render(<ThemeToggle />);
      expect(screen.getByRole("button", { name: TRIGGER_NAME })).toBeInTheDocument();
    });

    it("shows an accessible label reflecting the selected theme", () => {
      state.theme = "dark";
      render(<ThemeToggle />);
      expect(
        screen.getByRole("button", { name: /current: Dark/i }),
      ).toBeInTheDocument();
    });

    it("shows the matching icon for Light, Dark, and System", () => {
      const cases: Array<[string, string]> = [
        ["light", "lucide-sun"],
        ["dark", "lucide-moon"],
        ["system", "lucide-monitor"],
      ];

      for (const [theme, iconClass] of cases) {
        state.theme = theme;
        const { container, unmount } = render(<ThemeToggle />);
        expect(triggerIconClass(container)).toContain(iconClass);
        unmount();
      }
    });
  });

  describe("Theme options", () => {
    it("opens the dropdown when the trigger is clicked", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));
      expect(screen.getByRole("menu", { name: "Theme" })).toBeInTheDocument();
    });

    it("lists Light, Dark, and System options", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));

      expect(
        screen.getByRole("menuitemradio", { name: "Light" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("menuitemradio", { name: "Dark" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("menuitemradio", { name: "System" }),
      ).toBeInTheDocument();
    });

    it("marks the selected option as checked for assistive technology", async () => {
      state.theme = "dark";
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));

      expect(
        screen.getByRole("menuitemradio", { name: "Dark" }),
      ).toHaveAttribute("aria-checked", "true");
      expect(
        screen.getByRole("menuitemradio", { name: "Light" }),
      ).toHaveAttribute("aria-checked", "false");
      expect(
        screen.getByRole("menuitemradio", { name: "System" }),
      ).toHaveAttribute("aria-checked", "false");
    });

    it("shows a checkmark on the selected option", async () => {
      state.theme = "system";
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));

      const selected = screen.getByRole("menuitemradio", { name: "System" });
      expect(selected.querySelector("svg.lucide-check")).not.toBeNull();
      expect(
        screen
          .getByRole("menuitemradio", { name: "Light" })
          .querySelector("svg.lucide-check"),
      ).toBeNull();
    });

    it("closes the dropdown after selecting a theme", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));
      await user.click(screen.getByRole("menuitemradio", { name: "Light" }));

      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
  });

  describe("Theme switching", () => {
    it("applies Light when Light is selected", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));
      await user.click(screen.getByRole("menuitemradio", { name: "Light" }));
      expect(setTheme).toHaveBeenCalledWith("light");
    });

    it("applies Dark when Dark is selected", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));
      await user.click(screen.getByRole("menuitemradio", { name: "Dark" }));
      expect(setTheme).toHaveBeenCalledWith("dark");
    });

    it("applies System when System is selected", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));
      await user.click(screen.getByRole("menuitemradio", { name: "System" }));
      expect(setTheme).toHaveBeenCalledWith("system");
    });

    it("refreshes the indicator when the theme changes", () => {
      const { container, rerender } = render(<ThemeToggle />);
      expect(
        screen.getByRole("button", { name: /current: System/i }),
      ).toBeInTheDocument();

      state.theme = "dark";
      rerender(<ThemeToggle />);

      expect(
        screen.getByRole("button", { name: /current: Dark/i }),
      ).toBeInTheDocument();
      expect(triggerIconClass(container)).toContain("lucide-moon");
    });
  });

  describe("Keyboard accessibility", () => {
    it("opens the dropdown with Enter", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      screen.getByRole("button", { name: TRIGGER_NAME }).focus();
      await user.keyboard("{Enter}");
      expect(screen.getByRole("menu", { name: "Theme" })).toBeInTheDocument();
    });

    it("opens the dropdown with Space", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      screen.getByRole("button", { name: TRIGGER_NAME }).focus();
      await user.keyboard(" ");
      expect(screen.getByRole("menu", { name: "Theme" })).toBeInTheDocument();
    });

    it("moves to the next option with ArrowDown", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));
      screen.getByRole("menuitemradio", { name: "Light" }).focus();

      await user.keyboard("{ArrowDown}");
      expect(
        screen.getByRole("menuitemradio", { name: "Dark" }),
      ).toHaveFocus();
    });

    it("moves to the previous option with ArrowUp", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));
      screen.getByRole("menuitemradio", { name: "Dark" }).focus();

      await user.keyboard("{ArrowUp}");
      expect(
        screen.getByRole("menuitemradio", { name: "Light" }),
      ).toHaveFocus();
    });

    it("moves to the first option with Home", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));
      screen.getByRole("menuitemradio", { name: "System" }).focus();

      await user.keyboard("{Home}");
      expect(
        screen.getByRole("menuitemradio", { name: "Light" }),
      ).toHaveFocus();
    });

    it("moves to the last option with End", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));
      screen.getByRole("menuitemradio", { name: "Light" }).focus();

      await user.keyboard("{End}");
      expect(
        screen.getByRole("menuitemradio", { name: "System" }),
      ).toHaveFocus();
    });

    it("closes with Escape and returns focus to the trigger", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      const trigger = screen.getByRole("button", { name: TRIGGER_NAME });
      await user.click(trigger);
      screen.getByRole("menuitemradio", { name: "Light" }).focus();

      await user.keyboard("{Escape}");
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });

    it("selects an option with Enter or Space", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);

      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));
      screen.getByRole("menuitemradio", { name: "Light" }).focus();
      await user.keyboard("{Enter}");
      expect(setTheme).toHaveBeenCalledWith("light");

      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));
      screen.getByRole("menuitemradio", { name: "Dark" }).focus();
      await user.keyboard(" ");
      expect(setTheme).toHaveBeenCalledWith("dark");
    });

    it("supports a full keyboard-only flow without a mouse", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      const trigger = screen.getByRole("button", { name: TRIGGER_NAME });

      trigger.focus();
      await user.keyboard("{ArrowDown}");
      expect(
        screen.getByRole("menuitemradio", { name: "Light" }),
      ).toHaveFocus();

      await user.keyboard("{ArrowDown}");
      await user.keyboard("{Enter}");

      expect(setTheme).toHaveBeenCalledWith("dark");
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });
  });

  describe("Dropdown behavior", () => {
    it("closes when clicking outside the dropdown", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));
      expect(screen.getByRole("menu")).toBeInTheDocument();

      await user.click(document.body);
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    it("stays open when clicking inside the dropdown", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));
      const menu = screen.getByRole("menu", { name: "Theme" });

      await user.click(menu);
      expect(screen.getByRole("menu", { name: "Theme" })).toBeInTheDocument();
    });

    it("returns focus to the trigger after selecting an option", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      const trigger = screen.getByRole("button", { name: TRIGGER_NAME });
      await user.click(trigger);
      await user.click(screen.getByRole("menuitemradio", { name: "Light" }));

      expect(trigger).toHaveFocus();
    });
  });

  describe("Accessibility", () => {
    it("gives the trigger an accessible name and popup semantics", () => {
      render(<ThemeToggle />);
      const trigger = screen.getByRole("button", { name: TRIGGER_NAME });
      expect(trigger).toHaveAttribute("aria-haspopup", "menu");
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    });

    it("uses menu and menu-item radio semantics", async () => {
      const user = userEvent.setup();
      render(<ThemeToggle />);
      await user.click(screen.getByRole("button", { name: TRIGGER_NAME }));

      expect(screen.getByRole("menu", { name: "Theme" })).toBeInTheDocument();
      expect(
        screen.getAllByRole("menuitemradio"),
      ).toHaveLength(3);
    });
  });

  describe("Hydration safety", () => {
    it("does not render the stored theme before mounting", () => {
      state.theme = "dark";
      const markup = renderToStaticMarkup(<ThemeToggle />);

      expect(markup).toContain("current: System");
      expect(markup).toContain("lucide-sun");
      expect(markup).not.toContain("current: Dark");
    });

    it("renders the stored theme after mounting", () => {
      state.theme = "dark";
      const { container } = render(<ThemeToggle />);

      expect(
        screen.getByRole("button", { name: /current: Dark/i }),
      ).toBeInTheDocument();
      expect(triggerIconClass(container)).toContain("lucide-moon");
    });

    it("does not emit hydration warnings", () => {
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      render(<ThemeToggle />);

      const hydrationWarnings = errorSpy.mock.calls.filter((call) =>
        /hydrat/i.test(String(call[0])),
      );
      expect(hydrationWarnings).toHaveLength(0);

      errorSpy.mockRestore();
    });
  });
});