import { z } from "zod";

export const seasonSchema = z
  .object({
    name: z.string().trim().min(1, "Informe o nome.").max(60, "Máximo de 60 caracteres."),
    startsOn: z.iso.date("Data inválida."),
    endsOn: z.union([z.literal(""), z.iso.date("Data inválida.")]).transform((v) => (v === "" ? null : v)),
    fundPct: z.coerce
      .number("Informe um número.")
      .min(0, "Mínimo 0%.")
      .max(100, "Máximo 100%.")
      .refine((v) => Number.isInteger(v * 100), "Use no máximo 2 casas decimais."),
    rebuyPenalty: z.coerce
      .number("Informe um número.")
      .min(0, "Mínimo 0.")
      .max(100, "Máximo 100.")
      .refine((v) => Number.isInteger(Math.round(v * 1e6) / 1e4), "Use no máximo 2 casas decimais."),
  })
  .refine((s) => s.endsOn === null || s.endsOn >= s.startsOn, {
    path: ["endsOn"],
    message: "O fim tem que ser depois do início.",
  });

export type SeasonInput = z.infer<typeof seasonSchema>;
