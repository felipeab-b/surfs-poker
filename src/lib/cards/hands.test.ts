import { describe, expect, it } from "vitest";

import { HAND_RANKING, parseCards, RANKS } from "./hands";

describe("parseCards", () => {
  it("separa as cartas da mão dos kickers", () => {
    expect(parseCards("K♣ K♦ · 3♦")).toEqual([
      { rank: "K", suit: "clubs" },
      { rank: "K", suit: "diamonds" },
      { rank: "3", suit: "diamonds", kicker: true },
    ]);
  });

  it("carta inválida", () => {
    expect(() => parseCards("1♠")).toThrow();
    expect(() => parseCards("A*")).toThrow();
  });
});

describe("HAND_RANKING", () => {
  it("10 mãos, da mais forte para a mais fraca", () => {
    expect(HAND_RANKING.map((h) => h.name)).toEqual([
      "Royal Flush",
      "Straight Flush",
      "Quadra",
      "Full House",
      "Flush",
      "Sequência",
      "Trinca",
      "Dois Pares",
      "Um Par",
      "Carta Alta",
    ]);
  });

  it.each(HAND_RANKING.map((h) => [h.name, h] as const))("%s: 5 cartas distintas", (_, hand) => {
    expect(hand.cards).toHaveLength(5);
    expect(new Set(hand.cards.map((c) => c.rank + c.suit)).size).toBe(5);
  });

  it("kickers só onde a mão não usa as 5 cartas", () => {
    const kickers = Object.fromEntries(HAND_RANKING.map((h) => [h.name, h.cards.filter((c) => c.kicker).length]));
    expect(kickers).toEqual({
      "Royal Flush": 0,
      "Straight Flush": 0,
      Quadra: 1,
      "Full House": 0,
      Flush: 0,
      Sequência: 0,
      Trinca: 2,
      "Dois Pares": 1,
      "Um Par": 3,
      "Carta Alta": 4,
    });
  });

  it("ordem das cartas: A K Q J 10 … 2", () => {
    expect(RANKS.join(" ")).toBe("A K Q J 10 9 8 7 6 5 4 3 2");
  });
});
