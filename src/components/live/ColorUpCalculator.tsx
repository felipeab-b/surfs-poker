"use client";

import { useId, useState } from "react";

import { Chip } from "@/components/brand/Chip";
import { Input } from "@/components/ui/input";
import { formatNumber } from "@/lib/format";
import { colorUpChips, colorUpRatio, type ColorUpRule } from "@/lib/poker/colorUp";
import { cn } from "@/lib/utils";

/** Aviso de color up na etapa ao vivo: a regra e uma calculadora rápida por jogador. */
export function ColorUpCalculator({ rules, className }: { rules: readonly ColorUpRule[]; className?: string }) {
  const [selected, setSelected] = useState(0);
  const rule = rules[Math.min(selected, rules.length - 1)];
  if (!rule) return null;

  return (
    <section
      aria-label="Calculadora de color up"
      className={cn("w-full max-w-md rounded-2xl border border-sea/40 bg-night/50 p-4 text-left", className)}
    >
      {rules.length > 1 && (
        <div role="tablist" aria-label="Qual ficha" className="mb-3 flex gap-2">
          {rules.map((r, i) => (
            <button
              key={r.chip}
              type="button"
              role="tab"
              aria-selected={i === selected}
              onClick={() => setSelected(i)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm",
                i === selected ? "border-sea bg-sea/15 text-sea" : "border-border text-muted-foreground",
              )}
            >
              Fichas de <span className="font-numeric">{r.chip}</span>
            </button>
          ))}
        </div>
      )}
      <RuleCard key={rule.chip} rule={rule} />
    </section>
  );
}

function RuleCard({ rule }: { rule: ColorUpRule }) {
  const inputId = useId();
  const [raw, setRaw] = useState("");
  const ratio = colorUpRatio(rule);
  const half = formatNumber(rule.to / 2);
  const count = raw === "" ? null : Number(raw);
  const valid = count !== null && Number.isInteger(count) && count >= 0 && count <= 9999;
  const result = valid ? colorUpChips(count, rule) : null;

  return (
    <div className="flex flex-col gap-3">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-foam">
        <span className="font-numeric">{ratio}</span> × <Chip value={rule.chip} size="xs" /> =
        <span className="font-numeric">1</span> × <Chip value={rule.to} size="xs" />
      </p>
      <p className="text-sm text-muted-foreground">
        A sobra que vale <span className="font-numeric">{half}</span> ou mais vira uma ficha de{" "}
        <span className="font-numeric">{rule.to}</span>; menos que isso, se perde. Ninguém é eliminado por sobra.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <label htmlFor={inputId} className="flex flex-col gap-1.5 text-sm text-foam">
          <span>
            Quantas fichas de <span className="font-numeric">{rule.chip}</span> você tem?
          </span>
          <Input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={0}
            max={9999}
            step={1}
            placeholder="0"
            value={raw}
            onChange={(e) => setRaw(e.currentTarget.value)}
            className="w-28 font-numeric text-lg"
          />
        </label>
        <output htmlFor={inputId} aria-live="polite" className="flex min-h-10 items-center gap-2 text-foam">
          {result && (
            <>
              <span aria-hidden>→</span>
              <span className="font-numeric text-2xl text-sea">{result.newChips}</span>
              <span>×</span>
              <Chip value={rule.to} size="sm" />
            </>
          )}
        </output>
      </div>
      {result && result.leftover !== "none" && (
        <p className="text-sm text-muted-foreground">
          <span className="font-numeric">{result.exactChips}</span> fechada{result.exactChips === 1 ? "" : "s"} + sobra de{" "}
          <span className="font-numeric">{result.leftoverValue}</span>
          {result.leftover === "rounded_up"
            ? ` (≥ ${half}): ganha mais uma.`
            : ` (< ${half}): a sobra se perde.`}
          {result.newChips === 0 && " Se forem as únicas fichas do jogador, ele fica com 1."}
        </p>
      )}
      {raw !== "" && !valid && <p className="text-sm text-red">Informe um número inteiro de fichas.</p>}
    </div>
  );
}
