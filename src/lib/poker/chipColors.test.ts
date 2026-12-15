import { describe, expect, it } from "vitest";

import { CHIP_VALUES } from "./chips";
import { DEFAULT_CHIP_COLORS, FALLBACK_CHIP_COLOR, getChipColor, resolveChipColors } from "./chipColors";

describe("chipColors", () => {
  it("padrão: 1 branco · 5 vermelho · 10 azul · 25 verde · 50 preto", () => {
    expect(CHIP_VALUES.map((v) => getChipColor(v).name)).toEqual(["branco", "vermelho", "azul", "verde", "preto"]);
  });

  it("todo valor do kit tem cor definida", () => {
    for (const v of CHIP_VALUES) expect(DEFAULT_CHIP_COLORS[v]).toBeDefined();
  });

  it("valor desconhecido usa a cor reserva", () => {
    expect(getChipColor(100)).toBe(FALLBACK_CHIP_COLOR);
  });

  it("sobrescreve parcialmente para bater com o kit físico", () => {
    const colors = resolveChipColors({ 25: { name: "amarelo", base: "#E8C547", text: "#070B14" } });
    expect(getChipColor(25, colors)).toEqual({ name: "amarelo", base: "#E8C547", stripe: "#F2EEE3", text: "#070B14" });
    expect(getChipColor(5, colors)).toEqual(DEFAULT_CHIP_COLORS[5]);
    expect(DEFAULT_CHIP_COLORS[25]!.name).toBe("verde");
  });

  it("permite cor para valor fora do kit padrão", () => {
    expect(getChipColor(100, resolveChipColors({ 100: { name: "roxo", base: "#6B2FB3" } })).name).toBe("roxo");
  });
});
