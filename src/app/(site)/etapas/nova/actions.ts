"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { assertAdmin } from "@/lib/auth";
import { buildLevels } from "@/lib/poker/blinds";
import { computeChipSetup } from "@/lib/poker/chips";
import { eventFormValues, eventSchema } from "@/lib/validation/events";
import { invalid, type ActionState } from "@/lib/validation/form";

export async function createEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await assertAdmin();
  const parsed = eventSchema.safeParse(eventFormValues(formData));
  if (!parsed.success) return invalid(parsed.error);
  const input = parsed.data;

  // Nada do preview do cliente é confiável: confere temporada e jogadores e recalcula tudo aqui.
  const { data: season } = await supabase.from("seasons").select("id, status").eq("id", input.seasonId).maybeSingle();
  if (!season || season.status !== "active") {
    return { ok: false, message: "A temporada não está ativa." };
  }
  const { count } = await supabase
    .from("players")
    .select("id", { count: "exact", head: true })
    .in("id", input.playerIds);
  if (count !== input.playerIds.length) {
    return { ok: false, fieldErrors: { playerIds: ["Algum jogador não existe mais. Recarregue a página."] } };
  }

  const setup = computeChipSetup({
    kits: input.kits,
    players: input.playerIds.length,
    reservedRebuys: input.reservedRebuys,
  });
  const levels = buildLevels({
    stack: setup.stack,
    levelMinutes: input.levelMinutes,
    rebuyUntilLevel: input.rebuyUntilLevel,
  });

  const { data: event, error } = await supabase
    .from("events")
    .insert({
      season_id: input.seasonId,
      date: input.date,
      location: input.location,
      end_mode: input.endMode,
      buy_in_cents: input.buyInCents,
      rebuy_price_cents: input.rebuyPriceCents,
      kits: input.kits,
      reserved_rebuys: input.reservedRebuys,
      chips_per_color: setup.chipsPerColor,
      rebuy_until_level: input.rebuyUntilLevel,
      level_minutes: input.levelMinutes,
    })
    .select("id")
    .single();
  if (error) return { ok: false, message: "Não foi possível criar a etapa." };

  const [levelsResult, entriesResult] = await Promise.all([
    supabase.from("event_levels").insert(
      levels.map((l) => ({
        event_id: event.id,
        idx: l.idx,
        small_blind: l.smallBlind,
        big_blind: l.bigBlind,
        minutes: l.minutes,
        is_break: l.isBreak,
        rebuy_open: l.rebuyOpen,
        color_up_label: l.colorUpLabel,
      })),
    ),
    supabase.from("entries").insert(input.playerIds.map((playerId) => ({ event_id: event.id, player_id: playerId }))),
  ]);

  if (levelsResult.error || entriesResult.error) {
    // Sem transação no supabase-js: desfaz apagando a etapa (níveis e entradas vão junto por cascade).
    await supabase.from("events").delete().eq("id", event.id);
    return { ok: false, message: "Não foi possível criar a etapa. Nada foi salvo; tente de novo." };
  }

  revalidatePath("/etapas");
  redirect(`/etapas/${event.id}`);
}
