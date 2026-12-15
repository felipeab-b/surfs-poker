"use client";

import { useState } from "react";

import { formatCents } from "@/lib/format";
import { computeEventPayouts, payoutPercentages } from "@/lib/poker/payouts";
import { cn } from "@/lib/utils";

import { Stepper } from "./Stepper";

const PLACE_COLOR = ["text-gold", "text-silver", "text-bronze", "text-foam"];

/** Simulador do pote: jogadores e rebuys → pote, caixinha e prêmios, via payouts.ts. */
export function PotSimulator({
  buyInCents,
  rebuyPriceCents,
  fundPct,
}: {
  buyInCents: number;
  rebuyPriceCents: number;
  fundPct: number;
}) {
  const [players, setPlayers] = useState(6);
  const [rebuys, setRebuys] = useState(2);
  const payouts = computeEventPayouts({ buyInCents, rebuyPriceCents, players, totalRebuys: rebuys, fundPct });
  const pcts = payoutPercentages(players);

  return (
    <div className="grid gap-5 rounded-2xl border border-border bg-surface p-5 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Stepper label="Jogadores" value={players} min={2} max={16} onChange={setPlayers} />
        <Stepper label="Rebuys" value={rebuys} min={0} max={20} onChange={setRebuys} />
      </div>
      <div className="flex flex-col gap-4">
        <dl className="grid grid-cols-2 gap-3">
          <div className="glow-gold rounded-xl border border-gold/50 bg-night/40 p-3">
            <dt className="text-xs text-muted-foreground">Pote</dt>
            <dd className="font-numeric text-2xl text-gold sm:text-3xl">{formatCents(payouts.potCents)}</dd>
          </div>
          <div className="rounded-xl bg-night/40 p-3">
            <dt className="text-xs text-muted-foreground">
              Caixinha (<span className="font-numeric">{fundPct}%</span>)
            </dt>
            <dd className="font-numeric text-2xl sm:text-3xl">{formatCents(payouts.fundCents)}</dd>
          </div>
        </dl>
        <ol aria-label="Prêmios" className="flex flex-col gap-2" aria-live="polite">
          {payouts.prizesCents.map((cents, i) => (
            <li key={i} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-2/60 px-3 py-2">
              <span className={cn("font-display text-xl tracking-wide", PLACE_COLOR[i])}>
                {i + 1}º <span className="font-numeric text-sm text-muted-foreground">({pcts[i]}%)</span>
              </span>
              <span className="font-numeric text-xl text-gold">{formatCents(cents)}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
