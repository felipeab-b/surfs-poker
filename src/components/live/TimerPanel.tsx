"use client";

import { Pause, Play, SkipBack, SkipForward, Tv } from "lucide-react";
import Link from "next/link";

import { FeltBackground } from "@/components/brand/FeltBackground";
import { Button } from "@/components/ui/button";
import type { LiveEntryData } from "@/lib/events/live-data";
import { formatClock } from "@/lib/format";
import type { LiveState } from "@/lib/poker/live";
import { cn } from "@/lib/utils";

import { Banners } from "./Banners";
import { ColorUpCalculator } from "./ColorUpCalculator";
import { WaveProgress } from "./WaveProgress";

type Op = "start" | "pause" | "resume" | "skip" | "back";

export function TimerPanel({
  live,
  eventId,
  isAdmin,
  pending,
  onTimer,
}: {
  live: LiveState<LiveEntryData>;
  eventId: string;
  isAdmin: boolean;
  pending: boolean;
  onTimer: (op: Op) => void;
}) {
  const { timer } = live;
  const lastMinute = timer.isLastMinute && timer.status === "running";

  return (
    <FeltBackground className="flex flex-col items-center gap-3 rounded-2xl border border-border px-4 pt-4 pb-5 text-center">
      <div className="flex w-full items-center justify-between">
        <span className="font-display text-2xl tracking-widest text-foam/80">
          {live.levelNumber === null ? "INTERVALO" : `NÍVEL ${live.levelNumber}`}
        </span>
        <Link
          href={`/etapas/${eventId}/timer`}
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-foam/80 hover:text-foam"
        >
          <Tv className="size-4" /> Timer na TV
        </Link>
      </div>
      <span className="font-numeric text-6xl leading-none text-foam sm:text-7xl">
        {timer.level.isBreak ? "☕" : `${timer.level.smallBlind}/${timer.level.bigBlind}`}
      </span>
      <span
        className={cn("font-numeric text-5xl leading-none", lastMinute ? "text-red motion-safe:animate-pulse" : "text-foam")}
        aria-live="off"
      >
        {formatClock(timer.remainingMs)}
      </span>
      <WaveProgress progress={timer.progress} tone={lastMinute ? "red" : "sea"} className="max-w-md" />
      <p className="text-sm text-foam/70">
        {timer.status === "not_started" && "Aguardando início · "}
        {timer.status === "paused" && <span className="text-gold">Pausado · </span>}
        Próximo: <span className="font-numeric text-foam">{live.nextPlayLevel.smallBlind}/{live.nextPlayLevel.bigBlind}</span>
      </p>
      <Banners banners={live.banners} />
      {live.banners.colorUpRules.length > 0 && <ColorUpCalculator rules={live.banners.colorUpRules} />}
      {isAdmin && (
        <div className="mt-1 flex items-center gap-2">
          <Button type="button" variant="secondary" size="icon" aria-label="Voltar nível" disabled={pending || timer.status === "not_started"} onClick={() => onTimer("back")}>
            <SkipBack />
          </Button>
          {timer.status === "not_started" ? (
            <Button type="button" disabled={pending} onClick={() => onTimer("start")}>
              <Play /> Iniciar timer
            </Button>
          ) : timer.status === "running" ? (
            <Button type="button" variant="secondary" disabled={pending} onClick={() => onTimer("pause")}>
              <Pause /> Pausar
            </Button>
          ) : (
            <Button type="button" variant="secondary" disabled={pending} onClick={() => onTimer("resume")} className="border-sea/60">
              <Play /> Retomar
            </Button>
          )}
          <Button type="button" variant="secondary" size="icon" aria-label="Pular nível" disabled={pending || timer.status === "not_started"} onClick={() => onTimer("skip")}>
            <SkipForward />
          </Button>
        </div>
      )}
    </FeltBackground>
  );
}
