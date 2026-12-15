import type { Metadata } from "next";
import Link from "next/link";

import { PlayerAvatar } from "@/components/players/PlayerAvatar";
import { formatCents } from "@/lib/format";
import { END_MODE_LABEL, EVENT_STATUS_LABEL, formatEventDate } from "@/lib/labels";
import { potCents } from "@/lib/poker/payouts";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Etapas" };

export default async function EventsPage() {
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("events")
    .select(
      `id, date, location, status, end_mode, ended_by, buy_in_cents, rebuy_price_cents,
       season:seasons(id, name, starts_on),
       entries(position, rebuys, prize_cents, player:players!entries_player_id_fkey(id, name, nickname, avatar_url))`,
    )
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  // Agrupa por temporada mantendo a ordem (mais recente primeiro).
  const groups: { id: string; name: string; events: NonNullable<typeof events> }[] = [];
  for (const e of events ?? []) {
    const id = e.season?.id ?? "none";
    let group = groups.find((g) => g.id === id);
    if (!group) {
      group = { id, name: e.season?.name ?? "Sem temporada", events: [] };
      groups.push(group);
    }
    group.events.push(e);
  }

  return (
    <section className="flex flex-col gap-6">
      <h1 className="font-display text-4xl tracking-wide sm:text-5xl">Etapas</h1>
      {groups.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface p-6 text-muted-foreground">
          Nenhuma etapa ainda. Bora marcar a primeira?
        </p>
      ) : (
        groups.map((group) => (
          <section key={group.id} className="flex flex-col gap-3" aria-labelledby={`season-${group.id}`}>
            <h2 id={`season-${group.id}`} className="font-display text-2xl tracking-wide text-muted-foreground">
              {group.name}
              <span className="ml-2 font-numeric text-base">· {group.events.length} etapa{group.events.length === 1 ? "" : "s"}</span>
            </h2>
            <ul className="flex flex-col gap-2">
              {group.events.map((e) => {
                const players = e.entries.length;
                const pot = potCents({
                  buyInCents: e.buy_in_cents,
                  rebuyPriceCents: e.rebuy_price_cents,
                  players,
                  totalRebuys: e.entries.reduce((s, en) => s + en.rebuys, 0),
                });
                const champions = e.entries.filter((en) => en.position === 1 && en.player);
                const finished = e.status === "finished";
                const live = e.status === "running";

                return (
                  <li key={e.id}>
                    <Link
                      href={`/etapas/${e.id}`}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border bg-surface p-4 transition-colors hover:border-sea/50",
                        live ? "border-sea/50" : "border-border",
                      )}
                    >
                      {finished && champions[0]?.player ? (
                        <PlayerAvatar
                          name={champions[0].player.name}
                          url={champions[0].player.avatar_url}
                          size={44}
                          className="border-2 border-gold"
                        />
                      ) : (
                        <span className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-surface-2 text-xl text-muted-foreground">
                          ♠
                        </span>
                      )}
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="font-medium capitalize">{formatEventDate(e.date)}</span>
                        {finished && champions.length > 0 ? (
                          <span className="truncate text-sm">
                            <span className="text-gold">🏆 {champions.map((c) => c.player!.nickname || c.player!.name).join(" & ")}</span>
                            <span className="text-muted-foreground">
                              {" "}
                              · {players} jogadores{e.ended_by === "agreement" ? " · por acordo" : ""}
                            </span>
                          </span>
                        ) : (
                          <span className="truncate text-sm text-muted-foreground">
                            {[e.location, `${players} jogadores`, END_MODE_LABEL[e.end_mode]].filter(Boolean).join(" · ")}
                          </span>
                        )}
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <span
                          className={cn(
                            "rounded-full border px-3 py-0.5 text-xs",
                            live ? "border-sea/60 bg-sea/10 text-sea" : "border-border text-muted-foreground",
                          )}
                        >
                          {EVENT_STATUS_LABEL[e.status]}
                        </span>
                        {players > 0 && <span className="font-numeric text-sm text-gold">{formatCents(pot)}</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </section>
  );
}
