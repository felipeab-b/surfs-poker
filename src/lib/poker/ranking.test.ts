import { describe, expect, it } from "vitest";

import {
  computeRanking,
  computeRankingWithChange,
  DEFAULT_REBUY_PENALTY,
  eventPoints,
  nextEliminationPosition,
  tiedEventPoints,
  type EventResult,
} from "./ranking";

describe("eventPoints: 10 × √players / √position + 1", () => {
  it.each([
    [4, 1, 21],
    [4, 2, 15.14],
    [4, 3, 12.55],
    [4, 4, 11],
    [2, 1, 15.14],
    [2, 2, 11],
    [9, 1, 31],
    [9, 2, 22.21],
    [8, 3, 17.33],
  ])("%i jogadores, %iº lugar → %f", (players, position, expected) => {
    expect(eventPoints(players, position)).toBe(expected);
  });

  it("último lugar sempre leva 10 + 1 de presença", () => {
    for (let n = 2; n <= 15; n++) expect(eventPoints(n, n)).toBe(11);
  });

  it("posição fora do intervalo é inválida", () => {
    expect(() => eventPoints(4, 0)).toThrow(RangeError);
    expect(() => eventPoints(4, 5)).toThrow(RangeError);
    expect(() => eventPoints(1, 1)).toThrow(RangeError);
  });
});

describe("penalidade de rebuy", () => {
  it("exemplos do CLAUDE.md (4 jogadores)", () => {
    expect(eventPoints(4, 1, 0)).toBe(21);
    expect(eventPoints(4, 1, 2)).toBe(15);
    expect(eventPoints(4, 4, 4)).toBe(1); // 11 − 12 → piso
  });

  it("ganhar com 2 rebuys vale menos que ficar em 2º sem rebuy", () => {
    expect(eventPoints(4, 1, 2)).toBeLessThan(eventPoints(4, 2, 0));
  });

  it("padrão é 3 pontos por rebuy", () => {
    expect(DEFAULT_REBUY_PENALTY).toBe(3);
    expect(eventPoints(4, 2, 1)).toBe(12.14);
  });

  it("penalidade configurável (0 desliga; fracionária arredonda em 2 casas)", () => {
    expect(eventPoints(4, 1, 3, 0)).toBe(21);
    expect(eventPoints(4, 2, 1, 1.5)).toBe(13.64);
  });

  it("nunca abaixo de 1 ponto", () => {
    for (let rebuys = 0; rebuys <= 10; rebuys++) {
      for (let position = 1; position <= 8; position++) {
        expect(eventPoints(8, position, rebuys)).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("rebuys ou penalidade inválidos", () => {
    expect(() => eventPoints(4, 1, -1)).toThrow(RangeError);
    expect(() => eventPoints(4, 1, 1.5)).toThrow(RangeError);
    expect(() => eventPoints(4, 1, 1, -3)).toThrow(RangeError);
  });

  it("empate: média das posições menos a própria penalidade, com piso", () => {
    expect(tiedEventPoints(4, [1, 2], 1)).toBe(15.07);
    expect(tiedEventPoints(4, [3, 4], 5)).toBe(1);
  });
});

describe("tiedEventPoints (empate)", () => {
  it("média dos pontos das posições ocupadas", () => {
    expect(tiedEventPoints(4, [1, 2])).toBe(18.07);
    expect(tiedEventPoints(4, [1, 2, 3, 4])).toBe(14.92);
  });

  it("média com valores exatos, sem arredondamento duplo", () => {
    // (15,1421… + 12,5470…) / 2 = 13,8446… (com valores arredondados daria 13,85)
    expect(tiedEventPoints(4, [2, 3])).toBe(13.84);
  });

  it("sem empate é igual a eventPoints", () => {
    expect(tiedEventPoints(4, [2])).toBe(eventPoints(4, 2));
  });
});

describe("nextEliminationPosition", () => {
  it("primeiro eliminado fica em último, e assim por diante", () => {
    expect(nextEliminationPosition(4, 0)).toBe(4);
    expect(nextEliminationPosition(4, 1)).toBe(3);
    expect(nextEliminationPosition(4, 2)).toBe(2);
  });

  it("não elimina o campeão", () => {
    expect(() => nextEliminationPosition(4, 3)).toThrow(RangeError);
  });

  it("2 jogadores: o único eliminado fica em 2º", () => {
    expect(nextEliminationPosition(2, 0)).toBe(2);
  });
});

const r = (eventId: string, playerId: string, position: number, points: number, prizeCents = 0): EventResult => ({
  eventId,
  playerId,
  position,
  points,
  prizeCents,
});

describe("computeRanking", () => {
  it("soma os pontos de todas as etapas e ordena", () => {
    const rows = computeRanking([
      r("e1", "a", 1, 21, 7600),
      r("e1", "b", 2, 15.14, 3200),
      r("e2", "b", 1, 21, 7600),
      r("e2", "a", 2, 15.14, 3200),
      r("e2", "c", 3, 12.55),
    ]);
    expect(rows.map((x) => [x.playerId, x.rank, x.points])).toEqual([
      ["a", 1, 36.14],
      ["b", 1, 36.14],
      ["c", 3, 12.55],
    ]);
    expect(rows[0]).toMatchObject({ events: 2, wins: 1, itm: 2, avgPosition: 1.5 });
  });

  it("soma sem erro de ponto flutuante", () => {
    const rows = computeRanking([r("e1", "a", 2, 15.14), r("e2", "a", 2, 15.14), r("e3", "a", 2, 15.14)]);
    expect(rows[0]!.points).toBe(45.42);
  });

  it("desempate 1: mais vitórias", () => {
    const rows = computeRanking([
      r("e1", "a", 2, 20), r("e2", "a", 2, 20),
      r("e1", "b", 1, 30), r("e2", "b", 4, 10),
    ]);
    expect(rows.map((x) => [x.playerId, x.rank])).toEqual([["b", 1], ["a", 2]]);
  });

  it("desempate 2: mais ITM", () => {
    const rows = computeRanking([
      r("e1", "a", 3, 20, 0), r("e2", "a", 3, 20, 0),
      r("e1", "b", 3, 30, 1000), r("e2", "b", 3, 10, 0),
    ]);
    expect(rows.map((x) => x.playerId)).toEqual(["b", "a"]);
  });

  it("desempate 3: melhor média de posição", () => {
    const rows = computeRanking([
      r("e1", "a", 4, 20), r("e2", "a", 4, 20),
      r("e1", "b", 3, 20), r("e2", "b", 4, 20),
    ]);
    expect(rows.map((x) => [x.playerId, x.rank, x.avgPosition])).toEqual([["b", 1, 3.5], ["a", 2, 4]]);
  });

  it("vazio", () => {
    expect(computeRanking([])).toEqual([]);
  });
});

describe("computeRankingWithChange (▲▼)", () => {
  it("compara com o ranking antes da última etapa", () => {
    const results = [
      r("e1", "a", 1, 21), r("e1", "b", 2, 15.14), r("e1", "c", 3, 12.55),
      r("e2", "c", 1, 21), r("e2", "b", 2, 15.14), r("e2", "d", 3, 12.55),
    ];
    const rows = computeRankingWithChange(results, "e2");
    expect(rows.map((x) => [x.playerId, x.rank, x.change])).toEqual([
      ["c", 1, 2],
      ["b", 2, 0],
      ["a", 3, -2],
      ["d", 4, null],
    ]);
  });
});
