import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PlayerProfileView } from "@/components/players/PlayerProfileView";
import { loadPlayerProfile } from "@/lib/players/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Jogador" };

export default async function PlayerPage({ params, searchParams }: PageProps<"/jogadores/[id]">) {
  const [{ id }, { temporada }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const profile = await loadPlayerProfile(supabase, id, typeof temporada === "string" ? temporada : undefined);
  if (!profile) notFound();

  return <PlayerProfileView profile={profile} />;
}
