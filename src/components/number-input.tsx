"use client";

import { cn } from "@/lib/utils";
import { Coins, Minus, Plus } from "lucide-react";
import { useRef, useState } from "react";

export interface NumberInputProps {
  stepper?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  value?: number;
  disabled?: boolean;
  label?: string;
  onValueChange?: (value: number | undefined) => void;
}

function replayCoinBounce(element: HTMLElement | null) {
  if (!element) return;
  element.classList.remove("animate-coin-bounce");
  void element.offsetWidth;
  element.classList.add("animate-coin-bounce");
}

export const NumberInput = ({
  stepper = 10,
  defaultValue = 0,
  min = 0,
  max = 100,
  value: controlledValue,
  onValueChange,
  disabled = false,
  label,
}: NumberInputProps) => {
  const isControlled = controlledValue !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const value = isControlled ? controlledValue : uncontrolledValue;
  const coinRef = useRef<HTMLDivElement>(null);

  const update = (next: number) => {
    const clamped = Math.max(min, Math.min(max, next));
    if (!isControlled) {
      setUncontrolledValue(clamped);
    }
    onValueChange?.(clamped);
    if (clamped > 0) replayCoinBounce(coinRef.current);
  };

  const isActive = value > 0;
  const decrementLabel = label
    ? `「${label}」のコインを減らす`
    : "コインを減らす";
  const incrementLabel = label
    ? `「${label}」のコインを増やす`
    : "コインを増やす";
  const spinbuttonLabel = label ? `「${label}」のコイン数` : "コイン数";

  return (
    <div className="flex w-full items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => update(value - stepper)}
        disabled={disabled || value <= min}
        aria-label={decrementLabel}
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full duration-150",
          "transition-[transform,background-color,border-color,opacity] active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100",
          "border border-border bg-secondary text-secondary-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:pointer-events-none disabled:opacity-40",
          "hover:bg-muted",
        )}
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>

      <div
        role="spinbutton"
        tabIndex={disabled ? -1 : 0}
        aria-label={spinbuttonLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-disabled={disabled}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === "ArrowUp" || event.key === "ArrowRight") {
            event.preventDefault();
            update(value + stepper);
          } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
            event.preventDefault();
            update(value - stepper);
          } else if (event.key === "Home") {
            event.preventDefault();
            update(min);
          } else if (event.key === "End") {
            event.preventDefault();
            update(max);
          }
        }}
        className="inline-flex min-h-11 min-w-12 items-center justify-center rounded-md px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <div ref={coinRef} className="flex items-center justify-center gap-1">
          <Coins
            className={cn(
              "size-4 shrink-0",
              isActive ? "text-coin" : "text-muted-foreground",
            )}
            aria-hidden="true"
          />
          <span
            className={cn(
              "text-base font-bold tabular-nums transition-colors duration-200 motion-reduce:transition-none",
              isActive ? "text-coin" : "text-muted-foreground",
            )}
            aria-live="polite"
          >
            {value}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => update(value + stepper)}
        disabled={disabled || value >= max}
        aria-label={incrementLabel}
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full duration-150",
          "transition-[transform,background-color,border-color,opacity] active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100",
          "border border-border bg-secondary text-secondary-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:pointer-events-none disabled:opacity-40",
          "hover:bg-muted",
          isActive && "border-coin/30 bg-coin-muted text-coin hover:bg-coin-muted",
        )}
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
};
