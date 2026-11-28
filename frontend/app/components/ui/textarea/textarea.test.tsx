import "@testing-library/jest-dom/vitest";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { Textarea } from "./textarea";

describe("Textarea", () => {
  it("renders a labelled textarea with optional helper text", () => {
    render(
      <Textarea
        label="Description"
        helperText="Describe the work to be done."
        placeholder="Add details"
      />,
    );

    const textarea = screen.getByLabelText("Description");
    expect(textarea.tagName).toBe("TEXTAREA");
    expect(textarea).toHaveAccessibleDescription(
      "Describe the work to be done.",
    );
    expect(textarea).toHaveAttribute("placeholder", "Add details");
  });

  it("handles validation, required and disabled states", () => {
    render(
      <Textarea
        label="Description"
        error="Description is required"
        required
        disabled
      />,
    );

    const textarea = screen.getByLabelText(/Description/);
    expect(textarea).toBeRequired();
    expect(textarea).toBeDisabled();
    expect(textarea).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Description is required",
    );
  });

  it("supports configurable resizing and rows", () => {
    const { rerender } = render(
      <Textarea label="Notes" resize="none" rows={5} />,
    );
    let textarea = screen.getByLabelText("Notes");

    expect(textarea.className).toContain("resize-none");
    expect(textarea).toHaveAttribute("rows", "5");

    rerender(<Textarea label="Notes" resize="both" />);
    textarea = screen.getByLabelText("Notes");
    expect(textarea.className).toContain("resize");
    expect(textarea.className).not.toContain("resize-none");
  });

  it("forwards its ref and HTML attributes", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(
      <Textarea
        ref={ref}
        aria-label="Notes"
        name="notes"
        maxLength={200}
        className="mt-2"
      />,
    );

    const textarea = screen.getByLabelText("Notes");
    expect(ref.current).toBe(textarea);
    expect(textarea).toHaveAttribute("name", "notes");
    expect(textarea).toHaveAttribute("maxlength", "200");
    expect(textarea.className).toContain("mt-2");
  });

  it("uses theme tokens and reduced-motion transitions", () => {
    render(<Textarea aria-label="Notes" readOnly />);

    const textarea = screen.getByLabelText("Notes");
    expect(textarea).toHaveAttribute("readonly");
    expect(textarea.className).toContain("bg-background");
    expect(textarea.className).toContain("border-input");
    expect(textarea.className).toContain("text-foreground");
    expect(textarea.className).toContain("motion-reduce:transition-none");
  });
});
