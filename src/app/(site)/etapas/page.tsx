import type { Metadata } from "next";
import Link from "next/link";

import { createClient } from "@/lib/supabase/server";
import { EVENT_STATUS_LABEL, END_MODE_LABEL, formatEventDate } from "@/lib/labels";

export const metadata: Metadata = { title: "Etapas" };

export default async function EventsPage() {
  const supabase = await createClient();
  const { data: events } = await supabase
    .from("events")
    .select("id, date, location, status, end_mode, season:seasons(name), entries(count)")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  return (
    <section className="flex flex-col gap-4">
      <h1 className="font-display text-4xl tracking-wide">Etapas</h1>
      {!events?.length ? (
        <p className="rounded-2xl border border-border bg-surface p-6 text-muted-foreground">
          Nenhuma etapa ainda. Bora marcar a primeira?
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {events.map((e) => (
            <li key={e.id}>
              <Link
                href={`/etapas/${e.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface p-4 hover:border-sea/50"
              >
                <span className="flex flex-col">
                  <span className="font-medium capitalize">{formatEventDate(e.date)}</span>
                  <span className="text-sm text-muted-foreground">
                    {[e.location, e.season?.name, `${e.entries[0]?.count ?? 0} jogadores`, END_MODE_LABEL[e.end_mode]]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
                  {EVENT_STATUS_LABEL[e.status]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
