import { Chip } from "@/components/brand/Chip";
import { cn } from "@/lib/utils";

export type LevelRow = {
  number: number | null;
  smallBlind: number;
  bigBlind: number;
  minutes: number;
  isBreak: boolean;
  rebuyOpen: boolean;
  colorUpLabel: string | null;
};

/** Converte linhas de event_levels (banco) para LevelRow, numerando os níveis de jogo. */
export function levelRowsFromDb(
  rows: { small_blind: number; big_blind: number; minutes: number; is_break: boolean; rebuy_open: boolean; color_up_label: string | null }[],
): LevelRow[] {
  let n = 0;
  return rows.map((r) => ({
    number: r.is_break ? null : ++n,
    smallBlind: r.small_blind,
    bigBlind: r.big_blind,
    minutes: r.minutes,
    isBreak: r.is_break,
    rebuyOpen: r.rebuy_open,
    colorUpLabel: r.color_up_label,
  }));
}

export function BlindStructure({ levels, className }: { levels: LevelRow[]; className?: string }) {
  return (
    <ol className={cn("flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border", className)}>
      {levels.map((l, i) =>
        l.isBreak ? (
          <li key={i} className="flex items-center justify-between gap-3 bg-sea/10 px-4 py-2.5">
            <span className="font-display text-lg tracking-wide text-sea">Intervalo</span>
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              {l.rebuyOpen && <Badge tone="gold">Rebuy</Badge>}
              <span className="font-numeric">{l.minutes} min</span>
            </span>
          </li>
        ) : (
          <li key={i} className="grid grid-cols-[4.25rem_minmax(0,1fr)_auto] items-center gap-x-3 bg-surface px-4 py-2.5">
            <span className="font-display text-lg tracking-wide text-muted-foreground">Nível {l.number}</span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-numeric text-xl">
                {l.smallBlind}/{l.bigBlind}
              </span>
              {l.rebuyOpen && <Badge tone="gold">Rebuy</Badge>}
              {colorUpChips(l.colorUpLabel).map((chip) => (
                <Badge key={chip} tone="sea">
                  <span className="inline-flex items-center gap-1" title={l.colorUpLabel ?? undefined}>
                    Color up <Chip value={chip} size="xs" />
                  </span>
                </Badge>
              ))}
            </span>
            <span className="font-numeric text-sm text-muted-foreground">{l.minutes} min</span>
          </li>
        ),
      )}
      <li className="bg-surface px-4 py-2 text-xs text-muted-foreground">Depois do último nível, ele se repete.</li>
    </ol>
  );
}

/** Fichas que saem num nível, a partir do rótulo salvo ("COLOR UP: retirem as fichas de 1"). */
function colorUpChips(label: string | null): number[] {
  if (!label) return [];
  return [...label.matchAll(/fichas de (\d+)/g)].map((m) => Number(m[1]));
}

function Badge({ tone, children }: { tone: "gold" | "sea"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs",
        tone === "gold" ? "border-gold/40 bg-gold/10 text-gold" : "border-sea/40 bg-sea/10 text-sea",
      )}
    >
      {children}
    </span>
  );
}
