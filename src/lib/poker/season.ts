import { potCents, SEASON_FUND_SPLIT, splitByPercentages, splitTiedPrize } from "./payouts";
import { computeRankingWithChange, type EventResult, type RankingRow, type RankingRowWithChange } from "./ranking";

export interface FinishedEventEntry {
  playerId: string;
  position: number;
  points: number;
  prizeCents: number;
  rebuys: number;
  /** Quem eliminou (player id); `null`/ausente se campeão, acordo ou não informado. */
  eliminatedBy?: string | null;
}

export interface FinishedEvent {
  id: string;
  seasonId?: string;
  /** Data da etapa, "YYYY-MM-DD". */
  date: string;
  /** Desempata a ordem de etapas no mesmo dia (ISO). */
  createdAt: string;
  buyInCents: number;
  rebuyPriceCents: number;
  entries: readonly FinishedEventEntry[];
}

/** Etapas da mais antiga para a mais recente. */
export function sortChronologically<T extends Pick<FinishedEvent, "date" | "createdAt">>(events: readonly T[]): T[] {
  return [...events].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
}

export function eventPotCents(event: FinishedEvent): number {
  return potCents({
    buyInCents: event.buyInCents,
    rebuyPriceCents: event.rebuyPriceCents,
    players: event.entries.length,
    totalRebuys: event.entries.reduce((s, e) => s + e.rebuys, 0),
  });
}

/**
 * Quanto a etapa deixou na caixinha: pote − prêmios pagos.
 * Usa o que foi de fato gravado (não recalcula com o % atual da temporada).
 */
export function eventFundCents(event: FinishedEvent): number {
  const prizes = event.entries.reduce((s, e) => s + e.prizeCents, 0);
  return Math.max(0, eventPotCents(event) - prizes);
}

/** Caixinha acumulada = soma do que cada etapa encerrada deixou. */
export function seasonFundCents(events: readonly FinishedEvent[]): number {
  return events.reduce((s, e) => s + eventFundCents(e), 0);
}

function toResults(events: readonly FinishedEvent[]): EventResult[] {
  return events.flatMap((ev) =>
    ev.entries.map((e) => ({
      eventId: ev.id,
      playerId: e.playerId,
      position: e.position,
      points: e.points,
      prizeCents: e.prizeCents,
    })),
  );
}

/**
 * Ranking (temporada ou geral) com a variação ▲▼ em relação a antes da etapa mais recente.
 * Sem etapas, ranking vazio.
 */
export function standings(events: readonly FinishedEvent[]): RankingRowWithChange[] {
  const ordered = sortChronologically(events);
  const last = ordered.at(-1);
  if (!last) return [];
  return computeRankingWithChange(toResults(ordered), last.id);
}

export interface SeasonPayout {
  playerId: string;
  /** Posição no ranking (empatados compartilham). */
  position: number;
  amountCents: number;
}

/**
 * Caixinha paga ao top 3 em 50 / 30 / 20 (sobras de arredondamento para o 1º).
 * Empate total no ranking: os empatados dividem a soma das fatias das posições que ocupam.
 * Com menos de 3 jogadores no ranking, a fatia que sobra vai para o 1º.
 */
export function closeSeasonPayouts(
  fundTotalCents: number,
  ranking: readonly Pick<RankingRow, "playerId" | "rank">[],
): SeasonPayout[] {
  const slots = Math.min(SEASON_FUND_SPLIT.length, ranking.length);
  if (slots === 0) return [];
  const amounts = splitByPercentages(fundTotalCents, SEASON_FUND_SPLIT.slice(0, slots));

  const sorted = [...ranking].sort((a, b) => a.rank - b.rank);
  const payouts: SeasonPayout[] = [];
  let start = 0;
  while (start < sorted.length) {
    const rank = sorted[start]!.rank;
    let end = start;
    while (end < sorted.length && sorted[end]!.rank === rank) end++;
    const firstPosition = start + 1;
    if (firstPosition > slots) break;

    const group = sorted.slice(start, end);
    const positions = group.map((_, i) => firstPosition + i);
    const shares = splitTiedPrize(amounts, positions);
    group.forEach((row, i) => payouts.push({ playerId: row.playerId, position: firstPosition, amountCents: shares[i]! }));
    start = end;
  }
  return payouts;
}
