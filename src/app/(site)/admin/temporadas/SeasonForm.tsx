"use client";

import { useActionState, useState } from "react";

import { FieldError, FormMessage } from "@/components/forms/FieldError";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { INITIAL_ACTION_STATE, type ActionState } from "@/lib/validation/form";

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  defaults: { name: string; startsOn: string; endsOn: string | null; fundPct: number; rebuyPenalty: number };
  submitLabel: string;
};

export function SeasonForm({ action, defaults, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, INITIAL_ACTION_STATE);
  const errors = state.fieldErrors ?? {};
  // Controlados: o reset do formulário após a action não pode apagar o que foi digitado.
  const [values, setValues] = useState({
    name: defaults.name,
    startsOn: defaults.startsOn,
    endsOn: defaults.endsOn ?? "",
    fundPct: String(defaults.fundPct).replace(".", ","),
    rebuyPenalty: String(defaults.rebuyPenalty).replace(".", ","),
  });
  const bind = (name: keyof typeof values) => ({
    value: values[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = e.currentTarget.value;
      setValues((prev) => ({ ...prev, [name]: v }));
    },
  });

  const field = (name: string, label: React.ReactNode, input: React.ReactElement) => (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      {input}
      <FieldError id={`${name}-error`} errors={errors[name]} />
    </div>
  );
  const aria = (name: string) => ({
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {field("name", "Nome", <Input id="name" name="name" required maxLength={60} {...bind("name")} placeholder="Temporada 2027" {...aria("name")} />)}
      <div className="grid gap-5 sm:grid-cols-2">
        {field("startsOn", "Início", <Input id="startsOn" name="startsOn" type="date" required {...bind("startsOn")} {...aria("startsOn")} />)}
        {field(
          "endsOn",
          <>
            Fim <span className="font-normal text-muted-foreground">(opcional)</span>
          </>,
          <Input id="endsOn" name="endsOn" type="date" {...bind("endsOn")} {...aria("endsOn")} />,
        )}
      </div>
      {field(
        "fundPct",
        "Caixinha da temporada (% do pote de cada etapa)",
        <Input
          id="fundPct"
          name="fundPct"
          inputMode="decimal"
          required
          {...bind("fundPct")}
          className="font-numeric sm:w-32"
          {...aria("fundPct")}
        />,
      )}
      {field(
        "rebuyPenalty",
        "Penalidade de rebuy (pontos descontados por rebuy na etapa)",
        <Input
          id="rebuyPenalty"
          name="rebuyPenalty"
          inputMode="decimal"
          required
          {...bind("rebuyPenalty")}
          className="font-numeric sm:w-32"
          {...aria("rebuyPenalty")}
        />,
      )}
      <FormMessage ok={state.ok} message={state.message} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Salvando…" : submitLabel}
      </Button>
    </form>
  );
}
