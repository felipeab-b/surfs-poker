import Link from "next/link";

import { PlayerAvatar } from "@/components/players/PlayerAvatar";
import { displayName, type LivePlayer } from "@/lib/events/live-data";
import { formatNumber } from "@/lib/format";
import type { RankingRowWithChange } from "@/lib/poker/ranking";
import { cn } from "@/lib/utils";

const RANK_COLOR: Record<number, string> = { 1: "text-gold", 2: "text-silver", 3: "text-bronze" };

/** Variação em relação à última etapa: ▲ verde-água, ▼ vermelho. */
export function ChangeBadge({ change, isNew }: { change: number | null; isNew: boolean }) {
  if (change === null) {
    return isNew ? (
      <span className="font-display text-xs tracking-wide text-sea" title="Estreou na última etapa">
        NOVO
      </span>
    ) : (
      <span className="text-muted-foreground" aria-label="sem variação">
        –
      </span>
    );
  }
  if (change === 0) {
    return (
      <span className="text-muted-foreground" aria-label="manteve a posição">
        =
      </span>
    );
  }
  const up = change > 0;
  return (
    <span
      className={cn("font-numeric whitespace-nowrap", up ? "text-sea" : "text-red")}
      aria-label={up ? `subiu ${change}` : `caiu ${-change}`}
    >
      {up ? "▲" : "▼"}
      {Math.abs(change)}
    </span>
  );
}

/** Tabela do ranking: posição, variação, pontos, etapas, vitórias e ITM. */
export function RankingTable({
  rows,
  players,
  eventsCount,
}: {
  rows: RankingRowWithChange[];
  players: Map<string, LivePlayer>;
  eventsCount: number;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <table className="w-full text-sm">
        <thead className="border-b border-border text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="w-10 py-3 pl-4 text-left font-normal">
              #
            </th>
            <th scope="col" className="w-10 py-3 text-center font-normal">
              <span className="sr-only">Variação</span>▲▼
            </th>
            <th scope="col" className="py-3 pl-2 text-left font-normal">
              Jogador
            </th>
            <th scope="col" className="py-3 pr-3 text-right font-normal">
              Pontos
            </th>
            <th scope="col" className="hidden py-3 pr-3 text-right font-normal sm:table-cell">
              Etapas
            </th>
            <th scope="col" className="py-3 pr-3 text-right font-normal">
              <abbr title="Vitórias" className="no-underline">
                V
              </abbr>
            </th>
            <th scope="col" className="py-3 pr-4 text-right font-normal">
              <abbr title="Vezes no dinheiro" className="no-underline">
                ITM
              </abbr>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => {
            const player = players.get(row.playerId);
            if (!player) return null;
            return (
              <tr key={row.playerId} className="transition-colors hover:bg-surface-2/60">
                <td className={cn("py-3 pl-4 font-numeric text-lg", RANK_COLOR[row.rank] ?? "text-muted-foreground")}>
                  {row.rank}º
                </td>
                <td className="py-3 text-center text-xs">
                  <ChangeBadge change={row.change} isNew={eventsCount > 1} />
                </td>
                <td className="py-3 pl-2">
                  <Link href={`/jogadores/${player.id}`} className="flex min-w-0 items-center gap-2 hover:text-sea">
                    <PlayerAvatar name={player.name} url={player.avatarUrl} size={32} />
                    <span className="truncate font-medium">{displayName(player)}</span>
                  </Link>
                </td>
                <td className="py-3 pr-3 text-right font-numeric text-base">{formatNumber(row.points)}</td>
                <td className="hidden py-3 pr-3 text-right font-numeric text-muted-foreground sm:table-cell">{row.events}</td>
                <td className="py-3 pr-3 text-right font-numeric">{row.wins}</td>
                <td className="py-3 pr-4 text-right font-numeric">{row.itm}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
