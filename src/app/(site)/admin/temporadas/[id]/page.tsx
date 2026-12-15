import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DeleteButton } from "@/components/forms/DeleteButton";
import { FundCard } from "@/components/ranking/FundCard";
import { requireAdmin } from "@/lib/auth";
import { formatCents } from "@/lib/format";
import { closeSeasonPayouts } from "@/lib/poker/season";
import { loadRanking, loadSeasonPayouts } from "@/lib/ranking/data";

import { closeSeason, deleteSeason, updateSeason } from "../actions";
import { SeasonForm } from "../SeasonForm";
import { CloseSeasonButton } from "./CloseSeasonButton";

export const metadata: Metadata = { title: "Editar temporada" };

export default async function EditSeasonPage({ params }: PageProps<"/admin/temporadas/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin(`/admin/temporadas/${id}`);
  const { data: season } = await supabase
    .from("seasons")
    .select("id, name, starts_on, ends_on, fund_pct, rebuy_penalty, status")
    .eq("id", id)
    .maybeSingle();
  if (!season) notFound();

  const finished = season.status === "finished";
  const [ranking, { count: openEvents }, paid] = await Promise.all([
    loadRanking(supabase, season.id),
    supabase.from("events").select("id", { count: "exact", head: true }).eq("season_id", season.id).neq("status", "finished"),
    finished ? loadSeasonPayouts(supabase, season.id) : Promise.resolve(null),
  ]);
  const payouts = paid ?? closeSeasonPayouts(ranking.fundCents, ranking.rows);
  const blocked = (openEvents ?? 0) > 0;

  const confirmText =
    payouts.length === 0
      ? `Encerrar ${season.name}? Não há caixinha para pagar. Isso não pode ser desfeito.`
      : `Encerrar ${season.name} e pagar ${formatCents(ranking.fundCents)} de caixinha ao top 3? Isso não pode ser desfeito.`;

  return (
    <section className="flex max-w-lg flex-col gap-6">
      <h1 className="font-display text-4xl tracking-wide">{season.name}</h1>
      <div className="rounded-2xl border border-border bg-surface p-5">
        <SeasonForm
          action={updateSeason.bind(null, season.id)}
          defaults={{ name: season.name, startsOn: season.starts_on, endsOn: season.ends_on, fundPct: season.fund_pct, rebuyPenalty: season.rebuy_penalty }}
          submitLabel="Salvar"
        />
      </div>

      <section className="flex flex-col gap-3" aria-labelledby="close-title">
        <h2 id="close-title" className="font-display text-2xl tracking-wide">
          {finished ? "Temporada encerrada" : "Encerrar temporada"}
        </h2>
        {!finished && (
          <p className="text-sm text-muted-foreground">
            A caixinha é paga ao top 3 do ranking em 50 / 30 / 20 (sobra de arredondamento para o 1º). Depois de
            encerrar, a temporada sai do ar como atual e você pode abrir a próxima.
          </p>
        )}
        <FundCard
          fundCents={ranking.fundCents}
          eventsCount={ranking.eventsCount}
          payouts={payouts}
          players={ranking.players}
          finished={finished}
        />
        {finished ? (
          <Link href={`/?temporada=${season.id}`} className="self-start text-sea hover:underline">
            Ver ranking final
          </Link>
        ) : (
          <>
            {blocked && (
              <p className="rounded-xl border border-red/40 bg-red/10 px-3 py-2 text-sm text-red">
                Ainda há {openEvents} etapa{openEvents === 1 ? "" : "s"} sem encerrar. Finalize antes de fechar a
                temporada.
              </p>
            )}
            <CloseSeasonButton
              action={closeSeason.bind(null, season.id, ranking.fundCents)}
              confirmText={confirmText}
              disabled={blocked}
            />
          </>
        )}
      </section>

      <DeleteButton
        action={deleteSeason.bind(null, season.id)}
        confirmText={`Excluir ${season.name}? Isso não pode ser desfeito.`}
        label="Excluir temporada"
      />
    </section>
  );
}
