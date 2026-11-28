"use client";

import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import type { InputProps } from "../input";
import { Input } from "../input";

export type PasswordInputProps = Omit<
  InputProps,
  "type" | "rightElement" | "rightIcon"
> & {
  showLabel?: string;
  hideLabel?: string;
};

export const PasswordInput = forwardRef<
  HTMLInputElement,
  PasswordInputProps
>(function PasswordInput(
  {
    showLabel = "Show password",
    hideLabel = "Hide password",
    disabled,
    readOnly,
    ...props
  },
  ref,
) {
  const [visible, setVisible] = useState(false);
  const toggleLabel = visible ? hideLabel : showLabel;

  return (
    <Input
      {...props}
      ref={ref}
      type={visible ? "text" : "password"}
      disabled={disabled}
      readOnly={readOnly}
      rightElement={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          disabled={disabled || readOnly}
          aria-label={toggleLabel}
          aria-pressed={visible}
          className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
        >
          {visible ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </button>
      }
    />
  );
});

PasswordInput.displayName = "PasswordInput";
