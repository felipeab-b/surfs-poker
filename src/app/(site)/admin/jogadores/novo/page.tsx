import type { Metadata } from "next";

import { requireAdmin } from "@/lib/auth";

import { createPlayer } from "../actions";
import { PlayerForm } from "../PlayerForm";

export const metadata: Metadata = { title: "Novo jogador" };

export default async function NewPlayerPage() {
  await requireAdmin("/admin/jogadores/novo");
  return (
    <section className="flex max-w-lg flex-col gap-4">
      <h1 className="font-display text-4xl tracking-wide">Novo jogador</h1>
      <div className="rounded-2xl border border-border bg-surface p-5">
        <PlayerForm action={createPlayer} submitLabel="Cadastrar" />
      </div>
    </section>
  );
}
