"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { loadLiveEvent, type LiveEventData } from "@/lib/events/live-data";
import { createClient } from "@/lib/supabase/client";

const POLL_MS = 10_000;

/**
 * Estado da etapa no navegador: começa com o dado do servidor, busca de novo a cada ~10s,
 * ao voltar para a aba e quando `refresh()` é chamado (depois de cada ação do admin).
 */
export function useLiveEvent(initial: LiveEventData) {
  const [data, setData] = useState(initial);
  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);

  const refresh = useCallback(async () => {
    supabaseRef.current ??= createClient();
    const next = await loadLiveEvent(supabaseRef.current, initial.id);
    if (next) setData(next);
  }, [initial.id]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
    };
  }, [refresh]);

  return { data, refresh };
}
