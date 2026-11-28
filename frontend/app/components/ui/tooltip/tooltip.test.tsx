import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { AnimationProvider } from "@/components/ui/animation-provider";

import { Tooltip, type TooltipProps } from "./tooltip";

const content = "More details about this item.";

function renderTooltip(props: Partial<TooltipProps> = {}) {
  return render(
    <AnimationProvider>
      <Tooltip content={content} {...props}>
        <button type="button">More info</button>
      </Tooltip>
    </AnimationProvider>,
  );
}

function getWrapper(): HTMLElement {
  return screen.getByRole("button", { name: "More info" })
    .parentElement as HTMLElement;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Tooltip", () => {
  it("shows immediately on keyboard focus and describes the trigger", async () => {
    renderTooltip();

    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    fireEvent.focusIn(screen.getByRole("button", { name: "More info" }));

    expect(await screen.findByRole("tooltip")).toHaveTextContent(content);
    expect(screen.getByRole("button", { name: "More info" })).toHaveAccessibleDescription(
      content,
    );
  });

  it("waits for the open delay on hover", () => {
    vi.useFakeTimers();
    renderTooltip({ openDelay: 200 });

    fireEvent.pointerEnter(getWrapper());

    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(199));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
  });

  it("waits for the close delay on pointer leave", () => {
    vi.useFakeTimers();
    renderTooltip({ closeDelay: 80 });
    fireEvent.focusIn(screen.getByRole("button", { name: "More info" }));
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    fireEvent.pointerLeave(getWrapper());

    act(() => vi.advanceTimersByTime(79));
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("dismisses on Escape", async () => {
    renderTooltip();
    const button = screen.getByRole("button", { name: "More info" });

    fireEvent.focusIn(button);
    expect(await screen.findByRole("tooltip")).toBeInTheDocument();

    fireEvent.keyDown(button, { key: "Escape" });

    await waitFor(() =>
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument(),
    );
    expect(button).not.toHaveAttribute("aria-describedby");
  });

  it("hides after the trigger loses focus", () => {
    vi.useFakeTimers();
    renderTooltip({ closeDelay: 80 });
    const button = screen.getByRole("button", { name: "More info" });

    fireEvent.focusIn(button);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    fireEvent.blur(button);
    act(() => vi.advanceTimersByTime(80));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("dismisses on Escape without trigger focus", async () => {
    renderTooltip();
    fireEvent.pointerEnter(getWrapper());
    expect(await screen.findByRole("tooltip")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() =>
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument(),
    );
  });

  it("keeps the tooltip hoverable", async () => {
    renderTooltip();
    fireEvent.focusIn(screen.getByRole("button", { name: "More info" }));

    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip.className).not.toContain("pointer-events-none");
  });

  it("describes a non-button trigger", async () => {
    render(
      <AnimationProvider>
        <Tooltip content={content}>
          <a href="#details">Details</a>
        </Tooltip>
      </AnimationProvider>,
    );

    fireEvent.focusIn(screen.getByRole("link", { name: "Details" }));

    expect(await screen.findByRole("tooltip")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Details" })).toHaveAccessibleDescription(
      content,
    );
  });

  it("supports placement and theme-compatible styling", async () => {
    renderTooltip({ side: "bottom", className: "max-w-48" });
    fireEvent.focusIn(screen.getByRole("button", { name: "More info" }));

    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip.className).toContain("top-full");
    expect(tooltip.className).toContain("max-w-48");
    expect(tooltip.className).toContain("border-border");
    expect(tooltip.className).toContain("bg-surface-elevated");
    expect(tooltip.className).toContain("text-foreground");
  });
});
