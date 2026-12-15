import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";

import { NewEventForm } from "./NewEventForm";

export const metadata: Metadata = { title: "Nova etapa" };

export default async function NewEventPage() {
  const { supabase } = await requireAdmin("/etapas/nova");
  await connection();

  const [{ data: season }, { data: players }] = await Promise.all([
    supabase.from("seasons").select("id, name, fund_pct").eq("status", "active").maybeSingle(),
    supabase.from("players").select("id, name, nickname, avatar_url").order("name"),
  ]);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-4xl tracking-wide">Nova etapa</h1>
        {season && <p className="text-muted-foreground">{season.name}</p>}
      </div>
      {!season ? (
        <Empty text="Não há temporada ativa. Crie uma para marcar etapas." href="/admin/temporadas/nova" cta="Criar temporada" />
      ) : (players?.length ?? 0) < 2 ? (
        <Empty text="Cadastre pelo menos 2 jogadores para montar uma etapa." href="/admin/jogadores/novo" cta="Cadastrar jogador" />
      ) : (
        <NewEventForm season={{ id: season.id, name: season.name, fundPct: season.fund_pct }} players={players ?? []} today={today} />
      )}
    </section>
  );
}

function Empty({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-border bg-surface p-6">
      <p className="text-muted-foreground">{text}</p>
      <Button asChild>
        <Link href={href}>{cta}</Link>
      </Button>
    </div>
  );
}
