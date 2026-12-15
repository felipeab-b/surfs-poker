"use client";

import { useEffect, useState } from "react";

import { formatClock } from "@/lib/format";

const LEVEL_MS = 20 * 60_000;

/** Relógio regressivo de demonstração: compara dígitos tabulares x proporcionais. */
export function ClockDemo({ startMs = LEVEL_MS, tabular = true, className }: { startMs?: number; tabular?: boolean; className?: string }) {
  const [remaining, setRemaining] = useState(startMs);

  useEffect(() => {
    const id = setInterval(() => setRemaining((r) => (r <= 1000 ? startMs : r - 1000)), 1000);
    return () => clearInterval(id);
  }, [startMs]);

  return (
    <span className={className} style={tabular ? undefined : { fontVariantNumeric: "proportional-nums" }}>
      {formatClock(remaining)}
    </span>
  );
}
