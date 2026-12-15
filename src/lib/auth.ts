import "server-only";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type AdminContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  email: string | null;
};

/** Admin logado, ou `null` (sem sessão ou não está na tabela admins). */
export async function getAdmin(): Promise<AdminContext | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error || !isAdmin) return null;

  return { supabase, userId: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
}

/** Para páginas: manda para o login se não for admin. */
export async function requireAdmin(next?: string): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!admin) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return admin;
}

/**
 * Para Server Actions (são endpoints públicos via POST): lança se não for admin.
 * A RLS do banco também barra, isto é a primeira linha de defesa.
 */
export async function assertAdmin(): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!admin) throw new Error("Acesso negado: faça login como admin.");
  return admin;
}

/** Só aceita caminhos internos (evita open redirect em ?next=). */
export function safeNext(next: string | null | undefined, fallback = "/admin"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
