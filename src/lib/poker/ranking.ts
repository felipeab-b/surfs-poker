export const PRESENCE_POINTS = 1;
/** Pontos descontados por rebuy (padrão; cada temporada pode mudar em `rebuy_penalty`). */
export const DEFAULT_REBUY_PENALTY = 3;
/** Piso de pontos numa etapa: a presença está garantida. */
export const MIN_EVENT_POINTS = PRESENCE_POINTS;

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function rawEventPoints(players: number, position: number): number {
  if (!Number.isInteger(players) || players < 2) {
    throw new RangeError(`players inválido: ${players}`);
  }
  if (!Number.isInteger(position) || position < 1 || position > players) {
    throw new RangeError(`position inválida: ${position} (de ${players})`);
  }
  return (10 * Math.sqrt(players)) / Math.sqrt(position) + PRESENCE_POINTS;
}

function rebuyDiscount(rebuys: number, penalty: number): number {
  if (!Number.isInteger(rebuys) || rebuys < 0) throw new RangeError(`rebuys inválido: ${rebuys}`);
  if (!Number.isFinite(penalty) || penalty < 0) throw new RangeError(`penalidade inválida: ${penalty}`);
  return rebuys * penalty;
}

/** Aplica a penalidade de rebuy e o piso de 1 ponto, arredondando para 2 casas. */
function withPenalty(base: number, rebuys: number, penalty: number): number {
  return Math.max(MIN_EVENT_POINTS, round2(base - rebuyDiscount(rebuys, penalty)));
}

/**
 * Pontos por etapa: `10 × √players / √position + 1` (presença) − `penalty × rebuys`, 2 casas.
 * Piso de 1 ponto.
 */
export function eventPoints(
  players: number,
  position: number,
  rebuys = 0,
  penalty: number = DEFAULT_REBUY_PENALTY,
): number {
  return withPenalty(rawEventPoints(players, position), rebuys, penalty);
}

/**
 * Empate: cada um recebe a média dos pontos das posições que os empatados ocupam,
 * menos a própria penalidade de rebuy. A média usa os valores exatos e arredonda
 * só no fim (evita arredondamento duplo).
 */
export function tiedEventPoints(
  players: number,
  positions: readonly number[],
  rebuys = 0,
  penalty: number = DEFAULT_REBUY_PENALTY,
): number {
  if (positions.length === 0) throw new RangeError("positions vazio");
  const sum = positions.reduce((s, p) => s + rawEventPoints(players, p), 0);
  return withPenalty(sum / positions.length, rebuys, penalty);
}

/**
 * Posição de quem está sendo eliminado agora: o primeiro eliminado fica em último.
 * Dois na mesma mão: o admin elimina primeiro quem tinha menos fichas no início da mão.
 */
export function nextEliminationPosition(players: number, eliminatedSoFar: number): number {
  const position = players - eliminatedSoFar;
  if (position < 2) throw new RangeError("Não há mais jogadores para eliminar");
  return position;
}

export interface EventResult {
  eventId: string;
  playerId: string;
  position: number;
  points: number;
  prizeCents: number;
}

export interface RankingRow {
  playerId: string;
  /** Posição no ranking (empates totais compartilham a posição). */
  rank: number;
  points: number;
  events: number;
  wins: number;
  /** Vezes no dinheiro. */
  itm: number;
  avgPosition: number;
}

function compareRows(a: RankingRow, b: RankingRow): number {
  return (
    b.points - a.points ||
    b.wins - a.wins ||
    b.itm - a.itm ||
    a.avgPosition - b.avgPosition
  );
}

/**
 * Ranking = soma dos pontos das etapas recebidas (temporada ou all-time).
 * Desempate: mais vitórias → mais ITM → melhor média de posição.
 */
export function computeRanking(results: readonly EventResult[]): RankingRow[] {
  const byPlayer = new Map<string, { points: number; events: number; wins: number; itm: number; positionSum: number }>();

  for (const r of results) {
    const acc = byPlayer.get(r.playerId) ?? { points: 0, events: 0, wins: 0, itm: 0, positionSum: 0 };
    acc.points += r.points;
    acc.events += 1;
    acc.wins += r.position === 1 ? 1 : 0;
    acc.itm += r.prizeCents > 0 ? 1 : 0;
    acc.positionSum += r.position;
    byPlayer.set(r.playerId, acc);
  }

  const rows: RankingRow[] = [...byPlayer.entries()].map(([playerId, acc]) => ({
    playerId,
    rank: 0,
    points: round2(acc.points),
    events: acc.events,
    wins: acc.wins,
    itm: acc.itm,
    avgPosition: round2(acc.positionSum / acc.events),
  }));

  rows.sort((a, b) => compareRows(a, b) || a.playerId.localeCompare(b.playerId));
  rows.forEach((row, i) => {
    const prev = rows[i - 1];
    row.rank = prev && compareRows(prev, row) === 0 ? prev.rank : i + 1;
  });
  return rows;
}

export interface RankingRowWithChange extends RankingRow {
  /** Posições ganhas (+) ou perdidas (−) desde a última etapa; `null` se estreou nela. */
  change: number | null;
}

/** Ranking atual com a variação (▲▼) em relação ao ranking antes da etapa `lastEventId`. */
export function computeRankingWithChange(
  results: readonly EventResult[],
  lastEventId: string,
): RankingRowWithChange[] {
  const previous = new Map(
    computeRanking(results.filter((r) => r.eventId !== lastEventId)).map((r) => [r.playerId, r.rank]),
  );
  return computeRanking(results).map((row) => {
    const before = previous.get(row.playerId);
    return { ...row, change: before === undefined ? null : before - row.rank };
  });
}
