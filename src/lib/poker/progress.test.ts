import { describe, expect, it } from "vitest";

import { playerAchievements } from "./achievements";
import { niceCeil, seasonProgress } from "./progress";
import type { FinishedEvent, FinishedEventEntry } from "./season";

let seq = 0;
const ev = (date: string, entries: (Partial<FinishedEventEntry> & { playerId: string })[]): FinishedEvent => ({
  id: `e${++seq}`,
  date,
  createdAt: `${date}T20:00:00Z`,
  buyInCents: 2000,
  rebuyPriceCents: 2000,
  entries: entries.map((e, i) => ({ position: i + 1, points: 10 - i, prizeCents: i < 2 ? 1000 : 0, rebuys: 0, eliminatedBy: null, ...e })),
});

describe("seasonProgress", () => {
  it("acumula pontos e acompanha a posição no ranking, inclusive quando falta", () => {
    const events = [
      ev("2027-01-24", [{ playerId: "B" }, { playerId: "C" }]), // A falta
      ev("2027-01-10", [{ playerId: "A" }, { playerId: "B" }, { playerId: "C" }]),
      ev("2027-02-07", [{ playerId: "A" }, { playerId: "C" }]),
    ];
    // Pontos: 1º = 10, 2º = 9, 3º = 8.
    expect(seasonProgress(events, "A").map(({ date, earned, position, total, rank }) => ({ date, earned, position, total, rank }))).toEqual([
      { date: "2027-01-10", earned: 10, position: 1, total: 10, rank: 1 }, // A 10, B 9, C 8
      { date: "2027-01-24", earned: null, position: null, total: 10, rank: 3 }, // B 19, C 17, A 10
      { date: "2027-02-07", earned: 10, position: 1, total: 20, rank: 2 }, // C 26, A 20, B 19
    ]);
  });

  it("antes de jogar a primeira, rank é null e total 0", () => {
    const events = [ev("2027-01-10", [{ playerId: "B" }, { playerId: "C" }]), ev("2027-01-24", [{ playerId: "A" }, { playerId: "B" }])];
    const [first, second] = seasonProgress(events, "A");
    expect(first).toMatchObject({ earned: null, total: 0, rank: null });
    expect(second).toMatchObject({ earned: 10, total: 10 });
  });

  it("sem etapas, vazio", () => {
    expect(seasonProgress([], "A")).toEqual([]);
  });
});

describe("niceCeil", () => {
  it.each([
    [0, 10],
    [7, 10],
    [10, 10],
    [11, 20],
    [23, 25],
    [63.6, 100],
    [130, 200],
    [240, 250],
    [251, 500],
  ])("%d → %d", (v, expected) => expect(niceCeil(v)).toBe(expected));
});

describe("playerAchievements", () => {
  const get = (list: ReturnType<typeof playerAchievements>, id: string) => list.find((a) => a.id === id)!;

  it("nada destravado sem etapas", () => {
    expect(playerAchievements("A", []).every((a) => !a.unlocked && a.unlockedOn === null)).toBe(true);
  });

  it("primeira vitória com a data", () => {
    const list = playerAchievements("A", [
      ev("2027-01-10", [{ playerId: "B" }, { playerId: "A" }]),
      ev("2027-01-24", [{ playerId: "A" }, { playerId: "B" }]),
    ]);
    expect(get(list, "first-win")).toMatchObject({ unlocked: true, unlockedOn: "2027-01-24" });
  });

  it("bicampeão: duas etapas seguidas do grupo; faltar no meio quebra a sequência", () => {
    const won = (date: string) => ev(date, [{ playerId: "A" }, { playerId: "B" }]);
    const skipped = ev("2027-01-17", [{ playerId: "B" }, { playerId: "C" }]);
    expect(get(playerAchievements("A", [won("2027-01-10"), skipped, won("2027-01-24")]), "back-to-back").unlocked).toBe(false);
    expect(get(playerAchievements("A", [won("2027-01-10"), won("2027-01-24")]), "back-to-back").unlockedOn).toBe("2027-01-24");
  });

  it("fênix: vitória com rebuy", () => {
    expect(get(playerAchievements("A", [ev("2027-01-10", [{ playerId: "A" }, { playerId: "B" }])]), "phoenix").unlocked).toBe(false);
    expect(get(playerAchievements("A", [ev("2027-01-10", [{ playerId: "A", rebuys: 1 }, { playerId: "B" }])]), "phoenix").unlocked).toBe(true);
  });

  it("na grana: 3 ITM seguidos nas etapas que jogou", () => {
    const itm = (d: string) => ev(d, [{ playerId: "B" }, { playerId: "A" }, { playerId: "C" }]);
    const out = (d: string) => ev(d, [{ playerId: "B" }, { playerId: "C" }, { playerId: "A" }]);
    expect(get(playerAchievements("A", [itm("2027-01-01"), itm("2027-01-08"), out("2027-01-15"), itm("2027-01-22")]), "itm-streak").unlocked).toBe(false);
    expect(get(playerAchievements("A", [itm("2027-01-01"), itm("2027-01-08"), itm("2027-01-15")]), "itm-streak").unlockedOn).toBe("2027-01-15");
  });

  it("tubarão: 3 eliminações na mesma etapa", () => {
    const entries = [{ playerId: "A" }, ...["B", "C", "D"].map((p) => ({ playerId: p, eliminatedBy: "A" }))];
    expect(get(playerAchievements("A", [ev("2027-01-10", entries)]), "shark").unlocked).toBe(true);
    expect(get(playerAchievements("A", [ev("2027-01-10", entries.slice(0, 3))]), "shark").unlocked).toBe(false);
  });

  it("mesa cheia: vitória com 9+ jogadores", () => {
    const players = (n: number) => Array.from({ length: n }, (_, i) => ({ playerId: i === 0 ? "A" : `P${i}` }));
    expect(get(playerAchievements("A", [ev("2027-01-10", players(8))]), "full-table").unlocked).toBe(false);
    expect(get(playerAchievements("A", [ev("2027-01-10", players(9))]), "full-table").unlocked).toBe(true);
  });

  it("fiel: destrava na 10ª etapa jogada", () => {
    const events = Array.from({ length: 10 }, (_, i) => ev(`2027-01-${String(i + 1).padStart(2, "0")}`, [{ playerId: "B" }, { playerId: "A" }]));
    expect(get(playerAchievements("A", events.slice(0, 9)), "loyal").unlocked).toBe(false);
    expect(get(playerAchievements("A", events), "loyal").unlockedOn).toBe("2027-01-10");
  });

  it("rei da temporada usa a primeira temporada ganha", () => {
    expect(get(playerAchievements("A", [], ["2028-12-01", "2027-12-01"]), "season-champion")).toMatchObject({
      unlocked: true,
      unlockedOn: "2027-12-01",
    });
  });
});
