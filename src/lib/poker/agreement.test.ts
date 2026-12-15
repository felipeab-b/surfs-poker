import { describe, expect, it } from "vitest";

import { checkChipCount, everyoneAgreed, settleAgreement, totalChipsInPlay } from "./agreement";
import { computeEventPayouts } from "./payouts";

// 4 jogadores, 0 rebuys: pote R$ 80, caixinha R$ 8, prêmios R$ 51 / R$ 21
const PRIZES = computeEventPayouts({ buyInCents: 2000, rebuyPriceCents: 2000, players: 4, totalRebuys: 0 }).prizesCents;

describe("totalChipsInPlay", () => {
  it("stack × (players + totalRebuys)", () => {
    expect(totalChipsInPlay(910, 4, 0)).toBe(3640);
    expect(totalChipsInPlay(910, 4, 2)).toBe(5460);
  });
});

describe("everyoneAgreed", () => {
  it("só libera com 100% dos jogadores na mesa", () => {
    expect(everyoneAgreed(["a", "b", "c"], ["c", "a", "b"])).toBe(true);
    expect(everyoneAgreed(["a", "b", "c"], ["a", "b"])).toBe(false);
  });

  it("eliminados não precisam concordar", () => {
    expect(everyoneAgreed(["a", "b"], ["a", "b", "d"])).toBe(true);
  });

  it("mesa vazia nunca libera", () => {
    expect(everyoneAgreed([], [])).toBe(false);
  });
});

describe("checkChipCount", () => {
  it("exemplo do CLAUDE.md: 3600 com total 3640 → faltam 40 fichas", () => {
    expect(checkChipCount([2000, 1200, 400], 3640)).toEqual({
      ok: false,
      total: 3600,
      diff: -40,
      message: "faltam 40 fichas",
    });
  });

  it("contagem a mais", () => {
    expect(checkChipCount([2000, 1200, 450], 3640)).toMatchObject({ ok: false, diff: 10, message: "sobram 10 fichas" });
  });

  it("singular", () => {
    expect(checkChipCount([3639], 3640)).toMatchObject({ message: "falta 1 ficha" });
    expect(checkChipCount([3641], 3640)).toMatchObject({ message: "sobra 1 ficha" });
  });

  it("contagem certa", () => {
    expect(checkChipCount([2000, 1200, 440], 3640)).toEqual({ ok: true, total: 3640, diff: 0 });
  });

  it("valores inválidos", () => {
    expect(checkChipCount([2000, -1], 1999).ok).toBe(false);
    expect(checkChipCount([1.5], 1.5).ok).toBe(false);
  });
});

describe("settleAgreement", () => {
  it("exemplo do CLAUDE.md: A=2000, B=1200, C=440 (D eliminado) → A 1º, B 2º, C 3º", () => {
    const result = settleAgreement({
      players: 4,
      remaining: [
        { playerId: "C", chips: 440 },
        { playerId: "A", chips: 2000 },
        { playerId: "B", chips: 1200 },
      ],
      prizesCents: PRIZES,
      expectedTotalChips: totalChipsInPlay(910, 4, 0),
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.results.map((x) => [x.playerId, x.position, x.prizeCents, x.points])).toEqual([
      ["A", 1, 5100, 21],
      ["B", 2, 2100, 15.14],
      ["C", 3, 0, 12.55],
    ]);
    // D (eliminado primeiro) fica com a 4ª posição, fora desta lista
    expect(result.results.some((x) => x.position === 4)).toBe(false);
  });

  it("contagem errada não deixa finalizar", () => {
    const result = settleAgreement({
      players: 4,
      remaining: [
        { playerId: "A", chips: 2000 },
        { playerId: "B", chips: 1200 },
        { playerId: "C", chips: 400 },
      ],
      prizesCents: PRIZES,
      expectedTotalChips: 3640,
    });
    expect(result).toEqual({ ok: false, message: "faltam 40 fichas" });
  });

  it("empate em fichas no 1º: dividem 1º + 2º e a média dos pontos", () => {
    const result = settleAgreement({
      players: 4,
      remaining: [
        { playerId: "A", chips: 1500 },
        { playerId: "B", chips: 1500 },
        { playerId: "C", chips: 640 },
      ],
      prizesCents: PRIZES,
      expectedTotalChips: 3640,
    });
    expect(result.ok && result.results.map((x) => [x.playerId, x.position, x.positionsShared, x.prizeCents, x.points])).toEqual([
      ["A", 1, [1, 2], 3600, 18.07],
      ["B", 1, [1, 2], 3600, 18.07],
      ["C", 3, [3], 0, 12.55],
    ]);
  });

  it("empate na borda do dinheiro: dividem o 2º prêmio com a posição sem prêmio", () => {
    const result = settleAgreement({
      players: 4,
      remaining: [
        { playerId: "A", chips: 2000 },
        { playerId: "B", chips: 820 },
        { playerId: "C", chips: 820 },
      ],
      prizesCents: PRIZES,
      expectedTotalChips: 3640,
    });
    expect(result.ok && result.results.map((x) => [x.playerId, x.position, x.prizeCents, x.points])).toEqual([
      ["A", 1, 5100, 21],
      ["B", 2, 1050, 13.84],
      ["C", 2, 1050, 13.84],
    ]);
  });

  it("empate com rebuys diferentes: mesma média, cada um com a própria penalidade", () => {
    const result = settleAgreement({
      players: 4,
      remaining: [
        { playerId: "A", chips: 1500, rebuys: 1 },
        { playerId: "B", chips: 1500 },
        { playerId: "C", chips: 640 + 910, rebuys: 1 },
      ],
      prizesCents: PRIZES,
      expectedTotalChips: totalChipsInPlay(910, 4, 2) - 910,
    });
    // A e B empatam no topo (C tem mais fichas): média de 2º+3º = 13,84
    expect(result.ok && result.results.map((x) => [x.playerId, x.position, x.points])).toEqual([
      ["C", 1, 18],
      ["A", 2, 10.84],
      ["B", 2, 13.84],
    ]);
  });

  it("todos empatados: dividem tudo igualmente", () => {
    const result = settleAgreement({
      players: 2,
      remaining: [
        { playerId: "A", chips: 910 },
        { playerId: "B", chips: 910 },
      ],
      prizesCents: [2600, 1000],
      expectedTotalChips: 1820,
    });
    expect(result.ok && result.results.map((x) => [x.position, x.prizeCents, x.points])).toEqual([
      [1, 1800, 13.07],
      [1, 1800, 13.07],
    ]);
  });

  it("a soma dos prêmios distribuídos fecha com os prêmios das posições", () => {
    const result = settleAgreement({
      players: 4,
      remaining: [
        { playerId: "A", chips: 1214 },
        { playerId: "B", chips: 1213 },
        { playerId: "C", chips: 1213 },
      ],
      prizesCents: [10_001, 5000],
      expectedTotalChips: 3640,
    });
    expect(result.ok && result.results.map((x) => x.prizeCents)).toEqual([10_001, 2500, 2500]);
  });

  it("precisa de pelo menos 2 na mesa e sem repetidos", () => {
    const base = { players: 4, prizesCents: PRIZES, expectedTotalChips: 3640 };
    expect(settleAgreement({ ...base, remaining: [{ playerId: "A", chips: 3640 }] }).ok).toBe(false);
    expect(
      settleAgreement({
        ...base,
        remaining: [
          { playerId: "A", chips: 1820 },
          { playerId: "A", chips: 1820 },
        ],
      }).ok,
    ).toBe(false);
  });
});
