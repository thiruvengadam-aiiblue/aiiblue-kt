"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import { Check, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  FieldLabel,
  FieldMessage,
  invalidControlClasses,
  joinDescribedBy,
} from "../form/field";

export type CheckboxProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "children" | "type" | "size"
> & {
  label?: string;
  helperText?: string;
  error?: string;
  indeterminate?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox(
    {
      label,
      helperText,
      error,
      indeterminate = false,
      onCheckedChange,
      checked,
      defaultChecked,
      className,
      id,
      required,
      disabled,
      onChange,
      "aria-describedby": describedBy,
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const checkboxId = id ?? generatedId;
    const messageId = `${checkboxId}-message`;
    const hasMessage = Boolean(error) || Boolean(helperText);
    const [checkedState, setCheckedState] = useState(
      () => checked ?? defaultChecked ?? false,
    );
    const inputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
      if (inputRef.current) inputRef.current.indeterminate = indeterminate;
    }, [indeterminate]);

    function assignRef(node: HTMLInputElement | null) {
      inputRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) {
        (ref as { current: HTMLInputElement | null }).current = node;
      }
    }

    const displayChecked = checked ?? checkedState;
    const active = indeterminate || displayChecked;

    return (
      <div className="flex w-full items-start gap-2.5">
        <label
          htmlFor={checkboxId}
          className={cn(
            "relative mt-0.5 flex size-6 shrink-0 items-center justify-center",
            disabled ? "cursor-not-allowed" : "cursor-pointer",
          )}
        >
          <input
            {...props}
            ref={assignRef}
            id={checkboxId}
            type="checkbox"
            checked={checked}
            defaultChecked={defaultChecked}
            required={required}
            disabled={disabled}
            aria-checked={indeterminate ? "mixed" : displayChecked}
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
            className={cn(
              "size-4 shrink-0 appearance-none rounded border border-input bg-background shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none",
              active && "border-primary bg-primary",
              error && invalidControlClasses,
              className,
            )}
          />
          {indeterminate ? (
            <Minus
              className="pointer-events-none absolute size-3 text-primary-foreground"
              strokeWidth={3}
              aria-hidden="true"
            />
          ) : displayChecked ? (
            <Check
              className="pointer-events-none absolute size-3 text-primary-foreground"
              strokeWidth={3}
              aria-hidden="true"
            />
          ) : null}
        </label>

        <div className="flex min-w-0 flex-col gap-1">
          {label ? (
            <FieldLabel htmlFor={checkboxId} required={required}>
              {label}
            </FieldLabel>
          ) : null}
          <FieldMessage id={messageId} error={error} helperText={helperText} />
        </div>
      </div>
    );
  },
);

Checkbox.displayName = "Checkbox";
