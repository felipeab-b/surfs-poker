"use client";

import { BookOpen, Undo2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import {
  eliminate,
  finishAgreement,
  finishKnockout,
  rebuy,
  timerAction,
  undoLast,
  type LiveActionResult,
} from "@/app/(site)/etapas/[id]/actions";
import { BlindStructure } from "@/components/events/BlindStructure";
import { ChipBreakdown } from "@/components/events/ChipBreakdown";
import { Button } from "@/components/ui/button";
import { useLiveEvent } from "@/hooks/useLiveEvent";
import { useNow } from "@/hooks/useNow";
import { displayName, type LiveEventData, type LiveEntryData } from "@/lib/events/live-data";
import { END_MODE_LABEL, EVENT_STATUS_LABEL, formatEventDate } from "@/lib/labels";
import { deriveLive } from "@/lib/poker/live";

import { AgreementDialog } from "./AgreementDialog";
import { EventSummary } from "./EventSummary";
import { PotCard } from "./PotCard";
import { Seat } from "./Seat";
import { SeatActionDialog } from "./SeatActionDialog";
import { TimerPanel } from "./TimerPanel";

export function LiveEvent({ initial, isAdmin }: { initial: LiveEventData; isAdmin: boolean }) {
  const { data, refresh } = useLiveEvent(initial);
  const now = useNow(data.clockOffsetMs);
  const [pending, startTransition] = useTransition();
  const [toast, setToast] = useState<LiveActionResult | null>(null);
  const [selected, setSelected] = useState<LiveEntryData | null>(null);
  const [agreementOpen, setAgreementOpen] = useState(false);
  const [pausedByProposal, setPausedByProposal] = useState(false);

  if (data.status === "finished") return <EventSummary data={data} />;

  const live = deriveLive(data, now);
  const byPlayer = new Map(data.entries.map((e) => [e.playerId, e.player]));
  const lastTarget = data.entries.find((e) => e.id === data.lastAction?.entryId);

  function run(action: () => Promise<LiveActionResult>, after?: (r: LiveActionResult) => void) {
    startTransition(async () => {
      const result = await action();
      if (result.message || !result.ok) setToast(result);
      after?.(result);
      await refresh();
    });
  }

  function proposeEnd() {
    setAgreementOpen(true);
    if (live.timer.status === "running") {
      setPausedByProposal(true);
      run(() => timerAction(data.id, "pause"));
    }
  }

  function cancelProposal() {
    setAgreementOpen(false);
    if (pausedByProposal) {
      setPausedByProposal(false);
      run(() => timerAction(data.id, "resume"));
    }
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm text-sea">
            {EVENT_STATUS_LABEL[data.status]} · {END_MODE_LABEL[data.endMode]}
            {data.seasonName ? ` · ${data.seasonName}` : ""}
          </p>
          <Link
            href="/regras"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg text-sm text-muted-foreground hover:text-foam focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <BookOpen className="size-4" /> Regras
          </Link>
        </div>
        <h1 className="font-display text-4xl tracking-wide">{formatEventDate(data.date)}</h1>
        {data.location && <p className="text-muted-foreground">{data.location}</p>}
      </div>

      <div aria-live="polite" className="empty:hidden">
        {toast && (
          <button
            type="button"
            onClick={() => setToast(null)}
            className={
              toast.ok
                ? "w-full rounded-xl border border-sea/40 bg-sea/10 p-3 text-left"
                : "w-full rounded-xl border border-red/40 bg-red/10 p-3 text-left"
            }
          >
            {toast.message}
          </button>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start">
        <div className="flex flex-col gap-6">
          <TimerPanel live={live} eventId={data.id} isAdmin={isAdmin} pending={pending} onTimer={(op) => run(() => timerAction(data.id, op))} />

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="shrink-0 font-display text-2xl tracking-wide whitespace-nowrap">
                Mesa <span className="font-numeric text-lg text-muted-foreground">{live.remaining.length}/{live.players}</span>
              </h2>
              {isAdmin && data.lastAction && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() => run(() => undoLast(data.id))}
                  className="min-w-0 shrink"
                >
                  <Undo2 />
                  <span className="truncate">
                    Desfazer {data.lastAction.kind === "rebuy" ? "rebuy" : "eliminação"}
                    {lastTarget ? ` de ${displayName(lastTarget.player)}` : ""}
                  </span>
                </Button>
              )}
            </div>
            {isAdmin && live.remaining.length > 1 && (
              <p className="text-sm text-muted-foreground">Toque num jogador para rebuy ou eliminação.</p>
            )}
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {data.entries.map((e) => (
                <li key={e.id}>
                  <Seat
                    entry={e}
                    eliminatedByName={e.eliminatedBy ? displayName(byPlayer.get(e.eliminatedBy)!) : null}
                    onSelect={isAdmin && live.remaining.length > 1 ? () => setSelected(e) : undefined}
                  />
                </li>
              ))}
            </ul>
          </section>

          {isAdmin && (
            <div className="flex flex-col gap-3">
              {live.champion ? (
                <Button type="button" size="lg" disabled={pending} onClick={() => run(() => finishKnockout(data.id))}>
                  Finalizar: {displayName(live.champion.player)} campeão 🏆
                </Button>
              ) : (
                data.endMode === "agreement" && (
                  <Button type="button" variant="secondary" size="lg" disabled={pending} onClick={proposeEnd}>
                    Propor encerramento
                  </Button>
                )
              )}
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
          <PotCard payouts={live.payouts} totalRebuys={live.totalRebuys} rebuysLeft={live.rebuysLeft} />
          <details className="rounded-2xl border border-border bg-surface">
            <summary className="cursor-pointer px-4 py-3 font-display text-xl tracking-wide">Fichas e estrutura</summary>
            <div className="flex flex-col gap-4 px-4 pb-4">
              <ChipBreakdown chipsPerColor={data.chipsPerColor} stack={live.stack} availableRebuys={live.rebuysLeft} />
              <BlindStructure
                levels={data.levels.map((l, i) => ({
                  ...l,
                  number: l.isBreak ? null : data.levels.slice(0, i + 1).filter((x) => !x.isBreak).length,
                }))}
              />
            </div>
          </details>
        </aside>
      </div>

      {selected && (
        <SeatActionDialog
          key={selected.id}
          entry={selected}
          live={live}
          rebuyPriceCents={data.rebuyPriceCents}
          pending={pending}
          onClose={() => setSelected(null)}
          onRebuy={(e) => run(() => rebuy(data.id, e.id), (r) => r.ok && setSelected(null))}
          onEliminate={(e, by) => run(() => eliminate(data.id, e.id, by), (r) => r.ok && setSelected(null))}
        />
      )}
      {agreementOpen && (
        <AgreementDialog
          entries={data.entries}
          live={live}
          pending={pending}
          onCancel={cancelProposal}
          onFinish={(counts) =>
            run(
              () => finishAgreement(data.id, counts),
              (r) => {
                if (r.ok) {
                  setAgreementOpen(false);
                  setPausedByProposal(false);
                }
              },
            )
          }
        />
      )}
    </section>
  );
}
