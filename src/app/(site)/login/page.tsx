import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

export default function LoginPage() {
  return (
    <section className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl tracking-wide">Área do admin</h1>
        <p className="text-muted-foreground">
          Enviamos um link mágico para o seu e-mail. O resto da galera não precisa de login.
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-surface p-5">
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </section>
  );
}
