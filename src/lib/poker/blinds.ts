/** Escada de big blinds. O small blind é sempre a metade. */
export const BIG_BLIND_LADDER = [
  4, 10, 20, 30, 50, 100, 150, 200, 300, 400, 600, 800, 1000, 1500, 2000,
] as const;

/** Color up: a ficha `chip` sai quando o big blind chega a `atBigBlind` e vira fichas de `to`. */
export const COLOR_UPS = [
  { chip: 1, to: 5, atBigBlind: 20 },
  { chip: 5, to: 25, atBigBlind: 200 },
] as const;

export const DEFAULT_LEVEL_MINUTES = 20;
export const DEFAULT_BREAK_MINUTES = 10;
export const DEFAULT_REBUY_UNTIL_LEVEL = 4;
export const DEFAULT_LEVEL_COUNT = 10;

export interface BlindLevel {
  /** Posição na lista (0-based), incluindo intervalos. */
  idx: number;
  /** Número do nível de jogo ("NÍVEL 5"); `null` no intervalo. */
  number: number | null;
  smallBlind: number;
  bigBlind: number;
  minutes: number;
  isBreak: boolean;
  rebuyOpen: boolean;
  colorUpLabel: string | null;
}

export function colorUpLabel(chip: number): string {
  return `COLOR UP: retirem as fichas de ${chip}`;
}

/**
 * Índice na escada do big blind mais próximo de `stack / 100`.
 * Em caso de empate de distância, fica com o menor (mais jogo).
 */
export function initialBigBlindIndex(stack: number): number {
  if (!(stack > 0)) throw new RangeError(`stack inválido: ${stack}`);
  const target = stack / 100;
  let best = 0;
  for (let i = 1; i < BIG_BLIND_LADDER.length; i++) {
    if (Math.abs(BIG_BLIND_LADDER[i]! - target) < Math.abs(BIG_BLIND_LADDER[best]! - target)) {
      best = i;
    }
  }
  return best;
}

export function initialBigBlind(stack: number): number {
  return BIG_BLIND_LADDER[initialBigBlindIndex(stack)]!;
}

export interface BuildLevelsInput {
  stack: number;
  levelMinutes?: number;
  breakMinutes?: number;
  /** Último nível (1-based) em que o rebuy é permitido. 0 = sem rebuy. */
  rebuyUntilLevel?: number;
  /** Quantidade de níveis de jogo (sem contar o intervalo). */
  levelCount?: number;
}

/**
 * Monta a estrutura de blinds da etapa:
 * - começa no big blind mais próximo de `stack / 100` e sobe pela escada;
 * - se a escada acabar, repete o último nível;
 * - intervalo logo após o último nível de rebuy (o rebuy continua valendo no intervalo);
 * - aviso de color up no primeiro nível (a partir do 2º) que atinge cada limite.
 */
export function buildLevels({
  stack,
  levelMinutes = DEFAULT_LEVEL_MINUTES,
  breakMinutes = DEFAULT_BREAK_MINUTES,
  rebuyUntilLevel = DEFAULT_REBUY_UNTIL_LEVEL,
  levelCount = DEFAULT_LEVEL_COUNT,
}: BuildLevelsInput): BlindLevel[] {
  if (!(levelMinutes > 0)) throw new RangeError("levelMinutes deve ser > 0");
  if (!Number.isInteger(levelCount) || levelCount < 1) {
    throw new RangeError("levelCount deve ser um inteiro >= 1");
  }

  const start = initialBigBlindIndex(stack);
  const lastLadder = BIG_BLIND_LADDER.length - 1;
  const pendingColorUps = [...COLOR_UPS];
  const levels: BlindLevel[] = [];

  for (let n = 1; n <= levelCount; n++) {
    const bigBlind = BIG_BLIND_LADDER[Math.min(start + n - 1, lastLadder)]!;

    const labels: string[] = [];
    // Color ups já ultrapassados no nível 1 não geram aviso (as fichas começam no stack).
    for (let i = pendingColorUps.length - 1; i >= 0; i--) {
      const cu = pendingColorUps[i]!;
      if (bigBlind >= cu.atBigBlind) {
        if (n > 1) labels.unshift(colorUpLabel(cu.chip));
        pendingColorUps.splice(i, 1);
      }
    }

    levels.push({
      idx: levels.length,
      number: n,
      smallBlind: bigBlind / 2,
      bigBlind,
      minutes: levelMinutes,
      isBreak: false,
      rebuyOpen: n <= rebuyUntilLevel,
      colorUpLabel: labels.length > 0 ? labels.join(" · ") : null,
    });

    if (n === rebuyUntilLevel && n < levelCount && breakMinutes > 0) {
      levels.push({
        idx: levels.length,
        number: null,
        smallBlind: bigBlind / 2,
        bigBlind,
        minutes: breakMinutes,
        isBreak: true,
        rebuyOpen: true,
        colorUpLabel: null,
      });
    }
  }

  return levels;
}

/**
 * Último nível **de jogo** que ainda aceita rebuy (para o banner "ÚLTIMO NÍVEL DE REBUY").
 * O intervalo seguinte também aceita rebuy, mas não conta como nível.
 */
export function isLastRebuyLevel(
  levels: readonly Pick<BlindLevel, "isBreak" | "rebuyOpen">[],
  idx: number,
): boolean {
  const level = levels[idx];
  if (!level || level.isBreak || !level.rebuyOpen) return false;
  return !levels.slice(idx + 1).some((l) => l.rebuyOpen && !l.isBreak);
}
