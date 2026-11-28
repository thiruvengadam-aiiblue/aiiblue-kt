import "@testing-library/jest-dom/vitest";
import type { ComponentProps } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { AnimationProvider } from "@/components/ui/animation-provider";

import { Skeleton } from "./skeleton";

const { mediaState } = vi.hoisted(() => ({
  mediaState: {
    matches: false,
    listeners: new Set<() => void>(),
  },
}));

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      matches: mediaState.matches,
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: () => void) => {
        mediaState.listeners.add(listener);
      },
      removeEventListener: (_type: string, listener: () => void) => {
        mediaState.listeners.delete(listener);
      },
      addListener: (listener: () => void) => mediaState.listeners.add(listener),
      removeListener: (listener: () => void) =>
        mediaState.listeners.delete(listener),
      dispatchEvent: () => true,
    }),
  });
});

function setReducedMotion(matches: boolean) {
  mediaState.matches = matches;
  for (const listener of mediaState.listeners) listener();
}

function renderSkeleton(props: Partial<ComponentProps<typeof Skeleton>> = {}) {
  return render(
    <AnimationProvider>
      <Skeleton {...props} />
    </AnimationProvider>,
  );
}

beforeEach(() => {
  mediaState.matches = false;
  mediaState.listeners.clear();
});

describe("Skeleton", () => {
  it("renders a decorative text placeholder by default", () => {
    const { container } = renderSkeleton();
    const skeleton = container.firstChild as HTMLElement;

    expect(skeleton).toHaveAttribute("aria-hidden", "true");
    expect(skeleton).toHaveClass("bg-muted", "h-4", "w-full", "rounded");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("supports circle and rect shapes with dimensions", () => {
    const { container: circle } = renderSkeleton({ shape: "circle", width: 48 });
    const circleEl = circle.firstChild as HTMLElement;
    expect(circleEl).toHaveClass("size-10", "rounded-full");
    expect(circleEl.style.width).toBe("48px");
    expect(circleEl.style.height).toBe("48px");

    const { container: rect } = renderSkeleton({ shape: "rect" });
    const rectEl = rect.firstChild as HTMLElement;
    expect(rectEl).toHaveClass("h-24", "w-full", "rounded-lg");
  });

  it("merges custom classes and explicit dimensions", () => {
    const { container } = renderSkeleton({
      width: "12rem",
      height: "3rem",
      className: "w-32 h-10",
    });
    const skeleton = container.firstChild as HTMLElement;

    expect(skeleton).toHaveClass("w-32", "h-10");
    expect(skeleton).not.toHaveClass("w-full", "h-4");
    expect(skeleton.style.width).toBe("12rem");
    expect(skeleton.style.height).toBe("3rem");
  });

  it("announces a labelled loading state", () => {
    renderSkeleton({ label: "Loading account settings" });

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByText("Loading account settings")).toHaveClass("sr-only");
  });

  it("uses static opacity when reduced motion is preferred", () => {
    setReducedMotion(true);
    const { container } = renderSkeleton();

    const skeleton = container.firstChild as HTMLElement;
    expect(skeleton.style.opacity).toBe("0.7");
  });
});
