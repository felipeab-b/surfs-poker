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

/**
 * Converte um valor digitado em reais para centavos.
 * Aceita "20", "20,5", "20,50", "R$ 1.000,00" e "20.50". Retorna `null` se inválido.
 */
export function parseBRLToCents(input: string): number | null {
  let s = input.replace(/R\$/i, "").replace(/\s/g, "");
  if (s === "") return null;
  if (s.includes(",")) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, "");
  }
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

/** 2000 → "20,00" (para preencher inputs de dinheiro). */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}
