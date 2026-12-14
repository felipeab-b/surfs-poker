import { describe, expect, it } from "vitest";

import {
  STACK_UNIT_VALUE,
  availableRebuys,
  canRebuy,
  chipsPerColor,
  computeChipSetup,
  remainingRebuys,
  stackValue,
} from "./chips";

describe("chipsPerColor / stack (tabela do CLAUDE.md)", () => {
  it.each([
    { kits: 1, players: 4, reserved: 4, perColor: 5, stack: 455 },
    { kits: 2, players: 4, reserved: 4, perColor: 10, stack: 910 },
    { kits: 2, players: 6, reserved: 4, perColor: 8, stack: 728 },
    { kits: 2, players: 8, reserved: 4, perColor: 6, stack: 546 },
  ])("$kits kit(s), $players jogadores, $reserved reservados → $perColor/cor, stack $stack", ({ kits, players, reserved, perColor, stack }) => {
    expect(chipsPerColor({ kits, players, reservedRebuys: reserved })).toBe(perColor);
    expect(stackValue(perColor)).toBe(stack);
    const setup = computeChipSetup({ kits, players, reservedRebuys: reserved });
    expect(setup.chipsPerColor).toBe(perColor);
    expect(setup.stack).toBe(stack);
  });

  it("usa 4 rebuys reservados por padrão", () => {
    expect(chipsPerColor({ kits: 2, players: 4 })).toBe(10);
  });

  it("valor de uma ficha de cada cor é 91", () => {
    expect(STACK_UNIT_VALUE).toBe(91);
  });

  it("stack tem a mesma quantidade de cada cor", () => {
    expect(computeChipSetup({ kits: 1, players: 4 }).stackChips).toEqual([
      { value: 1, count: 5 },
      { value: 5, count: 5 },
      { value: 10, count: 5 },
      { value: 25, count: 5 },
      { value: 50, count: 5 },
    ]);
  });
});

describe("availableRebuys", () => {
  it.each([
    { kits: 1, players: 4, reserved: 4, expected: 4 },
    { kits: 2, players: 4, reserved: 4, expected: 4 },
    { kits: 2, players: 6, reserved: 4, expected: 4 },
    // floor(80 / 6) − 8 = 5: o arredondamento sobra fichas para 1 rebuy extra
    { kits: 2, players: 8, reserved: 4, expected: 5 },
  ])("$kits kit(s), $players jogadores → $expected rebuys", ({ kits, players, reserved, expected }) => {
    expect(computeChipSetup({ kits, players, reservedRebuys: reserved }).availableRebuys).toBe(expected);
  });

  it("nunca é negativo e é 0 se chipsPerColor for 0", () => {
    expect(availableRebuys({ kits: 1, players: 10, chipsPerColor: 5 })).toBe(0);
    expect(availableRebuys({ kits: 1, players: 4, chipsPerColor: 0 })).toBe(0);
  });

  it("sem rebuys reservados, sobra só o resto da divisão", () => {
    const setup = computeChipSetup({ kits: 1, players: 6, reservedRebuys: 0 });
    expect(setup.chipsPerColor).toBe(6);
    expect(setup.availableRebuys).toBe(0);
  });
});

describe("bordas", () => {
  it("2 jogadores (mínimo)", () => {
    const setup = computeChipSetup({ kits: 1, players: 2 });
    expect(setup.chipsPerColor).toBe(6);
    expect(setup.stack).toBe(546);
    expect(setup.availableRebuys).toBe(4);
  });

  it("menos de 2 jogadores é inválido", () => {
    expect(() => chipsPerColor({ kits: 1, players: 1 })).toThrow(RangeError);
  });

  it("kits inválidos", () => {
    expect(() => chipsPerColor({ kits: 0, players: 4 })).toThrow(RangeError);
    expect(() => chipsPerColor({ kits: 1.5, players: 4 })).toThrow(RangeError);
  });

  it("fichas insuficientes para 1 de cada cor por stack", () => {
    expect(() => computeChipSetup({ kits: 1, players: 37 })).toThrow(/Fichas insuficientes/);
  });
});

describe("rebuys esgotados", () => {
  it("remainingRebuys nunca fica negativo", () => {
    expect(remainingRebuys(4, 1)).toBe(3);
    expect(remainingRebuys(4, 4)).toBe(0);
    expect(remainingRebuys(4, 6)).toBe(0);
  });

  it("libera rebuy dentro do período com fichas disponíveis", () => {
    expect(canRebuy({ rebuyOpen: true, availableRebuys: 4, totalRebuys: 3 })).toBe(true);
  });

  it("bloqueia quando as fichas físicas acabam, mesmo dentro do período", () => {
    expect(canRebuy({ rebuyOpen: true, availableRebuys: 4, totalRebuys: 4 })).toBe(false);
    expect(canRebuy({ rebuyOpen: true, availableRebuys: 0, totalRebuys: 0 })).toBe(false);
  });

  it("bloqueia depois do último nível de rebuy", () => {
    expect(canRebuy({ rebuyOpen: false, availableRebuys: 4, totalRebuys: 0 })).toBe(false);
  });
});
