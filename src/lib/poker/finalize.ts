import { settleAgreement } from "./agreement";
import { prizeForPosition } from "./payouts";
import { eventPoints } from "./ranking";

export interface FinalizeEntry {
  id: string;
  position: number | null;
}

export interface FinalResult {
  entryId: string;
  position: number;
  prizeCents: number;
  points: number;
  finalChips: number | null;
}

export type FinalizeOutcome = { ok: true; results: FinalResult[] } | { ok: false; message: string };

/** Os eliminados precisam ocupar exatamente as posições `from..to`, sem buracos nem repetição. */
function eliminatedPositionsOk(entries: readonly FinalizeEntry[], from: number, to: number): boolean {
  const positions = entries.flatMap((e) => (e.position === null ? [] : [e.position])).sort((a, b) => a - b);
  if (positions.length !== to - from + 1) return false;
  return positions.every((p, i) => p === from + i);
}

function eliminatedResults(entries: readonly FinalizeEntry[], players: number, prizesCents: readonly number[]): FinalResult[] {
  return entries.flatMap((e) =>
    e.position === null
      ? []
      : [
          {
            entryId: e.id,
            position: e.position,
            prizeCents: prizeForPosition(prizesCents, e.position),
            points: eventPoints(players, e.position),
            finalChips: null,
          },
        ],
  );
}

/** Torneio: sobrou 1 na mesa → campeão. Eliminados mantêm a posição da eliminação. */
export function finalizeKnockout({
  entries,
  prizesCents,
}: {
  entries: readonly FinalizeEntry[];
  prizesCents: readonly number[];
}): FinalizeOutcome {
  const players = entries.length;
  const remaining = entries.filter((e) => e.position === null);
  if (remaining.length !== 1) {
    return { ok: false, message: `Ainda há ${remaining.length} jogadores na mesa.` };
  }
  if (!eliminatedPositionsOk(entries, 2, players)) {
    return { ok: false, message: "Posições dos eliminados inconsistentes. Recarregue a etapa." };
  }
  const champion = remaining[0]!;
  return {
    ok: true,
    results: [
      { entryId: champion.id, position: 1, prizeCents: prizeForPosition(prizesCents, 1), points: eventPoints(players, 1), finalChips: null },
      ...eliminatedResults(entries, players, prizesCents),
    ],
  };
}

/**
 * Fim mútuo: os restantes são ordenados pela contagem de fichas (empates dividem prêmio e pontos);
 * os eliminados mantêm a posição pela ordem de eliminação.
 */
export function finalizeAgreement({
  entries,
  prizesCents,
  chipCounts,
  expectedTotalChips,
}: {
  entries: readonly FinalizeEntry[];
  prizesCents: readonly number[];
  /** Fichas contadas por entry id (só quem está na mesa). */
  chipCounts: Readonly<Record<string, number>>;
  expectedTotalChips: number;
}): FinalizeOutcome {
  const players = entries.length;
  const remaining = entries.filter((e) => e.position === null);
  if (remaining.some((e) => chipCounts[e.id] === undefined)) {
    return { ok: false, message: "Informe as fichas de todos os jogadores na mesa." };
  }
  if (!eliminatedPositionsOk(entries, remaining.length + 1, players)) {
    return { ok: false, message: "Posições dos eliminados inconsistentes. Recarregue a etapa." };
  }

  const settled = settleAgreement({
    players,
    remaining: remaining.map((e) => ({ playerId: e.id, chips: chipCounts[e.id]! })),
    prizesCents,
    expectedTotalChips,
  });
  if (!settled.ok) return settled;

  return {
    ok: true,
    results: [
      ...settled.results.map((r) => ({
        entryId: r.playerId,
        position: r.position,
        prizeCents: r.prizeCents,
        points: r.points,
        finalChips: r.chips,
      })),
      ...eliminatedResults(entries, players, prizesCents),
    ],
  };
}
