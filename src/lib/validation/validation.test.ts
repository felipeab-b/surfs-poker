import { describe, expect, it } from "vitest";

import { eventFormValues, eventSchema } from "./events";
import { avatarError, playerSchema } from "./players";
import { seasonSchema } from "./seasons";

const ID = (n: number) => `8f4b3c4e-6a1d-4f5e-9b2a-${String(n).padStart(12, "0")}`;

describe("playerSchema", () => {
  it("apara espaços e transforma apelido vazio em null", () => {
    expect(playerSchema.parse({ name: "  Ana  ", nickname: "  " })).toEqual({ name: "Ana", nickname: null });
  });

  it("nome obrigatório", () => {
    expect(playerSchema.safeParse({ name: " ", nickname: "" }).success).toBe(false);
  });
});

describe("avatarError", () => {
  it("aceita JPG/PNG/WebP até 2 MB", () => {
    expect(avatarError({ type: "image/webp", size: 200_000 })).toBeNull();
  });

  it("recusa outros tipos e arquivos grandes", () => {
    expect(avatarError({ type: "image/gif", size: 10 })).toMatch(/JPG/);
    expect(avatarError({ type: "image/jpeg", size: 3 * 1024 * 1024 })).toMatch(/2 MB/);
  });
});

describe("seasonSchema", () => {
  it("fim opcional, % da caixinha e penalidade de rebuy", () => {
    expect(
      seasonSchema.parse({ name: "2027", startsOn: "2027-01-01", endsOn: "", fundPct: "10", rebuyPenalty: "3" }),
    ).toEqual({
      name: "2027",
      startsOn: "2027-01-01",
      endsOn: null,
      fundPct: 10,
      rebuyPenalty: 3,
    });
  });

  it("penalidade de rebuy: 0 a 100, até 2 casas", () => {
    const parse = (rebuyPenalty: string) =>
      seasonSchema.safeParse({ name: "x", startsOn: "2027-01-01", endsOn: "", fundPct: "10", rebuyPenalty });
    expect(parse("0").success).toBe(true);
    expect(parse("1.5").success).toBe(true);
    expect(parse("2.25").success).toBe(true);
    expect(parse("-1").success).toBe(false);
    expect(parse("101").success).toBe(false);
    expect(parse("1.555").success).toBe(false);
    expect(parse("abc").success).toBe(false);
  });

  it("fim antes do início é inválido", () => {
    const r = seasonSchema.safeParse({ name: "x", startsOn: "2027-06-01", endsOn: "2027-01-01", fundPct: "10", rebuyPenalty: "3" });
    expect(r.success).toBe(false);
  });

  it("% fora do intervalo", () => {
    expect(seasonSchema.safeParse({ name: "x", startsOn: "2027-01-01", endsOn: "", fundPct: "101", rebuyPenalty: "3" }).success).toBe(false);
  });
});

function eventForm(overrides: Record<string, string | string[]> = {}) {
  const base: Record<string, string | string[]> = {
    seasonId: ID(99),
    date: "2027-01-10",
    location: "Casa do Caio",
    playerIds: [ID(1), ID(2), ID(3), ID(4)],
    kits: "2",
    reservedRebuys: "4",
    endMode: "agreement",
    buyIn: "20",
    rebuyPrice: "20,00",
    rebuyUntilLevel: "4",
    levelMinutes: "20",
    ...overrides,
  };
  const fd = new FormData();
  for (const [k, v] of Object.entries(base)) {
    for (const item of Array.isArray(v) ? v : [v]) fd.append(k, item);
  }
  return eventFormValues(fd);
}

describe("eventSchema", () => {
  it("converte valores do formulário", () => {
    expect(eventSchema.parse(eventForm())).toEqual({
      seasonId: ID(99),
      date: "2027-01-10",
      location: "Casa do Caio",
      playerIds: [ID(1), ID(2), ID(3), ID(4)],
      kits: 2,
      reservedRebuys: 4,
      endMode: "agreement",
      buyInCents: 2000,
      rebuyPriceCents: 2000,
      rebuyUntilLevel: 4,
      levelMinutes: 20,
    });
  });

  it("precisa de pelo menos 2 jogadores", () => {
    const r = eventSchema.safeParse(eventForm({ playerIds: [ID(1)] }));
    expect(r.success).toBe(false);
  });

  it("2 jogadores é o mínimo válido", () => {
    expect(eventSchema.safeParse(eventForm({ playerIds: [ID(1), ID(2)] })).success).toBe(true);
  });

  it("jogador repetido", () => {
    expect(eventSchema.safeParse(eventForm({ playerIds: [ID(1), ID(1)] })).success).toBe(false);
  });

  it("modo inválido", () => {
    expect(eventSchema.safeParse(eventForm({ endMode: "bounty" })).success).toBe(false);
  });

  it("dinheiro inválido", () => {
    expect(eventSchema.safeParse(eventForm({ buyIn: "vinte" })).success).toBe(false);
  });

  it("fichas insuficientes acusa no campo kits", () => {
    const ids = Array.from({ length: 30 }, (_, i) => ID(i + 1));
    const r = eventSchema.safeParse(eventForm({ playerIds: ids, kits: "1", reservedRebuys: "20" }));
    expect(r.success).toBe(false);
    expect(r.error?.issues.some((i) => i.path[0] === "kits")).toBe(true);
  });
});
