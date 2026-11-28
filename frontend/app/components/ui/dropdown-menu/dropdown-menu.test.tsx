import "@testing-library/jest-dom/vitest";
import { Pencil } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AnimationProvider } from "@/components/ui/animation-provider";

import { DropdownMenu, type DropdownMenuItem } from "./dropdown-menu";

function createItems(): DropdownMenuItem[] {
  return [
    { label: "Edit", icon: Pencil, onSelect: vi.fn() },
    { label: "Duplicate", onSelect: vi.fn() },
    { label: "Archive", disabled: true },
    { label: "Delete", destructive: true, onSelect: vi.fn() },
  ];
}

function renderMenu(items: DropdownMenuItem[] = createItems()) {
  return render(
    <AnimationProvider>
      <DropdownMenu label="Project actions" trigger="Actions" items={items} />
    </AnimationProvider>,
  );
}

describe("DropdownMenu", () => {
  it("opens an accessible menu and reports disabled items", async () => {
    const user = userEvent.setup();
    renderMenu();

    const trigger = screen.getByRole("button", { name: "Project actions" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const menu = await screen.findByRole("menu", { name: "Project actions" });
    expect(trigger).toHaveAttribute("aria-controls", menu.id);
    expect(screen.getAllByRole("menuitem")).toHaveLength(4);
    expect(screen.getByRole("menuitem", { name: "Archive" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("navigates with arrow keys, skips disabled items and selects", async () => {
    const user = userEvent.setup();
    const items = createItems();
    renderMenu(items);

    const trigger = screen.getByRole("button", { name: "Project actions" });
    trigger.focus();
    await user.keyboard("{ArrowDown}");

    expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Duplicate" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();

    await user.keyboard("{Enter}");

    expect(items[3]?.onSelect).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveFocus();
    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
    );
  });

  it("supports Home and End keys", async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByRole("button", { name: "Project actions" }));
    await user.keyboard("{End}");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();

    await user.keyboard("{Home}");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
  });

  it("closes on Escape and restores focus to the trigger", async () => {
    const user = userEvent.setup();
    renderMenu();

    const trigger = screen.getByRole("button", { name: "Project actions" });
    await user.click(trigger);
    await user.keyboard("{Escape}");

    expect(trigger).toHaveFocus();
    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
    );
  });

  it("closes on outside click", async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByRole("button", { name: "Project actions" }));
    expect(await screen.findByRole("menu")).toBeInTheDocument();

    await user.click(document.body);

    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
    );
  });

  it("does not select a disabled item by pointer", async () => {
    const user = userEvent.setup();
    const items = createItems();
    renderMenu(items);

    await user.click(screen.getByRole("button", { name: "Project actions" }));
    await user.click(screen.getByRole("menuitem", { name: "Archive" }));

    expect(items[2]?.onSelect).toBeUndefined();
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("uses theme-compatible surfaces", async () => {
    const user = userEvent.setup();
    renderMenu();

    const trigger = screen.getByRole("button", { name: "Project actions" });
    expect(trigger.className).toContain("border-border");
    expect(trigger.className).toContain("bg-background");

    await user.click(trigger);
    const menu = await screen.findByRole("menu");
    expect(menu.className).toContain("border-border");
    expect(menu.className).toContain("bg-surface-elevated");
    expect(menu.className).toContain("shadow-foreground/[0.04]");
  });
});
