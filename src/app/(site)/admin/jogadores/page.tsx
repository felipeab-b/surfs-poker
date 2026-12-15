import type { Metadata } from "next";
import Link from "next/link";

import { PlayerAvatar } from "@/components/players/PlayerAvatar";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Jogadores" };

export default async function PlayersPage() {
  const { supabase } = await requireAdmin("/admin/jogadores");
  const { data: players } = await supabase.from("players").select("id, name, nickname, avatar_url").order("name");

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-4xl tracking-wide">Jogadores</h1>
        <Button asChild>
          <Link href="/admin/jogadores/novo">Novo jogador</Link>
        </Button>
      </div>
      {!players?.length ? (
        <p className="rounded-2xl border border-border bg-surface p-6 text-muted-foreground">
          Nenhum jogador ainda. Cadastre a galera para montar a primeira etapa.
        </p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {players.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/jogadores/${p.id}`}
                className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 hover:border-sea/50"
              >
                <PlayerAvatar name={p.name} url={p.avatar_url} size={44} />
                <span className="flex flex-col">
                  <span className="font-medium">{p.name}</span>
                  {p.nickname && <span className="text-sm text-muted-foreground">{p.nickname}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
