"use client";

import { useState } from "react";

import { PlayerAvatar } from "@/components/players/PlayerAvatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { displayName, type LiveEntryData } from "@/lib/events/live-data";
import { formatCents } from "@/lib/format";
import type { LiveState } from "@/lib/poker/live";
import { cn } from "@/lib/utils";

/** Ação ao tocar num assento: Rebuy ou Eliminar (com "eliminado por"). */
export function SeatActionDialog({
  entry,
  live,
  rebuyPriceCents,
  pending,
  onClose,
  onRebuy,
  onEliminate,
}: {
  entry: LiveEntryData | null;
  live: LiveState<LiveEntryData>;
  rebuyPriceCents: number;
  pending: boolean;
  onClose: () => void;
  onRebuy: (entry: LiveEntryData) => void;
  onEliminate: (entry: LiveEntryData, eliminatedByPlayerId: string | null) => void;
}) {
  const [step, setStep] = useState<"menu" | "eliminate">("menu");
  const [by, setBy] = useState<string | null>(null);

  const close = () => {
    setStep("menu");
    setBy(null);
    onClose();
  };
  if (!entry) return null;
  const name = displayName(entry.player);
  const others = live.remaining.filter((e) => e.id !== entry.id);
  const position = live.nextEliminationPosition;

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="items-center text-center sm:items-center sm:text-center">
          <PlayerAvatar name={entry.player.name} url={entry.player.avatarUrl} size={64} />
          <DialogTitle className="font-display text-3xl tracking-wide">{name}</DialogTitle>
          <DialogDescription>
            {entry.rebuys > 0 ? `${entry.rebuys} rebuy${entry.rebuys > 1 ? "s" : ""} até agora` : "Sem rebuy até agora"}
          </DialogDescription>
        </DialogHeader>

        {step === "menu" ? (
          <div className="flex flex-col gap-3">
            <Button type="button" variant="secondary" size="lg" disabled={pending || !live.rebuyAllowed} onClick={() => onRebuy(entry)}>
              Rebuy · <span className="font-numeric">{formatCents(rebuyPriceCents)}</span>
            </Button>
            {!live.rebuyAllowed && <p className="-mt-1 text-center text-sm text-muted-foreground">{live.rebuyBlockedReason}</p>}
            <Button
              type="button"
              variant="destructive"
              size="lg"
              disabled={pending || position === null}
              onClick={() => setStep("eliminate")}
            >
              Eliminar
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-center">
              {name} cai na <span className="font-numeric text-red">{position}ª</span> posição. Quem eliminou?
            </p>
            <ul className="grid grid-cols-2 gap-2">
              {others.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    aria-pressed={by === o.playerId}
                    onClick={() => setBy(by === o.playerId ? null : o.playerId)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-xl border p-2 text-left text-sm",
                      by === o.playerId ? "border-red bg-red/15" : "border-border bg-surface-2",
                    )}
                  >
                    <PlayerAvatar name={o.player.name} url={o.player.avatarUrl} size={32} />
                    <span className="truncate">{displayName(o.player)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              Opcional. Dois na mesma mão? Elimine primeiro quem tinha <strong>menos fichas</strong> no início da mão.
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" className="flex-1" onClick={() => setStep("menu")}>
                Voltar
              </Button>
              <Button type="button" variant="destructive" className="flex-1" disabled={pending} onClick={() => onEliminate(entry, by)}>
                Confirmar eliminação
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
