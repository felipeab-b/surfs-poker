"use client";

import { useState } from "react";

import { ChipBreakdown } from "@/components/events/ChipBreakdown";
import { initialBigBlind } from "@/lib/poker/blinds";
import { computeChipSetup, DEFAULT_RESERVED_REBUYS } from "@/lib/poker/chips";

import { Stepper } from "./Stepper";

/** Mini calculadora: jogadores + kits → fichas por pessoa, stack e blind inicial. */
export function ChipCalculator({ defaultPlayers, defaultKits }: { defaultPlayers: number; defaultKits: number }) {
  const [players, setPlayers] = useState(defaultPlayers);
  const [kits, setKits] = useState(defaultKits);

  let setup: ReturnType<typeof computeChipSetup> | null = null;
  try {
    setup = computeChipSetup({ kits, players, reservedRebuys: DEFAULT_RESERVED_REBUYS });
  } catch {
    setup = null;
  }

  return (
    <div className="grid gap-5 rounded-2xl border border-border bg-surface p-5 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Stepper label="Jogadores" value={players} min={2} max={16} onChange={setPlayers} />
        <Stepper label="Kits" value={kits} min={1} max={4} onChange={setKits} />
        <p className="text-xs text-muted-foreground">
          Reservando <span className="font-numeric">{DEFAULT_RESERVED_REBUYS}</span> rebuys (dá para mudar na criação da etapa).
        </p>
      </div>
      {setup ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">Cada jogador recebe:</p>
          <ChipBreakdown chipsPerColor={setup.chipsPerColor} stack={setup.stack} availableRebuys={setup.availableRebuys} />
          <p className="text-sm text-muted-foreground">
            Blind inicial:{" "}
            <span className="font-numeric text-foam">
              {initialBigBlind(setup.stack) / 2}/{initialBigBlind(setup.stack)}
            </span>
          </p>
        </div>
      ) : (
        <p className="self-center text-sm text-red">Fichas insuficientes: adicione mais um kit.</p>
      )}
    </div>
  );
}
