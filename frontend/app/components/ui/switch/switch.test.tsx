import "@testing-library/jest-dom/vitest";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Switch } from "./switch";

describe("Switch", () => {
  it("renders an accessible OFF state and toggles on click", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="Email notifications"
        helperText="Receive a summary each morning."
        onCheckedChange={onCheckedChange}
      />,
    );

    const toggle = screen.getByRole("switch", {
      name: "Email notifications",
    });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(toggle.nextElementSibling?.className).toContain("border-input");
    expect(toggle).toHaveAccessibleDescription(
      "Receive a summary each morning.",
    );

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("supports keyboard toggling", async () => {
    const user = userEvent.setup();
    render(<Switch label="Compact mode" />);

    const toggle = screen.getByRole("switch", { name: "Compact mode" });
    toggle.focus();
    await user.keyboard(" ");

    expect(toggle).toHaveAttribute("aria-checked", "true");
    await user.keyboard(" ");
    expect(toggle).toHaveAttribute("aria-checked", "false");
  });

  it("supports controlled state", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    const { rerender } = render(
      <Switch label="Public profile" checked={false} onCheckedChange={onCheckedChange} />,
    );

    const toggle = screen.getByRole("switch", { name: "Public profile" });
    await user.click(toggle);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(toggle).toHaveAttribute("aria-checked", "false");

    rerender(
      <Switch label="Public profile" checked onCheckedChange={onCheckedChange} />,
    );
    expect(toggle).toHaveAttribute("aria-checked", "true");
  });

  it("supports validation, disabled state and a forwarded ref", () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <Switch
        ref={ref}
        label="Required option"
        error="Enable this option"
        disabled
        required
      />,
    );

    const toggle = screen.getByRole("switch", { name: /Required option/ });
    expect(ref.current).toBe(toggle);
    expect(toggle).toBeDisabled();
    expect(toggle).toBeRequired();
    expect(toggle).toHaveAttribute("aria-invalid", "true");
    expect(toggle).toHaveAccessibleDescription("Enable this option");
  });

  it("uses theme tokens and reduced-motion transitions", () => {
    render(<Switch label="Reduced motion" defaultChecked />);

    const toggle = screen.getByRole("switch", { name: "Reduced motion" });
    expect(toggle).toHaveAttribute("aria-checked", "true");

    const track = toggle.nextElementSibling as HTMLElement;
    expect(track.className).toContain("border-primary");
    expect(track.className).toContain("bg-primary");
    expect(track.className).toContain("motion-reduce:transition-none");
    expect(track.firstElementChild?.className).toContain("translate-x-4");
  });
});
