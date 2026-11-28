import "@testing-library/jest-dom/vitest";
import type { ComponentProps } from "react";
import { LayoutDashboard, Settings } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Tabs, type TabItem } from "./tabs";

function createItems(): TabItem[] {
  return [
    {
      value: "overview",
      label: "Overview",
      icon: LayoutDashboard,
      content: <p>Overview content</p>,
    },
    {
      value: "reports",
      label: "Reports",
      content: <p>Reports content</p>,
    },
    {
      value: "settings",
      label: "Settings",
      icon: Settings,
      disabled: true,
      content: <p>Settings content</p>,
    },
  ];
}

function renderTabs(props: Partial<ComponentProps<typeof Tabs>> = {}) {
  return render(<Tabs items={createItems()} label="Project sections" {...props} />);
}

describe("Tabs", () => {
  it("renders associated tabs and the selected panel", () => {
    renderTabs();

    const tablist = screen.getByRole("tablist", { name: "Project sections" });
    expect(tablist).toHaveAttribute("aria-orientation", "horizontal");

    const overview = screen.getByRole("tab", { name: "Overview" });
    expect(overview).toHaveAttribute("aria-selected", "true");
    expect(overview).toHaveAttribute("tabindex", "0");

    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAttribute("aria-labelledby", overview.id);
    expect(overview).toHaveAttribute("aria-controls", panel.id);
    expect(panel).toHaveTextContent("Overview content");
    expect(screen.getByText("Reports content")).not.toBeVisible();
  });

  it("changes panels on click and reports the value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderTabs({ onValueChange });

    await user.click(screen.getByRole("tab", { name: "Reports" }));

    expect(onValueChange).toHaveBeenCalledWith("reports");
    expect(screen.getByRole("tab", { name: "Reports" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Reports content");
  });

  it("supports arrow keys with wrapping and disabled tabs", async () => {
    const user = userEvent.setup();
    renderTabs();

    const overview = screen.getByRole("tab", { name: "Overview" });
    overview.focus();
    await user.keyboard("{ArrowLeft}");

    expect(screen.getByRole("tab", { name: "Reports" })).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Reports content");

    await user.keyboard("{ArrowRight}");
    expect(overview).toHaveFocus();

    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Reports" })).toHaveFocus();

    await user.keyboard("{Home}");
    expect(overview).toHaveFocus();
  });

  it("cannot select a disabled tab", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderTabs({ onValueChange });

    const settings = screen.getByRole("tab", { name: "Settings" });
    expect(settings).toBeDisabled();
    expect(settings).toHaveAttribute("aria-disabled", "true");

    await user.click(settings);

    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Overview content");
  });

  it("supports controlled values", () => {
    renderTabs({ value: "reports" });

    expect(screen.getByRole("tab", { name: "Reports" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Reports content");
  });

  it("falls back to the first enabled tab for an invalid controlled value", () => {
    renderTabs({ value: "missing" });

    const selected = screen.getAllByRole("tab").filter(
      (tab) => tab.getAttribute("aria-selected") === "true",
    );
    expect(selected).toHaveLength(1);
    expect(selected[0]).toHaveTextContent("Overview");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Overview content");
  });

  it("uses theme tokens and reduced-motion transitions", () => {
    renderTabs();

    const overview = screen.getByRole("tab", { name: "Overview" });
    expect(overview.className).toContain("border-primary");
    expect(overview.className).toContain("text-foreground");
    expect(overview.className).toContain("motion-reduce:transition-none");

    const panel = screen.getByRole("tabpanel");
    expect(panel.className).toContain("border-border/70");
    expect(panel.className).toContain("bg-surface/60");
  });
});
