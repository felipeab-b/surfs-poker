import { getChipColor, type ChipColorMap } from "@/lib/poker/chipColors";
import { cn } from "@/lib/utils";

const SIZES = { xs: 20, sm: 28, md: 44, lg: 64, xl: 96 } as const;
export type ChipSize = keyof typeof SIZES;

/** Listras da borda: 8 blocos de cor (repeating-conic-gradient). */
const STRIPES = 8;

interface ChipProps {
  value: number;
  size?: ChipSize;
  /** Cores do kit físico; padrão em lib/poker/chipColors.ts. */
  colors?: ChipColorMap;
  className?: string;
}

/** Ficha de poker em CSS: círculo, borda listrada e valor no centro. */
export function Chip({ value, size = "md", colors, className }: ChipProps) {
  const color = getChipColor(value, colors);
  const px = SIZES[size];
  const step = 360 / (STRIPES * 2);

  return (
    <span
      role="img"
      aria-label={`Ficha de ${value} (${color.name})`}
      className={cn("relative inline-grid shrink-0 place-items-center rounded-full", className)}
      style={{
        width: px,
        height: px,
        background: `repeating-conic-gradient(from ${step / 2}deg, ${color.base} 0deg ${step}deg, ${color.stripe} ${step}deg ${step * 2}deg)`,
        boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.35), 0 2px 4px rgb(0 0 0 / 0.45)",
      }}
    >
      <span
        aria-hidden
        className="absolute rounded-full"
        style={{
          inset: "15%",
          background: color.base,
          border: `${Math.max(1, px / 32)}px dashed ${color.stripe}`,
          boxShadow: "0 0 0 1px rgb(0 0 0 / 0.25)",
        }}
      />
      <span
        aria-hidden
        className="relative font-numeric leading-none font-semibold"
        style={{ color: color.text, fontSize: px * (String(value).length > 2 ? 0.24 : 0.3) }}
      >
        {value}
      </span>
    </span>
  );
}

/** "10 × ●25": quantidade de fichas de um valor. */
export function ChipCount({
  value,
  count,
  size = "sm",
  colors,
  className,
}: ChipProps & { count: number }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-numeric text-foreground", className)}>
      <span className="text-lg">{count}</span>
      <span className="text-muted-foreground">×</span>
      <Chip value={value} size={size} colors={colors} />
    </span>
  );
}
