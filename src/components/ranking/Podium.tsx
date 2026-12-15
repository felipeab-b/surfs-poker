import Link from "next/link";

import { PlayerAvatar } from "@/components/players/PlayerAvatar";
import { formatCents, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export type PodiumPlace = {
  playerId: string;
  rank: number;
  name: string;
  fullName: string;
  avatarUrl: string | null;
  points: number;
  wins: number;
  /** Caixinha da temporada (prévia ou paga). */
  fundCents?: number;
};

const TIER = {
  1: { text: "text-gold", border: "border-gold", bg: "from-gold/25", label: "Ouro" },
  2: { text: "text-silver", border: "border-silver/80", bg: "from-silver/15", label: "Prata" },
  3: { text: "text-bronze", border: "border-bronze/80", bg: "from-bronze/20", label: "Bronze" },
} as const;

/** Ordem de entrada das cartas: 3º, 2º e por último o campeão. */
const DELAY: Record<number, string> = { 3: "100ms", 2: "350ms", 1: "600ms" };

/**
 * Pódio do top 3: cartas de baralho que viram (ouro, prata, bronze), com avatar,
 * nome em Bebas e pontos em Oswald. O 1º fica no meio, maior e com brilho dourado.
 * Animação só em CSS: sem JS a carta já termina de frente; reduced-motion desliga.
 */
export function Podium({ places }: { places: PodiumPlace[] }) {
  const top = places.slice(0, 3);
  // Layout clássico: 2º · 1º · 3º.
  const ordered = [top[1], top[0], top[2]];

  return (
    <ol className="grid grid-cols-3 items-end gap-2 sm:gap-4" aria-label="Pódio">
      {ordered.map((place, slot) =>
        place ? (
          <li key={place.playerId}>
            <Card place={place} big={slot === 1} />
          </li>
        ) : (
          <li key={`empty-${slot}`} aria-hidden>
            <div className="h-32 rounded-2xl border border-dashed border-border/60 sm:h-auto sm:aspect-[5/7]" />
          </li>
        ),
      )}
    </ol>
  );
}

function Card({ place, big }: { place: PodiumPlace; big: boolean }) {
  const tier = TIER[Math.min(place.rank, 3) as 1 | 2 | 3];

  return (
    <Link
      href={`/jogadores/${place.playerId}`}
      className={cn("block rounded-2xl [perspective:1000px] focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none", !big && "sm:mx-2")}
    >
      <div
        className="relative grid animate-card-flip [transform-style:preserve-3d] sm:aspect-[5/7]"
        style={{ animationDelay: DELAY[place.rank] ?? DELAY[1] }}
      >
        {/* Frente */}
        <div
          className={cn(
            "flex flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 bg-gradient-to-b to-surface to-70% px-1 py-8 text-center [backface-visibility:hidden] [grid-area:1/1] sm:gap-2 sm:py-4",
            tier.border,
            tier.bg,
            place.rank === 1 && "glow-gold",
          )}
        >
          <Corner rank={place.rank} className={cn("top-1.5 left-2", tier.text)} />
          <Corner rank={place.rank} className={cn("right-2 bottom-1.5 rotate-180", tier.text)} />

          <PlayerAvatar
            name={place.fullName}
            url={place.avatarUrl}
            size={big ? 76 : 56}
            className={cn("border-2 max-sm:!size-11", tier.border, big && "max-sm:!size-14")}
          />
          <p className={cn("line-clamp-2 w-full px-2 font-display leading-none tracking-wide [overflow-wrap:anywhere]", big ? "text-xl sm:text-4xl" : "text-lg sm:text-3xl")}>
            {place.name}
          </p>
          <p className={cn("font-numeric leading-none", tier.text, big ? "text-3xl sm:text-5xl" : "text-xl sm:text-4xl")}>
            {formatNumber(place.points)}
            <span className="ml-0.5 text-[0.65rem] text-muted-foreground sm:ml-1 sm:text-sm">pts</span>
          </p>
          <p className="hidden text-xs text-muted-foreground sm:block">
            {place.wins} vitória{place.wins === 1 ? "" : "s"}
          </p>
          {place.fundCents !== undefined && place.fundCents > 0 && (
            <p className="font-numeric text-xs text-gold sm:text-sm">{formatCents(place.fundCents)}</p>
          )}
          <span className="sr-only">
            {place.rank}º lugar ({tier.label})
          </span>
        </div>

        {/* Verso: feltro com a espada-onda */}
        <div
          aria-hidden
          className="felt grid place-items-center rounded-2xl border-2 border-gold/40 [backface-visibility:hidden] [grid-area:1/1] [transform:rotateY(180deg)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/icon.svg" alt="" className="w-1/3 opacity-70" />
        </div>
      </div>
    </Link>
  );
}

function Corner({ rank, className }: { rank: number; className?: string }) {
  return (
    <span aria-hidden className={cn("absolute flex flex-col items-center leading-none", className)}>
      <span className="font-display text-lg sm:text-2xl">{rank}</span>
      <span className="text-xs sm:text-sm">♠</span>
    </span>
  );
}
