import type { Enums } from "@/lib/supabase/database.types";

export const EVENT_STATUS_LABEL: Record<Enums<"event_status">, string> = {
  scheduled: "Marcada",
  running: "Ao vivo",
  finished: "Encerrada",
};

export const END_MODE_LABEL: Record<Enums<"end_mode">, string> = {
  knockout: "Torneio",
  agreement: "Fim mútuo",
};

const dateFmt = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

/** "2027-01-10" → "Dom., 10 de jan. de 2027" (data sem fuso; só a primeira letra maiúscula). */
export function formatEventDate(date: string): string {
  const text = dateFmt.format(new Date(`${date}T00:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
}
