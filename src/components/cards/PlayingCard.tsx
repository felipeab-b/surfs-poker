import { isRedSuit, SUIT_NAME, SUIT_SYMBOL, type Rank, type Suit } from "@/lib/cards/hands";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: { box: "w-10 rounded-md", corner: "text-[0.6rem]", pip: "text-base" },
  md: { box: "w-14 rounded-lg", corner: "text-xs", pip: "text-xl" },
  lg: { box: "w-20 rounded-xl", corner: "text-base", pip: "text-4xl" },
} as const;

export type PlayingCardSize = keyof typeof SIZES;

interface PlayingCardProps {
  rank?: Rank;
  suit?: Suit;
  size?: PlayingCardSize;
  /** Esmaecida: carta que só desempata (kicker). */
  dimmed?: boolean;
  /** Virada para baixo: mostra o verso do baralho Surfs. */
  faceDown?: boolean;
  className?: string;
}

/**
 * Carta de baralho em CSS: frente creme, ♥♦ em vermelho e ♠♣ em `--night`;
 * verso com o padrão de ondas do baralho Surfs.
 */
export function PlayingCard({ rank, suit, size = "md", dimmed = false, faceDown = false, className }: PlayingCardProps) {
  const s = SIZES[size];
  const base = cn("relative inline-block aspect-[5/7] shrink-0 select-none", s.box, className);

  if (faceDown || !rank || !suit) {
    return (
      <span role="img" aria-label="Carta virada" className={cn(base, "overflow-hidden border border-gold/50 bg-felt")}>
        <CardBack />
      </span>
    );
  }

  const symbol = SUIT_SYMBOL[suit];
  const color = isRedSuit(suit) ? "text-red" : "text-night";

  return (
    <span
      role="img"
      aria-label={`${rank} de ${SUIT_NAME[suit]}${dimmed ? " (kicker)" : ""}`}
      className={cn(
        base,
        "border border-black/10 bg-foam shadow-[0_2px_6px_rgb(0_0_0/0.45)] transition-opacity",
        color,
        dimmed && "opacity-35 saturate-50",
      )}
    >
      <Corner rank={rank} symbol={symbol} className={cn("top-[6%] left-[9%]", s.corner)} />
      <Corner rank={rank} symbol={symbol} className={cn("right-[9%] bottom-[6%] rotate-180", s.corner)} />
      <span aria-hidden className={cn("absolute inset-0 grid place-items-center leading-none", s.pip)}>
        {symbol}
      </span>
    </span>
  );
}

function Corner({ rank, symbol, className }: { rank: string; symbol: string; className?: string }) {
  return (
    <span aria-hidden className={cn("absolute flex flex-col items-center font-numeric leading-[0.95] font-semibold", className)}>
      <span className={rank === "10" ? "tracking-[-0.08em]" : undefined}>{rank}</span>
      <span className="font-sans">{symbol}</span>
    </span>
  );
}

/** Verso: ondas verde-água sobre o feltro, moldura dourada e a espada no centro. */
function CardBack() {
  return (
    <svg aria-hidden viewBox="0 0 50 70" className="absolute inset-0 size-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="surfs-card-waves" width="10" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 4 C2.5 1 7.5 1 10 4" fill="none" stroke="var(--sea)" strokeOpacity="0.55" strokeWidth="0.8" />
        </pattern>
      </defs>
      <rect width="50" height="70" fill="var(--felt)" />
      <rect x="3" y="3" width="44" height="64" rx="3" fill="url(#surfs-card-waves)" stroke="var(--gold)" strokeOpacity="0.7" strokeWidth="0.8" />
      <circle cx="25" cy="35" r="9" fill="var(--night)" stroke="var(--gold)" strokeWidth="0.8" />
      <text x="25" y="39.5" textAnchor="middle" fontSize="13" fill="var(--gold)">
        ♠
      </text>
    </svg>
  );
}
