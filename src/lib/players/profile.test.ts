import { describe, expect, it } from "vitest";

import { formatEventDate } from "@/lib/labels";
import type { FinishedEvent } from "@/lib/poker/season";

import { buildPlayerProfile } from "./profile";

const players = new Map(
  ["A", "B", "C"].map((id) => [id, { id, name: `Jogador ${id}`, nickname: id, avatarUrl: null }]),
);
const ev = (id: string, seasonId: string, date: string, order: string[], by: (string | null)[], rebuys: Record<string, number> = {}): FinishedEvent => ({
  id,
  seasonId,
  date,
  createdAt: `${date}T20:00:00Z`,
  buyInCents: 2000,
  rebuyPriceCents: 2000,
  entries: order.map((playerId, i) => ({
    playerId,
    position: i + 1,
    points: 10 - i,
    prizeCents: i === 0 ? 4000 : i === 1 ? 1400 : 0,
    rebuys: rebuys[playerId] ?? 0,
    eliminatedBy: by[i] ?? null,
  })),
});

const seasons = [
  { id: "s2", name: "2028", status: "active" as const, startsOn: "2028-01-01", endsOn: null },
  { id: "s1", name: "2027", status: "finished" as const, startsOn: "2027-01-01", endsOn: "2027-12-01" },
];
const events = [
  ev("e1", "s1", "2027-03-01", ["A", "B", "C"], [null, "A", "A"]),
  ev("e2", "s1", "2027-04-01", ["B", "A", "C"], [null, "B", "A"], { A: 1 }),
  ev("e3", "s2", "2028-02-01", ["B", "C"], [null, "B"]),
];
const base = {
  player: { id: "A", name: "Jogador A", nickname: "A", avatarUrl: null, createdAt: "2027-01-01" },
  events,
  players,
  seasons,
  payouts: [{ position: 1, amountCents: 600, seasonEndsOn: "2027-12-01" }],
};

describe("buildPlayerProfile", () => {
  it("junta stats, carrasco/freguês, conquistas e histórico", () => {
    const p = buildPlayerProfile(base);
    expect(p.stats).toMatchObject({ eventsPlayed: 2, wins: 1, itm: 2, avgPosition: 1.5 });
    // Prêmios 4000 + 1400 + caixinha 600 − (2000 + 2000 + 2000 de rebuy)
    expect(p.stats.profitCents).toBe(0);
    expect(p.seasonFundCents).toBe(600);
    expect(p.totalPoints).toBe(19);
    expect(p.nemesis).toEqual({ players: [players.get("B")], count: 1 });
    expect(p.victim).toEqual({ players: [players.get("C")], count: 2 });
    expect(p.history.map((h) => h.eventId)).toEqual(["e2", "e1"]);
    expect(p.history[0]!.eliminatedBy).toEqual(players.get("B"));
    const unlocked = p.achievements.filter((a) => a.unlocked).map((a) => a.id);
    expect(unlocked).toEqual(["first-win", "season-champion"]);
  });

  it("gráfico: só temporadas em que jogou; a ativa sem participação não entra", () => {
    const p = buildPlayerProfile(base);
    expect(p.seasons.map((s) => s.id)).toEqual(["s1"]);
    expect(p.chartSeason?.id).toBe("s1");
    expect(p.progress.map((x) => x.total)).toEqual([10, 19]);
    expect(p.seasonRank).toEqual({ rank: 1, of: 3 });
  });

  it("temporada pedida na URL tem prioridade, se ele jogou nela", () => {
    expect(buildPlayerProfile({ ...base, player: { ...base.player, id: "B" }, requestedSeasonId: "s1" }).chartSeason?.id).toBe("s1");
    expect(buildPlayerProfile({ ...base, player: { ...base.player, id: "B" }, requestedSeasonId: "xx" }).chartSeason?.id).toBe("s2");
  });

  it("jogador sem etapas", () => {
    const p = buildPlayerProfile({ ...base, events: [], payouts: [] });
    expect(p.stats.eventsPlayed).toBe(0);
    expect(p.chartSeason).toBeNull();
    expect(p.progress).toEqual([]);
    expect(p.nemesis).toBeNull();
    expect(p.history).toEqual([]);
  });
});

describe("formatEventDate", () => {
  it("só a primeira letra maiúscula", () => {
    expect(formatEventDate("2027-01-10")).toBe("Dom., 10 de jan. de 2027");
  });
});
