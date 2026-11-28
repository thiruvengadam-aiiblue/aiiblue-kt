"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  FieldLabel,
  FieldMessage,
  formControlClasses,
  invalidControlClasses,
  joinDescribedBy,
} from "../form/field";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "children" | "onChange" | "value" | "defaultValue" | "type"
> & {
  options: readonly SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  label?: string;
  helperText?: string;
  error?: string;
  placeholder?: string;
  name?: string;
  required?: boolean;
};

function firstEnabledIndex(options: readonly SelectOption[]): number {
  return options.findIndex((option) => !option.disabled);
}

function lastEnabledIndex(options: readonly SelectOption[]): number {
  for (let index = options.length - 1; index >= 0; index -= 1) {
    if (!options[index]?.disabled) return index;
  }
  return -1;
}

function initialIndex(options: readonly SelectOption[], value: string): number {
  const selected = options.findIndex(
    (option) => option.value === value && !option.disabled,
  );
  return selected >= 0 ? selected : firstEnabledIndex(options);
}

function nextEnabledIndex(
  options: readonly SelectOption[],
  current: number,
  direction: 1 | -1,
): number {
  if (options.length === 0) return -1;

  let index = current;
  for (let step = 0; step < options.length; step += 1) {
    index = (index + direction + options.length) % options.length;
    if (!options[index]?.disabled) return index;
  }
  return -1;
}

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  {
    options,
    value: controlledValue,
    defaultValue = "",
    onValueChange,
    label,
    helperText,
    error,
    placeholder = "Select an option",
    name,
    required,
    disabled,
    id,
    className,
    onKeyDown,
    onClick,
    "aria-describedby": describedBy,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const labelId = `${controlId}-label`;
  const listId = `${controlId}-listbox`;
  const messageId = `${controlId}-message`;
  const optionId = (index: number) => `${listId}-option-${index}`;

  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const selectedValue = controlledValue ?? uncontrolledValue;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    initialIndex(options, selectedValue),
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);
  const lastSyncedValue = useRef(selectedValue);

  useEffect(() => {
    if (lastSyncedValue.current === selectedValue) return;
    lastSyncedValue.current = selectedValue;
    setActiveIndex(initialIndex(options, selectedValue));
  }, [options, selectedValue]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        rootRef.current?.contains(event.target)
      ) {
        return;
      }
      setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    optionRefs.current[activeIndex]?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex, open]);

  const hasMessage = Boolean(error) || Boolean(helperText);
  const selectedOption = options.find(
    (option) => option.value === selectedValue,
  );
  const preferredIndex = initialIndex(options, selectedValue);
  const activeOption = options[activeIndex];

  function assignButtonRef(node: HTMLButtonElement | null) {
    buttonRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }

  function openAt(index: number) {
    setActiveIndex(index);
    setOpen(true);
  }

  function selectOption(option: SelectOption) {
    if (option.disabled || disabled) return;

    if (controlledValue === undefined) setUncontrolledValue(option.value);
    onValueChange?.(option.value);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function move(direction: 1 | -1) {
    const index = nextEnabledIndex(options, activeIndex, direction);
    if (index >= 0) setActiveIndex(index);
  }

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    onClick?.(event);
    if (event.defaultPrevented || disabled) return;

    if (open) setOpen(false);
    else openAt(preferredIndex);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || disabled) return;

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (open) move(1);
        else openAt(preferredIndex);
        break;
      case "ArrowUp":
        event.preventDefault();
        if (open) move(-1);
        else openAt(lastEnabledIndex(options));
        break;
      case "Home":
        event.preventDefault();
        if (open) setActiveIndex(firstEnabledIndex(options));
        else openAt(firstEnabledIndex(options));
        break;
      case "End":
        event.preventDefault();
        if (open) setActiveIndex(lastEnabledIndex(options));
        else openAt(lastEnabledIndex(options));
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (open) {
          if (activeOption && !activeOption.disabled) selectOption(activeOption);
        } else {
          openAt(preferredIndex);
        }
        break;
      case "Escape":
        if (open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          buttonRef.current?.focus();
        }
        break;
      case "Tab":
        if (open) setOpen(false);
        break;
      default:
        break;
    }
  }

  return (
    <div ref={rootRef} className="flex w-full flex-col gap-1.5">
      {label ? (
        <FieldLabel
          id={labelId}
          htmlFor={controlId}
          required={required}
        >
          {label}
        </FieldLabel>
      ) : null}

      <div className="relative">
        <button
          {...props}
          ref={assignButtonRef}
          id={controlId}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={
            open && activeIndex >= 0 ? optionId(activeIndex) : undefined
          }
          aria-invalid={error ? true : undefined}
          aria-describedby={joinDescribedBy(
            describedBy,
            hasMessage ? messageId : undefined,
          )}
          aria-required={required || undefined}
          disabled={disabled}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          className={cn(
            formControlClasses,
            "flex h-10 items-center justify-between gap-2 px-3 text-left",
            open && "border-primary/60 ring-2 ring-ring/20",
            error && invalidControlClasses,
            className,
          )}
        >
          <span
            className={cn(
              "min-w-0 truncate",
              !selectedOption && "text-muted-foreground",
            )}
          >
            {selectedOption?.label ?? placeholder}
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none",
              open && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>

        {name ? (
          <input
            type="hidden"
            name={name}
            value={selectedValue}
            disabled={disabled}
          />
        ) : null}

        {open ? (
          <ul
            id={listId}
            role="listbox"
            aria-labelledby={label ? labelId : controlId}
            className="absolute z-20 mt-1.5 max-h-60 w-full overflow-auto rounded-lg border border-border bg-surface-elevated p-1 shadow-lg"
          >
            {options.map((option, index) => {
              const selected = option.value === selectedValue;
              const active = index === activeIndex;

              return (
                <li
                  key={option.value}
                  ref={(node) => {
                    optionRefs.current[index] = node;
                  }}
                  id={optionId(index)}
                  role="option"
                  aria-selected={selected}
                  aria-disabled={option.disabled || undefined}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => selectOption(option)}
                  onMouseEnter={() => {
                    if (!option.disabled) setActiveIndex(index);
                  }}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm",
                    active && !option.disabled && "bg-muted",
                    selected && "font-medium text-foreground",
                    option.disabled &&
                      "cursor-not-allowed text-muted-foreground opacity-50",
                  )}
                >
                  <span className="min-w-0 truncate">{option.label}</span>
                  {selected ? (
                    <Check
                      className="size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>

      <FieldMessage id={messageId} error={error} helperText={helperText} />
    </div>
  );
});

Select.displayName = "Select";
