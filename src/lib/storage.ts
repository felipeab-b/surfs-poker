import "server-only";

import type { AdminContext } from "@/lib/auth";
import { avatarExtension } from "@/lib/validation/players";

const BUCKET = "avatars";
const folder = (playerId: string) => `players/${playerId}`;

/** Envia o avatar e devolve a URL pública. Nome único evita cache antigo no navegador. */
export async function uploadAvatar(supabase: AdminContext["supabase"], playerId: string, file: File): Promise<string> {
  const path = `${folder(playerId)}/${Date.now()}.${avatarExtension(file.type)}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(`Falha no upload do avatar: ${error.message}`);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Apaga os avatares do jogador, exceto o da URL informada (melhor esforço). */
export async function removeAvatars(supabase: AdminContext["supabase"], playerId: string, keepUrl?: string | null) {
  const { data } = await supabase.storage.from(BUCKET).list(folder(playerId));
  const paths = (data ?? [])
    .map((f) => `${folder(playerId)}/${f.name}`)
    .filter((p) => !keepUrl || !keepUrl.endsWith(p));
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
}
