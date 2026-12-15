import { totalChipsInPlay } from "./agreement";
import { isLastRebuyLevel } from "./blinds";
import { availableRebuys, canRebuy, remainingRebuys, stackValue } from "./chips";
import { colorUpsBetween, type ColorUpRule } from "./colorUp";
import { computeEventPayouts, type EventPayouts } from "./payouts";
import { nextEliminationPosition } from "./ranking";
import { getTimerSnapshot, type TimerSnapshot, type TimerState } from "./timer";

export interface LiveLevel {
  idx: number;
  smallBlind: number;
  bigBlind: number;
  minutes: number;
  isBreak: boolean;
  rebuyOpen: boolean;
  colorUpLabel: string | null;
}

export interface LiveEntry {
  id: string;
  playerId: string;
  rebuys: number;
  position: number | null;
  eliminatedBy: string | null;
}

export interface LiveEventInput {
  kits: number;
  chipsPerColor: number;
  buyInCents: number;
  rebuyPriceCents: number;
  fundPct?: number;
  levels: readonly LiveLevel[];
  entries: readonly LiveEntry[];
  timer: TimerState;
}

export interface LiveBanners {
  lastRebuyLevel: boolean;
  isBreak: boolean;
  colorUp: string | null;
  /** Regras do color up do nível atual (para a calculadora); vazio se não há color up agora. */
  colorUpRules: ColorUpRule[];
}

export interface LiveState<E extends LiveEntry> {
  players: number;
  remaining: E[];
  /** Eliminados do último para o primeiro a cair (posição crescente: 2º, 3º…). */
  eliminated: E[];
  totalRebuys: number;
  stack: number;
  availableRebuys: number;
  rebuysLeft: number;
  rebuyAllowed: boolean;
  rebuyBlockedReason: string | null;
  payouts: EventPayouts;
  timer: TimerSnapshot<LiveLevel>;
  /** Número do nível de jogo atual ("NÍVEL 5"); `null` no intervalo. */
  levelNumber: number | null;
  /** Próximo nível de jogo (pula o intervalo). */
  nextPlayLevel: LiveLevel;
  banners: LiveBanners;
  /** Posição de quem for eliminado agora; `null` se só sobrou 1. */
  nextEliminationPosition: number | null;
  /** Total que a contagem de fichas do fim mútuo precisa bater. */
  expectedTotalChips: number;
  champion: E | null;
}

/** Big blind do nível de jogo anterior ao índice `index` (ignora intervalos). */
function previousPlayBigBlind(levels: readonly LiveLevel[], index: number): number | null {
  for (let i = index - 1; i >= 0; i--) if (!levels[i]!.isBreak) return levels[i]!.bigBlind;
  return null;
}

/** Estado derivado da etapa ao vivo num instante `now` (ms). Função pura. */
export function deriveLive<E extends LiveEntry>(
  input: Omit<LiveEventInput, "entries"> & { entries: readonly E[] },
  now: number,
): LiveState<E> {
  const players = input.entries.length;
  const remaining = input.entries.filter((e) => e.position === null);
  const eliminated = input.entries
    .filter((e) => e.position !== null)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const totalRebuys = input.entries.reduce((s, e) => s + e.rebuys, 0);
  const stack = stackValue(input.chipsPerColor);
  const available = availableRebuys({ kits: input.kits, players, chipsPerColor: input.chipsPerColor });
  const rebuysLeft = remainingRebuys(available, totalRebuys);

  const timer = getTimerSnapshot(input.levels, input.timer, now);
  const level = timer.level;
  const rebuyAllowed = canRebuy({ rebuyOpen: level.rebuyOpen, availableRebuys: available, totalRebuys });
  const rebuyBlockedReason = rebuyAllowed
    ? null
    : !level.rebuyOpen
      ? "Período de rebuy encerrado."
      : "Rebuys esgotados: acabaram as fichas do kit.";

  const levelNumber = level.isBreak ? null : input.levels.slice(0, timer.levelIndex + 1).filter((l) => !l.isBreak).length;
  const nextPlayLevel =
    input.levels.slice(timer.levelIndex + 1).find((l) => !l.isBreak) ?? input.levels[input.levels.length - 1]!;
  const firstPass = timer.repeat === 0;

  return {
    players,
    remaining,
    eliminated,
    totalRebuys,
    stack,
    availableRebuys: available,
    rebuysLeft,
    rebuyAllowed,
    rebuyBlockedReason,
    payouts: computeEventPayouts({
      buyInCents: input.buyInCents,
      rebuyPriceCents: input.rebuyPriceCents,
      players,
      totalRebuys,
      fundPct: input.fundPct,
    }),
    timer,
    levelNumber,
    nextPlayLevel,
    banners: {
      lastRebuyLevel: firstPass && isLastRebuyLevel(input.levels, timer.levelIndex),
      isBreak: level.isBreak,
      colorUp: firstPass ? level.colorUpLabel : null,
      colorUpRules:
        firstPass && level.colorUpLabel !== null
          ? colorUpsBetween(previousPlayBigBlind(input.levels, timer.levelIndex), level.bigBlind)
          : [],
    },
    nextEliminationPosition: remaining.length >= 2 ? nextEliminationPosition(players, eliminated.length) : null,
    expectedTotalChips: totalChipsInPlay(stack, players, totalRebuys),
    champion: remaining.length === 1 ? remaining[0]! : null,
  };
}
