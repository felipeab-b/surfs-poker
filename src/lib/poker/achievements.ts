import { sortChronologically, type FinishedEvent } from "./season";

export type AchievementId =
  | "first-win"
  | "back-to-back"
  | "phoenix"
  | "itm-streak"
  | "shark"
  | "full-table"
  | "loyal"
  | "season-champion";

export interface AchievementDef {
  id: AchievementId;
  emoji: string;
  title: string;
  description: string;
}

export interface Achievement extends AchievementDef {
  unlocked: boolean;
  /** Data (YYYY-MM-DD) em que destravou pela primeira vez. */
  unlockedOn: string | null;
}

export const ITM_STREAK = 3;
export const SHARK_KOS = 3;
export const FULL_TABLE_PLAYERS = 9;
export const LOYAL_EVENTS = 10;

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  { id: "first-win", emoji: "🏆", title: "Primeira vitória", description: "Ganhou uma etapa." },
  { id: "back-to-back", emoji: "🔁", title: "Bicampeão seguido", description: "Ganhou duas etapas seguidas do grupo." },
  { id: "phoenix", emoji: "🔥", title: "Fênix", description: "Ganhou uma etapa depois de fazer rebuy." },
  { id: "itm-streak", emoji: "💰", title: "Na grana", description: `${ITM_STREAK} etapas seguidas no dinheiro.` },
  { id: "shark", emoji: "🦈", title: "Tubarão", description: `Eliminou ${SHARK_KOS} ou mais na mesma etapa.` },
  { id: "full-table", emoji: "🌊", title: "Mesa cheia", description: `Ganhou uma etapa com ${FULL_TABLE_PLAYERS}+ jogadores.` },
  { id: "loyal", emoji: "♠️", title: "Fiel da mesa", description: `Jogou ${LOYAL_EVENTS} etapas.` },
  { id: "season-champion", emoji: "👑", title: "Rei da temporada", description: "Terminou uma temporada em 1º." },
];

/**
 * Conquistas de um jogador a partir de todas as etapas encerradas do grupo
 * (precisa de todas para "seguidas" e para contar quem ele eliminou).
 * `seasonTitles`: datas de encerramento das temporadas que ele terminou em 1º.
 */
export function playerAchievements(
  playerId: string,
  events: readonly FinishedEvent[],
  seasonTitles: readonly string[] = [],
): Achievement[] {
  const unlocked = new Map<AchievementId, string>();
  const unlock = (id: AchievementId, date: string) => {
    if (!unlocked.has(id)) unlocked.set(id, date);
  };

  let playedCount = 0;
  let itmRun = 0;
  let wonPrevious = false;

  for (const ev of sortChronologically(events)) {
    const mine = ev.entries.find((e) => e.playerId === playerId);
    const won = mine?.position === 1;

    if (won) {
      unlock("first-win", ev.date);
      if (wonPrevious) unlock("back-to-back", ev.date);
      if (mine.rebuys > 0) unlock("phoenix", ev.date);
      if (ev.entries.length >= FULL_TABLE_PLAYERS) unlock("full-table", ev.date);
    }
    wonPrevious = won;

    if (mine) {
      playedCount++;
      if (playedCount === LOYAL_EVENTS) unlock("loyal", ev.date);
      itmRun = mine.prizeCents > 0 ? itmRun + 1 : 0;
      if (itmRun >= ITM_STREAK) unlock("itm-streak", ev.date);
      const kos = ev.entries.filter((e) => e.eliminatedBy === playerId).length;
      if (kos >= SHARK_KOS) unlock("shark", ev.date);
    }
  }

  const firstTitle = [...seasonTitles].sort()[0];
  if (firstTitle) unlock("season-champion", firstTitle);

  return ACHIEVEMENTS.map((def) => ({
    ...def,
    unlocked: unlocked.has(def.id),
    unlockedOn: unlocked.get(def.id) ?? null,
  }));
}
