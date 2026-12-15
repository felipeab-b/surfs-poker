import { z } from "zod";

import { parseBRLToCents } from "@/lib/format";
import { chipsPerColor } from "@/lib/poker/chips";

import { optionalText } from "./form";

const money = (label: string) =>
  z
    .string()
    .transform((v, ctx) => {
      const cents = parseBRLToCents(v);
      if (cents === null) {
        ctx.addIssue({ code: "custom", message: `${label} inválido.` });
        return z.NEVER;
      }
      return cents;
    });

const int = (min: number, max: number, label: string) =>
  z.coerce
    .number(`${label}: informe um número.`)
    .int(`${label}: use um número inteiro.`)
    .min(min, `${label}: mínimo ${min}.`)
    .max(max, `${label}: máximo ${max}.`);

export const END_MODES = ["knockout", "agreement"] as const;

export const eventSchema = z
  .object({
    seasonId: z.guid("Temporada inválida."),
    date: z.iso.date("Data inválida."),
    location: optionalText(80, "Máximo de 80 caracteres."),
    playerIds: z
      .array(z.guid("Jogador inválido."))
      .min(2, "Escolha pelo menos 2 jogadores.")
      .refine((ids) => new Set(ids).size === ids.length, "Jogador repetido."),
    kits: int(1, 6, "Kits"),
    reservedRebuys: int(0, 20, "Rebuys reservados"),
    endMode: z.enum(END_MODES, "Escolha o modo de encerramento."),
    buyInCents: money("Buy-in"),
    rebuyPriceCents: money("Rebuy"),
    rebuyUntilLevel: int(0, 10, "Rebuy até o nível"),
    levelMinutes: int(5, 60, "Minutos por nível"),
  })
  .superRefine((e, ctx) => {
    // No zod 4 o refine roda mesmo com outros campos inválidos: só calcula com entrada coerente.
    if (e.playerIds.length < 2 || !Number.isInteger(e.kits) || e.kits < 1) return;
    if (!Number.isInteger(e.reservedRebuys) || e.reservedRebuys < 0) return;
    const perColor = chipsPerColor({ kits: e.kits, players: e.playerIds.length, reservedRebuys: e.reservedRebuys });
    if (perColor < 1) {
      ctx.addIssue({
        code: "custom",
        path: ["kits"],
        message: "Fichas insuficientes: adicione kits ou reduza os rebuys reservados.",
      });
    }
  });

export type EventInput = z.output<typeof eventSchema>;

/** Monta o objeto de entrada do schema a partir do FormData do formulário de etapa. */
export function eventFormValues(formData: FormData) {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v : "";
  };
  return {
    seasonId: get("seasonId"),
    date: get("date"),
    location: get("location"),
    playerIds: formData.getAll("playerIds").filter((v): v is string => typeof v === "string"),
    kits: get("kits"),
    reservedRebuys: get("reservedRebuys"),
    endMode: get("endMode"),
    buyInCents: get("buyIn"),
    rebuyPriceCents: get("rebuyPrice"),
    rebuyUntilLevel: get("rebuyUntilLevel"),
    levelMinutes: get("levelMinutes"),
  };
}
