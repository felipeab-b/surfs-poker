import Link from "next/link";

import { Logo } from "@/components/brand/Logo";
import { Wave } from "@/components/brand/Wave";

import { SiteNav } from "./SiteNav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-night/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label="Surfs Poker: início" className="shrink-0 rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
          <Logo />
        </Link>
        <SiteNav />
      </div>
      <Wave variant="line" className="h-3" />
    </header>
  );
}
