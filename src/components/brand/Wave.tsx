import { cn } from "@/lib/utils";

// O SVG tem 200% da largura e um número par de períodos: animando translateX(−50%) o loop é contínuo.
const WIDTH = 2880;
const PERIODS = 4;

/** Senoide aproximada por cúbicas; `up` define se começa subindo (crista) ou descendo. */
function wavePath(up: boolean): string {
  const half = WIDTH / PERIODS / 2;
  let d = "M0 24";
  for (let i = 0; i < PERIODS * 2; i++) {
    const x = i * half;
    const peak = (i % 2 === 0) === up ? 4 : 44;
    d += ` C${x + half / 3} ${peak} ${x + (2 * half) / 3} ${peak} ${x + half} 24`;
  }
  return d;
}

const CREST = wavePath(true);
const TROUGH = wavePath(false);
const closed = (d: string) => `${d} L2880 48 L0 48 Z`;

interface WaveProps {
  /** `fill`: divisor preenchido (base do timer). `line`: linhas finas (rodapé do header). */
  variant?: "fill" | "line";
  animated?: boolean;
  /** Cor das ondas (qualquer cor CSS). */
  color?: string;
  className?: string;
}

/**
 * Divisor de onda da marca. Animação lenta de translateX (~20s);
 * `prefers-reduced-motion` desliga.
 */
export function Wave({ variant = "fill", animated = true, color = "var(--sea)", className }: WaveProps) {
  const layer = (d: string, slow: boolean, style: React.SVGProps<SVGPathElement>) => (
    <svg
      viewBox="0 0 2880 48"
      preserveAspectRatio="none"
      className={cn(
        "absolute inset-y-0 left-0 h-full w-[200%]",
        animated && (slow ? "animate-wave-slow" : "animate-wave"),
        "motion-reduce:animate-none",
      )}
    >
      <path d={d} {...style} />
    </svg>
  );

  return (
    <div aria-hidden className={cn("pointer-events-none relative h-6 w-full overflow-hidden", className)}>
      {variant === "fill" ? (
        <>
          {layer(closed(TROUGH), true, { fill: color, fillOpacity: 0.18 })}
          {layer(closed(CREST), false, { fill: color, fillOpacity: 0.35 })}
        </>
      ) : (
        <>
          {layer(TROUGH, true, { fill: "none", stroke: color, strokeOpacity: 0.25, strokeWidth: 1.5, vectorEffect: "non-scaling-stroke" })}
          {layer(CREST, false, { fill: "none", stroke: color, strokeOpacity: 0.6, strokeWidth: 1.5, vectorEffect: "non-scaling-stroke" })}
        </>
      )}
    </div>
  );
}
