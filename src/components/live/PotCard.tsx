"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";

import { Chip } from "@/components/brand/Chip";
import { formatCents } from "@/lib/format";
import type { EventPayouts } from "@/lib/poker/payouts";
import { cn } from "@/lib/utils";

/** Fichas "caindo" no pote a cada novo rebuy (400 ms). */
function useRebuyDrops(totalRebuys: number) {
  const [prev, setPrev] = useState(totalRebuys);
  const [drops, setDrops] = useState<number[]>([]);
  if (totalRebuys !== prev) {
    // Ajuste de estado durante o render quando a prop muda (padrão recomendado pelo React).
    setPrev(totalRebuys);
    if (totalRebuys > prev) setDrops((d) => [...d, Date.now()]);
  }
  const remove = (id: number) => setDrops((d) => d.filter((x) => x !== id));
  return { drops, remove };
}

export function PotCard({
  payouts,
  totalRebuys,
  rebuysLeft,
  size = "md",
  className,
}: {
  payouts: EventPayouts;
  totalRebuys: number;
  rebuysLeft?: number;
  size?: "md" | "tv";
  className?: string;
}) {
  const reduce = useReducedMotion();
  const { drops, remove } = useRebuyDrops(totalRebuys);

  return (
    <div className={cn("glow-gold relative overflow-visible rounded-2xl bg-night/60 px-5 py-3", className)}>
      <div className="pointer-events-none absolute inset-x-0 -top-2 flex justify-center" aria-hidden>
        <AnimatePresence>
          {!reduce &&
            drops.map((id) => (
              <motion.span
                key={id}
                className="absolute flex gap-1"
                initial={{ y: -56, opacity: 0, rotate: -25 }}
                animate={{ y: 6, opacity: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ duration: 0.4, ease: "easeIn" }}
                onAnimationComplete={() => setTimeout(() => remove(id), 250)}
              >
                <Chip value={25} size="sm" />
                <Chip value={10} size="sm" />
                <Chip value={50} size="sm" />
              </motion.span>
            ))}
        </AnimatePresence>
      </div>
      <p className={cn("text-muted-foreground", size === "tv" ? "text-[clamp(1rem,1.6vw,1.5rem)] [@media(max-height:500px)]:hidden" : "text-xs")}>Pote</p>
      <p className={cn("font-numeric leading-tight text-gold", size === "tv" ? "text-[min(clamp(2.5rem,5.5vw,5.5rem),11vh)]" : "text-4xl")}>
        {formatCents(payouts.potCents)}
      </p>
      <p className={cn("text-muted-foreground", size === "tv" ? "text-[clamp(1rem,1.6vw,1.6rem)] [@media(max-height:500px)]:hidden" : "text-sm")}>
        Prêmios <span className="font-numeric text-foam">{payouts.prizesCents.map(formatCents).join(" / ")}</span>
      </p>
      {size === "md" && (
        <p className="text-sm text-muted-foreground">
          Caixinha <span className="font-numeric">{formatCents(payouts.fundCents)}</span> ·{" "}
          <span className="font-numeric">{totalRebuys}</span> rebuys
          {rebuysLeft !== undefined && (
            <>
              {" "}
              · <span className="font-numeric">{rebuysLeft}</span> disponíveis
            </>
          )}
        </p>
      )}
    </div>
  );
}
