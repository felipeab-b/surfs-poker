import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * Logo "Surfs Poker": espada-onda (public/brand/icon.svg) + wordmark em Bebas Neue.
 * O wordmark é HTML (não o <text> do logo.svg) porque SVG em <img> não carrega as
 * fontes da página e o texto sairia com fonte errada e cortado.
 */
export function Logo({
  className,
  iconSize = 40,
  wordmarkClassName,
}: {
  className?: string;
  iconSize?: number;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Image src="/brand/icon.svg" alt="" width={Math.round(iconSize * (112 / 120))} height={iconSize} priority unoptimized />
      <span aria-hidden className={cn("flex flex-col font-display leading-none", wordmarkClassName)} style={{ fontSize: iconSize * 0.62 }}>
        <span className="tracking-[0.06em] text-foam">SURFS</span>
        <span
          className="bg-linear-to-b from-[#F6D27A] to-gold-deep bg-clip-text pl-[0.08em] tracking-[0.42em] text-transparent"
          style={{ fontSize: "0.5em", marginTop: "0.12em" }}
        >
          POKER
        </span>
      </span>
      <span className="sr-only">Surfs Poker</span>
    </span>
  );
}
