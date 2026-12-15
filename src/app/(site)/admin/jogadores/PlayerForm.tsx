"use client";

import { useActionState, useState } from "react";

import { AvatarField } from "@/components/forms/AvatarField";
import { FieldError, FormMessage } from "@/components/forms/FieldError";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { INITIAL_ACTION_STATE, type ActionState } from "@/lib/validation/form";

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  defaults?: { name: string; nickname: string | null; avatarUrl: string | null };
  submitLabel: string;
};

export function PlayerForm({ action, defaults, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState(action, INITIAL_ACTION_STATE);
  const [name, setName] = useState(defaults?.name ?? "");
  const [nickname, setNickname] = useState(defaults?.nickname ?? "");
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <AvatarField name={name} currentUrl={defaults?.avatarUrl ?? null} errors={errors.avatar} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome</Label>
        <Input
          id="name"
          name="name"
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "name-error" : undefined}
        />
        <FieldError id="name-error" errors={errors.name} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="nickname">
          Apelido <span className="font-normal text-muted-foreground">(opcional)</span>
        </Label>
        <Input
          id="nickname"
          name="nickname"
          maxLength={30}
          value={nickname}
          onChange={(e) => setNickname(e.currentTarget.value)}
          aria-invalid={!!errors.nickname}
          aria-describedby={errors.nickname ? "nickname-error" : undefined}
        />
        <FieldError id="nickname-error" errors={errors.nickname} />
      </div>
      <FormMessage ok={state.ok} message={state.message} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Salvando…" : submitLabel}
      </Button>
    </form>
  );
}
