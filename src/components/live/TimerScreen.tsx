"use client";

import { CircleHelp, Maximize, Minimize, Volume2, VolumeX } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Logo } from "@/components/brand/Logo";
import { Wave } from "@/components/brand/Wave";
import { useLiveEvent } from "@/hooks/useLiveEvent";
import { useNow } from "@/hooks/useNow";
import { useWakeLock } from "@/hooks/useWakeLock";
import { displayName, type LiveEventData } from "@/lib/events/live-data";
import { formatClock } from "@/lib/format";
import { deriveLive } from "@/lib/poker/live";
import { MINUTE_MS } from "@/lib/poker/timer";
import { playLevelChange, playOneMinute, unlockAudio } from "@/lib/sound";
import { cn } from "@/lib/utils";

import { Banners } from "./Banners";
import { championPhrase } from "./EventSummary";
import { PotCard } from "./PotCard";
import { WaveProgress } from "./WaveProgress";

/** Tela do timer para a TV: tudo grande, legível de longe. */
export function TimerScreen({ initial }: { initial: LiveEventData }) {
  const { data } = useLiveEvent(initial);
  const now = useNow(data.clockOffsetMs, 250);
  const reduce = useReducedMotion();
  const [soundOn, setSoundOn] = useState(false);
  const [overlay, setOverlay] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const wake = useWakeLock(data.status !== "finished");

  const live = deriveLive(data, now);
  const { timer } = live;
  const running = timer.status === "running";
  const lastMinute = running && timer.remainingMs <= MINUTE_MS;
  const levelKey = `${timer.levelIndex}:${timer.repeat}`;

  // Sons: troca de nível e "falta 1 minuto" (só com o timer rodando e o som liberado).
  const prevLevel = useRef(levelKey);
  const prevLastMinute = useRef(lastMinute);
  useEffect(() => {
    if (prevLevel.current !== levelKey) {
      prevLevel.current = levelKey;
      if (soundOn && running) playLevelChange();
    }
    if (!prevLastMinute.current && lastMinute && soundOn) playOneMinute();
    prevLastMinute.current = lastMinute;
  }, [levelKey, lastMinute, running, soundOn]);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  function toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  }

  function activate() {
    setSoundOn(unlockAudio());
    setOverlay(false);
    if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => {});
  }

  const champions = data.entries.filter((e) => e.position === 1);

  return (
    <main className="felt fixed inset-0 flex flex-col overflow-hidden text-foam select-none">
      <header className="flex items-center justify-between gap-3 px-[3vw] pt-[2.5vh]">
        <Logo iconSize={44} wordmarkClassName="max-sm:hidden" />
        <span className="font-display text-[min(clamp(2rem,4.5vw,4.5rem),9vh)] leading-none tracking-widest">
          {timer.level.isBreak ? "INTERVALO" : `NÍVEL ${live.levelNumber}`}
        </span>
        <span className="text-right leading-tight">
          <span className="block text-[clamp(0.8rem,1.3vw,1.3rem)] text-foam/70">Jogadores</span>
          <span className="font-numeric text-[min(clamp(1.8rem,3.5vw,3.5rem),8vh)]">
            {live.remaining.length}
            <span className="text-foam/50">/{live.players}</span>
          </span>
        </span>
      </header>

      <Banners banners={live.banners} size="tv" className="mt-[1.5vh] min-h-[min(clamp(3rem,6vw,5rem),11vh)] px-4 [@media(max-height:500px)]:mt-0 [@media(max-height:500px)]:min-h-0" />

      {data.status === "finished" ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          <span className="font-display text-[clamp(3rem,9vw,9rem)] leading-none text-gold">
            {champions.map((c) => displayName(c.player)).join(" & ")}
          </span>
          <span className="text-[clamp(1.5rem,3.5vw,3.5rem)]">{championPhrase(champions.map((c) => displayName(c.player)))}</span>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[1.5vh] px-4 [@media(max-height:500px)]:gap-0">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={levelKey}
              initial={reduce ? { opacity: 0 } : { x: "60vw", opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { x: "-60vw", opacity: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className={cn("leading-none", timer.level.isBreak ? "font-display text-blinds tracking-wide text-sea [@media(max-height:500px)]:text-[20vh]" : "font-numeric text-blinds [@media(max-height:500px)]:text-[20vh]")}
            >
              {timer.level.isBreak ? "INTERVALO" : `${timer.level.smallBlind}/${timer.level.bigBlind}`}
            </motion.span>
          </AnimatePresence>
          <span
            className={cn(
              "font-numeric text-[min(clamp(4rem,13vw,12rem),18vh)] leading-none [@media(max-height:500px)]:text-[14vh]",
              lastMinute ? "text-red motion-safe:animate-pulse" : "text-foam",
            )}
          >
            {formatClock(timer.remainingMs)}
          </span>
          <WaveProgress progress={timer.progress} tone={lastMinute ? "red" : "sea"} className="h-[min(clamp(1.25rem,2.5vw,2.5rem),5vh)] w-[min(80vw,70rem)]" />
          <span className="text-[min(clamp(1.3rem,2.8vw,3rem),6vh)] text-muted-foreground">
            Próximo: <span className="font-numeric">{live.nextPlayLevel.smallBlind}/{live.nextPlayLevel.bigBlind}</span>
            {timer.status === "paused" && <span className="ml-4 font-display tracking-wide text-gold">PAUSADO</span>}
            {timer.status === "not_started" && <span className="ml-4 font-display tracking-wide text-gold">AGUARDANDO INÍCIO</span>}
          </span>
        </div>
      )}

      <footer className="relative z-10 flex items-end justify-between gap-4 px-[3vw] pb-[2vh]">
        <PotCard payouts={live.payouts} totalRebuys={live.totalRebuys} size="tv" className="px-[2vw] py-[1.5vh]" />
        <div className="flex gap-2 opacity-60 hover:opacity-100">
          <Link
            href="/regras"
            target="_blank"
            aria-label="Regras (abre em outra aba)"
            className="grid size-11 place-items-center rounded-xl bg-night/40"
          >
            <CircleHelp />
          </Link>
          <button
            type="button"
            onClick={() => (soundOn ? setSoundOn(false) : setSoundOn(unlockAudio()))}
            aria-label={soundOn ? "Desligar som" : "Ligar som"}
            className="grid size-11 place-items-center rounded-xl bg-night/40"
          >
            {soundOn ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? "Sair da tela cheia" : "Tela cheia"}
            className="grid size-11 place-items-center rounded-xl bg-night/40"
          >
            {fullscreen ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </footer>
      <Wave className="pointer-events-none absolute inset-x-0 bottom-0 h-[9vh]" />

      {overlay && (
        <button
          type="button"
          onClick={activate}
          className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-night/75 text-center backdrop-blur-sm"
        >
          <span className="font-display text-[clamp(2rem,5vw,4rem)] tracking-wide text-gold">Toque para começar</span>
          <span className="text-[clamp(1rem,2vw,1.5rem)] text-foam/80">Ativa o som de troca de nível e a tela cheia</span>
          {wake.supported && <span className="text-sm text-foam/60">A tela não vai apagar enquanto o timer estiver aberto.</span>}
        </button>
      )}
    </main>
  );
}
