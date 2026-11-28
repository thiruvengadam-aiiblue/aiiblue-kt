"use client";

import {
  forwardRef,
  useId,
  useState,
  type ComponentPropsWithoutRef,
} from "react";

import { cn } from "@/lib/utils";

import {
  FieldMessage,
  fieldLabelClasses,
  joinDescribedBy,
} from "../form/field";

export type SwitchProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "children" | "type" | "size"
> & {
  label?: string;
  helperText?: string;
  error?: string;
  onCheckedChange?: (checked: boolean) => void;
};

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  {
    label,
    helperText,
    error,
    onCheckedChange,
    checked,
    defaultChecked,
    className,
    id,
    required,
    disabled,
    onChange,
    "aria-describedby": describedBy,
    "aria-labelledby": labelledBy,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const labelId = `${switchId}-label`;
  const messageId = `${switchId}-message`;
  const hasMessage = Boolean(error) || Boolean(helperText);
  const [checkedState, setCheckedState] = useState(
    () => checked ?? defaultChecked ?? false,
  );
  const displayChecked = checked ?? checkedState;

  return (
    <label
      className={cn(
        "flex w-full items-start justify-between gap-4",
        disabled ? "cursor-not-allowed" : "cursor-pointer",
      )}
    >
      <span className="flex min-w-0 flex-col gap-1">
        {label ? (
          <span id={labelId} className={fieldLabelClasses}>
            {label}
            {required ? (
              <span className="ml-0.5 text-danger" aria-hidden="true">
                *
              </span>
            ) : null}
          </span>
        ) : null}
        <FieldMessage id={messageId} error={error} helperText={helperText} />
      </span>

      <span className="relative inline-flex min-h-6 shrink-0 items-center">
        <input
          {...props}
          ref={ref}
          id={switchId}
          type="checkbox"
          role="switch"
          checked={checked}
          defaultChecked={defaultChecked}
          required={required}
          disabled={disabled}
          aria-checked={displayChecked}
          aria-labelledby={labelledBy ?? (label ? labelId : undefined)}
          aria-invalid={error ? true : undefined}
          aria-describedby={joinDescribedBy(
            describedBy,
            hasMessage ? messageId : undefined,
          )}
          onChange={(event) => {
            setCheckedState(event.target.checked);
            onChange?.(event);
            onCheckedChange?.(event.target.checked);
          }}
          className={cn("peer sr-only", className)}
        />
        <span
          aria-hidden="true"
          className={cn(
            "relative h-5 w-9 shrink-0 rounded-full border border-input bg-muted shadow-sm transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background motion-reduce:transition-none",
            displayChecked && "border-primary bg-primary",
            error && "border-danger peer-focus-visible:ring-danger",
            disabled && "opacity-50",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 left-0.5 size-4 rounded-full bg-surface-elevated shadow-sm transition-transform motion-reduce:transition-none",
              displayChecked && "translate-x-4",
            )}
          />
        </span>
      </span>
    </label>
  );
});

Switch.displayName = "Switch";
