import { describe, expect, it } from "vitest";

import { finalizeAgreement, finalizeKnockout } from "./finalize";
import { computeEventPayouts } from "./payouts";

// 4 jogadores, 0 rebuys → R$ 51 / R$ 21
const PRIZES = computeEventPayouts({ buyInCents: 2000, rebuyPriceCents: 2000, players: 4, totalRebuys: 0 }).prizesCents;
const e = (id: string, position: number | null = null, rebuys = 0) => ({ id, position, rebuys });
const byId = (results: { entryId: string }[]) => Object.fromEntries(results.map((r) => [r.entryId, r]));

describe("finalizeKnockout", () => {
  it("penalidade de rebuy: campeão com 2 rebuys = 15; 4º com 4 rebuys fica no piso de 1", () => {
    const out = finalizeKnockout({
      entries: [e("A", null, 2), e("B", 2), e("C", 3, 1), e("D", 4, 4)],
      prizesCents: PRIZES,
    });
    expect(out.ok && out.results.map((r) => [r.entryId, r.points])).toEqual([
      ["A", 15],
      ["B", 15.14],
      ["C", 9.55],
      ["D", 1],
    ]);
  });

  it("usa a penalidade da temporada", () => {
    const out = finalizeKnockout({ entries: [e("A", null, 2), e("B", 2)], prizesCents: [2600, 1000], rebuyPenalty: 0 });
    expect(out.ok && out.results.map((r) => r.points)).toEqual([15.14, 11]);
  });

  it("campeão em 1º, eliminados na ordem de eliminação, prêmios e pontos", () => {
    const out = finalizeKnockout({ entries: [e("A"), e("B", 2), e("C", 3), e("D", 4)], prizesCents: PRIZES });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(byId(out.results)).toEqual({
      A: { entryId: "A", position: 1, prizeCents: 5100, points: 21, finalChips: null },
      B: { entryId: "B", position: 2, prizeCents: 2100, points: 15.14, finalChips: null },
      C: { entryId: "C", position: 3, prizeCents: 0, points: 12.55, finalChips: null },
      D: { entryId: "D", position: 4, prizeCents: 0, points: 11, finalChips: null },
    });
  });

  it("2 jogadores", () => {
    const prizes = computeEventPayouts({ buyInCents: 2000, rebuyPriceCents: 2000, players: 2, totalRebuys: 0 }).prizesCents;
    const out = finalizeKnockout({ entries: [e("A"), e("B", 2)], prizesCents: prizes });
    expect(out.ok && out.results.map((r) => [r.entryId, r.position, r.prizeCents, r.points])).toEqual([
      ["A", 1, 2600, 15.14],
      ["B", 2, 1000, 11],
    ]);
  });

  it("não finaliza com mais de 1 na mesa", () => {
    expect(finalizeKnockout({ entries: [e("A"), e("B"), e("C", 3), e("D", 4)], prizesCents: PRIZES })).toEqual({
      ok: false,
      message: "Ainda há 2 jogadores na mesa.",
    });
  });

  it("posições inconsistentes", () => {
    expect(finalizeKnockout({ entries: [e("A"), e("B", 2), e("C", 2), e("D", 4)], prizesCents: PRIZES }).ok).toBe(false);
  });
});

describe("finalizeAgreement", () => {
  it("exemplo do CLAUDE.md: A=2000, B=1200, C=440, D eliminado → 1º, 2º, 3º, 4º", () => {
    const out = finalizeAgreement({
      entries: [e("A"), e("B"), e("C"), e("D", 4)],
      prizesCents: PRIZES,
      chipCounts: { A: 2000, B: 1200, C: 440 },
      expectedTotalChips: 3640,
    });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(byId(out.results)).toEqual({
      A: { entryId: "A", position: 1, prizeCents: 5100, points: 21, finalChips: 2000 },
      B: { entryId: "B", position: 2, prizeCents: 2100, points: 15.14, finalChips: 1200 },
      C: { entryId: "C", position: 3, prizeCents: 0, points: 12.55, finalChips: 440 },
      D: { entryId: "D", position: 4, prizeCents: 0, points: 11, finalChips: null },
    });
  });

  it("contagem errada: faltam 40 fichas", () => {
    expect(
      finalizeAgreement({
        entries: [e("A"), e("B"), e("C"), e("D", 4)],
        prizesCents: PRIZES,
        chipCounts: { A: 2000, B: 1200, C: 400 },
        expectedTotalChips: 3640,
      }),
    ).toEqual({ ok: false, message: "faltam 40 fichas" });
  });

  it("empate em fichas divide prêmio e média de pontos", () => {
    const out = finalizeAgreement({
      entries: [e("A"), e("B"), e("C"), e("D", 4)],
      prizesCents: PRIZES,
      chipCounts: { A: 1500, B: 1500, C: 640 },
      expectedTotalChips: 3640,
    });
    expect(out.ok && out.results.map((r) => [r.entryId, r.position, r.prizeCents, r.points])).toEqual([
      ["A", 1, 3600, 18.07],
      ["B", 1, 3600, 18.07],
      ["C", 3, 0, 12.55],
      ["D", 4, 0, 11],
    ]);
  });

  it("falta contagem de alguém na mesa", () => {
    const out = finalizeAgreement({
      entries: [e("A"), e("B"), e("C"), e("D", 4)],
      prizesCents: PRIZES,
      chipCounts: { A: 2000, B: 1640 },
      expectedTotalChips: 3640,
    });
    expect(out).toEqual({ ok: false, message: "Informe as fichas de todos os jogadores na mesa." });
  });

  it("eliminados precisam estar abaixo dos que ficaram", () => {
    const out = finalizeAgreement({
      entries: [e("A"), e("B"), e("C", 2), e("D", 4)],
      prizesCents: PRIZES,
      chipCounts: { A: 2000, B: 1640 },
      expectedTotalChips: 3640,
    });
    expect(out.ok).toBe(false);
  });
});
