"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import type { LiveBanners } from "@/lib/poker/live";
import { cn } from "@/lib/utils";

type Banner = { key: string; text: string; tone: "gold" | "sea" | "foam" };

export function bannerList(b: LiveBanners): Banner[] {
  const list: Banner[] = [];
  if (b.isBreak) list.push({ key: "break", text: "INTERVALO", tone: "foam" });
  if (b.lastRebuyLevel) list.push({ key: "rebuy", text: "ÚLTIMO NÍVEL DE REBUY", tone: "gold" });
  if (b.colorUp) list.push({ key: "colorup", text: b.colorUp, tone: "sea" });
  return list;
}

const TONES = {
  gold: "border-gold/60 bg-gold/15 text-gold",
  sea: "border-sea/60 bg-sea/15 text-sea",
  foam: "border-foam/50 bg-foam/10 text-foam",
};

/** Avisos animados: último nível de rebuy, intervalo e color up. */
export function Banners({ banners, size = "md", className }: { banners: LiveBanners; size?: "md" | "tv"; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div aria-live="polite" className={cn("flex flex-wrap justify-center gap-3", className)}>
      <AnimatePresence initial={false}>
        {bannerList(banners).map((b) => (
          <motion.span
            key={b.key}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.9 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: [0.9, 1.06, 1] }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.45 }}
            className={cn(
              "rounded-full border font-display tracking-wide",
              size === "tv" ? "px-6 py-[min(0.5rem,1vh)] text-[min(clamp(1.5rem,3.2vw,3rem),7vh)]" : "px-4 py-1.5 text-xl",
              TONES[b.tone],
            )}
          >
            {b.text}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}
