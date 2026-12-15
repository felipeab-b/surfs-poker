import Link from "next/link";

import { signOut } from "../login/actions";

const TABS = [
  { href: "/admin/jogadores", label: "Jogadores" },
  { href: "/admin/temporadas", label: "Temporadas" },
  { href: "/etapas/nova", label: "Nova etapa" },
] as const;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Admin" className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium hover:border-sea/50"
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <form action={signOut}>
          <button type="submit" className="text-sm text-muted-foreground hover:text-foreground">
            Sair
          </button>
        </form>
      </div>
      {children}
    </div>
  );
}
