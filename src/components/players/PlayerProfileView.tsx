import Link from "next/link";

import { FeltBackground } from "@/components/brand/FeltBackground";
import { displayName, type LivePlayer } from "@/lib/events/live-data";
import { formatCents, formatNumber, formatSignedCents } from "@/lib/format";
import { formatEventDate } from "@/lib/labels";
import type { PlayerProfile } from "@/lib/players/profile";
import { cn } from "@/lib/utils";

import { PlayerAvatar } from "./PlayerAvatar";
import { PointsChart } from "./PointsChart";

const PLACE_COLOR: Record<number, string> = { 1: "text-gold", 2: "text-silver", 3: "text-bronze" };
const shortDate = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });
const fmtShort = (d: string) => shortDate.format(new Date(`${d}T00:00:00Z`));

export function PlayerProfileView({ profile }: { profile: PlayerProfile }) {
  const name = displayName(profile.player);

  return (
    <section className="flex flex-col gap-8">
      <PlayerCard profile={profile} />

      <div className="grid gap-4 sm:grid-cols-2">
        <RivalCard
          title="Carrasco"
          subtitle={`Quem mais eliminou ${name}`}
          rival={profile.nemesis}
          countLabel={(n) => `eliminou ${name} ${n}×`}
          empty={`Ninguém eliminou ${name} ainda.`}
          tone="red"
        />
        <RivalCard
          title="Freguês"
          subtitle={`Quem ${name} mais eliminou`}
          rival={profile.victim}
          countLabel={(n) => `caiu para ${name} ${n}×`}
          empty={`${name} ainda não eliminou ninguém.`}
          tone="sea"
        />
      </div>

      <Achievements profile={profile} />

      {profile.chartSeason && profile.progress.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5" aria-labelledby="chart-title">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="chart-title" className="font-display text-2xl tracking-wide">
                Evolução na {profile.chartSeason.name}
              </h2>
              <p className="text-xs text-muted-foreground">Pontos acumulados depois de cada etapa</p>
            </div>
            {profile.seasons.length > 1 && (
              <nav aria-label="Temporadas" className="flex flex-wrap gap-2">
                {profile.seasons.map((s) => (
                  <Link
                    key={s.id}
                    href={`/jogadores/${profile.player.id}?temporada=${s.id}`}
                    scroll={false}
                    aria-current={s.id === profile.chartSeason?.id ? "page" : undefined}
                    className={cn(
                      "rounded-full border px-3 py-1 text-sm",
                      s.id === profile.chartSeason?.id ? "border-sea/60 bg-sea/10 text-sea" : "border-border text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {s.name}
                  </Link>
                ))}
              </nav>
            )}
          </div>
          <PointsChart points={profile.progress} label={`Pontos acumulados de ${name} na ${profile.chartSeason.name}`} />
        </section>
      )}

      <History profile={profile} />
    </section>
  );
}

function PlayerCard({ profile }: { profile: PlayerProfile }) {
  const { player, stats, seasonRank, chartSeason } = profile;
  const name = displayName(player);
  const corner = seasonRank ? String(seasonRank.rank) : "♠";
  const cornerColor = seasonRank ? (PLACE_COLOR[seasonRank.rank] ?? "text-foam") : "text-gold";

  return (
    <article className="overflow-hidden rounded-3xl border-2 border-gold/50 bg-surface" aria-label={`Carta de ${name}`}>
      <FeltBackground className="relative flex flex-col items-center gap-2 px-6 pt-10 pb-8 text-center">
        <Corner value={corner} className={cn("top-3 left-4", cornerColor)} />
        <Corner value={corner} className={cn("right-4 bottom-3 rotate-180", cornerColor)} />

        <PlayerAvatar name={player.name} url={player.avatarUrl} size={128} className="border-4 border-gold shadow-lg" />
        <h1 className="font-display text-5xl leading-none tracking-wide sm:text-6xl">{name}</h1>
        {player.nickname && <p className="text-foam/80">{player.name}</p>}
        {seasonRank && chartSeason ? (
          <p className="text-sm text-foam/80">
            <span className={cn("font-numeric text-base", PLACE_COLOR[seasonRank.rank])}>{seasonRank.rank}º</span> de{" "}
            {seasonRank.of} na {chartSeason.name}
          </p>
        ) : (
          <p className="text-sm text-foam/70">Ainda sem etapas. A mesa está esperando.</p>
        )}
      </FeltBackground>

      <dl className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
        <Stat label="Etapas" value={formatNumber(stats.eventsPlayed)} />
        <Stat label="Vitórias" value={formatNumber(stats.wins)} />
        <Stat label="ITM" value={`${stats.itm}`} hint={`${formatNumber(stats.itmPct)}%`} />
        <Stat label="Posição média" value={stats.avgPosition === null ? "—" : `${formatNumber(stats.avgPosition)}º`} />
        <Stat
          label="Lucro"
          value={formatSignedCents(stats.profitCents)}
          className={stats.profitCents > 0 ? "text-sea" : stats.profitCents < 0 ? "text-red" : undefined}
        />
        <Stat label="Prêmios" value={formatCents(stats.totalPrizeCents)} className="text-gold" />
        <Stat label="Caixinhas" value={formatCents(profile.seasonFundCents)} />
        <Stat label="Pontos (geral)" value={formatNumber(profile.totalPoints)} />
      </dl>
    </article>
  );
}

function Corner({ value, className }: { value: string; className?: string }) {
  return (
    <span aria-hidden className={cn("absolute flex flex-col items-center leading-none", className)}>
      <span className="font-display text-3xl">{value}</span>
      <span className="text-sm">♠</span>
    </span>
  );
}

function Stat({ label, value, hint, className }: { label: string; value: string; hint?: string; className?: string }) {
  return (
    <div className="bg-surface px-4 py-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("font-numeric text-2xl", className)}>
        {value}
        {hint && <span className="ml-1.5 text-sm text-muted-foreground">{hint}</span>}
      </dd>
    </div>
  );
}

function RivalCard({
  title,
  subtitle,
  rival,
  countLabel,
  empty,
  tone,
}: {
  title: string;
  subtitle: string;
  rival: { players: LivePlayer[]; count: number } | null;
  countLabel: (n: number) => string;
  empty: string;
  tone: "red" | "sea";
}) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
      <div>
        <h2 className={cn("font-display text-2xl tracking-wide", tone === "red" ? "text-red" : "text-sea")}>{title}</h2>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
      {rival ? (
        <ul className="flex flex-col gap-2">
          {rival.players.map((p) => (
            <li key={p.id}>
              <Link href={`/jogadores/${p.id}`} className="flex items-center gap-3 rounded-xl p-1 hover:bg-surface-2">
                <PlayerAvatar name={p.name} url={p.avatarUrl} size={48} />
                <span className="flex flex-col">
                  <span className="font-medium">{displayName(p)}</span>
                  <span className="text-xs text-muted-foreground">{countLabel(rival.count)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{empty}</p>
      )}
    </section>
  );
}

function Achievements({ profile }: { profile: PlayerProfile }) {
  const done = profile.achievements.filter((a) => a.unlocked).length;
  return (
    <section className="flex flex-col gap-3" aria-labelledby="ach-title">
      <h2 id="ach-title" className="font-display text-2xl tracking-wide">
        Conquistas{" "}
        <span className="font-numeric text-base text-muted-foreground">
          {done}/{profile.achievements.length}
        </span>
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {profile.achievements.map((a) => (
          <li
            key={a.id}
            className={cn(
              "flex flex-col gap-1 rounded-2xl border p-3",
              a.unlocked ? "border-gold/40 bg-surface" : "border-dashed border-border bg-night",
            )}
          >
            <span aria-hidden className={cn("text-3xl", !a.unlocked && "opacity-30 grayscale")}>
              {a.emoji}
            </span>
            <span className={cn("font-display text-lg leading-tight tracking-wide", !a.unlocked && "text-muted-foreground")}>
              {a.title}
            </span>
            <span className="text-xs text-muted-foreground">{a.description}</span>
            <span className={cn("mt-auto pt-1 text-xs", a.unlocked ? "text-gold" : "text-muted-foreground")}>
              {a.unlocked ? `Desde ${fmtShort(a.unlockedOn!)}` : "🔒 Bloqueada"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function History({ profile }: { profile: PlayerProfile }) {
  if (profile.history.length === 0) return null;
  return (
    <section className="flex flex-col gap-3" aria-labelledby="hist-title">
      <h2 id="hist-title" className="font-display text-2xl tracking-wide">
        Etapas
      </h2>
      <ol className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
        {profile.history.map((h) => (
          <li key={h.eventId}>
            <Link href={`/etapas/${h.eventId}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2/60">
              <span className={cn("w-10 font-numeric text-2xl", PLACE_COLOR[h.position] ?? "text-muted-foreground")}>
                {h.position}º
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{formatEventDate(h.date)}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {[
                    `${h.players} jogadores`,
                    h.rebuys ? `${h.rebuys} rebuy${h.rebuys > 1 ? "s" : ""}` : null,
                    h.eliminatedBy ? `eliminado por ${displayName(h.eliminatedBy)}` : null,
                    h.seasonName,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span className="flex flex-col items-end">
                <span className={cn("font-numeric", h.prizeCents ? "text-gold" : "text-muted-foreground")}>
                  {h.prizeCents ? formatCents(h.prizeCents) : "—"}
                </span>
                <span className="font-numeric text-xs text-muted-foreground">+{formatNumber(h.points)} pts</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
