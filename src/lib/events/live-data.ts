import type { SupabaseClient } from "@supabase/supabase-js";

import type { LiveEntry, LiveLevel } from "@/lib/poker/live";
import type { TimerState } from "@/lib/poker/timer";
import type { Database, Enums } from "@/lib/supabase/database.types";

export type LivePlayer = { id: string; name: string; nickname: string | null; avatarUrl: string | null };

export type LiveEntryData = LiveEntry & {
  player: LivePlayer;
  eliminatedAt: string | null;
  finalChips: number | null;
  prizeCents: number;
  points: number;
};

export type LastAction = { kind: Enums<"event_action_kind">; entryId: string } | null;

export type LiveEventData = {
  id: string;
  date: string;
  location: string | null;
  status: Enums<"event_status">;
  endMode: Enums<"end_mode">;
  endedBy: Enums<"end_mode"> | null;
  seasonName: string | null;
  fundPct: number | undefined;
  /** Pontos descontados por rebuy (da temporada). */
  rebuyPenalty: number | undefined;
  buyInCents: number;
  rebuyPriceCents: number;
  kits: number;
  chipsPerColor: number;
  levels: LiveLevel[];
  entries: LiveEntryData[];
  timer: TimerState;
  lastAction: LastAction;
  /** Diferença (ms) entre o relógio do servidor e o local, no momento da leitura. */
  clockOffsetMs: number;
};

const ms = (iso: string | null) => (iso === null ? null : Date.parse(iso));

/**
 * Lê tudo que a etapa ao vivo precisa. Funciona com o cliente Supabase do servidor
 * ou do navegador (leitura é pública).
 */
export async function loadLiveEvent(supabase: SupabaseClient<Database>, id: string): Promise<LiveEventData | null> {
  const requestedAt = Date.now();
  const [{ data: e }, { data: serverNow }] = await Promise.all([
    supabase
      .from("events")
      .select(
        `id, date, location, status, end_mode, ended_by, buy_in_cents, rebuy_price_cents, kits, chips_per_color,
         started_at, paused_at, total_paused_ms,
         season:seasons(name, fund_pct, rebuy_penalty),
         event_levels(idx, small_blind, big_blind, minutes, is_break, rebuy_open, color_up_label),
         entries(id, rebuys, position, eliminated_by, eliminated_at, final_chips, prize_cents, points,
                 player:players!entries_player_id_fkey(id, name, nickname, avatar_url)),
         event_actions(kind, entry_id)`,
      )
      .eq("id", id)
      .order("idx", { referencedTable: "event_levels" })
      .order("id", { referencedTable: "event_actions", ascending: false })
      .limit(1, { referencedTable: "event_actions" })
      .maybeSingle(),
    supabase.rpc("server_now"),
  ]);
  if (!e) return null;
  const receivedAt = Date.now();
  const clockOffsetMs = serverNow ? Date.parse(serverNow) - (requestedAt + receivedAt) / 2 : 0;

  const last = e.event_actions[0];
  return {
    id: e.id,
    date: e.date,
    location: e.location,
    status: e.status,
    endMode: e.end_mode,
    endedBy: e.ended_by,
    seasonName: e.season?.name ?? null,
    fundPct: e.season?.fund_pct,
    rebuyPenalty: e.season?.rebuy_penalty,
    buyInCents: e.buy_in_cents,
    rebuyPriceCents: e.rebuy_price_cents,
    kits: e.kits,
    chipsPerColor: e.chips_per_color,
    levels: e.event_levels.map((l) => ({
      idx: l.idx,
      smallBlind: l.small_blind,
      bigBlind: l.big_blind,
      minutes: l.minutes,
      isBreak: l.is_break,
      rebuyOpen: l.rebuy_open,
      colorUpLabel: l.color_up_label,
    })),
    entries: e.entries
      .filter((en) => en.player !== null)
      .map((en) => ({
        id: en.id,
        playerId: en.player!.id,
        rebuys: en.rebuys,
        position: en.position,
        eliminatedBy: en.eliminated_by,
        eliminatedAt: en.eliminated_at,
        finalChips: en.final_chips,
        prizeCents: en.prize_cents,
        points: en.points,
        player: { id: en.player!.id, name: en.player!.name, nickname: en.player!.nickname, avatarUrl: en.player!.avatar_url },
      }))
      .sort((a, b) => a.player.name.localeCompare(b.player.name, "pt-BR")),
    timer: {
      startedAt: ms(e.started_at),
      pausedAt: ms(e.paused_at),
      totalPausedMs: e.total_paused_ms,
    },
    lastAction: last ? { kind: last.kind, entryId: last.entry_id } : null,
    clockOffsetMs,
  };
}

/** Nome curto para a mesa: apelido, se houver. */
export const displayName = (p: LivePlayer) => p.nickname || p.name;
