import { splitTiedPrize } from "./payouts";
import { DEFAULT_REBUY_PENALTY, tiedEventPoints } from "./ranking";

/** Total de fichas em jogo: `stack × (players + totalRebuys)`. */
export function totalChipsInPlay(stack: number, players: number, totalRebuys: number): number {
  return stack * (players + totalRebuys);
}

/** O encerramento só é liberado com 100% dos jogadores ainda na mesa de acordo. */
export function everyoneAgreed(
  remainingPlayerIds: readonly string[],
  agreedPlayerIds: readonly string[],
): boolean {
  if (remainingPlayerIds.length === 0) return false;
  const agreed = new Set(agreedPlayerIds);
  return remainingPlayerIds.every((id) => agreed.has(id));
}

export type ChipCountCheck =
  | { ok: true; total: number; diff: 0 }
  | { ok: false; total: number; diff: number; message: string };

function plural(n: number, singular: string, pluralForm: string) {
  return n === 1 ? singular : pluralForm;
}

/** A soma da contagem tem que bater com o total em jogo. `diff` = contado − esperado. */
export function checkChipCount(counts: readonly number[], expectedTotal: number): ChipCountCheck {
  if (counts.some((c) => !Number.isInteger(c) || c < 0)) {
    return { ok: false, total: NaN, diff: NaN, message: "Contagem inválida: use inteiros ≥ 0." };
  }
  const total = counts.reduce((s, c) => s + c, 0);
  const diff = total - expectedTotal;
  if (diff === 0) return { ok: true, total, diff: 0 };
  const n = Math.abs(diff);
  const message =
    diff < 0
      ? `${plural(n, "falta", "faltam")} ${n} ${plural(n, "ficha", "fichas")}`
      : `${plural(n, "sobra", "sobram")} ${n} ${plural(n, "ficha", "fichas")}`;
  return { ok: false, total, diff, message };
}

export interface ChipCount {
  playerId: string;
  chips: number;
  /** Rebuys do jogador na etapa (penalidade de pontos). Padrão 0. */
  rebuys?: number;
}

export interface AgreementResult {
  playerId: string;
  chips: number;
  /** Melhor posição do grupo (empatados compartilham a posição). */
  position: number;
  /** Posições ocupadas pelo grupo (uma só se não houve empate). */
  positionsShared: number[];
  prizeCents: number;
  points: number;
}

export type SettleAgreementResult =
  | { ok: true; results: AgreementResult[] }
  | { ok: false; message: string };

/**
 * Fecha uma etapa encerrada por acordo. Calcula só os jogadores ainda na mesa;
 * os eliminados mantêm a posição pela ordem de eliminação (posições abaixo dos restantes).
 * - Mais fichas = melhor posição.
 * - Empate em fichas: dividem igualmente a soma dos prêmios das posições ocupadas e
 *   recebem a média dos pontos dessas posições (cada um menos a própria penalidade de rebuy).
 */
export function settleAgreement({
  players,
  remaining,
  prizesCents,
  expectedTotalChips,
  rebuyPenalty = DEFAULT_REBUY_PENALTY,
}: {
  /** Jogadores distintos da etapa (inclui eliminados). */
  players: number;
  remaining: readonly ChipCount[];
  /** Prêmio por posição (índice 0 = 1º), de `computeEventPayouts`. */
  prizesCents: readonly number[];
  expectedTotalChips: number;
  rebuyPenalty?: number;
}): SettleAgreementResult {
  if (remaining.length < 2) {
    return { ok: false, message: "Acordo precisa de pelo menos 2 jogadores na mesa." };
  }
  if (remaining.length > players) {
    return { ok: false, message: "Há mais jogadores na mesa do que na etapa." };
  }
  if (new Set(remaining.map((r) => r.playerId)).size !== remaining.length) {
    return { ok: false, message: "Jogador repetido na contagem." };
  }
  const check = checkChipCount(
    remaining.map((r) => r.chips),
    expectedTotalChips,
  );
  if (!check.ok) return { ok: false, message: check.message };

  const sorted = [...remaining].sort((a, b) => b.chips - a.chips);
  const results: AgreementResult[] = [];

  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1]!.chips === sorted[i]!.chips) j++;
    const group = sorted.slice(i, j + 1);
    const positions = group.map((_, k) => i + k + 1);
    const prizes = splitTiedPrize(prizesCents, positions);
    group.forEach((entry, k) =>
      results.push({
        playerId: entry.playerId,
        chips: entry.chips,
        position: positions[0]!,
        positionsShared: positions,
        prizeCents: prizes[k]!,
        points: tiedEventPoints(players, positions, entry.rebuys ?? 0, rebuyPenalty),
      }),
    );
    i = j + 1;
  }

  return { ok: true, results };
}
