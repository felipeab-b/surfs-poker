"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { z } from "zod";

import { assertAdmin } from "@/lib/auth";
import { closeSeasonPayouts } from "@/lib/poker/season";
import { loadRanking } from "@/lib/ranking/data";
import { invalid, text, type ActionState } from "@/lib/validation/form";
import { seasonSchema } from "@/lib/validation/seasons";

function parse(formData: FormData) {
  return seasonSchema.safeParse({
    name: text(formData, "name"),
    startsOn: text(formData, "startsOn"),
    endsOn: text(formData, "endsOn"),
    fundPct: text(formData, "fundPct").replace(",", "."),
    rebuyPenalty: text(formData, "rebuyPenalty").replace(",", "."),
  });
}

export async function createSeason(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await assertAdmin();
  const parsed = parse(formData);
  if (!parsed.success) return invalid(parsed.error);

  const { error } = await supabase.from("seasons").insert({
    name: parsed.data.name,
    starts_on: parsed.data.startsOn,
    ends_on: parsed.data.endsOn,
    fund_pct: parsed.data.fundPct,
    rebuy_penalty: parsed.data.rebuyPenalty,
  });
  if (error?.code === "23505") {
    return { ok: false, message: "Já existe uma temporada ativa. Encerre a atual antes de abrir outra." };
  }
  if (error) return { ok: false, message: "Não foi possível salvar a temporada." };

  revalidatePath("/admin/temporadas");
  redirect("/admin/temporadas");
}

export async function updateSeason(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await assertAdmin();
  const parsed = parse(formData);
  if (!parsed.success) return invalid(parsed.error);

  const { error } = await supabase
    .from("seasons")
    .update({
      name: parsed.data.name,
      starts_on: parsed.data.startsOn,
      ends_on: parsed.data.endsOn,
      fund_pct: parsed.data.fundPct,
      rebuy_penalty: parsed.data.rebuyPenalty,
    })
    .eq("id", id);
  if (error) return { ok: false, message: "Não foi possível salvar a temporada." };

  revalidatePath("/admin/temporadas");
  redirect("/admin/temporadas");
}

export async function deleteSeason(id: string): Promise<ActionState> {
  const { supabase } = await assertAdmin();
  const { error } = await supabase.from("seasons").delete().eq("id", id);
  if (error?.code === "23503") {
    return { ok: false, message: "Essa temporada já tem etapas e não pode ser excluída." };
  }
  if (error) return { ok: false, message: "Não foi possível excluir a temporada." };

  revalidatePath("/admin/temporadas");
  redirect("/admin/temporadas");
}

const closeSeasonSchema = z.object({ seasonId: z.guid(), expectedFundCents: z.number().int().min(0) });

/**
 * Encerra a temporada e paga a caixinha ao top 3 (50 / 30 / 20).
 * Recalcula tudo no servidor; `expectedFundCents` é o valor que o admin viu na prévia
 * (se mudou no meio do caminho, pede para recarregar em vez de pagar outro valor).
 */
export async function closeSeason(seasonId: string, expectedFundCents: number): Promise<ActionState> {
  const { supabase } = await assertAdmin();
  const parsed = closeSeasonSchema.safeParse({ seasonId, expectedFundCents });
  if (!parsed.success) return { ok: false, message: "Temporada inválida." };

  const { data: season } = await supabase.from("seasons").select("id, status").eq("id", seasonId).maybeSingle();
  if (!season) return { ok: false, message: "Temporada não encontrada." };
  if (season.status === "finished") return { ok: false, message: "Essa temporada já foi encerrada." };

  const { count: open } = await supabase
    .from("events")
    .select("id", { count: "exact", head: true })
    .eq("season_id", seasonId)
    .neq("status", "finished");
  if (open) {
    return { ok: false, message: `Ainda há ${open} etapa${open > 1 ? "s" : ""} sem encerrar nesta temporada.` };
  }

  const ranking = await loadRanking(supabase, seasonId);
  if (ranking.fundCents !== parsed.data.expectedFundCents) {
    return { ok: false, message: "A caixinha mudou desde que a página abriu. Recarregue e confira de novo." };
  }
  const payouts = closeSeasonPayouts(ranking.fundCents, ranking.rows);

  const { error } = await supabase.rpc("close_season", {
    p_season_id: seasonId,
    p_payouts: payouts.map((p) => ({ player_id: p.playerId, position: p.position, amount_cents: p.amountCents })),
  });
  if (error) return { ok: false, message: error.message || "Não foi possível encerrar a temporada." };

  revalidatePath("/");
  revalidatePath("/ranking/geral");
  revalidatePath("/admin/temporadas");
  revalidatePath(`/admin/temporadas/${seasonId}`);
  return { ok: true, message: "Temporada encerrada. Caixinha paga ao top 3! 🏆" };
}
