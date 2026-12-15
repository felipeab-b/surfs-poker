"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { assertAdmin } from "@/lib/auth";
import { removeAvatars, uploadAvatar } from "@/lib/storage";
import { invalid, text, type ActionState } from "@/lib/validation/form";
import { avatarError, playerSchema } from "@/lib/validation/players";

function readAvatar(formData: FormData): File | null {
  const file = formData.get("avatar");
  return file instanceof File && file.size > 0 ? file : null;
}

function parse(formData: FormData) {
  return playerSchema.safeParse({ name: text(formData, "name"), nickname: text(formData, "nickname") });
}

export async function createPlayer(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await assertAdmin();
  const parsed = parse(formData);
  if (!parsed.success) return invalid(parsed.error);
  const avatar = readAvatar(formData);
  const avatarProblem = avatar && avatarError(avatar);
  if (avatarProblem) return { ok: false, fieldErrors: { avatar: [avatarProblem] } };

  const { data: player, error } = await supabase
    .from("players")
    .insert({ name: parsed.data.name, nickname: parsed.data.nickname })
    .select("id")
    .single();
  if (error) return { ok: false, message: "Não foi possível salvar o jogador." };

  if (avatar) {
    try {
      const url = await uploadAvatar(supabase, player.id, avatar);
      await supabase.from("players").update({ avatar_url: url }).eq("id", player.id);
    } catch {
      revalidatePath("/admin/jogadores");
      return { ok: false, message: "Jogador criado, mas a foto falhou. Tente enviar de novo na edição." };
    }
  }

  revalidatePath("/admin/jogadores");
  redirect("/admin/jogadores");
}

export async function updatePlayer(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await assertAdmin();
  const parsed = parse(formData);
  if (!parsed.success) return invalid(parsed.error);
  const avatar = readAvatar(formData);
  const avatarProblem = avatar && avatarError(avatar);
  if (avatarProblem) return { ok: false, fieldErrors: { avatar: [avatarProblem] } };

  let avatarUrl: string | null | undefined;
  if (avatar) {
    try {
      avatarUrl = await uploadAvatar(supabase, id, avatar);
    } catch {
      return { ok: false, fieldErrors: { avatar: ["Falha ao enviar a foto. Tente de novo."] } };
    }
  } else if (formData.get("removeAvatar") === "on") {
    avatarUrl = null;
  }

  const { error } = await supabase
    .from("players")
    .update({ ...parsed.data, ...(avatarUrl !== undefined && { avatar_url: avatarUrl }) })
    .eq("id", id);
  if (error) return { ok: false, message: "Não foi possível salvar o jogador." };

  if (avatarUrl !== undefined) await removeAvatars(supabase, id, avatarUrl);

  revalidatePath("/admin/jogadores");
  redirect("/admin/jogadores");
}

export async function deletePlayer(id: string): Promise<ActionState> {
  const { supabase } = await assertAdmin();
  const { error } = await supabase.from("players").delete().eq("id", id);
  if (error?.code === "23503") {
    return { ok: false, message: "Esse jogador já participou de etapas e não pode ser excluído." };
  }
  if (error) return { ok: false, message: "Não foi possível excluir o jogador." };

  await removeAvatars(supabase, id);
  revalidatePath("/admin/jogadores");
  redirect("/admin/jogadores");
}
