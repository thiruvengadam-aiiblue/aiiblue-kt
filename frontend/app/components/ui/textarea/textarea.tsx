import {
  forwardRef,
  useId,
  type ComponentPropsWithoutRef,
} from "react";

import { cn } from "@/lib/utils";

import {
  FieldLabel,
  FieldMessage,
  formControlClasses,
  invalidControlClasses,
  joinDescribedBy,
} from "../form/field";

export type TextareaResize = "none" | "vertical" | "horizontal" | "both";

export type TextareaProps = Omit<
  ComponentPropsWithoutRef<"textarea">,
  "children"
> & {
  label?: string;
  helperText?: string;
  error?: string;
  resize?: TextareaResize;
};

const resizeClasses: Record<TextareaResize, string> = {
  none: "resize-none",
  vertical: "resize-y",
  horizontal: "resize-x",
  both: "resize",
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      label,
      helperText,
      error,
      resize = "vertical",
      className,
      id,
      required,
      disabled,
      readOnly,
      rows = 3,
      "aria-describedby": describedBy,
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const messageId = `${textareaId}-message`;
    const hasMessage = Boolean(error) || Boolean(helperText);

    return (
      <div className="flex w-full flex-col gap-1.5">
        {label ? (
          <FieldLabel htmlFor={textareaId} required={required}>
            {label}
          </FieldLabel>
        ) : null}

        <textarea
          {...props}
          ref={ref}
          id={textareaId}
          rows={rows}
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
            "min-h-24 px-3 py-2.5 leading-relaxed",
            resizeClasses[resize],
            error && invalidControlClasses,
            className,
          )}
        />

        <FieldMessage id={messageId} error={error} helperText={helperText} />
      </div>
    );
  },
);

Textarea.displayName = "Textarea";
