import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export const fieldLabelClasses =
  "text-sm font-medium leading-none text-foreground";
export const fieldMessageClasses = "text-xs leading-relaxed";

export const formControlClasses =
  "w-full rounded-md border border-input bg-background text-sm text-foreground shadow-sm transition-[color,background-color,border-color,box-shadow] placeholder:text-muted-foreground hover:border-muted-foreground/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 read-only:bg-muted/40 read-only:text-muted-foreground motion-reduce:transition-none";

export const invalidControlClasses =
  "border-danger hover:border-danger focus-visible:ring-danger";

type FieldLabelProps = {
  htmlFor: string;
  id?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
};

export function FieldLabel({
  htmlFor,
  id,
  required,
  className,
  children,
}: FieldLabelProps) {
  return (
    <label id={id} htmlFor={htmlFor} className={cn(fieldLabelClasses, className)}>
      {children}
      {required ? (
        <span className="ml-0.5 text-danger" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}

type FieldMessageProps = {
  id: string;
  error?: string;
  helperText?: string;
  className?: string;
};

export function FieldMessage({
  id,
  error,
  helperText,
  className,
}: FieldMessageProps) {
  if (!error && !helperText) return null;

  return (
    <p
      id={id}
      role={error ? "alert" : undefined}
      className={cn(
        fieldMessageClasses,
        error ? "text-danger" : "text-muted-foreground",
        className,
      )}
    >
      {error ?? helperText}
    </p>
  );
}

export function joinDescribedBy(
  ...values: Array<string | undefined>
): string | undefined {
  const joined = values.filter(Boolean).join(" ");
  return joined || undefined;
}
