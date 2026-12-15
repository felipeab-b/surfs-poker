import Link from "next/link";
import { Suspense } from "react";

import { FundCard } from "@/components/ranking/FundCard";
import { EmptyRanking, RankingBoard, RankingSkeleton } from "@/components/ranking/RankingBoard";
import { formatEventDate } from "@/lib/labels";
import { loadOpenEvent, loadRanking, loadSeasons, seasonFundSplit } from "@/lib/ranking/data";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<RankingSkeleton />}>
      <SeasonRanking searchParams={searchParams} />
    </Suspense>
  );
}

async function SeasonRanking({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { temporada } = await searchParams;
  const supabase = await createClient();
  const seasons = await loadSeasons(supabase);

  const season =
    seasons.find((s) => s.id === temporada) ?? seasons.find((s) => s.status === "active") ?? seasons[0];

  if (!season) {
    return (
      <section className="flex flex-1 flex-col gap-6">
        <h1 className="font-display text-4xl tracking-wide">Ranking da temporada</h1>
        <EmptyRanking>
          <p>Nenhuma etapa ainda. Bora marcar a primeira?</p>
        </EmptyRanking>
      </section>
    );
  }

  const [ranking, openEvent] = await Promise.all([
    loadRanking(supabase, season.id),
    season.status === "active" ? loadOpenEvent(supabase, season.id) : null,
  ]);
  const payouts = await seasonFundSplit(supabase, season, ranking);
  const finished = season.status === "finished";

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-sea">{finished ? "Temporada encerrada" : "Temporada atual"}</p>
            <h1 className="font-display text-4xl tracking-wide sm:text-5xl">Ranking · {season.name}</h1>
          </div>
          {seasons.length > 1 && (
            <nav aria-label="Temporadas" className="flex flex-wrap gap-2">
              {seasons.map((s) => (
                <Link
                  key={s.id}
                  href={s.status === "active" ? "/" : `/?temporada=${s.id}`}
                  aria-current={s.id === season.id ? "page" : undefined}
                  className={cn(
                    "rounded-full border px-3 py-1 text-sm transition-colors",
                    s.id === season.id
                      ? "border-sea/60 bg-sea/10 text-sea"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s.name}
                </Link>
              ))}
            </nav>
          )}
        </div>
        {openEvent && (
          <Link
            href={`/etapas/${openEvent.id}`}
            className="flex items-center justify-between gap-3 rounded-2xl border border-sea/40 bg-felt/30 px-4 py-3 transition-colors hover:border-sea"
          >
            <span className="flex items-center gap-2">
              {openEvent.status === "running" && (
                <span className="relative flex size-2.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-sea opacity-60 motion-reduce:animate-none" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-sea" />
                </span>
              )}
              <span className="font-medium">{openEvent.status === "running" ? "Etapa ao vivo agora" : "Próxima etapa"}</span>
              <span className="text-sm text-muted-foreground">
                {formatEventDate(openEvent.date)}
                {openEvent.location ? ` · ${openEvent.location}` : ""}
              </span>
            </span>
            <span className="text-sea">→</span>
          </Link>
        )}
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        {ranking.rows.length === 0 ? (
          <EmptyRanking>
            <p>Nenhuma etapa ainda. Bora marcar a primeira?</p>
          </EmptyRanking>
        ) : (
          <RankingBoard ranking={ranking} payouts={payouts} />
        )}
        <FundCard
          className="lg:sticky lg:top-6"
          fundCents={ranking.fundCents}
          eventsCount={ranking.eventsCount}
          payouts={payouts}
          players={ranking.players}
          finished={finished}
        />
      </div>
    </section>
  );
}
