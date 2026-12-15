import Image from "next/image";

import { cn } from "@/lib/utils";

/** Avatar do jogador; sem foto usa a espada-onda (public/brand/icon.svg). */
export function PlayerAvatar({
  name,
  url,
  size = 40,
  className,
}: {
  name: string;
  url: string | null;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn("relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-surface-2", className)}
      style={{ width: size, height: size }}
    >
      {url ? (
        <Image src={url} alt={name} width={size} height={size} unoptimized className="size-full object-cover" />
      ) : (
        <Image src="/brand/icon.svg" alt={name} width={size * 0.55} height={size * 0.6} unoptimized className="opacity-80" />
      )}
    </span>
  );
}
