import { computeRanking, round2 } from "./ranking";
import { sortChronologically, type FinishedEvent } from "./season";

export interface ProgressPoint {
  eventId: string;
  date: string;
  /** Pontos ganhos na etapa; `null` se não jogou. */
  earned: number | null;
  /** Posição na etapa; `null` se não jogou. */
  position: number | null;
  /** Pontos acumulados na temporada até esta etapa (inclusive). */
  total: number;
  /** Posição no ranking depois desta etapa; `null` enquanto não pontuou. */
  rank: number | null;
}

/**
 * Evolução de um jogador ao longo das etapas (de uma temporada): uma linha por etapa,
 * com o acumulado e a posição no ranking logo depois dela. Etapas em que não jogou
 * também aparecem (acumulado parado, ranking pode cair).
 */
export function seasonProgress(events: readonly FinishedEvent[], playerId: string): ProgressPoint[] {
  const ordered = sortChronologically(events);
  const results: Parameters<typeof computeRanking>[0][number][] = [];
  let total = 0;

  return ordered.map((ev) => {
    for (const e of ev.entries) {
      results.push({ eventId: ev.id, playerId: e.playerId, position: e.position, points: e.points, prizeCents: e.prizeCents });
    }
    const mine = ev.entries.find((e) => e.playerId === playerId);
    if (mine) total = round2(total + mine.points);
    const row = computeRanking(results).find((r) => r.playerId === playerId);
    return {
      eventId: ev.id,
      date: ev.date,
      earned: mine ? mine.points : null,
      position: mine ? mine.position : null,
      total,
      rank: row ? row.rank : null,
    };
  });
}

/** Teto "redondo" para o eixo Y: 1, 2, 2,5 ou 5 × 10ⁿ acima do máximo. */
export function niceCeil(value: number): number {
  if (value <= 0) return 10;
  const exp = 10 ** Math.floor(Math.log10(value));
  for (const m of [1, 2, 2.5, 5, 10]) {
    if (m * exp >= value) return m * exp;
  }
  return 10 * exp;
}
