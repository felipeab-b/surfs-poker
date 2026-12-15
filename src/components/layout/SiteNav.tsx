"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Ranking" },
  { href: "/etapas", label: "Etapas" },
  { href: "/ranking/geral", label: "Geral" },
  { href: "/regras", label: "Regras" },
] as const;

function isActive(href: string, pathname: string | null) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Lista de links; sem `pathname` (fallback do Suspense) nenhum fica destacado. */
export function NavList({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Principal">
      <ul className="flex items-center gap-1">
        {LINKS.map(({ href, label }) => {
          const active = isActive(href, pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:px-3",
                  active && "text-gold",
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Menu com a página atual destacada (usePathname exige Suspense em rotas dinâmicas). */
export function SiteNav() {
  return <NavList pathname={usePathname()} />;
}
