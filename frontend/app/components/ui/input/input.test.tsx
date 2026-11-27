import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Mail, Search } from "lucide-react";
import { Input } from "./input";

describe("Input", () => {
  it("renders with the given type", () => {
    render(<Input type="email" aria-label="Email" />);
    expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
  });

  it("supports standard input types", () => {
    const types = ["text", "email", "password", "number", "search"] as const;
    for (const type of types) {
      const { unmount } = render(
        <Input type={type} aria-label={type} />,
      );
      expect(screen.getByLabelText(type)).toHaveAttribute("type", type);
      unmount();
    }
  });

  it("handles user typing and value changes", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Input aria-label="Name" onChange={onChange} />);
    const input = screen.getByLabelText("Name");
    await user.type(input, "abc");
    expect(input).toHaveValue("abc");
    expect(onChange).toHaveBeenCalled();
  });

  it("associates a visible label and placeholder", () => {
    render(<Input label="Username" placeholder="Enter username" />);
    expect(screen.getByLabelText("Username")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Enter username")).toBeInTheDocument();
  });

  it("supports required and disabled states", () => {
    render(<Input label="Required" required disabled />);
    const input = screen.getByLabelText(/Required/);
    expect(input).toBeRequired();
    expect(input).toBeDisabled();
  });

  it("shows an error message and marks the input invalid", () => {
    render(<Input label="Email" error="Invalid email" />);
    const input = screen.getByLabelText("Email");
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Invalid email");
  });

  it("shows helper text and links it via aria-describedby", () => {
    render(<Input label="Password" helperText="At least 8 characters" />);
    const input = screen.getByLabelText("Password");
    expect(screen.getByText("At least 8 characters")).toBeInTheDocument();
    expect(input).toHaveAccessibleDescription("At least 8 characters");
  });

  it("renders left and right icons", () => {
    render(
      <Input
        label="Search"
        leftIcon={Search}
        rightIcon={Mail}
      />,
    );
    const icons = document.querySelectorAll("svg");
    expect(icons.length).toBe(2);
  });

  it("applies accessibility attributes", () => {
    render(<Input label="Accessible" required />);
    const input = screen.getByLabelText(/Accessible/);
    expect(input).toHaveAttribute("required");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("uses light theme text, background, and border tokens", () => {
    render(<Input aria-label="Themed" />);
    const input = screen.getByLabelText("Themed");

    expect(input.className).toContain("bg-background");
    expect(input.className).toContain("text-foreground");
    expect(input.className).toContain("border-black/[.08]");
  });

  it("uses dark theme text, background, and border tokens", () => {
    render(
      <div className="dark">
        <Input aria-label="Themed" />
      </div>,
    );
    const input = screen.getByLabelText("Themed");

    expect(input.className).toContain("bg-background");
    expect(input.className).toContain("text-foreground");
    expect(input.className).toContain("dark:border-white/[.145]");
  });
});