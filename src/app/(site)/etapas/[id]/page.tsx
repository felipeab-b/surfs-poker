import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FeltBackground } from "@/components/brand/FeltBackground";
import { BlindStructure, levelRowsFromDb } from "@/components/events/BlindStructure";
import { ChipBreakdown } from "@/components/events/ChipBreakdown";
import { PlayerAvatar } from "@/components/players/PlayerAvatar";
import { formatCents } from "@/lib/format";
import { EVENT_STATUS_LABEL, END_MODE_LABEL, formatEventDate } from "@/lib/labels";
import { availableRebuys, stackValue } from "@/lib/poker/chips";
import { computeEventPayouts } from "@/lib/poker/payouts";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Etapa" };

export default async function EventPage({ params }: PageProps<"/etapas/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: event } = await supabase
    .from("events")
    .select(
      "*, season:seasons(name, fund_pct), event_levels(*), entries(id, rebuys, player:players!entries_player_id_fkey(id, name, nickname, avatar_url))",
    )
    .eq("id", id)
    .order("idx", { referencedTable: "event_levels" })
    .maybeSingle();
  if (!event) notFound();

  const players = event.entries
    .map((e) => e.player)
    .filter((p) => p !== null)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const totalRebuys = event.entries.reduce((s, e) => s + e.rebuys, 0);
  const stack = stackValue(event.chips_per_color);
  const payouts = computeEventPayouts({
    buyInCents: event.buy_in_cents,
    rebuyPriceCents: event.rebuy_price_cents,
    players: players.length,
    totalRebuys,
    fundPct: event.season?.fund_pct,
  });

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-sea">
          {EVENT_STATUS_LABEL[event.status]} · {END_MODE_LABEL[event.end_mode]}
          {event.season ? ` · ${event.season.name}` : ""}
        </p>
        <h1 className="font-display text-4xl tracking-wide capitalize">{formatEventDate(event.date)}</h1>
        {event.location && <p className="text-muted-foreground">{event.location}</p>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
            <h2 className="font-display text-xl tracking-wide">Jogadores ({players.length})</h2>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {players.map((p) => (
                <li key={p.id} className="flex items-center gap-2 rounded-xl bg-surface-2 p-2">
                  <PlayerAvatar name={p.name} url={p.avatar_url} size={36} />
                  <span className="min-w-0 truncate text-sm font-medium">{p.nickname || p.name}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="font-display text-xl tracking-wide">Estrutura de blinds</h2>
            <BlindStructure levels={levelRowsFromDb(event.event_levels)} />
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
          <FeltBackground className="rounded-2xl border border-border p-5">
            <h2 className="mb-4 font-display text-2xl tracking-wide">Fichas</h2>
            <ChipBreakdown
              chipsPerColor={event.chips_per_color}
              stack={stack}
              availableRebuys={Math.max(
                0,
                availableRebuys({ kits: event.kits, players: players.length, chipsPerColor: event.chips_per_color }) - totalRebuys,
              )}
            />
          </FeltBackground>
          <div className="glow-gold rounded-2xl bg-surface p-5">
            <p className="text-sm text-muted-foreground">Pote</p>
            <p className="font-numeric text-4xl text-gold">{formatCents(payouts.potCents)}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Prêmios: <span className="font-numeric text-foreground">{payouts.prizesCents.map(formatCents).join(" / ")}</span> ·
              caixinha <span className="font-numeric">{formatCents(payouts.fundCents)}</span>
            </p>
          </div>
          <p className="text-sm text-muted-foreground">A etapa ao vivo (timer, rebuy e eliminações) chega na próxima parte.</p>
        </aside>
      </div>
    </section>
  );
}
