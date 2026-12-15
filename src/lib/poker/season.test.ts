import { describe, expect, it } from "vitest";

import { closeSeasonPayouts, eventFundCents, seasonFundCents, sortChronologically, standings, type FinishedEvent } from "./season";

const ev = (id: string, date: string, entries: FinishedEvent["entries"], createdAt = `${date}T20:00:00Z`): FinishedEvent => ({
  id,
  date,
  createdAt,
  buyInCents: 2000,
  rebuyPriceCents: 2000,
  entries,
});

// Exemplo do CLAUDE.md: 4 jogadores, 2 rebuys → pote 120 → caixinha 12 → 76 / 32.
const e1 = ev("e1", "2027-01-10", [
  { playerId: "A", position: 1, points: 21, prizeCents: 7600, rebuys: 1 },
  { playerId: "B", position: 2, points: 15.14, prizeCents: 3200, rebuys: 1 },
  { playerId: "C", position: 3, points: 12.55, prizeCents: 0, rebuys: 0 },
  { playerId: "D", position: 4, points: 11, prizeCents: 0, rebuys: 0 },
]);
// 3 jogadores, 0 rebuys → pote 60 → caixinha 6 → 38 / 16.
const e2 = ev("e2", "2027-01-24", [
  { playerId: "C", position: 1, points: 18.32, prizeCents: 3800, rebuys: 0 },
  { playerId: "D", position: 2, points: 13.25, prizeCents: 1600, rebuys: 0 },
  { playerId: "A", position: 3, points: 11, prizeCents: 0, rebuys: 0 },
]);

describe("caixinha", () => {
  it("etapa deixa pote − prêmios pagos", () => {
    expect(eventFundCents(e1)).toBe(1200);
    expect(eventFundCents(e2)).toBe(600);
  });

  it("temporada soma as etapas", () => {
    expect(seasonFundCents([e1, e2])).toBe(1800);
    expect(seasonFundCents([])).toBe(0);
  });

  it("nunca fica negativa", () => {
    const weird = ev("x", "2027-01-01", [
      { playerId: "A", position: 1, points: 1, prizeCents: 9999, rebuys: 0 },
      { playerId: "B", position: 2, points: 1, prizeCents: 0, rebuys: 0 },
    ]);
    expect(eventFundCents(weird)).toBe(0);
  });
});

describe("standings", () => {
  it("ordena etapas por data e, no mesmo dia, por criação", () => {
    const a = ev("a", "2027-01-10", [], "2027-01-10T22:00:00Z");
    const b = ev("b", "2027-01-10", [], "2027-01-10T20:00:00Z");
    const c = ev("c", "2027-01-03", []);
    expect(sortChronologically([a, b, c]).map((e) => e.id)).toEqual(["c", "b", "a"]);
  });

  it("vazio sem etapas", () => {
    expect(standings([])).toEqual([]);
  });

  it("soma pontos e calcula a variação em relação à última etapa", () => {
    const rows = standings([e2, e1]);
    expect(rows.map((r) => [r.playerId, r.points])).toEqual([
      ["A", 32],
      ["C", 30.87],
      ["D", 24.25],
      ["B", 15.14],
    ]);
    const byId = Object.fromEntries(rows.map((r) => [r.playerId, r]));
    expect(byId.A!.change).toBe(0);
    expect(byId.C!.change).toBe(1);
    expect(byId.D!.change).toBe(1);
    expect(byId.B!.change).toBe(-2);
  });

  it("quem estreia na última etapa fica sem variação", () => {
    const e3 = ev("e3", "2027-02-01", [
      { playerId: "E", position: 1, points: 18.32, prizeCents: 3800, rebuys: 0 },
      { playerId: "A", position: 2, points: 13.25, prizeCents: 1600, rebuys: 0 },
      { playerId: "B", position: 3, points: 11, prizeCents: 0, rebuys: 0 },
    ]);
    const byId = Object.fromEntries(standings([e1, e2, e3]).map((r) => [r.playerId, r]));
    expect(byId.E!.change).toBeNull();
  });

  it("com uma etapa só, ninguém tem variação", () => {
    expect(standings([e1]).every((r) => r.change === null)).toBe(true);
  });
});

describe("closeSeasonPayouts (50 / 30 / 20)", () => {
  const ranking = (ids: string[]) => ids.map((playerId, i) => ({ playerId, rank: i + 1 }));

  it("divide a caixinha no top 3", () => {
    expect(closeSeasonPayouts(10000, ranking(["A", "B", "C", "D"]))).toEqual([
      { playerId: "A", position: 1, amountCents: 5000 },
      { playerId: "B", position: 2, amountCents: 3000 },
      { playerId: "C", position: 3, amountCents: 2000 },
    ]);
  });

  it("arredonda cada fatia para R$ 1,00 para baixo e a sobra vai para o 1º", () => {
    // 1800: 900 / 540 / 360 → 900 / 500 / 300; sobra 100 vai para o 1º.
    expect(closeSeasonPayouts(1800, ranking(["A", "B", "C"]))).toEqual([
      { playerId: "A", position: 1, amountCents: 1000 },
      { playerId: "B", position: 2, amountCents: 500 },
      { playerId: "C", position: 3, amountCents: 300 },
    ]);
  });

  it("a soma sempre fecha com a caixinha", () => {
    for (const fund of [0, 1, 99, 1234, 98765]) {
      const total = closeSeasonPayouts(fund, ranking(["A", "B", "C", "D"])).reduce((s, p) => s + p.amountCents, 0);
      expect(total).toBe(fund);
    }
  });

  it("menos de 3 no ranking: a fatia que sobra vai para o 1º", () => {
    expect(closeSeasonPayouts(10000, ranking(["A", "B"]))).toEqual([
      { playerId: "A", position: 1, amountCents: 7000 },
      { playerId: "B", position: 2, amountCents: 3000 },
    ]);
    expect(closeSeasonPayouts(10000, ranking(["A"]))).toEqual([{ playerId: "A", position: 1, amountCents: 10000 }]);
  });

  it("ranking vazio não paga ninguém", () => {
    expect(closeSeasonPayouts(5000, [])).toEqual([]);
  });

  it("empate total no 2º: dividem 30% + 20%", () => {
    expect(
      closeSeasonPayouts(10000, [
        { playerId: "A", rank: 1 },
        { playerId: "B", rank: 2 },
        { playerId: "C", rank: 2 },
        { playerId: "D", rank: 4 },
      ]),
    ).toEqual([
      { playerId: "A", position: 1, amountCents: 5000 },
      { playerId: "B", position: 2, amountCents: 2500 },
      { playerId: "C", position: 2, amountCents: 2500 },
    ]);
  });

  it("empate no 3º que passa do top 3: dividem só os 20%", () => {
    expect(
      closeSeasonPayouts(10000, [
        { playerId: "A", rank: 1 },
        { playerId: "B", rank: 2 },
        { playerId: "C", rank: 3 },
        { playerId: "D", rank: 3 },
        { playerId: "E", rank: 3 },
      ]),
    ).toEqual([
      { playerId: "A", position: 1, amountCents: 5000 },
      { playerId: "B", position: 2, amountCents: 3000 },
      { playerId: "C", position: 3, amountCents: 667 },
      { playerId: "D", position: 3, amountCents: 667 },
      { playerId: "E", position: 3, amountCents: 666 },
    ]);
  });
});
