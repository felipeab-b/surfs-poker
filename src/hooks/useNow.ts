"use client";

import { useEffect, useState } from "react";

/** "Agora" no relógio do servidor (corrigido por `offsetMs`), atualizado a cada `intervalMs`. */
export function useNow(offsetMs: number, intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now() + offsetMs);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + offsetMs), intervalMs);
    return () => clearInterval(id);
  }, [offsetMs, intervalMs]);
  return now;
}
