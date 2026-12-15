"use client";

import { useEffect, useRef, useState } from "react";

import { formatNumber } from "@/lib/format";
import { niceCeil, type ProgressPoint } from "@/lib/poker/progress";

const HEIGHT = 220;
const M = { top: 16, right: 56, bottom: 28, left: 36 };
const TICKS = 4;
// Tokens da marca (o SVG precisa dos valores; ver globals.css).
const SEA = "#1FB5A8";
const SURFACE = "#0E1626";
const GRID = "#22304D";
const MUTED = "#8A93A6";
const FOAM = "#F2EEE3";

const dayMonth = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
const fmtDate = (d: string) => dayMonth.format(new Date(`${d}T00:00:00Z`));

/**
 * Evolução dos pontos acumulados na temporada (uma série: sem legenda).
 * Crosshair + tooltip no hover e nas setas do teclado; a tabela abaixo traz os mesmos valores.
 */
export function PointsChart({ points, label }: { points: ProgressPoint[]; label: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => entry && setWidth(Math.max(280, entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = points.length;
  const max = niceCeil(Math.max(...points.map((p) => p.total), 0));
  const plotW = width - M.left - M.right;
  const plotH = HEIGHT - M.top - M.bottom;
  const x = (i: number) => M.left + (n === 1 ? plotW / 2 : (i * plotW) / (n - 1));
  const y = (v: number) => M.top + plotH - (v / max) * plotH;

  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.total).toFixed(1)}`).join(" ");
  const area = n > 1 ? `${line} L${x(n - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z` : "";

  // No máximo ~6 rótulos de data, sempre o primeiro e o último.
  const step = Math.max(1, Math.ceil(n / 6));
  const xLabels = points.map((_, i) => i).filter((i) => i === 0 || i === n - 1 || (i % step === 0 && n - 1 - i >= step / 2));

  const indexAt = (clientX: number) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect || n === 0) return null;
    const px = clientX - rect.left;
    if (n === 1) return 0;
    return Math.min(n - 1, Math.max(0, Math.round(((px - M.left) / plotW) * (n - 1))));
  };

  const last = points[n - 1];
  const hovered = active !== null ? points[active] : null;

  return (
    <figure className="flex flex-col gap-3">
      <div
        ref={wrapRef}
        className="relative touch-pan-y rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        tabIndex={0}
        role="group"
        aria-label={`${label}. Use as setas para ver cada etapa.`}
        onPointerMove={(e) => setActive(indexAt(e.clientX))}
        onPointerDown={(e) => setActive(indexAt(e.clientX))}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") setActive((a) => Math.min(n - 1, (a ?? -1) + 1));
          else if (e.key === "ArrowLeft") setActive((a) => Math.max(0, (a ?? n) - 1));
          else if (e.key === "Escape") setActive(null);
          else return;
          e.preventDefault();
        }}
      >
        <svg width="100%" viewBox={`0 0 ${width} ${HEIGHT}`} className="block h-auto" aria-hidden>
          {/* Grade recessiva */}
          {Array.from({ length: TICKS + 1 }, (_, t) => {
            const v = (max / TICKS) * t;
            return (
              <g key={t}>
                <line x1={M.left} x2={width - M.right} y1={y(v)} y2={y(v)} stroke={GRID} strokeWidth={1} />
                <text x={M.left - 8} y={y(v)} dy="0.32em" textAnchor="end" fontSize={11} fill={MUTED} className="font-numeric">
                  {formatNumber(v)}
                </text>
              </g>
            );
          })}
          {xLabels.map((i) => (
            <text key={i} x={x(i)} y={HEIGHT - 8} textAnchor="middle" fontSize={11} fill={MUTED} className="font-numeric">
              {fmtDate(points[i]!.date)}
            </text>
          ))}

          {area && <path d={area} fill={SEA} fillOpacity={0.1} />}
          {n > 1 && <path d={line} fill="none" stroke={SEA} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}

          {active !== null && (
            <line x1={x(active)} x2={x(active)} y1={M.top} y2={M.top + plotH} stroke={MUTED} strokeWidth={1} />
          )}

          {points.map((p, i) =>
            p.earned === null ? (
              // Não jogou: marcador vazado (o acumulado fica parado).
              <circle key={p.eventId} cx={x(i)} cy={y(p.total)} r={3.5} fill={SURFACE} stroke={MUTED} strokeWidth={1.5} />
            ) : (
              <circle
                key={p.eventId}
                cx={x(i)}
                cy={y(p.total)}
                r={i === active ? 6 : 4}
                fill={SEA}
                stroke={SURFACE}
                strokeWidth={2}
              />
            ),
          )}

          {last && (
            <text x={x(n - 1) + 10} y={y(last.total)} dy="0.32em" fontSize={13} fill={FOAM} className="font-numeric">
              {formatNumber(last.total)}
            </text>
          )}
        </svg>

        {hovered && active !== null && (
          <div
            role="status"
            className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-xl border border-border bg-surface-2 px-3 py-2 text-xs shadow-lg"
            style={
              x(active) > width / 2
                ? { right: width - x(active) + 12 }
                : { left: x(active) + 12 }
            }
          >
            <p className="font-numeric text-base text-foam">{formatNumber(hovered.total)} pts</p>
            <p className="text-muted-foreground">
              {fmtDate(hovered.date)} ·{" "}
              {hovered.earned === null
                ? "não jogou"
                : `${hovered.position}º lugar · +${formatNumber(hovered.earned)}`}
            </p>
            {hovered.rank !== null && <p className="text-muted-foreground">{hovered.rank}º no ranking</p>}
          </div>
        )}
      </div>

      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2 rounded-full bg-sea" /> jogou
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2 rounded-full border border-muted-foreground" /> não jogou
        </span>
      </figcaption>

      <details className="text-sm">
        <summary className="cursor-pointer text-sea">Ver em tabela</summary>
        <table className="mt-2 w-full text-left">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="py-1 font-normal">Etapa</th>
              <th className="py-1 font-normal">Resultado</th>
              <th className="py-1 text-right font-normal">Pontos</th>
              <th className="py-1 text-right font-normal">Acumulado</th>
              <th className="py-1 text-right font-normal">Ranking</th>
            </tr>
          </thead>
          <tbody className="font-numeric">
            {points.map((p) => (
              <tr key={p.eventId} className="border-t border-border">
                <td className="py-1">{fmtDate(p.date)}</td>
                <td className="py-1">{p.position === null ? "—" : `${p.position}º`}</td>
                <td className="py-1 text-right">{p.earned === null ? "—" : `+${formatNumber(p.earned)}`}</td>
                <td className="py-1 text-right">{formatNumber(p.total)}</td>
                <td className="py-1 text-right">{p.rank === null ? "—" : `${p.rank}º`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
