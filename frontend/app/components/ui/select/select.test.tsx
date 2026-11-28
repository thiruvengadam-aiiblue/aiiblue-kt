import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Select, type SelectOption } from "./select";

const options: readonly SelectOption[] = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
  { value: "archived", label: "Archived", disabled: true },
];

describe("Select", () => {
  it("renders a labelled combobox with the placeholder", () => {
    render(
      <Select
        label="Department"
        options={options}
        placeholder="Choose department"
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "Department" });
    expect(trigger).toHaveTextContent("Choose department");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger.className).toContain("border-input");
    expect(trigger.className).toContain("bg-background");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("opens on click and exposes options with disabled state", async () => {
    const user = userEvent.setup();
    render(
      <Select label="Department" options={options} placeholder="Choose department" />,
    );

    const trigger = screen.getByRole("combobox", { name: "Department" });
    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(screen.getAllByRole("option")).toHaveLength(3);
    expect(screen.getByRole("option", { name: "Archived" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("supports keyboard selection and form submission value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Select
        label="Department"
        options={options}
        name="department"
        onValueChange={onValueChange}
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "Department" });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger.getAttribute("aria-activedescendant")).toContain(
      "option-0",
    );

    await user.keyboard("{ArrowDown}");
    expect(trigger.getAttribute("aria-activedescendant")).toContain(
      "option-1",
    );

    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("engineering");
    expect(trigger).toHaveTextContent("Engineering");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();

    const hidden = document.querySelector<HTMLInputElement>(
      'input[name="department"]',
    );
    expect(hidden?.value).toBe("engineering");
  });

  it("skips disabled options with arrow keys", async () => {
    const user = userEvent.setup();
    render(<Select label="Department" options={options} />);

    const trigger = screen.getByRole("combobox", { name: "Department" });
    trigger.focus();
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{Enter}");

    expect(trigger).toHaveTextContent("Design");
  });

  it("closes on Escape and outside click without changing the value", async () => {
    const user = userEvent.setup();
    render(<Select label="Department" options={options} />);

    const trigger = screen.getByRole("combobox", { name: "Department" });
    await user.click(trigger);
    await user.keyboard("{Escape}");

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.click(document.body);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveTextContent("Select an option");
  });

  it("does not select disabled options by pointer", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Select
        label="Department"
        options={options}
        onValueChange={onValueChange}
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "Department" });
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: "Archived" }));

    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveTextContent("Select an option");
  });

  it("supports controlled values", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Select
        label="Department"
        options={options}
        value="engineering"
        onValueChange={onValueChange}
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "Department" });
    expect(trigger).toHaveTextContent("Engineering");

    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: "Design" }));

    expect(onValueChange).toHaveBeenCalledWith("design");
    expect(trigger).toHaveTextContent("Engineering");
  });

  it("supports validation messaging and theme tokens", () => {
    render(
      <Select label="Department" options={options} error="Choose a department" />,
    );

    const trigger = screen.getByRole("combobox", { name: "Department" });
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    expect(trigger).toHaveAccessibleDescription("Choose a department");
    expect(trigger.className).toContain("border-danger");
  });

  it("cannot be opened when disabled", async () => {
    const user = userEvent.setup();
    render(<Select label="Department" options={options} disabled />);

    const trigger = screen.getByRole("combobox", { name: "Department" });
    expect(trigger).toBeDisabled();

    await user.click(trigger);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
