"use client";

import { useMemo, useState } from "react";

import { PlayerAvatar } from "@/components/players/PlayerAvatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { displayName, type LiveEntryData } from "@/lib/events/live-data";
import { formatCents, formatNumber } from "@/lib/format";
import { checkChipCount, everyoneAgreed } from "@/lib/poker/agreement";
import { finalizeAgreement } from "@/lib/poker/finalize";
import type { LiveState } from "@/lib/poker/live";
import { cn } from "@/lib/utils";

/**
 * Fim mútuo: (1) todos na mesa concordam → (2) contagem de fichas validada → (3) finalizar.
 * Abrir pausa o timer (quem abre chama onPropose); cancelar retoma.
 */
export function AgreementDialog({
  entries,
  live,
  pending,
  onCancel,
  onFinish,
}: {
  entries: LiveEntryData[];
  live: LiveState<LiveEntryData>;
  pending: boolean;
  onCancel: () => void;
  onFinish: (chipCounts: Record<string, number>) => void;
}) {
  const [step, setStep] = useState<"agree" | "count">("agree");
  const [agreed, setAgreed] = useState<string[]>([]);
  const [counts, setCounts] = useState<Record<string, string>>({});
  const remaining = live.remaining;
  const allAgreed = everyoneAgreed(
    remaining.map((e) => e.id),
    agreed,
  );

  const parsed = useMemo(() => {
    const values: Record<string, number> = {};
    for (const e of remaining) {
      const raw = (counts[e.id] ?? "").replace(/\D/g, "");
      if (raw === "") return null;
      values[e.id] = Number(raw);
    }
    return values;
  }, [counts, remaining]);

  const check = parsed ? checkChipCount(Object.values(parsed), live.expectedTotalChips) : null;
  const typedTotal = remaining.reduce((s, e) => s + Number((counts[e.id] ?? "").replace(/\D/g, "") || 0), 0);
  const preview =
    parsed && check?.ok
      ? finalizeAgreement({
          entries,
          prizesCents: live.payouts.prizesCents,
          chipCounts: parsed,
          expectedTotalChips: live.expectedTotalChips,
        })
      : null;
  const byId = new Map(entries.map((e) => [e.id, e]));

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="sm:max-w-lg">
        {step === "agree" ? (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-3xl tracking-wide">Propor encerramento</DialogTitle>
              <DialogDescription>
                O timer está pausado. Só encerra se <strong>todos</strong> que estão na mesa concordarem.
              </DialogDescription>
            </DialogHeader>
            <ul className="flex flex-col gap-2">
              {remaining.map((e) => {
                const on = agreed.includes(e.id);
                return (
                  <li key={e.id}>
                    <label
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-xl border p-2 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50",
                        on ? "border-sea bg-sea/10" : "border-border bg-surface-2",
                      )}
                    >
                      <PlayerAvatar name={e.player.name} url={e.player.avatarUrl} size={36} />
                      <span className="flex-1 font-medium">{displayName(e.player)}</span>
                      <span className="text-sm text-muted-foreground">concordo</span>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setAgreed((a) => (on ? a.filter((x) => x !== e.id) : [...a, e.id]))}
                        className="size-5 accent-sea"
                      />
                    </label>
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" variant="ghost" className="sm:flex-1" onClick={onCancel}>
                Alguém não concordou
              </Button>
              <Button type="button" variant="secondary" className="border-sea/60 sm:flex-1" disabled={!allAgreed} onClick={() => setStep("count")}>
                Todos concordam
              </Button>
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-3xl tracking-wide">Acordo fechado</DialogTitle>
              <DialogDescription>Acordo fechado. Bora contar as fichas.</DialogDescription>
            </DialogHeader>
            <ul className="flex flex-col gap-2">
              {remaining.map((e) => (
                <li key={e.id} className="flex items-center gap-3">
                  <PlayerAvatar name={e.player.name} url={e.player.avatarUrl} size={36} />
                  <label htmlFor={`chips-${e.id}`} className="flex-1 truncate font-medium">
                    {displayName(e.player)}
                  </label>
                  <Input
                    id={`chips-${e.id}`}
                    inputMode="numeric"
                    placeholder="fichas"
                    value={counts[e.id] ?? ""}
                    onChange={(ev) => {
                      const v = ev.currentTarget.value;
                      setCounts((c) => ({ ...c, [e.id]: v }));
                    }}
                    className="w-32 text-right font-numeric text-lg"
                  />
                </li>
              ))}
            </ul>
            <div
              aria-live="polite"
              className={cn(
                "rounded-xl border p-3 text-sm",
                check?.ok ? "border-sea/50 bg-sea/10" : check ? "border-red/50 bg-red/10" : "border-border bg-surface-2",
              )}
            >
              <p>
                Contado <span className="font-numeric">{formatNumber(typedTotal)}</span> de{" "}
                <span className="font-numeric">{formatNumber(live.expectedTotalChips)}</span> em jogo
              </p>
              {check && !check.ok && <p className="font-medium text-red">{check.message}</p>}
              {check?.ok && <p className="font-medium text-sea">Contagem bate. ✔</p>}
            </div>
            {preview?.ok && (
              <ol className="flex flex-col divide-y divide-border rounded-xl border border-border">
                {[...preview.results]
                  .filter((r) => r.finalChips !== null)
                  .sort((a, b) => a.position - b.position)
                  .map((r) => (
                    <li key={r.entryId} className="flex items-center gap-3 px-3 py-2 text-sm">
                      <span className="w-8 font-numeric text-lg">{r.position}º</span>
                      <span className="flex-1 truncate">{displayName(byId.get(r.entryId)!.player)}</span>
                      <span className="font-numeric text-gold">{r.prizeCents ? formatCents(r.prizeCents) : "—"}</span>
                      <span className="w-16 text-right font-numeric text-muted-foreground">{formatNumber(r.points)} pts</span>
                    </li>
                  ))}
              </ol>
            )}
            {preview && !preview.ok && <p className="text-sm text-red">{preview.message}</p>}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" variant="ghost" className="sm:flex-1" onClick={() => setStep("agree")}>
                Voltar
              </Button>
              <Button type="button" className="sm:flex-1" disabled={pending || !preview?.ok} onClick={() => parsed && onFinish(parsed)}>
                {pending ? "Finalizando…" : "Finalizar etapa"}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
