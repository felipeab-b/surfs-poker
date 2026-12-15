"use client";

import Link from "next/link";

import { FeltBackground } from "@/components/brand/FeltBackground";
import { PlayerAvatar } from "@/components/players/PlayerAvatar";
import { displayName, type LiveEventData } from "@/lib/events/live-data";
import { formatCents, formatNumber } from "@/lib/format";
import { END_MODE_LABEL, formatEventDate } from "@/lib/labels";
import { potCents } from "@/lib/poker/payouts";
import { cn } from "@/lib/utils";

import { ConfettiOnce } from "./Confetti";

const PLACE_COLOR: Record<number, string> = { 1: "text-gold", 2: "text-silver", 3: "text-bronze" };

export function championPhrase(names: string[]): string {
  if (names.length === 1) return `${names[0]} surfou a mesa inteira! 🏆`;
  return `${names.slice(0, -1).join(", ")} e ${names.at(-1)} dividiram o 1º lugar 🤝`;
}

/** Resumo da etapa encerrada: campeão em destaque (confete uma vez), classificação, prêmios e pontos. */
export function EventSummary({ data }: { data: LiveEventData }) {
  const standings = [...data.entries].sort(
    (a, b) => (a.position ?? 99) - (b.position ?? 99) || a.player.name.localeCompare(b.player.name, "pt-BR"),
  );
  const champions = standings.filter((e) => e.position === 1);
  const totalRebuys = data.entries.reduce((s, e) => s + e.rebuys, 0);
  const pot = potCents({
    buyInCents: data.buyInCents,
    rebuyPriceCents: data.rebuyPriceCents,
    players: data.entries.length,
    totalRebuys,
  });
  // O que a etapa deixou na caixinha: pote − prêmios gravados na finalização.
  const fund = Math.max(0, pot - data.entries.reduce((s, e) => s + e.prizeCents, 0));
  const championPoints = champions[0]?.points ?? 0;
  const byPlayer = new Map(data.entries.map((e) => [e.playerId, e.player]));
  const agreement = data.endedBy === "agreement";

  return (
    <section className="flex flex-col gap-6">
      <ConfettiOnce storageKey={`surfs:confetti:${data.id}`} />
      <div className="flex flex-col gap-1">
        <p className="text-sm text-sea">
          Encerrada{agreement ? " por acordo" : ""} · {END_MODE_LABEL[data.endMode]}
          {data.seasonName ? ` · ${data.seasonName}` : ""}
        </p>
        <h1 className="font-display text-4xl tracking-wide">{formatEventDate(data.date)}</h1>
        {data.location && <p className="text-muted-foreground">{data.location}</p>}
      </div>

      <FeltBackground className="glow-gold flex flex-col items-center gap-3 rounded-2xl px-5 py-8 text-center">
        <div className="flex -space-x-4">
          {champions.map((c) => (
            <PlayerAvatar key={c.id} name={c.player.name} url={c.player.avatarUrl} size={96} className="border-2 border-gold" />
          ))}
        </div>
        <p className="font-display text-5xl tracking-wide text-gold">{champions.map((c) => displayName(c.player)).join(" & ")}</p>
        <p className="text-lg text-foam">{championPhrase(champions.map((c) => displayName(c.player)))}</p>
        <p className="flex items-baseline gap-4 font-numeric">
          <span className="text-3xl text-gold">{formatCents(champions.reduce((s, c) => s + c.prizeCents, 0) / Math.max(1, champions.length))}</span>
          <span className="text-xl text-foam">
            +{formatNumber(championPoints)} <span className="text-sm text-muted-foreground">pts</span>
          </span>
        </p>
        {agreement && (
          <span className="rounded-full border border-sea/50 bg-sea/15 px-4 py-1 font-display text-xl tracking-wide text-sea">
            ENCERRADA POR ACORDO
          </span>
        )}
      </FeltBackground>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Stat label="Pote" value={formatCents(pot)} gold />
        <Stat label="Para a caixinha" value={formatCents(fund)} />
        <Stat label="Rebuys" value={String(totalRebuys)} />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-2xl tracking-wide">Classificação</h2>
        <ol className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
          {standings.map((e) => {
            const by = e.eliminatedBy ? byPlayer.get(e.eliminatedBy) : null;
            return (
              <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                <span className={cn("w-10 font-numeric text-2xl", PLACE_COLOR[e.position ?? 0] ?? "text-muted-foreground")}>
                  {e.position}º
                </span>
                <PlayerAvatar name={e.player.name} url={e.player.avatarUrl} size={40} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <Link href={`/jogadores/${e.playerId}`} className="truncate font-medium hover:text-sea">
                    {displayName(e.player)}
                  </Link>
                  <span className="truncate text-xs text-muted-foreground">
                    {[
                      e.rebuys ? `${e.rebuys} rebuy${e.rebuys > 1 ? "s" : ""}` : null,
                      by ? `eliminado por ${displayName(by)}` : null,
                      agreement && e.finalChips !== null ? `${formatNumber(e.finalChips)} fichas` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className="flex flex-col items-end">
                  <span className={cn("font-numeric", e.prizeCents ? "text-gold" : "text-muted-foreground")}>
                    {e.prizeCents ? formatCents(e.prizeCents) : "—"}
                  </span>
                  <span className="font-numeric text-xs text-muted-foreground">{formatNumber(e.points)} pts</span>
                </span>
              </li>
            );
          })}
        </ol>
      </section>
      <nav className="flex flex-wrap gap-x-6 gap-y-2">
        <Link href="/" className="text-sea hover:underline">
          Ver ranking da temporada
        </Link>
        <Link href="/etapas" className="text-sea hover:underline">
          Ver todas as etapas
        </Link>
      </nav>
    </section>
  );
}

function Stat({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-surface p-3 sm:p-4">
      <p className="truncate text-xs text-muted-foreground">{label}</p>
      <p className={cn("font-numeric text-lg sm:text-2xl", gold && "text-gold")}>{value}</p>
    </div>
  );
}
