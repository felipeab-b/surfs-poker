"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { INITIAL_ACTION_STATE } from "@/lib/validation/form";

import { sendMagicLink } from "./actions";

export function LoginForm() {
  const params = useSearchParams();
  const [state, action, pending] = useActionState(sendMagicLink, INITIAL_ACTION_STATE);
  const linkError = params.get("erro") === "link";

  if (state.ok) {
    return (
      <p role="status" className="rounded-2xl border border-sea/40 bg-sea/10 p-4 text-foreground">
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={params.get("next") ?? ""} />
      {linkError && (
        <p role="alert" className="rounded-xl border border-red/40 bg-red/10 p-3 text-sm">
          O link expirou ou já foi usado. Peça outro.
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          placeholder="voce@exemplo.com"
          aria-invalid={!!state.fieldErrors?.email}
          aria-describedby={state.fieldErrors?.email ? "email-error" : undefined}
        />
        {state.fieldErrors?.email && (
          <p id="email-error" className="text-sm text-red">
            {state.fieldErrors.email[0]}
          </p>
        )}
      </div>
      {state.message && !state.ok && (
        <p role="alert" className="text-sm text-red">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Enviando…" : "Enviar link de acesso"}
      </Button>
    </form>
  );
}
