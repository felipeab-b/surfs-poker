import type { SupabaseClient } from "@supabase/supabase-js";

import type { LivePlayer } from "@/lib/events/live-data";
import { playerAchievements, type Achievement } from "@/lib/poker/achievements";
import { seasonProgress, type ProgressPoint } from "@/lib/poker/progress";
import { round2 } from "@/lib/poker/ranking";
import { sortChronologically, standings, type FinishedEvent } from "@/lib/poker/season";
import { nemesis, playerStats, victim, type PlayerStats, type Rival, type StatsEntry } from "@/lib/poker/stats";
import { loadFinishedEvents, loadSeasons, type SeasonInfo } from "@/lib/ranking/data";
import type { Database } from "@/lib/supabase/database.types";

export type PlayerHistoryRow = {
  eventId: string;
  date: string;
  seasonName: string | null;
  position: number;
  players: number;
  prizeCents: number;
  points: number;
  rebuys: number;
  eliminatedBy: LivePlayer | null;
};

export type PlayerProfile = {
  player: LivePlayer & { createdAt: string };
  stats: PlayerStats;
  totalPoints: number;
  seasonFundCents: number;
  nemesis: { players: LivePlayer[]; count: number } | null;
  victim: { players: LivePlayer[]; count: number } | null;
  achievements: Achievement[];
  /** Temporadas em que jogou (mais recente primeiro). */
  seasons: SeasonInfo[];
  /** Temporada do gráfico. */
  chartSeason: SeasonInfo | null;
  progress: ProgressPoint[];
  /** Posição atual no ranking da temporada do gráfico. */
  seasonRank: { rank: number; of: number } | null;
  history: PlayerHistoryRow[];
};

function toStatsEntries(events: readonly FinishedEvent[]): StatsEntry[] {
  return events.flatMap((ev) =>
    ev.entries.map((e) => ({
      eventId: ev.id,
      playerId: e.playerId,
      position: e.position,
      rebuys: e.rebuys,
      prizeCents: e.prizeCents,
      buyInCents: ev.buyInCents,
      rebuyPriceCents: ev.rebuyPriceCents,
      eliminatedBy: e.eliminatedBy ?? null,
    })),
  );
}

function resolveRival(rival: Rival | null, players: Map<string, LivePlayer>) {
  if (!rival) return null;
  const list = rival.playerIds.flatMap((id) => players.get(id) ?? []);
  return list.length ? { players: list, count: rival.count } : null;
}

export type ProfileInput = {
  player: PlayerProfile["player"];
  events: readonly FinishedEvent[];
  players: Map<string, LivePlayer>;
  seasons: readonly SeasonInfo[];
  /** Caixinhas recebidas pelo jogador. */
  payouts: readonly { position: number; amountCents: number; seasonEndsOn: string | null }[];
  requestedSeasonId?: string;
};

/** Monta a carta de jogador a partir de todas as etapas encerradas do grupo (tudo em lib/poker). */
export function buildPlayerProfile({ player, events, players, seasons: allSeasons, payouts, requestedSeasonId }: ProfileInput): PlayerProfile {
  const playerId = player.id;
  const entries = toStatsEntries(events);
  const fundCents = payouts.reduce((s, p) => s + p.amountCents, 0);
  const seasonTitles = payouts.filter((p) => p.position === 1).flatMap((p) => p.seasonEndsOn ?? []);

  const played = events.filter((ev) => ev.entries.some((e) => e.playerId === playerId));
  const seasonIds = new Set(played.map((ev) => ev.seasonId));
  const seasons = allSeasons.filter((s) => seasonIds.has(s.id));
  const chartSeason =
    seasons.find((s) => s.id === requestedSeasonId) ?? seasons.find((s) => s.status === "active") ?? seasons[0] ?? null;
  const seasonEvents = chartSeason ? events.filter((ev) => ev.seasonId === chartSeason.id) : [];
  const seasonRows = standings(seasonEvents);
  const mineRow = seasonRows.find((r) => r.playerId === playerId);

  const seasonName = new Map(allSeasons.map((s) => [s.id, s.name]));
  const history = sortChronologically(played)
    .reverse()
    .map((ev) => {
      const e = ev.entries.find((en) => en.playerId === playerId)!;
      return {
        eventId: ev.id,
        date: ev.date,
        seasonName: (ev.seasonId && seasonName.get(ev.seasonId)) || null,
        position: e.position,
        players: ev.entries.length,
        prizeCents: e.prizeCents,
        points: e.points,
        rebuys: e.rebuys,
        eliminatedBy: (e.eliminatedBy && players.get(e.eliminatedBy)) || null,
      };
    });

  return {
    player,
    stats: playerStats(playerId, entries, fundCents),
    totalPoints: round2(history.reduce((s, h) => s + h.points, 0)),
    seasonFundCents: fundCents,
    nemesis: resolveRival(nemesis(playerId, entries), players),
    victim: resolveRival(victim(playerId, entries), players),
    achievements: playerAchievements(playerId, events, seasonTitles),
    seasons: [...seasons],
    chartSeason,
    progress: seasonProgress(seasonEvents, playerId),
    seasonRank: mineRow ? { rank: mineRow.rank, of: seasonRows.length } : null,
    history,
  };
}

export async function loadPlayerProfile(
  supabase: SupabaseClient<Database>,
  playerId: string,
  requestedSeasonId?: string,
): Promise<PlayerProfile | null> {
  const [{ data: row }, { events, players }, seasons, { data: payouts }] = await Promise.all([
    supabase.from("players").select("id, name, nickname, avatar_url, created_at").eq("id", playerId).maybeSingle(),
    loadFinishedEvents(supabase),
    loadSeasons(supabase),
    supabase.from("season_payouts").select("position, amount_cents, season:seasons(ends_on)").eq("player_id", playerId),
  ]);
  if (!row) return null;

  return buildPlayerProfile({
    player: { id: row.id, name: row.name, nickname: row.nickname, avatarUrl: row.avatar_url, createdAt: row.created_at },
    events,
    players,
    seasons,
    payouts: (payouts ?? []).map((p) => ({ position: p.position, amountCents: p.amount_cents, seasonEndsOn: p.season?.ends_on ?? null })),
    requestedSeasonId,
  });
}
