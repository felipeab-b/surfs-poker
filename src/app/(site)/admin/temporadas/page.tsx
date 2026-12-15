import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Temporadas" };

const dateFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });
const fmt = (d: string) => dateFmt.format(new Date(`${d}T00:00:00Z`));

export default async function SeasonsPage() {
  const { supabase } = await requireAdmin("/admin/temporadas");
  const { data: seasons } = await supabase
    .from("seasons")
    .select("id, name, starts_on, ends_on, status, fund_pct, rebuy_penalty")
    .order("starts_on", { ascending: false });
  const hasActive = seasons?.some((s) => s.status === "active");

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-4xl tracking-wide">Temporadas</h1>
        {!hasActive && (
          <Button asChild>
            <Link href="/admin/temporadas/nova">Nova temporada</Link>
          </Button>
        )}
      </div>
      {!seasons?.length ? (
        <p className="rounded-2xl border border-border bg-surface p-6 text-muted-foreground">
          Nenhuma temporada ainda. Crie a primeira para poder marcar etapas.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {seasons.map((s) => (
            <li key={s.id}>
              <Link
                href={`/admin/temporadas/${s.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface p-4 hover:border-sea/50"
              >
                <span className="flex flex-col">
                  <span className="font-medium">{s.name}</span>
                  <span className="font-numeric text-sm text-muted-foreground">
                    {fmt(s.starts_on)}
                    {s.ends_on ? ` – ${fmt(s.ends_on)}` : ""} · caixinha {formatNumber(s.fund_pct)}% · rebuy −{formatNumber(s.rebuy_penalty)} pts
                  </span>
                </span>
                <span
                  className={
                    s.status === "active"
                      ? "rounded-full border border-sea/50 bg-sea/10 px-3 py-1 text-xs text-sea"
                      : "rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"
                  }
                >
                  {s.status === "active" ? "Ativa" : "Encerrada"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
