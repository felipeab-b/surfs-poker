import { describe, expect, it } from "vitest";

import {
  BIG_BLIND_LADDER,
  buildLevels,
  colorUpLabel,
  initialBigBlind,
  isLastRebuyLevel,
} from "./blinds";

const summary = (levels: ReturnType<typeof buildLevels>) =>
  levels.map((l) => (l.isBreak ? "INTERVALO" : `${l.smallBlind}/${l.bigBlind}`));

describe("escada", () => {
  it("small blind é a metade do big (pares do CLAUDE.md)", () => {
    expect(BIG_BLIND_LADDER.slice(0, 11).map((bb) => `${bb / 2}/${bb}`)).toEqual([
      "2/4", "5/10", "10/20", "15/30", "25/50", "50/100", "75/150", "100/200", "150/300", "200/400", "300/600",
    ]);
  });
});

describe("initialBigBlind", () => {
  it("stack 455 → 2/4", () => expect(initialBigBlind(455)).toBe(4));
  it("stack 910 → 5/10", () => expect(initialBigBlind(910)).toBe(10));
  it("stack 728 → 5/10 (7,28 mais perto de 10)", () => expect(initialBigBlind(728)).toBe(10));
  it("stack 546 → 2/4 (5,46 mais perto de 4)", () => expect(initialBigBlind(546)).toBe(4));
  it("empate de distância fica com o menor", () => expect(initialBigBlind(700)).toBe(4));
  it("stack enorme fica no topo da escada", () => expect(initialBigBlind(1_000_000)).toBe(2000));
  it("stack inválido", () => expect(() => initialBigBlind(0)).toThrow(RangeError));
});

describe("buildLevels", () => {
  it("stack 455: começa em 2/4, intervalo após o nível 4, 10 níveis", () => {
    const levels = buildLevels({ stack: 455 });
    expect(summary(levels)).toEqual([
      "2/4", "5/10", "10/20", "15/30", "INTERVALO", "25/50", "50/100", "75/150", "100/200", "150/300", "200/400",
    ]);
    expect(levels.filter((l) => !l.isBreak)).toHaveLength(10);
    expect(levels.map((l) => l.idx)).toEqual(levels.map((_, i) => i));
  });

  it("stack 910: começa em 5/10", () => {
    expect(summary(buildLevels({ stack: 910 }))).toEqual([
      "5/10", "10/20", "15/30", "25/50", "INTERVALO", "50/100", "75/150", "100/200", "150/300", "200/400", "300/600",
    ]);
  });

  it("níveis de 20 min e intervalo de 10 min por padrão", () => {
    const levels = buildLevels({ stack: 455 });
    expect(levels.filter((l) => !l.isBreak).every((l) => l.minutes === 20)).toBe(true);
    expect(levels[4]).toMatchObject({ isBreak: true, minutes: 10, number: null });
  });

  it("duração dos níveis configurável", () => {
    expect(buildLevels({ stack: 455, levelMinutes: 15 })[0]!.minutes).toBe(15);
  });

  it("rebuy aberto até o fim do nível 4 e no intervalo seguinte", () => {
    const levels = buildLevels({ stack: 455 });
    expect(levels.map((l) => l.rebuyOpen)).toEqual([
      true, true, true, true, true, false, false, false, false, false, false,
    ]);
    expect(levels[4]).toMatchObject({ isBreak: true, rebuyOpen: true });
    expect(levels[5]).toMatchObject({ number: 5, rebuyOpen: false });
    expect(isLastRebuyLevel(levels, 3)).toBe(true);
    expect(isLastRebuyLevel(levels, 2)).toBe(false);
    expect(isLastRebuyLevel(levels, 4)).toBe(false);
  });

  it("rebuyUntilLevel configurável move o intervalo", () => {
    const levels = buildLevels({ stack: 455, rebuyUntilLevel: 2 });
    expect(levels[2]).toMatchObject({ isBreak: true, rebuyOpen: true });
    expect(levels.filter((l) => l.rebuyOpen && !l.isBreak)).toHaveLength(2);
    expect(isLastRebuyLevel(levels, 1)).toBe(true);
  });

  it("sem rebuy: sem intervalo", () => {
    const levels = buildLevels({ stack: 455, rebuyUntilLevel: 0 });
    expect(levels.some((l) => l.isBreak || l.rebuyOpen)).toBe(false);
  });

  it("color up das fichas de 1 no big 20 e das de 5 no big 200 (stack 455)", () => {
    const levels = buildLevels({ stack: 455 });
    const withLabel = levels.filter((l) => l.colorUpLabel);
    expect(withLabel.map((l) => [l.bigBlind, l.colorUpLabel])).toEqual([
      [20, colorUpLabel(1)],
      [200, colorUpLabel(5)],
    ]);
    expect(colorUpLabel(1)).toBe("COLOR UP: retirem as fichas de 1");
  });

  it("color up com stack 910 (começa em 10, chega a 20 no nível 2)", () => {
    const levels = buildLevels({ stack: 910 });
    expect(levels.filter((l) => l.colorUpLabel).map((l) => l.number)).toEqual([2, 7]);
  });

  it("sem aviso de color up se o nível 1 já passou do limite", () => {
    const levels = buildLevels({ stack: 3000 }); // big inicial 30
    expect(levels.filter((l) => l.colorUpLabel).map((l) => l.bigBlind)).toEqual([200]);
  });

  it("quando a escada acaba, repete o último nível", () => {
    const levels = buildLevels({ stack: 150_000, rebuyUntilLevel: 0, levelCount: 4 });
    expect(levels.map((l) => l.bigBlind)).toEqual([1500, 2000, 2000, 2000]);
  });

  it("parâmetros inválidos", () => {
    expect(() => buildLevels({ stack: 455, levelMinutes: 0 })).toThrow(RangeError);
    expect(() => buildLevels({ stack: 455, levelCount: 0 })).toThrow(RangeError);
  });
});
