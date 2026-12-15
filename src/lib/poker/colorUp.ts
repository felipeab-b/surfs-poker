import { COLOR_UPS } from "./blinds";

export type ColorUpRule = (typeof COLOR_UPS)[number];

export interface ColorUpResult {
  /** Fichas pequenas que o jogador tinha. */
  count: number;
  /** Fichas novas que fecham certinho (`count × chip ÷ to`, para baixo). */
  exactChips: number;
  /** Valor que sobrou e não fecha uma ficha nova. */
  leftoverValue: number;
  /** Como a sobra foi tratada. */
  leftover: "none" | "rounded_up" | "lost" | "kept_alive";
  /** Fichas novas que o jogador recebe. */
  newChips: number;
}

/**
 * Troca as fichas pequenas de um jogador pelas maiores.
 * - Sobra que vale **metade ou mais** da ficha nova vira uma ficha nova; menos que isso, perde.
 * - Ninguém é eliminado por sobra: se essas fichas são tudo o que o jogador tem
 *   (`onlyChips`) e a conta daria 0, ele fica com 1 ficha nova.
 */
export function colorUpChips(count: number, rule: ColorUpRule, { onlyChips = false } = {}): ColorUpResult {
  if (!Number.isInteger(count) || count < 0) throw new RangeError(`quantidade inválida: ${count}`);
  const value = count * rule.chip;
  const exactChips = Math.floor(value / rule.to);
  const leftoverValue = value - exactChips * rule.to;

  if (leftoverValue === 0) return { count, exactChips, leftoverValue, leftover: "none", newChips: exactChips };
  if (leftoverValue * 2 >= rule.to) {
    return { count, exactChips, leftoverValue, leftover: "rounded_up", newChips: exactChips + 1 };
  }
  if (exactChips === 0 && onlyChips) {
    return { count, exactChips, leftoverValue, leftover: "kept_alive", newChips: 1 };
  }
  return { count, exactChips, leftoverValue, leftover: "lost", newChips: exactChips };
}

/**
 * Color ups que acontecem ao subir de `previousBigBlind` para `bigBlind`
 * (o limite foi atingido agora). Sem nível anterior, nenhum: as fichas começam no stack.
 */
export function colorUpsBetween(previousBigBlind: number | null, bigBlind: number): ColorUpRule[] {
  if (previousBigBlind === null) return [];
  return COLOR_UPS.filter((cu) => previousBigBlind < cu.atBigBlind && bigBlind >= cu.atBigBlind);
}

/** "5 fichas de 1 = 1 ficha de 5". */
export function colorUpRatio(rule: ColorUpRule): number {
  return rule.to / rule.chip;
}
