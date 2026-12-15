"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { safeNext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { text, type ActionState } from "@/lib/validation/form";

const loginSchema = z.object({ email: z.email("Informe um e-mail válido.") });

async function siteOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function sendMagicLink(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({ email: text(formData, "email").trim() });
  if (!parsed.success) return { ok: false, fieldErrors: { email: ["Informe um e-mail válido."] } };

  const next = safeNext(text(formData, "next"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      // Só admins já cadastrados no Supabase recebem link; ninguém cria conta por aqui.
      shouldCreateUser: false,
      emailRedirectTo: `${await siteOrigin()}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  if (error?.status === 429) {
    return { ok: false, message: "Muitas tentativas. Espere alguns minutos e tente de novo." };
  }
  // Mesmo sem conta, a resposta é igual: não revela quais e-mails existem.
  return {
    ok: true,
    message: "Se esse e-mail for de um admin, o link de acesso chega em instantes. Abra no mesmo navegador.",
  };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
