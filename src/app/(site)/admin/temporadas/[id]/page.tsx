import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DeleteButton } from "@/components/forms/DeleteButton";
import { requireAdmin } from "@/lib/auth";

import { deleteSeason, updateSeason } from "../actions";
import { SeasonForm } from "../SeasonForm";

export const metadata: Metadata = { title: "Editar temporada" };

export default async function EditSeasonPage({ params }: PageProps<"/admin/temporadas/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin(`/admin/temporadas/${id}`);
  const { data: season } = await supabase
    .from("seasons")
    .select("id, name, starts_on, ends_on, fund_pct, status")
    .eq("id", id)
    .maybeSingle();
  if (!season) notFound();

  return (
    <section className="flex max-w-lg flex-col gap-4">
      <h1 className="font-display text-4xl tracking-wide">{season.name}</h1>
      <div className="rounded-2xl border border-border bg-surface p-5">
        <SeasonForm
          action={updateSeason.bind(null, season.id)}
          defaults={{ name: season.name, startsOn: season.starts_on, endsOn: season.ends_on, fundPct: season.fund_pct }}
          submitLabel="Salvar"
        />
      </div>
      <p className="text-sm text-muted-foreground">
        Encerrar a temporada (e pagar a caixinha ao top 3) chega junto com o ranking, na Fase 3.
      </p>
      <DeleteButton
        action={deleteSeason.bind(null, season.id)}
        confirmText={`Excluir ${season.name}? Isso não pode ser desfeito.`}
        label="Excluir temporada"
      />
    </section>
  );
}
