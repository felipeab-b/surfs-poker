"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { assertAdmin, type AdminContext } from "@/lib/auth";
import { displayName, loadLiveEvent, type LiveEventData } from "@/lib/events/live-data";
import { finalizeAgreement, finalizeKnockout, type FinalResult } from "@/lib/poker/finalize";
import { deriveLive } from "@/lib/poker/live";
import {
  pauseTimer as pauseState,
  previousLevel as previousState,
  resumeTimer as resumeState,
  skipLevel as skipState,
  startTimer as startState,
  type TimerState,
} from "@/lib/poker/timer";

export type LiveActionResult = { ok: true; message?: string } | { ok: false; message: string };

const id = z.guid();

/** Admin + etapa carregada e ainda aberta. */
async function openEvent(eventId: string): Promise<{ admin: AdminContext; event: LiveEventData } | LiveActionResult> {
  if (!id.safeParse(eventId).success) return { ok: false, message: "Etapa inválida." };
  const admin = await assertAdmin();
  const event = await loadLiveEvent(admin.supabase, eventId);
  if (!event) return { ok: false, message: "Etapa não encontrada." };
  if (event.status === "finished") return { ok: false, message: "Essa etapa já foi encerrada." };
  return { admin, event };
}

function done(eventId: string, message?: string): LiveActionResult {
  revalidatePath(`/etapas/${eventId}`);
  return { ok: true, message };
}

/** Mensagens das funções do banco (raise exception) já vêm em pt-BR. */
function dbError(error: { message: string } | null, fallback: string): LiveActionResult | null {
  if (!error) return null;
  return { ok: false, message: /[à-úÀ-Ú]|Rebuys|Posição|Jogador|Etapa|Nada|Quem/.test(error.message) ? error.message : fallback };
}

/* ------------------------------- Timer ------------------------------- */

type TimerOp = "start" | "pause" | "resume" | "skip" | "back";

export async function timerAction(eventId: string, op: TimerOp): Promise<LiveActionResult> {
  if (!["start", "pause", "resume", "skip", "back"].includes(op)) return { ok: false, message: "Operação inválida." };
  const ctx = await openEvent(eventId);
  if (!("admin" in ctx)) return ctx;
  const { admin, event } = ctx;

  const now = Date.now();
  const ops: Record<TimerOp, (s: TimerState) => TimerState> = {
    start: (s) => startState(s, now),
    pause: (s) => pauseState(s, now),
    resume: (s) => resumeState(s, now),
    skip: (s) => skipState(event.levels, s, now),
    back: (s) => previousState(event.levels, s, now),
  };
  const next = ops[op](event.timer);
  if (next === event.timer) return { ok: true };

  const iso = (v: number | null) => (v === null ? null : new Date(v).toISOString());
  const { error } = await admin.supabase
    .from("events")
    .update({
      started_at: iso(next.startedAt),
      paused_at: iso(next.pausedAt),
      total_paused_ms: Math.round(next.totalPausedMs),
      ...(op === "start" && { status: "running" as const }),
    })
    .eq("id", eventId);
  if (error) return { ok: false, message: "Não foi possível atualizar o timer." };
  return done(eventId);
}

/* --------------------------- Rebuy / eliminação --------------------------- */

export async function rebuy(eventId: string, entryId: string): Promise<LiveActionResult> {
  const ctx = await openEvent(eventId);
  if (!("admin" in ctx)) return ctx;
  const { admin, event } = ctx;

  const live = deriveLive(event, Date.now());
  const entry = live.remaining.find((e) => e.id === entryId);
  if (!entry) return { ok: false, message: "Esse jogador não está na mesa." };
  if (!live.rebuyAllowed) return { ok: false, message: live.rebuyBlockedReason ?? "Rebuy não permitido." };

  const { error } = await admin.supabase.rpc("add_rebuy", {
    p_entry_id: entryId,
    p_max_total_rebuys: live.availableRebuys,
  });
  return dbError(error, "Não foi possível registrar o rebuy.") ?? done(eventId, `Rebuy de ${displayName(entry.player)} 🪙`);
}

export async function eliminate(eventId: string, entryId: string, eliminatedByPlayerId: string | null): Promise<LiveActionResult> {
  if (eliminatedByPlayerId !== null && !id.safeParse(eliminatedByPlayerId).success) {
    return { ok: false, message: "Jogador inválido." };
  }
  const ctx = await openEvent(eventId);
  if (!("admin" in ctx)) return ctx;
  const { admin, event } = ctx;

  const live = deriveLive(event, Date.now());
  const entry = live.remaining.find((e) => e.id === entryId);
  if (!entry) return { ok: false, message: "Esse jogador não está na mesa." };
  if (live.nextEliminationPosition === null) return { ok: false, message: "Só sobrou um jogador: finalize a etapa." };
  if (eliminatedByPlayerId && !live.remaining.some((e) => e.playerId === eliminatedByPlayerId && e.id !== entryId)) {
    return { ok: false, message: "Quem eliminou precisa estar na mesa." };
  }

  const position = live.nextEliminationPosition;
  const { error } = await admin.supabase.rpc("eliminate_entry", {
    p_entry_id: entryId,
    p_position: position,
    // O parâmetro aceita null ("quem eliminou" é opcional), mas o gerador de tipos do Supabase
    // não marca argumentos de função como nullable.
    p_eliminated_by: eliminatedByPlayerId as string,
  });
  return (
    dbError(error, "Não foi possível registrar a eliminação.") ??
    done(eventId, `${displayName(entry.player)} caiu na ${position}ª posição 🌊`)
  );
}

export async function undoLast(eventId: string): Promise<LiveActionResult> {
  const ctx = await openEvent(eventId);
  if (!("admin" in ctx)) return ctx;
  const { admin, event } = ctx;
  const target = event.entries.find((e) => e.id === event.lastAction?.entryId);

  const { data: kind, error } = await admin.supabase.rpc("undo_last_action", { p_event_id: eventId });
  const failed = dbError(error, "Não foi possível desfazer.");
  if (failed) return failed;
  const who = target ? ` de ${displayName(target.player)}` : "";
  return done(eventId, kind === "rebuy" ? `Rebuy${who} desfeito.` : `Eliminação${who} desfeita.`);
}

/* ------------------------------ Finalização ------------------------------ */

async function save(admin: AdminContext, eventId: string, endedBy: "knockout" | "agreement", results: FinalResult[]) {
  const { error } = await admin.supabase.rpc("finalize_event", {
    p_event_id: eventId,
    p_ended_by: endedBy,
    p_results: results.map((r) => ({
      entry_id: r.entryId,
      position: r.position,
      prize_cents: r.prizeCents,
      points: r.points,
      final_chips: r.finalChips,
    })),
  });
  return dbError(error, "Não foi possível finalizar a etapa.");
}

export async function finishKnockout(eventId: string): Promise<LiveActionResult> {
  const ctx = await openEvent(eventId);
  if (!("admin" in ctx)) return ctx;
  const { admin, event } = ctx;

  const live = deriveLive(event, Date.now());
  const outcome = finalizeKnockout({
    entries: event.entries,
    prizesCents: live.payouts.prizesCents,
    rebuyPenalty: event.rebuyPenalty,
  });
  if (!outcome.ok) return outcome;

  const failed = await save(admin, eventId, "knockout", outcome.results);
  if (failed) return failed;
  revalidatePath("/etapas");
  return done(eventId, `${displayName(live.champion!.player)} surfou a mesa inteira! 🏆`);
}

const countsSchema = z.record(z.guid(), z.number().int("Use números inteiros.").min(0, "Fichas não podem ser negativas."));

export async function finishAgreement(eventId: string, chipCounts: Record<string, number>): Promise<LiveActionResult> {
  const parsedCounts = countsSchema.safeParse(chipCounts);
  if (!parsedCounts.success) return { ok: false, message: "Contagem de fichas inválida." };
  const ctx = await openEvent(eventId);
  if (!("admin" in ctx)) return ctx;
  const { admin, event } = ctx;
  if (event.endMode !== "agreement") return { ok: false, message: "Essa etapa é no modo torneio." };

  const live = deriveLive(event, Date.now());
  const outcome = finalizeAgreement({
    entries: event.entries,
    prizesCents: live.payouts.prizesCents,
    chipCounts: parsedCounts.data,
    expectedTotalChips: live.expectedTotalChips,
    rebuyPenalty: event.rebuyPenalty,
  });
  if (!outcome.ok) return outcome;

  const failed = await save(admin, eventId, "agreement", outcome.results);
  if (failed) return failed;
  revalidatePath("/etapas");
  return done(eventId, "Encerrada por acordo.");
}
