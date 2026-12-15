import { cn } from "@/lib/utils";

const PATH = (() => {
  // 8 ondas em 0–800, linha central y=12.
  let d = "M0 12";
  for (let i = 0; i < 16; i++) {
    const x = i * 50;
    const peak = i % 2 === 0 ? 3 : 21;
    d += ` C${x + 17} ${peak} ${x + 33} ${peak} ${x + 50} 12`;
  }
  return d;
})();

/** Barra de progresso do nível em forma de onda (--sea sobre trilho apagado). */
export function WaveProgress({ progress, className, tone = "sea" }: { progress: number; className?: string; tone?: "sea" | "red" }) {
  const pct = Math.min(100, Math.max(0, progress * 100));
  return (
    <div
      role="progressbar"
      aria-label="Progresso do nível"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn("relative h-6 w-full", className)}
    >
      <svg viewBox="0 0 800 24" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
        <path d={PATH} fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth={4} vectorEffect="non-scaling-stroke" className="text-foam" />
      </svg>
      <svg
        viewBox="0 0 800 24"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full transition-[clip-path] duration-1000 ease-linear"
        style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}
        aria-hidden
      >
        <path
          d={PATH}
          fill="none"
          stroke={tone === "red" ? "var(--red)" : "var(--sea)"}
          strokeWidth={4}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
