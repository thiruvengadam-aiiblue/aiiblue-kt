import "@testing-library/jest-dom/vitest";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Lock } from "lucide-react";

import { PasswordInput } from "./password-input";

describe("PasswordInput", () => {
  it("starts hidden and toggles visibility with an accessible control", async () => {
    const user = userEvent.setup();
    render(<PasswordInput label="Password" leftIcon={Lock} />);

    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");
    expect(input.className).toContain("border-input");

    const show = screen.getByRole("button", { name: "Show password" });
    expect(show).toHaveAttribute("aria-pressed", "false");

    await user.click(show);

    expect(input).toHaveAttribute("type", "text");
    const hide = screen.getByRole("button", { name: "Hide password" });
    expect(hide).toHaveAttribute("aria-pressed", "true");

    await user.click(hide);
    expect(input).toHaveAttribute("type", "password");
  });

  it("supports custom toggle labels", () => {
    render(
      <PasswordInput
        label="Password"
        showLabel="Reveal password"
        hideLabel="Conceal password"
      />,
    );

    expect(
      screen.getByRole("button", { name: "Reveal password" }),
    ).toBeInTheDocument();
  });

  it("supports validation messaging and theme tokens", () => {
    render(
      <PasswordInput label="Password" error="Password is required" />,
    );

    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Password is required");
    expect(screen.getByRole("alert")).toHaveTextContent("Password is required");
    expect(input.className).toContain("border-danger");
  });

  it("disables the visibility toggle with the input", () => {
    render(<PasswordInput label="Password" disabled />);

    expect(screen.getByLabelText("Password")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Show password" })).toBeDisabled();
  });
});
