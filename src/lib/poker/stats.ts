export interface StatsEntry {
  eventId: string;
  playerId: string;
  /** `null` enquanto a etapa não terminou (entradas assim são ignoradas). */
  position: number | null;
  rebuys: number;
  prizeCents: number;
  buyInCents: number;
  rebuyPriceCents: number;
  eliminatedBy: string | null;
}

export interface PlayerStats {
  eventsPlayed: number;
  wins: number;
  itm: number;
  /** 0–100, 1 casa decimal. */
  itmPct: number;
  /** `null` se não jogou nenhuma etapa. */
  avgPosition: number | null;
  totalPrizeCents: number;
  totalSpentCents: number;
  /** `prêmios + caixinha recebida − (buy-ins + rebuys)`. */
  profitCents: number;
}

const round = (value: number, decimals: number) => {
  const f = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * f) / f;
};

function finished(entries: readonly StatsEntry[]) {
  return entries.filter((e): e is StatsEntry & { position: number } => e.position !== null);
}

export function entryCostCents(entry: StatsEntry): number {
  return entry.buyInCents + entry.rebuys * entry.rebuyPriceCents;
}

export function playerStats(
  playerId: string,
  entries: readonly StatsEntry[],
  seasonPayoutsCents = 0,
): PlayerStats {
  const mine = finished(entries).filter((e) => e.playerId === playerId);
  const eventsPlayed = mine.length;
  const wins = mine.filter((e) => e.position === 1).length;
  const itm = mine.filter((e) => e.prizeCents > 0).length;
  const totalPrizeCents = mine.reduce((s, e) => s + e.prizeCents, 0);
  const totalSpentCents = mine.reduce((s, e) => s + entryCostCents(e), 0);

  return {
    eventsPlayed,
    wins,
    itm,
    itmPct: eventsPlayed === 0 ? 0 : round((itm / eventsPlayed) * 100, 1),
    avgPosition:
      eventsPlayed === 0 ? null : round(mine.reduce((s, e) => s + e.position, 0) / eventsPlayed, 2),
    totalPrizeCents,
    totalSpentCents,
    profitCents: totalPrizeCents + seasonPayoutsCents - totalSpentCents,
  };
}

export interface Rival {
  /** Empatados no topo aparecem todos. */
  playerIds: string[];
  count: number;
}

function topCounts(ids: readonly string[]): Rival | null {
  if (ids.length === 0) return null;
  const counts = new Map<string, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  const max = Math.max(...counts.values());
  const playerIds = [...counts.entries()]
    .filter(([, c]) => c === max)
    .map(([id]) => id)
    .sort();
  return { playerIds, count: max };
}

/** Carrasco: quem mais te eliminou. */
export function nemesis(playerId: string, entries: readonly StatsEntry[]): Rival | null {
  return topCounts(
    finished(entries)
      .filter((e) => e.playerId === playerId && e.eliminatedBy !== null)
      .map((e) => e.eliminatedBy!),
  );
}

/** Freguês: quem você mais eliminou. */
export function victim(playerId: string, entries: readonly StatsEntry[]): Rival | null {
  return topCounts(
    finished(entries)
      .filter((e) => e.eliminatedBy === playerId)
      .map((e) => e.playerId),
  );
}
