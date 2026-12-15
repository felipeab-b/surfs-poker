"use client";

import { motion, useReducedMotion } from "motion/react";

import { Chip } from "@/components/brand/Chip";
import { PlayerAvatar } from "@/components/players/PlayerAvatar";
import { displayName, type LiveEntryData } from "@/lib/events/live-data";
import { cn } from "@/lib/utils";

/**
 * Assento do jogador. Ao ser eliminado, a carta vira (flip) e mostra
 * o avatar em cinza com a posição em vermelho.
 */
export function Seat({
  entry,
  eliminatedByName,
  onSelect,
}: {
  entry: LiveEntryData;
  eliminatedByName: string | null;
  onSelect?: () => void;
}) {
  const reduce = useReducedMotion();
  const out = entry.position !== null;
  const name = displayName(entry.player);

  const front = (
    <>
      <PlayerAvatar name={entry.player.name} url={entry.player.avatarUrl} size={52} />
      <span className="w-full truncate text-center text-sm font-medium">{name}</span>
      <span className="flex h-5 items-center justify-center" aria-label={`${entry.rebuys} rebuys`}>
        {entry.rebuys > 0 ? (
          <span className="flex items-center gap-1">
            <span className="flex -space-x-2">
              {Array.from({ length: Math.min(entry.rebuys, 4) }, (_, i) => (
                <Chip key={i} value={25} size="xs" />
              ))}
            </span>
            {entry.rebuys > 1 && <span className="font-numeric text-xs text-muted-foreground">×{entry.rebuys}</span>}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">sem rebuy</span>
        )}
      </span>
    </>
  );

  return (
    <div className="[perspective:900px]">
      <motion.div
        className="relative [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: out ? 180 : 0 }}
        transition={{ duration: reduce ? 0 : 0.6, ease: "easeInOut" }}
      >
        {onSelect && !out ? (
          <button
            type="button"
            onClick={onSelect}
            aria-label={`${name}: rebuy ou eliminar`}
            className="flex w-full flex-col items-center gap-2 rounded-2xl border border-border bg-surface p-3 transition-colors [backface-visibility:hidden] hover:border-sea/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none active:scale-[0.98]"
          >
            {front}
          </button>
        ) : (
          <div
            aria-hidden={out}
            className="flex w-full flex-col items-center gap-2 rounded-2xl border border-border bg-surface p-3 [backface-visibility:hidden]"
          >
            {front}
          </div>
        )}
        <div
          aria-hidden={!out}
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-2xl border border-red/30 bg-night p-3",
            "[backface-visibility:hidden] [transform:rotateY(180deg)]",
          )}
        >
          <PlayerAvatar name={entry.player.name} url={entry.player.avatarUrl} size={40} className="grayscale" />
          <span className="w-full truncate text-center text-sm text-muted-foreground">{name}</span>
          <span className="font-numeric text-2xl leading-none text-red">{entry.position}º</span>
          {eliminatedByName && <span className="w-full truncate text-center text-xs text-muted-foreground">por {eliminatedByName}</span>}
        </div>
      </motion.div>
    </div>
  );
}
