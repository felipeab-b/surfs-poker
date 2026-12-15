import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EventSummary } from "@/components/live/EventSummary";
import { LiveEvent } from "@/components/live/LiveEvent";
import { getAdmin } from "@/lib/auth";
import { loadLiveEvent } from "@/lib/events/live-data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Etapa" };

export default async function EventPage({ params }: PageProps<"/etapas/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [event, admin] = await Promise.all([loadLiveEvent(supabase, id), getAdmin()]);
  if (!event) notFound();
  // Etapa encerrada não muda mais: resumo direto, sem polling.
  if (event.status === "finished") return <EventSummary data={event} />;

  return <LiveEvent initial={event} isAdmin={admin !== null} />;
}
