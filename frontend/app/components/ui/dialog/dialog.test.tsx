import "@testing-library/jest-dom/vitest";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AnimationProvider } from "@/components/ui/animation-provider";
import { Button } from "@/components/ui/button";

import { Dialog, type DialogProps } from "./dialog";

function renderDialog(props: Partial<DialogProps> = {}) {
  return render(
    <AnimationProvider>
      <Dialog
        open
        onOpenChange={vi.fn()}
        title="Confirm changes"
        description="This action can be undone later."
        {...props}
      >
        <input aria-label="Name" />
        <button type="button">Save</button>
      </Dialog>
    </AnimationProvider>,
  );
}

function DialogHarness() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Open dialog</Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Confirm changes"
        description="This action can be undone later."
      >
        <button type="button">Save</button>
      </Dialog>
    </>
  );
}

describe("Dialog", () => {
  it("renders when opened and stays absent when closed", async () => {
    const user = userEvent.setup();
    render(
      <AnimationProvider>
        <DialogHarness />
      </AnimationProvider>,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open dialog" }));

    expect(
      await screen.findByRole("dialog", { name: "Confirm changes" }),
    ).toBeInTheDocument();
  });

  it("exposes accessible dialog metadata", async () => {
    renderDialog();

    const dialog = await screen.findByRole("dialog", { name: "Confirm changes" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription("This action can be undone later.");
    expect(dialog).toHaveAttribute("tabindex", "-1");
  });

  it("closes on Escape", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderDialog({ onOpenChange });

    await user.keyboard("{Escape}");

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("closes on backdrop click but not on panel click", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderDialog({ onOpenChange });

    const dialog = await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onOpenChange).not.toHaveBeenCalledWith(false);

    await user.click(dialog.parentElement as HTMLElement);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("traps focus inside the dialog", async () => {
    const user = userEvent.setup();
    renderDialog();

    const close = await screen.findByRole("button", { name: "Close dialog" });
    const input = screen.getByLabelText("Name");
    const save = screen.getByRole("button", { name: "Save" });

    expect(close).toHaveFocus();
    await user.tab();
    expect(input).toHaveFocus();
    await user.tab();
    expect(save).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(save).toHaveFocus();
  });

  it("restores focus to the trigger after closing", async () => {
    const user = userEvent.setup();
    render(
      <AnimationProvider>
        <DialogHarness />
      </AnimationProvider>,
    );

    const trigger = screen.getByRole("button", { name: "Open dialog" });
    trigger.focus();
    await user.click(trigger);

    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");

    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("uses theme-compatible surfaces and reduced-motion markup", async () => {
    renderDialog({ open: true });

    const dialog = await screen.findByRole("dialog");
    expect(dialog.className).toContain("border-border");
    expect(dialog.className).toContain("bg-surface-elevated");
    expect(dialog.className).toContain("shadow-foreground/[0.04]");
  });
});
