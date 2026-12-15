const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

/** 2000 → "R$ 20,00". Dinheiro é sempre guardado em centavos. */
export function formatCents(cents: number): string {
  return brl.format(cents / 100).replace(/ /g, " ");
}

/** Variação com sinal: +R$ 56,00 / −R$ 40,00 / R$ 0,00. */
export function formatSignedCents(cents: number): string {
  if (cents === 0) return formatCents(0);
  return `${cents > 0 ? "+" : "−"}${formatCents(Math.abs(cents))}`;
}

/** 1820 → "1.820"; 15.14 → "15,14". */
export function formatNumber(value: number): string {
  return decimal.format(value);
}

/** 65_000 ms → "01:05". Acima de 1 h: "1:05:00". */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mmss = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return h > 0 ? `${h}:${mmss}` : mmss;
}
