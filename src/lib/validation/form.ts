import { z } from "zod";

/** Estado devolvido pelas Server Actions para `useActionState`. */
export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export const INITIAL_ACTION_STATE: ActionState = { ok: false };

export function invalid(error: z.ZodError, message = "Confira os campos destacados."): ActionState {
  return { ok: false, message, fieldErrors: z.flattenError(error).fieldErrors as ActionState["fieldErrors"] };
}

/** Lê um campo de texto do FormData (string vazia se ausente ou se for arquivo). */
export function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/** Texto opcional: vazio vira `null`. */
export const optionalText = (max: number, tooLong: string) =>
  z
    .string()
    .trim()
    .max(max, tooLong)
    .transform((v) => (v === "" ? null : v));
