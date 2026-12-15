import { z } from "zod";

import { optionalText } from "./form";

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const playerSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome.").max(60, "Máximo de 60 caracteres."),
  nickname: optionalText(30, "Máximo de 30 caracteres."),
});

export type PlayerInput = z.infer<typeof playerSchema>;

/** Erro de validação do avatar, ou `null` se ok. Arquivo vazio = sem upload. */
export function avatarError(file: { size: number; type: string }): string | null {
  if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) return "Use uma imagem JPG, PNG ou WebP.";
  if (file.size > AVATAR_MAX_BYTES) return "A imagem passa de 2 MB.";
  return null;
}

export function avatarExtension(type: string): string {
  return type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
}
