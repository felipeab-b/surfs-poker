"use client";

import { Minus, Plus } from "lucide-react";
import { useActionState, useMemo, useState } from "react";

import { FeltBackground } from "@/components/brand/FeltBackground";
import { BlindStructure } from "@/components/events/BlindStructure";
import { ChipBreakdown } from "@/components/events/ChipBreakdown";
import { FieldError, FormMessage } from "@/components/forms/FieldError";
import { PlayerAvatar } from "@/components/players/PlayerAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { centsToInput, formatCents, parseBRLToCents } from "@/lib/format";
import { DEFAULT_LEVEL_MINUTES, DEFAULT_REBUY_UNTIL_LEVEL, buildLevels } from "@/lib/poker/blinds";
import { DEFAULT_RESERVED_REBUYS, computeChipSetup } from "@/lib/poker/chips";
import { computeEventPayouts, DEFAULT_BUY_IN_CENTS, DEFAULT_REBUY_PRICE_CENTS } from "@/lib/poker/payouts";
import { cn } from "@/lib/utils";
import { INITIAL_ACTION_STATE } from "@/lib/validation/form";

import { createEvent } from "./actions";

type Player = { id: string; name: string; nickname: string | null; avatar_url: string | null };

type Props = {
  season: { id: string; name: string; fundPct: number };
  players: Player[];
  today: string;
};

const MODES = [
  { value: "knockout", label: "Torneio", hint: "Joga até um jogador ter todas as fichas." },
  { value: "agreement", label: "Fim mútuo", hint: "Também pode acabar antes, se todos na mesa concordarem." },
] as const;

export function NewEventForm({ season, players, today }: Props) {
  const [state, formAction, pending] = useActionState(createEvent, INITIAL_ACTION_STATE);
  // Campos controlados: o React reseta formulários após a action, e um erro de validação
  // não pode apagar o que foi preenchido (nem voltar o modo para "Torneio").
  const [date, setDate] = useState(today);
  const [location, setLocation] = useState("");
  const [endMode, setEndMode] = useState<(typeof MODES)[number]["value"]>("knockout");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [kits, setKits] = useState(1);
  const [reserved, setReserved] = useState(DEFAULT_RESERVED_REBUYS);
  const [buyIn, setBuyIn] = useState(centsToInput(DEFAULT_BUY_IN_CENTS));
  const [rebuyPrice, setRebuyPrice] = useState(centsToInput(DEFAULT_REBUY_PRICE_CENTS));
  const [rebuyUntil, setRebuyUntil] = useState(String(DEFAULT_REBUY_UNTIL_LEVEL));
  const [levelMinutes, setLevelMinutes] = useState(String(DEFAULT_LEVEL_MINUTES));
  const errors = state.fieldErrors ?? {};
  const count = selected.size;

  const preview = useMemo(() => {
    if (count < 2) return { kind: "empty" as const };
    try {
      const setup = computeChipSetup({ kits, players: count, reservedRebuys: reserved });
      const minutes = Number(levelMinutes);
      const until = Number(rebuyUntil);
      const levels = buildLevels({
        stack: setup.stack,
        levelMinutes: Number.isInteger(minutes) && minutes > 0 ? minutes : DEFAULT_LEVEL_MINUTES,
        rebuyUntilLevel: Number.isInteger(until) && until >= 0 ? until : DEFAULT_REBUY_UNTIL_LEVEL,
      });
      const buyInCents = parseBRLToCents(buyIn) ?? 0;
      const payouts = computeEventPayouts({
        buyInCents,
        rebuyPriceCents: parseBRLToCents(rebuyPrice) ?? 0,
        players: count,
        totalRebuys: 0,
        fundPct: season.fundPct,
      });
      return { kind: "ok" as const, setup, levels, payouts };
    } catch (e) {
      return { kind: "error" as const, message: e instanceof Error ? e.message : "Configuração inválida." };
    }
  }, [count, kits, reserved, levelMinutes, rebuyUntil, buyIn, rebuyPrice, season.fundPct]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <form action={formAction} className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
      <input type="hidden" name="seasonId" value={season.id} />
      {[...selected].map((id) => (
        <input key={id} type="hidden" name="playerIds" value={id} />
      ))}

      <div className="flex flex-col gap-6">
        <Card title="Quando e onde">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="date">Data</Label>
              <Input
                id="date"
                name="date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.currentTarget.value)}
                aria-invalid={!!errors.date}
              />
              <FieldError id="date-error" errors={errors.date} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="location">
                Local <span className="font-normal text-muted-foreground">(opcional)</span>
              </Label>
              <Input
                id="location"
                name="location"
                maxLength={80}
                placeholder="Casa do Caio"
                value={location}
                onChange={(e) => setLocation(e.currentTarget.value)}
              />
              <FieldError id="location-error" errors={errors.location} />
            </div>
          </div>
        </Card>

        <Card
          title="Jogadores"
          aside={
            <span className="flex items-center gap-3 text-sm">
              <span className="font-numeric text-muted-foreground">{count} selecionados</span>
              <button
                type="button"
                className="text-sea hover:underline"
                onClick={() => setSelected(count === players.length ? new Set() : new Set(players.map((p) => p.id)))}
              >
                {count === players.length ? "Limpar" : "Todos"}
              </button>
            </span>
          }
        >
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {players.map((p) => {
              const on = selected.has(p.id);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggle(p.id)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-xl border p-2 text-left transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                      on ? "border-sea bg-sea/10" : "border-border bg-surface-2 opacity-70 hover:opacity-100",
                    )}
                  >
                    <PlayerAvatar name={p.name} url={p.avatar_url} size={36} className={cn(!on && "grayscale")} />
                    <span className="min-w-0 truncate text-sm font-medium">{p.nickname || p.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <FieldError id="players-error" errors={errors.playerIds} />
        </Card>

        <Card title="Fichas">
          <div className="grid gap-4 sm:grid-cols-2">
            <Stepper label="Kits (200 fichas cada)" name="kits" value={kits} min={1} max={6} onChange={setKits} errors={errors.kits} />
            <Stepper
              label="Rebuys reservados"
              name="reservedRebuys"
              value={reserved}
              min={0}
              max={20}
              onChange={setReserved}
              errors={errors.reservedRebuys}
            />
          </div>
        </Card>

        <Card title="Modo de encerramento">
          <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
            {MODES.map((m) => (
              <label
                key={m.value}
                className="flex cursor-pointer flex-col gap-1 rounded-xl border border-border bg-surface-2 p-3 has-checked:border-sea has-checked:bg-sea/10 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
              >
                <span className="flex items-center gap-2 font-medium">
                  <input
                    type="radio"
                    name="endMode"
                    value={m.value}
                    checked={endMode === m.value}
                    onChange={() => setEndMode(m.value)}
                    className="size-4 accent-sea"
                  />
                  {m.label}
                </span>
                <span className="text-sm text-muted-foreground">{m.hint}</span>
              </label>
            ))}
          </div>
          <FieldError id="endMode-error" errors={errors.endMode} />
        </Card>

        <details className="group rounded-2xl border border-border bg-surface">
          <summary className="cursor-pointer list-none px-5 py-4 font-display text-xl tracking-wide marker:hidden">
            Valores e tempo <span className="text-sm font-sans tracking-normal text-muted-foreground">(R$ 20 · nível 4 · 20 min)</span>
          </summary>
          <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
            <MoneyField label="Buy-in (R$)" name="buyIn" value={buyIn} onChange={setBuyIn} errors={errors.buyInCents} />
            <MoneyField label="Rebuy (R$)" name="rebuyPrice" value={rebuyPrice} onChange={setRebuyPrice} errors={errors.rebuyPriceCents} />
            <NumberField label="Rebuy até o fim do nível" name="rebuyUntilLevel" value={rebuyUntil} onChange={setRebuyUntil} errors={errors.rebuyUntilLevel} />
            <NumberField label="Minutos por nível" name="levelMinutes" value={levelMinutes} onChange={setLevelMinutes} errors={errors.levelMinutes} />
          </div>
        </details>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
        <FeltBackground className="rounded-2xl border border-border p-5">
          <h2 className="mb-4 font-display text-2xl tracking-wide">Prévia</h2>
          {preview.kind === "empty" && <p className="text-foam/80">Escolha pelo menos 2 jogadores para ver as fichas e os blinds.</p>}
          {preview.kind === "error" && (
            <p role="alert" className="rounded-xl border border-red/40 bg-red/15 p-3 text-sm">
              {preview.message}
            </p>
          )}
          {preview.kind === "ok" && (
            <div className="flex flex-col gap-4">
              <ChipBreakdown
                chipsPerColor={preview.setup.chipsPerColor}
                stack={preview.setup.stack}
                availableRebuys={preview.setup.availableRebuys}
              />
              <div className="rounded-xl bg-night/40 p-3 text-sm">
                <p>
                  Pote inicial <span className="font-numeric text-gold">{formatCents(preview.payouts.potCents)}</span>
                  <span className="text-foam/70"> · caixinha {formatCents(preview.payouts.fundCents)}</span>
                </p>
                <p className="text-foam/70">
                  Prêmios sem rebuys:{" "}
                  <span className="font-numeric text-foam">{preview.payouts.prizesCents.map(formatCents).join(" / ")}</span>
                </p>
              </div>
            </div>
          )}
        </FeltBackground>
        {preview.kind === "ok" && <BlindStructure levels={preview.levels} />}
        <FormMessage ok={state.ok} message={state.message} />
        <Button type="submit" size="lg" disabled={pending || preview.kind !== "ok"}>
          {pending ? "Criando…" : "Criar etapa"}
        </Button>
      </aside>
    </form>
  );
}

function Card({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-xl tracking-wide">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Stepper({
  label,
  name,
  value,
  min,
  max,
  onChange,
  errors,
}: {
  label: string;
  name: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  errors?: string[];
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium" id={`${name}-label`}>
        {label}
      </span>
      <div className="flex items-center gap-3" role="group" aria-labelledby={`${name}-label`}>
        <Button type="button" variant="secondary" size="icon" aria-label="Diminuir" disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus />
        </Button>
        <output className="w-10 text-center font-numeric text-3xl" aria-live="polite">
          {value}
        </output>
        <Button type="button" variant="secondary" size="icon" aria-label="Aumentar" disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus />
        </Button>
        <input type="hidden" name={name} value={value} />
      </div>
      <FieldError id={`${name}-error`} errors={errors} />
    </div>
  );
}

function MoneyField(props: { label: string; name: string; value: string; onChange: (v: string) => void; errors?: string[] }) {
  return <NumberField {...props} inputMode="decimal" />;
}

function NumberField({
  label,
  name,
  value,
  onChange,
  errors,
  inputMode = "numeric",
}: {
  label: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  errors?: string[];
  inputMode?: "numeric" | "decimal";
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        inputMode={inputMode}
        required
        value={value}
        onChange={(e) => onChange(e.currentTarget.value)}
        className="font-numeric"
        aria-invalid={!!errors}
        aria-describedby={errors ? `${name}-error` : undefined}
      />
      <FieldError id={`${name}-error`} errors={errors} />
    </div>
  );
}
