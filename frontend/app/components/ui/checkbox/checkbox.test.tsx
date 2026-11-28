import "@testing-library/jest-dom/vitest";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Checkbox } from "./checkbox";

describe("Checkbox", () => {
  it("renders a labelled checkbox and reports checked changes", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Checkbox
        label="Send project updates"
        helperText="You can change this later."
        onCheckedChange={onCheckedChange}
      />,
    );

    const checkbox = screen.getByRole("checkbox", {
      name: "Send project updates",
    });
    expect(checkbox).not.toBeChecked();
    expect(checkbox).toHaveAccessibleDescription("You can change this later.");
    expect(checkbox.className).toContain("border-input");

    await user.click(checkbox);

    expect(checkbox).toBeChecked();
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("supports controlled state", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    const { rerender } = render(
      <Checkbox label="Enabled" checked={false} onCheckedChange={onCheckedChange} />,
    );

    const checkbox = screen.getByRole("checkbox", { name: "Enabled" });
    await user.click(checkbox);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(checkbox).not.toBeChecked();

    rerender(
      <Checkbox label="Enabled" checked onCheckedChange={onCheckedChange} />,
    );
    expect(checkbox).toBeChecked();
  });

  it("renders an accessible indeterminate state", () => {
    const { rerender } = render(<Checkbox label="Select all" indeterminate />);

    const checkbox = screen.getByRole("checkbox", { name: "Select all" });
    expect(checkbox).toBePartiallyChecked();
    expect(checkbox).toHaveAttribute("aria-checked", "mixed");

    rerender(<Checkbox label="Select all" indeterminate={false} />);
    expect(checkbox).not.toBePartiallyChecked();
    expect(checkbox).toHaveAttribute("aria-checked", "false");
  });

  it("supports validation, disabled state and a forwarded ref", () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <Checkbox
        ref={ref}
        label="Accept terms"
        error="Acceptance is required"
        disabled
        required
      />,
    );

    const checkbox = screen.getByRole("checkbox", { name: /Accept terms/ });
    expect(ref.current).toBe(checkbox);
    expect(checkbox).toBeDisabled();
    expect(checkbox).toBeRequired();
    expect(checkbox).toHaveAttribute("aria-invalid", "true");
    expect(checkbox).toHaveAccessibleDescription("Acceptance is required");
    expect(checkbox.className).toContain("border-danger");
  });
});
