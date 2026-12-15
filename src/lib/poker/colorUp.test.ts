import { describe, expect, it } from "vitest";

import { buildLevels, COLOR_UPS } from "./blinds";
import { colorUpChips, colorUpRatio, colorUpsBetween } from "./colorUp";

const [ONES, FIVES] = COLOR_UPS;

describe("COLOR_UPS", () => {
  it("1 → 5 no big blind 20; 5 → 25 no big blind 200", () => {
    expect(COLOR_UPS).toEqual([
      { chip: 1, to: 5, atBigBlind: 20 },
      { chip: 5, to: 25, atBigBlind: 200 },
    ]);
    expect(colorUpRatio(ONES)).toBe(5);
    expect(colorUpRatio(FIVES)).toBe(5);
  });
});

describe("colorUpChips", () => {
  it("exemplos do CLAUDE.md", () => {
    // 13 × 1 → 2 × 5 + sobra 3 (≥ 2,5) → 3 × 5
    expect(colorUpChips(13, ONES)).toEqual({ count: 13, exactChips: 2, leftoverValue: 3, leftover: "rounded_up", newChips: 3 });
    // 11 × 1 → 2 × 5 + sobra 1 (< 2,5) → 2 × 5
    expect(colorUpChips(11, ONES)).toEqual({ count: 11, exactChips: 2, leftoverValue: 1, leftover: "lost", newChips: 2 });
  });

  it("conta fechada não tem sobra", () => {
    expect(colorUpChips(10, ONES)).toMatchObject({ newChips: 2, leftover: "none" });
    expect(colorUpChips(0, ONES)).toMatchObject({ newChips: 0, leftover: "none" });
  });

  it("limite da metade: 2 (< 2,5) perde, 3 (≥ 2,5) ganha", () => {
    expect(colorUpChips(2, ONES).newChips).toBe(0);
    expect(colorUpChips(3, ONES).newChips).toBe(1);
  });

  it("fichas de 5 → 25: sobra de 10 perde, 15 ganha (metade = 12,5)", () => {
    expect(colorUpChips(7, FIVES)).toMatchObject({ exactChips: 1, leftoverValue: 10, leftover: "lost", newChips: 1 });
    expect(colorUpChips(8, FIVES)).toMatchObject({ exactChips: 1, leftoverValue: 15, leftover: "rounded_up", newChips: 2 });
  });

  it("ninguém é eliminado por sobra", () => {
    expect(colorUpChips(1, ONES, { onlyChips: true })).toMatchObject({ newChips: 1, leftover: "kept_alive" });
    expect(colorUpChips(2, FIVES, { onlyChips: true })).toMatchObject({ newChips: 1, leftover: "kept_alive" });
    // Com outras fichas no stack, a sobra pequena se perde normalmente
    expect(colorUpChips(1, ONES)).toMatchObject({ newChips: 0, leftover: "lost" });
    // Já fechando ficha, a regra não muda nada
    expect(colorUpChips(6, ONES, { onlyChips: true })).toMatchObject({ newChips: 1, leftover: "lost" });
  });

  it("quantidade inválida", () => {
    expect(() => colorUpChips(-1, ONES)).toThrow(RangeError);
    expect(() => colorUpChips(1.5, ONES)).toThrow(RangeError);
  });
});

describe("colorUpsBetween", () => {
  it("só quando o limite é atingido agora", () => {
    expect(colorUpsBetween(10, 20)).toEqual([ONES]);
    expect(colorUpsBetween(20, 30)).toEqual([]);
    expect(colorUpsBetween(150, 200)).toEqual([FIVES]);
    expect(colorUpsBetween(10, 200)).toEqual([ONES, FIVES]);
    expect(colorUpsBetween(null, 20)).toEqual([]);
  });

  it("bate com os avisos gerados pela estrutura de blinds", () => {
    const levels = buildLevels({ stack: 455 }).filter((l) => !l.isBreak);
    levels.forEach((level, i) => {
      const rules = colorUpsBetween(i === 0 ? null : levels[i - 1]!.bigBlind, level.bigBlind);
      expect(rules.length > 0).toBe(level.colorUpLabel !== null);
    });
  });
});
