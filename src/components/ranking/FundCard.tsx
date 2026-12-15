import { PlayerAvatar } from "@/components/players/PlayerAvatar";
import { displayName, type LivePlayer } from "@/lib/events/live-data";
import { formatCents } from "@/lib/format";
import { SEASON_FUND_SPLIT } from "@/lib/poker/payouts";
import type { SeasonPayout } from "@/lib/poker/season";
import { cn } from "@/lib/utils";

const PLACE_COLOR: Record<number, string> = { 1: "text-gold", 2: "text-silver", 3: "text-bronze" };

/**
 * Caixinha da temporada: valor acumulado e como fica a divisão 50 / 30 / 20
 * (prévia "se acabasse hoje" ou o que foi pago no encerramento).
 */
export function FundCard({
  fundCents,
  eventsCount,
  payouts,
  players,
  finished,
  className,
}: {
  fundCents: number;
  eventsCount: number;
  payouts: SeasonPayout[];
  players: Map<string, LivePlayer>;
  finished: boolean;
  className?: string;
}) {
  return (
    <section
      aria-label="Caixinha da temporada"
      className={cn("flex flex-col gap-4 rounded-2xl border border-gold/40 bg-surface p-5", className)}
    >
      <div>
        <p className="text-xs text-muted-foreground">Caixinha da temporada{finished ? " (paga)" : ""}</p>
        <p className="font-numeric text-4xl leading-tight text-gold">{formatCents(fundCents)}</p>
        <p className="text-xs text-muted-foreground">
          {eventsCount === 0
            ? "Ainda vazia: cada etapa separa uma parte do pote."
            : `Acumulada em ${eventsCount} etapa${eventsCount === 1 ? "" : "s"} · top 3 leva ${SEASON_FUND_SPLIT.join(" / ")}`}
        </p>
      </div>

      {payouts.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs tracking-wide text-muted-foreground uppercase">
            {finished ? "Pago ao top 3" : "Se a temporada acabasse hoje"}
          </p>
          <ul className="flex flex-col gap-2">
            {payouts.map((p) => {
              const player = players.get(p.playerId);
              return (
                <li key={p.playerId} className="flex items-center gap-2">
                  <span className={cn("w-7 font-numeric", PLACE_COLOR[p.position])}>{p.position}º</span>
                  {player && <PlayerAvatar name={player.name} url={player.avatarUrl} size={28} />}
                  <span className="min-w-0 flex-1 truncate text-sm">{player ? displayName(player) : "—"}</span>
                  <span className="font-numeric text-gold">{formatCents(p.amountCents)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
