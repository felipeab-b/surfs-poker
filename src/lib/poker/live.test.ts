import { describe, expect, it } from "vitest";

import { buildLevels } from "./blinds";
import { deriveLive, type LiveEntry, type LiveEventInput } from "./live";
import { INITIAL_TIMER_STATE, MINUTE_MS } from "./timer";

const T0 = 1_700_000_000_000;
const levels = buildLevels({ stack: 910 }).map((l) => ({
  idx: l.idx,
  smallBlind: l.smallBlind,
  bigBlind: l.bigBlind,
  minutes: l.minutes,
  isBreak: l.isBreak,
  rebuyOpen: l.rebuyOpen,
  colorUpLabel: l.colorUpLabel,
}));

const entry = (id: string, rebuys = 0, position: number | null = null, eliminatedBy: string | null = null): LiveEntry => ({
  id,
  playerId: `p-${id}`,
  rebuys,
  position,
  eliminatedBy,
});

// 2 kits, 4 jogadores → 10 por cor, stack 910, 4 rebuys disponíveis
const base: LiveEventInput = {
  kits: 2,
  chipsPerColor: 10,
  buyInCents: 2000,
  rebuyPriceCents: 2000,
  fundPct: 10,
  levels,
  entries: [entry("a"), entry("b"), entry("c"), entry("d")],
  timer: { startedAt: T0, pausedAt: null, totalPausedMs: 0 },
};
const at = (minutes: number) => T0 + minutes * MINUTE_MS;

describe("deriveLive", () => {
  it("pote e premiação em tempo real (exemplo do CLAUDE.md: 4 jogadores, 2 rebuys)", () => {
    const s = deriveLive({ ...base, entries: [entry("a", 1), entry("b", 1), entry("c"), entry("d")] }, at(5));
    expect(s.totalRebuys).toBe(2);
    expect(s.payouts.potCents).toBe(12_000);
    expect(s.payouts.prizesCents).toEqual([7600, 3200]);
    expect(s.expectedTotalChips).toBe(910 * 6);
  });

  it("separa quem está na mesa dos eliminados e calcula a próxima posição", () => {
    const s = deriveLive({ ...base, entries: [entry("a"), entry("b", 0, 3, "p-a"), entry("c", 0, 4, "p-a"), entry("d")] }, at(5));
    expect(s.remaining.map((e) => e.id)).toEqual(["a", "d"]);
    expect(s.eliminated.map((e) => e.id)).toEqual(["b", "c"]);
    expect(s.nextEliminationPosition).toBe(2);
    expect(s.champion).toBeNull();
  });

  it("sobrou 1: campeão definido e ninguém mais para eliminar", () => {
    const s = deriveLive({ ...base, entries: [entry("a"), entry("b", 0, 2), entry("c", 0, 3), entry("d", 0, 4)] }, at(5));
    expect(s.champion?.id).toBe("a");
    expect(s.nextEliminationPosition).toBeNull();
  });

  it("rebuy liberado nos níveis 1–4 e no intervalo", () => {
    expect(deriveLive(base, at(5)).rebuyAllowed).toBe(true);
    expect(deriveLive(base, at(85)).timer.level.isBreak).toBe(true);
    expect(deriveLive(base, at(85)).rebuyAllowed).toBe(true);
  });

  it("rebuy bloqueado depois do intervalo", () => {
    const s = deriveLive(base, at(95));
    expect(s.rebuyAllowed).toBe(false);
    expect(s.rebuyBlockedReason).toMatch(/encerrado/);
  });

  it("rebuys esgotados bloqueiam mesmo dentro do período", () => {
    const s = deriveLive({ ...base, entries: [entry("a", 2), entry("b", 2), entry("c"), entry("d")] }, at(5));
    expect(s.rebuysLeft).toBe(0);
    expect(s.rebuyAllowed).toBe(false);
    expect(s.rebuyBlockedReason).toMatch(/esgotados/);
  });

  it("timer não iniciado: nível 1, rebuy liberado", () => {
    const s = deriveLive({ ...base, timer: INITIAL_TIMER_STATE }, at(500));
    expect(s.timer.status).toBe("not_started");
    expect(s.levelNumber).toBe(1);
    expect(s.rebuyAllowed).toBe(true);
  });

  it("avisos: último nível de rebuy, intervalo e color up", () => {
    // stack 910: níveis 5/10, 10/20 (color up 1), 15/30, 25/50 (último rebuy), intervalo, 50/100…
    const l2 = deriveLive(base, at(25));
    expect(l2.levelNumber).toBe(2);
    expect(l2.banners.colorUp).toBe("COLOR UP: retirem as fichas de 1");
    expect(l2.banners.colorUpRules).toEqual([{ chip: 1, to: 5, atBigBlind: 20 }]);

    const l4 = deriveLive(base, at(65));
    expect(l4.levelNumber).toBe(4);
    expect(l4.banners.lastRebuyLevel).toBe(true);
    expect(l4.nextPlayLevel.bigBlind).toBe(100); // pula o intervalo

    const brk = deriveLive(base, at(85));
    expect(brk.levelNumber).toBeNull();
    expect(brk.banners).toEqual({ lastRebuyLevel: false, isBreak: true, colorUp: null, colorUpRules: [] });
  });

  it("nível repetido depois do fim não repete os avisos", () => {
    const total = levels.reduce((s, l) => s + l.minutes, 0);
    const s = deriveLive(base, at(total + 5));
    expect(s.timer.repeat).toBe(1);
    expect(s.banners.colorUp).toBeNull();
    expect(s.banners.colorUpRules).toEqual([]);
  });
});
