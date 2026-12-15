import { displayName } from "@/lib/events/live-data";
import type { SeasonPayout } from "@/lib/poker/season";
import type { RankingData } from "@/lib/ranking/data";

import { Podium, type PodiumPlace } from "./Podium";
import { RankingTable } from "./RankingTable";

/** Pódio (top 3 em cartas) + tabela completa. */
export function RankingBoard({ ranking, payouts }: { ranking: RankingData; payouts?: SeasonPayout[] }) {
  const fundByPlayer = new Map(payouts?.map((p) => [p.playerId, p.amountCents]));
  const places: PodiumPlace[] = ranking.rows.slice(0, 3).flatMap((row) => {
    const player = ranking.players.get(row.playerId);
    if (!player) return [];
    return [
      {
        playerId: row.playerId,
        rank: row.rank,
        name: displayName(player),
        fullName: player.name,
        avatarUrl: player.avatarUrl,
        points: row.points,
        wins: row.wins,
        fundCents: fundByPlayer.get(row.playerId),
      },
    ];
  });

  return (
    <div className="flex flex-col gap-6">
      <Podium places={places} />
      <RankingTable rows={ranking.rows} players={ranking.players} eventsCount={ranking.eventsCount} />
    </div>
  );
}

export function EmptyRanking({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-10 text-center text-muted-foreground">
      {children}
    </div>
  );
}

export function RankingSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Carregando ranking">
      <div className="h-10 w-64 animate-pulse rounded-xl bg-surface" />
      <div className="grid grid-cols-3 items-end gap-3">
        <div className="aspect-[5/7] animate-pulse rounded-2xl bg-surface" />
        <div className="aspect-[5/7] animate-pulse rounded-2xl bg-surface" />
        <div className="aspect-[5/7] animate-pulse rounded-2xl bg-surface" />
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-surface" />
    </div>
  );
}
