import type { Metadata } from "next";
import { Suspense } from "react";

import { EmptyRanking, RankingBoard, RankingSkeleton } from "@/components/ranking/RankingBoard";
import { formatCents, formatNumber } from "@/lib/format";
import { loadFinishedEvents } from "@/lib/ranking/data";
import { eventPotCents, seasonFundCents, standings } from "@/lib/poker/season";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Ranking geral" };

export default function AllTimeRankingPage() {
  return (
    <Suspense fallback={<RankingSkeleton />}>
      <AllTimeRanking />
    </Suspense>
  );
}

async function AllTimeRanking() {
  const supabase = await createClient();
  const [{ events, players }, { count: seasons }] = await Promise.all([
    loadFinishedEvents(supabase),
    supabase.from("seasons").select("id", { count: "exact", head: true }),
  ]);
  const rows = standings(events);
  const ranking = { rows, players, eventsCount: events.length, fundCents: seasonFundCents(events) };
  const potTotal = events.reduce((s, e) => s + eventPotCents(e), 0);

  return (
    <section className="flex flex-col gap-6">
      <header>
        <p className="text-sm text-sea">Todas as temporadas</p>
        <h1 className="font-display text-4xl tracking-wide sm:text-5xl">Ranking geral</h1>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        {rows.length === 0 ? (
          <EmptyRanking>
            <p>Nenhuma etapa ainda. Bora marcar a primeira?</p>
          </EmptyRanking>
        ) : (
          <RankingBoard ranking={ranking} />
        )}
        <dl className="grid grid-cols-2 gap-3 lg:sticky lg:top-6">
          <Stat label="Etapas" value={formatNumber(events.length)} />
          <Stat label="Temporadas" value={formatNumber(seasons ?? 0)} />
          <Stat label="Jogadores" value={formatNumber(players.size)} />
          <Stat label="Rebuys" value={formatNumber(events.reduce((s, e) => s + e.entries.reduce((a, en) => a + en.rebuys, 0), 0))} />
          <Stat label="Já rolou na mesa" value={formatCents(potTotal)} gold wide />
          <Stat label="Foi para as caixinhas" value={formatCents(ranking.fundCents)} wide />
        </dl>
      </div>
    </section>
  );
}

function Stat({ label, value, gold, wide }: { label: string; value: string; gold?: boolean; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2 rounded-2xl border border-border bg-surface p-4" : "rounded-2xl border border-border bg-surface p-4"}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={gold ? "font-numeric text-2xl text-gold" : "font-numeric text-2xl"}>{value}</dd>
    </div>
  );
}
