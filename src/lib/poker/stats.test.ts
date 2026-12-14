import { describe, expect, it } from "vitest";

import { nemesis, playerStats, victim, type StatsEntry } from "./stats";

const e = (
  eventId: string,
  playerId: string,
  position: number | null,
  prizeCents: number,
  rebuys = 0,
  eliminatedBy: string | null = null,
): StatsEntry => ({ eventId, playerId, position, rebuys, prizeCents, buyInCents: 2000, rebuyPriceCents: 2000, eliminatedBy });

const ENTRIES: StatsEntry[] = [
  // e1: 4 jogadores, 2 rebuys → R$ 76 / R$ 32
  e("e1", "a", 1, 7600),
  e("e1", "b", 2, 3200, 1, "a"),
  e("e1", "c", 3, 0, 1, "a"),
  e("e1", "d", 4, 0, 0, "a"),
  // e2: 3 jogadores → R$ 38 / R$ 16
  e("e2", "b", 1, 3800),
  e("e2", "c", 2, 1600, 0, "b"),
  e("e2", "a", 3, 0, 0, "c"),
  // e3: 2 jogadores → R$ 26 / R$ 10
  e("e3", "a", 1, 2600),
  e("e3", "c", 2, 1000, 0, "a"),
  // e4 ainda rolando: ignorada
  e("e4", "a", null, 0, 3),
  e("e4", "d", null, 0, 0, "a"),
];

describe("playerStats", () => {
  it("etapas, vitórias, ITM, ITM%, posição média e lucro", () => {
    expect(playerStats("a", ENTRIES)).toEqual({
      eventsPlayed: 3,
      wins: 2,
      itm: 2,
      itmPct: 66.7,
      avgPosition: 1.67,
      totalPrizeCents: 10_200,
      totalSpentCents: 6000,
      profitCents: 4200,
    });
  });

  it("rebuys entram no custo", () => {
    const b = playerStats("b", ENTRIES);
    expect(b.totalSpentCents).toBe(6000); // 2 buy-ins + 1 rebuy
    expect(b.profitCents).toBe(1000);
    expect(b.itmPct).toBe(100);
  });

  it("lucro negativo", () => {
    expect(playerStats("c", ENTRIES).profitCents).toBe(2600 - 8000);
    expect(playerStats("d", ENTRIES)).toMatchObject({ eventsPlayed: 1, itmPct: 0, avgPosition: 4, profitCents: -2000 });
  });

  it("caixinha da temporada recebida conta no lucro", () => {
    expect(playerStats("a", ENTRIES, 5000).profitCents).toBe(9200);
  });

  it("jogador sem etapas", () => {
    expect(playerStats("z", ENTRIES)).toEqual({
      eventsPlayed: 0,
      wins: 0,
      itm: 0,
      itmPct: 0,
      avgPosition: null,
      totalPrizeCents: 0,
      totalSpentCents: 0,
      profitCents: 0,
    });
  });
});

describe("carrasco e freguês", () => {
  it("carrasco: quem mais te eliminou", () => {
    expect(nemesis("c", ENTRIES)).toEqual({ playerIds: ["a"], count: 2 });
  });

  it("freguês: quem você mais eliminou", () => {
    expect(victim("a", ENTRIES)).toEqual({ playerIds: ["c"], count: 2 });
  });

  it("empate no topo traz todos", () => {
    expect(victim("b", ENTRIES)).toEqual({ playerIds: ["c"], count: 1 });
    expect(nemesis("b", ENTRIES)).toEqual({ playerIds: ["a"], count: 1 });
    const extra = [...ENTRIES, e("e5", "d", 2, 1000, 0, "b")];
    expect(nemesis("d", extra)).toEqual({ playerIds: ["a", "b"], count: 1 });
  });

  it("ignora etapas não finalizadas e eliminação sem autor", () => {
    expect(nemesis("a", ENTRIES)).toEqual({ playerIds: ["c"], count: 1 });
    expect(victim("d", ENTRIES)).toBeNull();
    expect(nemesis("z", ENTRIES)).toBeNull();
  });
});
