import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DeleteButton } from "@/components/forms/DeleteButton";
import { requireAdmin } from "@/lib/auth";

import { deletePlayer, updatePlayer } from "../actions";
import { PlayerForm } from "../PlayerForm";

export const metadata: Metadata = { title: "Editar jogador" };

export default async function EditPlayerPage({ params }: PageProps<"/admin/jogadores/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin(`/admin/jogadores/${id}`);
  const { data: player } = await supabase
    .from("players")
    .select("id, name, nickname, avatar_url")
    .eq("id", id)
    .maybeSingle();
  if (!player) notFound();

  return (
    <section className="flex max-w-lg flex-col gap-4">
      <h1 className="font-display text-4xl tracking-wide">{player.name}</h1>
      <div className="rounded-2xl border border-border bg-surface p-5">
        <PlayerForm
          action={updatePlayer.bind(null, player.id)}
          defaults={{ name: player.name, nickname: player.nickname, avatarUrl: player.avatar_url }}
          submitLabel="Salvar"
        />
      </div>
      <DeleteButton
        action={deletePlayer.bind(null, player.id)}
        confirmText={`Excluir ${player.name}? Isso não pode ser desfeito.`}
        label="Excluir jogador"
      />
    </section>
  );
}
