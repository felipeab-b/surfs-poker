"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { assertAdmin } from "@/lib/auth";
import { invalid, text, type ActionState } from "@/lib/validation/form";
import { seasonSchema } from "@/lib/validation/seasons";

function parse(formData: FormData) {
  return seasonSchema.safeParse({
    name: text(formData, "name"),
    startsOn: text(formData, "startsOn"),
    endsOn: text(formData, "endsOn"),
    fundPct: text(formData, "fundPct").replace(",", "."),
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
