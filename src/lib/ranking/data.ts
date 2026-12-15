import type { SupabaseClient } from "@supabase/supabase-js";

import type { LivePlayer } from "@/lib/events/live-data";
import { closeSeasonPayouts, seasonFundCents, standings, type FinishedEvent, type SeasonPayout } from "@/lib/poker/season";
import type { RankingRowWithChange } from "@/lib/poker/ranking";
import type { Database, Enums } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;

export type SeasonInfo = {
  id: string;
  name: string;
  status: Enums<"season_status">;
  startsOn: string;
  endsOn: string | null;
};

export type RankingData = {
  rows: RankingRowWithChange[];
  players: Map<string, LivePlayer>;
  eventsCount: number;
  fundCents: number;
};

export async function loadSeasons(supabase: Client): Promise<SeasonInfo[]> {
  const { data } = await supabase
    .from("seasons")
    .select("id, name, status, starts_on, ends_on")
    .order("starts_on", { ascending: false });
  return (data ?? []).map((s) => ({ id: s.id, name: s.name, status: s.status, startsOn: s.starts_on, endsOn: s.ends_on }));
}

/** Etapas encerradas (de uma temporada ou de todas) + os jogadores que aparecem nelas. */
export async function loadFinishedEvents(
  supabase: Client,
  seasonId?: string,
): Promise<{ events: FinishedEvent[]; players: Map<string, LivePlayer> }> {
  let query = supabase
    .from("events")
    .select(
      `id, season_id, date, created_at, buy_in_cents, rebuy_price_cents,
       entries(position, points, prize_cents, rebuys, eliminated_by, player:players!entries_player_id_fkey(id, name, nickname, avatar_url))`,
    )
    .eq("status", "finished");
  if (seasonId) query = query.eq("season_id", seasonId);
  const { data } = await query;

  const players = new Map<string, LivePlayer>();
  const events: FinishedEvent[] = (data ?? []).map((ev) => ({
    id: ev.id,
    seasonId: ev.season_id,
    date: ev.date,
    createdAt: ev.created_at,
    buyInCents: ev.buy_in_cents,
    rebuyPriceCents: ev.rebuy_price_cents,
    entries: ev.entries.flatMap((en) => {
      if (!en.player || en.position === null) return [];
      const p = en.player;
      players.set(p.id, { id: p.id, name: p.name, nickname: p.nickname, avatarUrl: p.avatar_url });
      return [
        {
          playerId: p.id,
          position: en.position,
          points: Number(en.points),
          prizeCents: en.prize_cents,
          rebuys: en.rebuys,
          eliminatedBy: en.eliminated_by,
        },
      ];
    }),
  }));
  return { events, players };
}

export async function loadRanking(supabase: Client, seasonId?: string): Promise<RankingData> {
  const { events, players } = await loadFinishedEvents(supabase, seasonId);
  return { rows: standings(events), players, eventsCount: events.length, fundCents: seasonFundCents(events) };
}

export async function loadSeasonPayouts(supabase: Client, seasonId: string): Promise<SeasonPayout[]> {
  const { data } = await supabase
    .from("season_payouts")
    .select("player_id, position, amount_cents")
    .eq("season_id", seasonId)
    .order("position");
  return (data ?? []).map((p) => ({ playerId: p.player_id, position: p.position, amountCents: p.amount_cents }));
}

/** Prévia (temporada ativa) ou pagamentos gravados (encerrada). */
export async function seasonFundSplit(supabase: Client, season: SeasonInfo, ranking: RankingData): Promise<SeasonPayout[]> {
  if (season.status === "finished") return loadSeasonPayouts(supabase, season.id);
  return closeSeasonPayouts(ranking.fundCents, ranking.rows);
}

/** Etapa ao vivo (ou marcada) mais recente, para o atalho na home. */
export async function loadOpenEvent(supabase: Client, seasonId: string) {
  const { data } = await supabase
    .from("events")
    .select("id, date, status, location")
    .eq("season_id", seasonId)
    .neq("status", "finished")
    .order("date", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
}
