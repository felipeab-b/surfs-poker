"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { INITIAL_ACTION_STATE, type ActionState } from "@/lib/validation/form";

/** Botão dourado de encerrar a temporada, com confirmação (não dá para desfazer). */
export function CloseSeasonButton({
  action,
  confirmText,
  disabled,
}: {
  action: () => Promise<ActionState>;
  confirmText: string;
  disabled?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_ACTION_STATE);

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
      className="flex flex-col gap-2"
    >
      <Button
        type="submit"
        variant="outline"
        disabled={disabled || pending || state.ok}
        className="self-start border-gold/60 text-gold hover:bg-gold/10"
      >
        {pending ? "Encerrando…" : "Encerrar temporada e pagar caixinha"}
      </Button>
      {state.message && (
        <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm text-sea" : "text-sm text-red"}>
          {state.message}
        </p>
      )}
    </form>
  );
}
