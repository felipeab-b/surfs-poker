import { ShieldCheck } from "lucide-react";
import Link from "next/link";

import { getAdmin } from "@/lib/auth";

/** Atalho para a área de admin; só aparece para o admin logado. */
export async function AdminLink() {
  const admin = await getAdmin();
  if (!admin) return null;
  return (
    <Link
      href="/admin"
      aria-label="Área do admin"
      title="Área do admin"
      className="grid size-9 place-items-center rounded-lg text-gold hover:bg-surface-2 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <ShieldCheck className="size-5" />
    </Link>
  );
}
