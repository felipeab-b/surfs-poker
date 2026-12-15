import { CHIP_VALUES } from "./chips";

export interface ChipColor {
  /** Nome da cor em pt-BR (para a UI e acessibilidade). */
  name: string;
  /** Cor do corpo da ficha. */
  base: string;
  /** Cor das listras da borda. */
  stripe: string;
  /** Cor do número. */
  text: string;
}

export type ChipColorMap = Record<number, ChipColor>;

/**
 * Cores padrão do kit: 1 branco · 5 vermelho · 10 azul · 25 verde · 50 preto.
 * Configurável para bater com o kit físico (ver `resolveChipColors`).
 */
export const DEFAULT_CHIP_COLORS: ChipColorMap = {
  1: { name: "branco", base: "#F2EEE3", stripe: "#2B5FD9", text: "#070B14" },
  5: { name: "vermelho", base: "#C8342B", stripe: "#F2EEE3", text: "#F2EEE3" },
  10: { name: "azul", base: "#2450B8", stripe: "#F2EEE3", text: "#F2EEE3" },
  25: { name: "verde", base: "#12805F", stripe: "#F2EEE3", text: "#F2EEE3" },
  50: { name: "preto", base: "#15171C", stripe: "#E8B84A", text: "#F2EEE3" },
};

/** Usada para valores sem cor configurada. */
export const FALLBACK_CHIP_COLOR: ChipColor = {
  name: "cinza",
  base: "#5B6478",
  stripe: "#F2EEE3",
  text: "#F2EEE3",
};

/** Junta as cores do kit físico (parciais) com o padrão. */
export function resolveChipColors(overrides: Partial<Record<number, Partial<ChipColor>>> = {}): ChipColorMap {
  const result: ChipColorMap = { ...DEFAULT_CHIP_COLORS };
  for (const [key, color] of Object.entries(overrides)) {
    const value = Number(key);
    result[value] = { ...(result[value] ?? FALLBACK_CHIP_COLOR), ...color };
  }
  return result;
}

export function getChipColor(value: number, colors: ChipColorMap = DEFAULT_CHIP_COLORS): ChipColor {
  return colors[value] ?? FALLBACK_CHIP_COLOR;
}

/** Todos os valores do kit têm cor no padrão. */
export const DEFAULT_KIT_COLORS = CHIP_VALUES.map((value) => ({ value, ...getChipColor(value) }));
