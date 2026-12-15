"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { INITIAL_ACTION_STATE, type ActionState } from "@/lib/validation/form";

/** Botão de excluir com confirmação; mostra o erro da action (ex.: registro em uso). */
export function DeleteButton({
  action,
  confirmText,
  label = "Excluir",
}: {
  action: () => Promise<ActionState>;
  confirmText: string;
  label?: string;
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
      <Button type="submit" variant="outline" disabled={pending} className="self-start border-red/50 text-red hover:bg-red/10">
        {pending ? "Excluindo…" : label}
      </Button>
      {state.message && (
        <p role="alert" className="text-sm text-red">
          {state.message}
        </p>
      )}
    </form>
  );
}
