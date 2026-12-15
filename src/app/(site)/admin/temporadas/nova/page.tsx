import type { Metadata } from "next";
import { connection } from "next/server";

import { requireAdmin } from "@/lib/auth";
import { DEFAULT_FUND_PCT } from "@/lib/poker/payouts";
import { DEFAULT_REBUY_PENALTY } from "@/lib/poker/ranking";

import { createSeason } from "../actions";
import { SeasonForm } from "../SeasonForm";

export const metadata: Metadata = { title: "Nova temporada" };

export default async function NewSeasonPage() {
  await requireAdmin("/admin/temporadas/nova");
  await connection();
  const year = new Date().getFullYear() + (new Date().getMonth() === 11 ? 1 : 0);

  return (
    <section className="flex max-w-lg flex-col gap-4">
      <h1 className="font-display text-4xl tracking-wide">Nova temporada</h1>
      <div className="rounded-2xl border border-border bg-surface p-5">
        <SeasonForm
          action={createSeason}
          defaults={{ name: `Temporada ${year}`, startsOn: `${year}-01-01`, endsOn: `${year}-12-31`, fundPct: DEFAULT_FUND_PCT, rebuyPenalty: DEFAULT_REBUY_PENALTY }}
          submitLabel="Criar temporada"
        />
      </div>
    </section>
  );
}
