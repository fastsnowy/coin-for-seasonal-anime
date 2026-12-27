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

  return (
    <div className="flex w-full items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => update(value - stepper)}
        disabled={disabled || value <= min}
        aria-label="コインを減らす"
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full duration-150",
          "transition-[transform,background-color,border-color,opacity] active:scale-90",
          "border border-border bg-secondary text-secondary-foreground",
          "disabled:pointer-events-none disabled:opacity-30",
          "hover:bg-muted",
        )}
      >
        <Minus className="h-3 w-3" aria-hidden="true" />
      </button>

      <div
        className={cn(
          "min-w-14 transition-opacity duration-200",
          isActive ? "opacity-100" : "opacity-35",
        )}
      >
        <div ref={coinRef} className="flex items-center justify-center gap-1.5">
          <Coins className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span
            className={cn(
              "text-base font-bold tabular-nums transition-colors duration-200",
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
        aria-label="コインを増やす"
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full duration-150",
          "transition-[transform,background-color,border-color,opacity] active:scale-90",
          "border border-border bg-secondary text-secondary-foreground",
          "disabled:pointer-events-none disabled:opacity-30",
          "hover:bg-muted",
          isActive && "border-coin/30 bg-coin-muted text-coin hover:bg-coin-muted",
        )}
      >
        <Plus className="h-3 w-3" aria-hidden="true" />
      </button>
    </div>
  );
};
