/** Baralho e ranking das mãos do Texas Hold'em (conteúdo da página de regras). */

export const SUITS = ["spades", "hearts", "diamonds", "clubs"] as const;
export type Suit = (typeof SUITS)[number];

/** Do mais forte para o mais fraco. O Ás também vale 1 na sequência A-2-3-4-5. */
export const RANKS = ["A", "K", "Q", "J", "10", "9", "8", "7", "6", "5", "4", "3", "2"] as const;
export type Rank = (typeof RANKS)[number];

export const SUIT_SYMBOL: Record<Suit, string> = { spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" };
export const SUIT_NAME: Record<Suit, string> = { spades: "espadas", hearts: "copas", diamonds: "ouros", clubs: "paus" };
export const isRedSuit = (suit: Suit) => suit === "hearts" || suit === "diamonds";

export interface Card {
  rank: Rank;
  suit: Suit;
  /** Só desempata (kicker): aparece esmaecida. */
  kicker?: boolean;
}

export interface HandExample {
  name: string;
  description: string;
  cards: Card[];
}

const SUIT_BY_SYMBOL: Record<string, Suit> = { "♠": "spades", "♥": "hearts", "♦": "diamonds", "♣": "clubs" };

/** "A♠ K♠ · 3♦" → cartas; o que vem depois do "·" é kicker. */
export function parseCards(text: string): Card[] {
  const [main = "", kickers = ""] = text.split("·");
  const parse = (part: string, kicker: boolean) =>
    part
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((token) => {
        const rank = token.slice(0, -1) as Rank;
        const suit = SUIT_BY_SYMBOL[token.slice(-1)];
        if (!suit || !RANKS.includes(rank)) throw new Error(`carta inválida: ${token}`);
        return kicker ? { rank, suit, kicker: true } : { rank, suit };
      });
  return [...parse(main, false), ...parse(kickers, true)];
}

/** Da mais forte para a mais fraca. */
export const HAND_RANKING: HandExample[] = [
  { name: "Royal Flush", description: "A, K, Q, J e 10 do mesmo naipe.", cards: parseCards("A♠ K♠ Q♠ J♠ 10♠") },
  { name: "Straight Flush", description: "Cinco cartas em sequência do mesmo naipe.", cards: parseCards("9♥ 8♥ 7♥ 6♥ 5♥") },
  { name: "Quadra", description: "Quatro cartas do mesmo valor.", cards: parseCards("K♣ K♦ K♥ K♠ · 3♦") },
  { name: "Full House", description: "Uma trinca e um par.", cards: parseCards("Q♠ Q♥ Q♦ 7♣ 7♠") },
  { name: "Flush", description: "Cinco cartas do mesmo naipe, fora de sequência.", cards: parseCards("A♦ J♦ 8♦ 6♦ 2♦") },
  { name: "Sequência", description: "Cinco cartas em sequência, de naipes variados.", cards: parseCards("10♣ 9♦ 8♠ 7♥ 6♣") },
  { name: "Trinca", description: "Três cartas do mesmo valor.", cards: parseCards("7♠ 7♥ 7♦ · K♣ 2♠") },
  { name: "Dois Pares", description: "Dois pares diferentes.", cards: parseCards("J♥ J♣ 4♠ 4♦ · A♥") },
  { name: "Um Par", description: "Duas cartas do mesmo valor.", cards: parseCards("A♠ A♦ · 9♣ 6♥ 3♠") },
  { name: "Carta Alta", description: "Nenhuma combinação: vale a carta mais alta.", cards: parseCards("A♣ · Q♦ 9♠ 5♥ 3♣") },
];
