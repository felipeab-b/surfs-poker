import { describe, expect, it } from "vitest";

import {
  computeEventPayouts,
  fundCents,
  payoutPercentages,
  potCents,
  seasonFundPayouts,
  splitByPercentages,
  splitTiedPrize,
} from "./payouts";

const R = (reais: number) => reais * 100;
const BASE = { buyInCents: R(20), rebuyPriceCents: R(20) };
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

describe("exemplo do CLAUDE.md", () => {
  it("4 jogadores, 2 rebuys → pote R$ 120, caixinha R$ 12, prêmios R$ 76 / R$ 32", () => {
    expect(computeEventPayouts({ ...BASE, players: 4, totalRebuys: 2 })).toEqual({
      potCents: R(120),
      fundCents: R(12),
      prizePoolCents: R(108),
      prizesCents: [R(76), R(32)],
    });
  });
});

describe("pote e caixinha", () => {
  it("pote = buyIn × players + rebuyPrice × totalRebuys", () => {
    expect(potCents({ ...BASE, players: 6, totalRebuys: 3 })).toBe(R(180));
  });

  it("caixinha configurável e arredondada para baixo em centavos", () => {
    expect(fundCents(R(120), 15)).toBe(R(18));
    expect(fundCents(12_345, 10)).toBe(1234);
    expect(fundCents(R(120), 0)).toBe(0);
    expect(() => fundCents(R(120), 101)).toThrow(RangeError);
  });
});

describe("payoutPercentages (tabela do CLAUDE.md)", () => {
  it.each([
    [2, [70, 30]],
    [5, [70, 30]],
    [6, [50, 30, 20]],
    [8, [50, 30, 20]],
    [9, [45, 27, 18, 10]],
    [20, [45, 27, 18, 10]],
  ])("%i jogadores → %j", (players, expected) => {
    expect(payoutPercentages(players)).toEqual(expected);
  });

  it("menos de 2 jogadores é inválido", () => {
    expect(() => payoutPercentages(1)).toThrow(RangeError);
  });

  it("rebuys não mudam a divisão (conta jogadores distintos)", () => {
    expect(computeEventPayouts({ ...BASE, players: 5, totalRebuys: 10 }).prizesCents).toHaveLength(2);
  });
});

describe("arredondamento: cada prêmio para baixo em R$ 1, sobra para o 1º", () => {
  it("2 jogadores, sem rebuy: R$ 36 → R$ 26 / R$ 10", () => {
    // 70% = 25,20 → 25 ; 30% = 10,80 → 10 ; sobra 1 → 1º
    expect(computeEventPayouts({ ...BASE, players: 2, totalRebuys: 0 }).prizesCents).toEqual([R(26), R(10)]);
  });

  it("6 jogadores, 1 rebuy: R$ 126 → 64 / 37 / 25", () => {
    // 63 ; 37,80 → 37 ; 25,20 → 25 ; sobra 1
    expect(computeEventPayouts({ ...BASE, players: 6, totalRebuys: 1 }).prizesCents).toEqual([R(64), R(37), R(25)]);
  });

  it("9 jogadores, sem rebuy: R$ 162 → 74 / 43 / 29 / 16", () => {
    // 72,90 → 72 ; 43,74 → 43 ; 29,16 → 29 ; 16,20 → 16 ; sobra 2
    expect(computeEventPayouts({ ...BASE, players: 9, totalRebuys: 0 }).prizesCents).toEqual([R(74), R(43), R(29), R(16)]);
  });

  it("centavos quebrados também vão para o 1º", () => {
    // 111,11 → 77,77 → 77 ; 33,33 → 33 ; sobra 1,11
    expect(splitByPercentages(11_111, [70, 30])).toEqual([7811, 3300]);
  });

  it("os prêmios sempre fecham com o prêmio total", () => {
    for (let players = 2; players <= 14; players++) {
      for (let totalRebuys = 0; totalRebuys <= 10; totalRebuys++) {
        const p = computeEventPayouts({ ...BASE, players, totalRebuys, fundPct: 7 });
        expect(sum(p.prizesCents)).toBe(p.prizePoolCents);
        expect(p.prizesCents.slice(1).every((c) => c % 100 === 0)).toBe(true);
        expect(p.prizesCents[0]).toBeGreaterThanOrEqual(p.prizesCents[1]!);
      }
    }
  });
});

describe("splitTiedPrize (empate)", () => {
  it("dividem igualmente a soma das posições ocupadas", () => {
    expect(splitTiedPrize([R(76), R(32)], [1, 2])).toEqual([R(54), R(54)]);
  });

  it("posição fora do dinheiro conta como 0", () => {
    expect(splitTiedPrize([R(76), R(32)], [2, 3])).toEqual([R(16), R(16)]);
  });

  it("centavo que não divide vai para o primeiro da lista", () => {
    expect(splitTiedPrize([1000], [1, 2, 3])).toEqual([334, 333, 333]);
  });
});

describe("seasonFundPayouts (caixinha da temporada)", () => {
  it("top 3 em 50 / 30 / 20", () => {
    expect(seasonFundPayouts(R(100), ["a", "b", "c", "d"])).toEqual([
      { playerId: "a", position: 1, amountCents: R(50) },
      { playerId: "b", position: 2, amountCents: R(30) },
      { playerId: "c", position: 3, amountCents: R(20) },
    ]);
  });

  it("arredonda para baixo e a sobra vai para o 1º", () => {
    expect(seasonFundPayouts(10_050, ["a", "b", "c"]).map((p) => p.amountCents)).toEqual([5050, 3000, 2000]);
  });

  it("com menos de 3 no ranking, o que sobra vai para o 1º", () => {
    expect(seasonFundPayouts(R(100), ["a", "b"]).map((p) => p.amountCents)).toEqual([R(70), R(30)]);
    expect(seasonFundPayouts(R(100), [])).toEqual([]);
  });
});
