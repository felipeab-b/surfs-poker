"use client";

import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Campo numérico com − / + (fácil de usar no celular) e um slider. */
export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground">{label}</span>
        <div className="flex items-center gap-1.5">
          <Button type="button" variant="secondary" size="icon" className="size-8" aria-label={`Menos ${label.toLowerCase()}`} disabled={value <= min} onClick={() => set(value - 1)}>
            <Minus />
          </Button>
          <output aria-live="polite" className="w-8 text-center font-numeric text-2xl">
            {value}
          </output>
          <Button type="button" variant="secondary" size="icon" className="size-8" aria-label={`Mais ${label.toLowerCase()}`} disabled={value >= max} onClick={() => set(value + 1)}>
            <Plus />
          </Button>
        </div>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => set(Number(e.currentTarget.value))}
        className="w-full accent-sea"
      />
    </div>
  );
}
