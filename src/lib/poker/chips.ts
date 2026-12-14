/** Valores das fichas do kit, do menor para o maior. */
export const CHIP_VALUES = [1, 5, 10, 25, 50] as const;
export type ChipValue = (typeof CHIP_VALUES)[number];

/** Fichas de cada cor em um kit (kit padrão: 200 fichas, 40 de cada cor). */
export const CHIPS_PER_COLOR_PER_KIT = 40;

/** Soma dos valores de uma ficha de cada cor (1 + 5 + 10 + 25 + 50). */
export const STACK_UNIT_VALUE = CHIP_VALUES.reduce((sum, v) => sum + v, 0);

export const DEFAULT_RESERVED_REBUYS = 4;

export interface ChipSetupInput {
  kits: number;
  players: number;
  reservedRebuys?: number;
}

export interface ChipSetup {
  chipsPerColor: number;
  stack: number;
  /** Rebuys que o kit realmente comporta (pode ser maior que o reservado). */
  availableRebuys: number;
  /** Composição de um stack: quantas fichas de cada valor. */
  stackChips: { value: ChipValue; count: number }[];
}

function assertPositiveInt(name: string, value: number, min: number) {
  if (!Number.isInteger(value) || value < min) {
    throw new RangeError(`${name} deve ser um inteiro >= ${min} (recebido: ${value})`);
  }
}

/** `floor((40 × kits) / (players + reservedRebuys))` */
export function chipsPerColor({
  kits,
  players,
  reservedRebuys = DEFAULT_RESERVED_REBUYS,
}: ChipSetupInput): number {
  assertPositiveInt("kits", kits, 1);
  assertPositiveInt("players", players, 2);
  assertPositiveInt("reservedRebuys", reservedRebuys, 0);
  return Math.floor((CHIPS_PER_COLOR_PER_KIT * kits) / (players + reservedRebuys));
}

/** Valor em fichas de um stack: `chipsPerColor × 91`. */
export function stackValue(chipsPerColorValue: number): number {
  return chipsPerColorValue * STACK_UNIT_VALUE;
}

/** `floor((40 × kits) / chipsPerColor) − players`, nunca negativo. */
export function availableRebuys({
  kits,
  players,
  chipsPerColor: perColor,
}: {
  kits: number;
  players: number;
  chipsPerColor: number;
}): number {
  if (perColor <= 0) return 0;
  return Math.max(0, Math.floor((CHIPS_PER_COLOR_PER_KIT * kits) / perColor) - players);
}

/**
 * Calcula a montagem das fichas da etapa.
 * Lança erro se o kit não dá nem 1 ficha de cada cor por stack.
 */
export function computeChipSetup(input: ChipSetupInput): ChipSetup {
  const perColor = chipsPerColor(input);
  if (perColor < 1) {
    throw new RangeError(
      "Fichas insuficientes: adicione mais kits ou reduza os rebuys reservados.",
    );
  }
  return {
    chipsPerColor: perColor,
    stack: stackValue(perColor),
    availableRebuys: availableRebuys({
      kits: input.kits,
      players: input.players,
      chipsPerColor: perColor,
    }),
    stackChips: CHIP_VALUES.map((value) => ({ value, count: perColor })),
  };
}

export function remainingRebuys(available: number, used: number): number {
  return Math.max(0, available - used);
}

/**
 * O rebuy só é permitido se o nível atual ainda aceita rebuy **e**
 * ainda há fichas físicas para montar mais um stack.
 */
export function canRebuy({
  rebuyOpen,
  availableRebuys: available,
  totalRebuys,
}: {
  rebuyOpen: boolean;
  availableRebuys: number;
  totalRebuys: number;
}): boolean {
  return rebuyOpen && remainingRebuys(available, totalRebuys) > 0;
}
