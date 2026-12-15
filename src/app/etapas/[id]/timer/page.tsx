import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TimerScreen } from "@/components/live/TimerScreen";
import { loadLiveEvent } from "@/lib/events/live-data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Timer", robots: { index: false } };

export default async function TimerPage({ params }: PageProps<"/etapas/[id]/timer">) {
  const { id } = await params;
  const event = await loadLiveEvent(await createClient(), id);
  if (!event) notFound();
  return <TimerScreen initial={event} />;
}
