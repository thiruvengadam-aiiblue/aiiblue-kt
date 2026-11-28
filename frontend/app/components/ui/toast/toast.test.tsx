import "@testing-library/jest-dom/vitest";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

const { custom, dismiss, toasterProps, themeState } = vi.hoisted(() => ({
  custom: vi.fn(
    (render: (id: string | number) => ReactElement, options?: unknown) => {
      void render;
      void options;
      return "toast-1";
    },
  ),
  dismiss: vi.fn((id?: string | number) => id ?? "all"),
  toasterProps: { current: null as Record<string, unknown> | null },
  themeState: {
    theme: "system" as string,
    resolvedTheme: "light" as string,
  },
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({
    theme: themeState.theme,
    resolvedTheme: themeState.resolvedTheme,
    setTheme: vi.fn(),
    themes: ["light", "dark", "system"],
  }),
}));

vi.mock("sonner", async () => {
  const React = await import("react");
  return {
    Toaster: (props: Record<string, unknown>) => {
      toasterProps.current = props;
      return React.createElement("div", { "data-testid": "toaster" });
    },
    toast: { custom, dismiss },
  };
});

import { toast, Toast, ToastCard, type ToastVariant } from "./toast";

type CardProps = {
  variant?: ToastVariant;
  title?: string;
  description?: string;
  duration?: number;
};

function renderedCardProps(): CardProps {
  const [renderToast] = custom.mock.calls[0] ?? [];
  if (typeof renderToast !== "function") {
    throw new Error("toast.custom was not called with a renderer");
  }
  return (renderToast("toast-1") as ReactElement<CardProps>).props;
}

beforeEach(() => {
  custom.mockReset();
  custom.mockReturnValue("toast-1");
  dismiss.mockReset();
  toasterProps.current = null;
  themeState.theme = "system";
  themeState.resolvedTheme = "light";
});

afterEach(() => {
  vi.useRealTimers();
});

describe("toast helpers", () => {
  it("maps each variant to a sonner custom toast", () => {
    const cases: Array<[ToastVariant, () => unknown]> = [
      ["success", () => toast.success({ title: "Saved" })],
      ["error", () => toast.error({ title: "Failed" })],
      ["warning", () => toast.warning({ title: "Check this" })],
      ["info", () => toast.info({ title: "FYI" })],
    ];

    for (const [variant, show] of cases) {
      custom.mockClear();
      expect(show()).toBe("toast-1");
      expect(renderedCardProps().variant).toBe(variant);
    }
  });

  it("passes title, description and duration through", () => {
    toast.show({
      title: "Synced",
      description: "All changes are up to date.",
      duration: 1000,
    });

    expect(renderedCardProps()).toMatchObject({
      title: "Synced",
      description: "All changes are up to date.",
      duration: 1000,
    });
    expect(custom.mock.calls[0]?.[1]).toMatchObject({
      duration: Infinity,
      unstyled: true,
      closeButton: false,
    });
  });

  it("delegates dismissal to sonner", () => {
    toast.dismiss("toast-1");
    expect(dismiss).toHaveBeenCalledWith("toast-1");
  });
});

describe("Toast host", () => {
  it("configures the sonner viewport for the resolved theme", () => {
    themeState.resolvedTheme = "dark";
    render(
      <Toast
        position="top-center"
        visibleToasts={2}
        className="custom-host"
      />,
    );

    expect(screen.getByTestId("toaster")).toBeInTheDocument();
    expect(toasterProps.current).toMatchObject({
      theme: "dark",
      position: "top-center",
      visibleToasts: 2,
      containerAriaLabel: "Notifications",
    });
    expect(toasterProps.current?.className).toContain("custom-host");
    expect(toasterProps.current?.toastOptions).toMatchObject({
      unstyled: true,
      duration: Infinity,
      classNames: { toast: "w-full" },
    });
  });
});

describe("ToastCard", () => {
  it.each<[ToastVariant, string]>([
    ["success", "bg-success"],
    ["error", "bg-danger"],
    ["warning", "bg-warning"],
    ["info", "bg-info"],
  ])("renders the %s variant with theme tokens", (variant, token) => {
    const { container } = render(
      <ToastCard
        id="toast-1"
        title="Saved"
        description="Your changes are live."
        variant={variant}
        onDismiss={dismiss}
      />,
    );

    const card = container.firstChild as HTMLElement;
    expect(card).toHaveAttribute("data-variant", variant);
    expect(card).toHaveClass("bg-surface-elevated", "border-border");
    expect(card.innerHTML).toContain(token);
    expect(screen.getByText("Saved")).toBeInTheDocument();
    expect(screen.getByText("Your changes are live.")).toBeInTheDocument();
  });

  it("exposes an accessible close control and hides decorative icons", () => {
    const { container } = render(
      <ToastCard id="toast-1" title="Saved" onDismiss={dismiss} />,
    );

    expect(
      screen.getByRole("button", { name: "Dismiss notification: Saved" }),
    ).toBeInTheDocument();
    const card = container.firstChild as HTMLElement;
    expect(card.querySelector("svg")?.parentElement).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("auto-dismisses after the configured duration", () => {
    vi.useFakeTimers();
    render(
      <ToastCard id="toast-1" title="Saved" duration={1000} onDismiss={dismiss} />,
    );

    act(() => vi.advanceTimersByTime(999));
    expect(dismiss).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(dismiss).toHaveBeenCalledWith("toast-1");
  });

  it("pauses dismissal while hovered", () => {
    vi.useFakeTimers();
    const { container } = render(
      <ToastCard id="toast-1" title="Saved" duration={1000} onDismiss={dismiss} />,
    );
    const card = container.firstChild as HTMLElement;

    act(() => vi.advanceTimersByTime(400));
    fireEvent.pointerEnter(card);
    act(() => vi.advanceTimersByTime(2000));
    expect(dismiss).not.toHaveBeenCalled();

    fireEvent.pointerLeave(card);
    act(() => vi.advanceTimersByTime(599));
    expect(dismiss).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(dismiss).toHaveBeenCalledWith("toast-1");
  });

  it("pauses dismissal while focused", () => {
    vi.useFakeTimers();
    render(
      <ToastCard id="toast-1" title="Saved" duration={1000} onDismiss={dismiss} />,
    );
    const closeButton = screen.getByRole("button", {
      name: "Dismiss notification: Saved",
    });

    fireEvent.focus(closeButton);
    act(() => vi.advanceTimersByTime(2000));
    expect(dismiss).not.toHaveBeenCalled();

    fireEvent.blur(closeButton);
    act(() => vi.advanceTimersByTime(1000));
    expect(dismiss).toHaveBeenCalledWith("toast-1");
  });

  it("dismisses from the close button and Escape", () => {
    vi.useFakeTimers();
    const { container } = render(
      <ToastCard id="toast-1" title="Saved" onDismiss={dismiss} />,
    );
    const card = container.firstChild as HTMLElement;
    const closeButton = screen.getByRole("button", {
      name: "Dismiss notification: Saved",
    });

    fireEvent.click(closeButton);
    expect(dismiss).toHaveBeenCalledWith("toast-1");

    dismiss.mockClear();
    fireEvent.keyDown(card, { key: "Escape" });
    expect(dismiss).toHaveBeenCalledWith("toast-1");
  });
});
