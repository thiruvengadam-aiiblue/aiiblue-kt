import {
  forwardRef,
  useId,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  FieldLabel,
  FieldMessage,
  formControlClasses,
  invalidControlClasses,
  joinDescribedBy,
} from "../form/field";

export type InputProps = Omit<ComponentPropsWithoutRef<"input">, "children"> & {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: LucideIcon;
  rightIcon?: LucideIcon;
  /** Interactive trailing control, such as a password visibility button. */
  rightElement?: ReactNode;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    helperText,
    error,
    leftIcon: LeftIcon,
    rightIcon: RightIcon,
    rightElement,
    className,
    id,
    required,
    disabled,
    readOnly,
    type = "text",
    "aria-describedby": describedBy,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const hasMessage = Boolean(error) || Boolean(helperText);

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label ? (
        <FieldLabel htmlFor={inputId} required={required}>
          {label}
        </FieldLabel>
      ) : null}

      <div className="relative">
        {LeftIcon ? (
          <LeftIcon
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
        ) : null}

        <input
          {...props}
          ref={ref}
          id={inputId}
          type={type}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={error ? true : undefined}
          aria-describedby={joinDescribedBy(
            describedBy,
            hasMessage ? messageId : undefined,
          )}
          className={cn(
            formControlClasses,
            "h-10 px-3",
            LeftIcon && "pl-10",
            RightIcon && "pr-10",
            rightElement && "pr-11",
            error && invalidControlClasses,
            className,
          )}
        />

        {RightIcon ? (
          <RightIcon
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
        ) : null}

        {rightElement ? (
          <div className="absolute inset-y-0 right-2 flex items-center">
            {rightElement}
          </div>
        ) : null}
      </div>

      <FieldMessage id={messageId} error={error} helperText={helperText} />
    </div>
  );
});

Input.displayName = "Input";
