export const DEFAULT_FUND_PCT = 10;
/** Buy-in padrão: R$ 20,00. */
export const DEFAULT_BUY_IN_CENTS = 2000;
/** Rebuy padrão: R$ 20,00 (dá um stack igual ao inicial). */
export const DEFAULT_REBUY_PRICE_CENTS = 2000;
export const SEASON_FUND_SPLIT = [50, 30, 20] as const;

/** Prêmios são arredondados para baixo em múltiplos de R$ 1,00 (100 centavos). */
const ROUND_UNIT_CENTS = 100;

export function potCents({
  buyInCents,
  rebuyPriceCents,
  players,
  totalRebuys,
}: {
  buyInCents: number;
  rebuyPriceCents: number;
  players: number;
  totalRebuys: number;
}): number {
  return buyInCents * players + rebuyPriceCents * totalRebuys;
}

/** Parte do pote que vai para a caixinha da temporada (centavos inteiros, para baixo). */
export function fundCents(pot: number, fundPct: number = DEFAULT_FUND_PCT): number {
  if (fundPct < 0 || fundPct > 100) throw new RangeError(`fundPct inválido: ${fundPct}`);
  return Math.floor((pot * fundPct) / 100);
}

/** Divisão do prêmio pelo número de jogadores distintos (rebuys não contam). */
export function payoutPercentages(players: number): number[] {
  if (!Number.isInteger(players) || players < 2) {
    throw new RangeError(`Etapa precisa de pelo menos 2 jogadores (recebido: ${players})`);
  }
  if (players <= 5) return [70, 30];
  if (players <= 8) return [50, 30, 20];
  return [45, 27, 18, 10];
}

/**
 * Divide `totalCents` pelos percentuais, arredondando cada parte para baixo em R$ 1,00.
 * A sobra (inclusive centavos) vai para o 1º lugar. A soma sempre fecha com `totalCents`.
 */
export function splitByPercentages(totalCents: number, percentages: readonly number[]): number[] {
  if (percentages.length === 0) return [];
  const parts = percentages.map(
    (pct) =>
      Math.floor((totalCents * pct) / (100 * ROUND_UNIT_CENTS)) * ROUND_UNIT_CENTS,
  );
  const leftover = totalCents - parts.reduce((s, p) => s + p, 0);
  parts[0]! += leftover;
  return parts;
}

export interface EventPayouts {
  potCents: number;
  fundCents: number;
  prizePoolCents: number;
  /** Prêmio por posição: índice 0 = 1º lugar. */
  prizesCents: number[];
}

export function computeEventPayouts({
  buyInCents,
  rebuyPriceCents,
  players,
  totalRebuys,
  fundPct = DEFAULT_FUND_PCT,
}: {
  buyInCents: number;
  rebuyPriceCents: number;
  players: number;
  totalRebuys: number;
  fundPct?: number;
}): EventPayouts {
  const pot = potCents({ buyInCents, rebuyPriceCents, players, totalRebuys });
  const fund = fundCents(pot, fundPct);
  const prizePool = pot - fund;
  return {
    potCents: pot,
    fundCents: fund,
    prizePoolCents: prizePool,
    prizesCents: splitByPercentages(prizePool, payoutPercentages(players)),
  };
}

/** Prêmio de uma posição (1-based); 0 fora do dinheiro. */
export function prizeForPosition(prizesCents: readonly number[], position: number): number {
  return prizesCents[position - 1] ?? 0;
}

/**
 * Empate: os empatados dividem igualmente a soma dos prêmios das posições que ocupam.
 * Centavos que não dividem exatamente vão para os primeiros da lista.
 */
export function splitTiedPrize(
  prizesCents: readonly number[],
  positions: readonly number[],
): number[] {
  const total = positions.reduce((s, p) => s + prizeForPosition(prizesCents, p), 0);
  const n = positions.length;
  const base = Math.floor(total / n);
  const extra = total - base * n;
  return positions.map((_, i) => base + (i < extra ? 1 : 0));
}

/**
 * Caixinha da temporada paga ao top 3 do ranking em 50 / 30 / 20.
 * Com menos de 3 no ranking, a parte não usada vai para o 1º.
 */
export function seasonFundPayouts(
  fundTotalCents: number,
  rankedPlayerIds: readonly string[],
): { playerId: string; position: number; amountCents: number }[] {
  const winners = rankedPlayerIds.slice(0, SEASON_FUND_SPLIT.length);
  if (winners.length === 0) return [];
  const amounts = splitByPercentages(fundTotalCents, SEASON_FUND_SPLIT.slice(0, winners.length));
  return winners.map((playerId, i) => ({ playerId, position: i + 1, amountCents: amounts[i]! }));
}
