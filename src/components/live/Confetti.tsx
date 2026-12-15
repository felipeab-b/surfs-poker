"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

type Piece = { id: number; x: number; drift: number; rotate: number; delay: number; duration: number; color: string; w: number; h: number };

const COLORS = ["var(--gold)", "var(--gold-deep)", "var(--sea)", "#7FE3D8", "var(--foam)"];

function makePieces(n: number): Piece[] {
  return Array.from({ length: n }, (_, id) => ({
    id,
    x: Math.random() * 100,
    drift: (Math.random() - 0.5) * 30,
    rotate: (Math.random() - 0.5) * 900,
    delay: Math.random() * 0.6,
    duration: 2.2 + Math.random() * 1.6,
    color: COLORS[id % COLORS.length]!,
    w: 6 + Math.random() * 6,
    h: 10 + Math.random() * 8,
  }));
}

/** Confete dourado/verde-água que toca uma vez só por `storageKey` (localStorage). */
export function ConfettiOnce({ storageKey }: { storageKey: string }) {
  const reduce = useReducedMotion();
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    if (reduce) return;
    try {
      if (localStorage.getItem(storageKey)) return;
      localStorage.setItem(storageKey, "1");
    } catch {
      return;
    }
    const t = setTimeout(() => setPieces(makePieces(70)), 150);
    const clear = setTimeout(() => setPieces([]), 5000);
    return () => {
      clearTimeout(t);
      clearTimeout(clear);
    };
  }, [reduce, storageKey]);

  if (!pieces.length) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          className="absolute top-0 block rounded-[2px]"
          style={{ left: `${p.x}vw`, width: p.w, height: p.h, background: p.color }}
          initial={{ y: "-5vh", x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: "105vh", x: `${p.drift}vw`, rotate: p.rotate, opacity: [1, 1, 0.8] }}
          transition={{ duration: p.duration, delay: p.delay, ease: "easeIn" }}
        />
      ))}
    </div>
  );
}
