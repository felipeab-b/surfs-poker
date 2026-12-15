import type { Metadata } from "next";
import { notFound } from "next/navigation";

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

  return <LiveEvent initial={event} isAdmin={admin !== null} />;
}
