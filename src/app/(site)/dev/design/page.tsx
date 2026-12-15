import type { Metadata } from "next";

import { Chip, ChipCount } from "@/components/brand/Chip";
import { FeltBackground } from "@/components/brand/FeltBackground";
import { Wave } from "@/components/brand/Wave";
import { Button } from "@/components/ui/button";
import { formatCents, formatNumber, formatSignedCents } from "@/lib/format";
import { buildLevels } from "@/lib/poker/blinds";
import { CHIP_VALUES, computeChipSetup } from "@/lib/poker/chips";
import { DEFAULT_KIT_COLORS } from "@/lib/poker/chipColors";

import { ClockDemo } from "./ClockDemo";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

const PALETTE = [
  { token: "--night", hex: "#070B14", use: "Fundo da página" },
  { token: "--surface", hex: "#0E1626", use: "Cards" },
  { token: "--surface-2", hex: "#15203A", use: "Cards elevados, inputs, hover" },
  { token: "--border", hex: "#22304D", use: "Bordas sutis" },
  { token: "--felt", hex: "#0B5D4B", use: "Feltro: etapa ao vivo, mesa" },
  { token: "--sea", hex: "#1FB5A8", use: "Links, foco, progresso, ondas, ganhos" },
  { token: "--gold", hex: "#E8B84A", use: "Botão primário, 1º lugar, pote, R$" },
  { token: "--gold-deep", hex: "#C8922E", use: "Gradiente/hover do dourado" },
  { token: "--foam", hex: "#F2EEE3", use: "Texto principal" },
  { token: "--muted", hex: "#8A93A6", use: "Texto secundário" },
  { token: "--red", hex: "#E0463C", use: "Eliminações, perigo, perdas, ♥♦" },
  { token: "--silver", hex: "#C9D1DC", use: "2º lugar" },
  { token: "--bronze", hex: "#C47A45", use: "3º lugar" },
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-display text-3xl tracking-wide text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function Card({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`rounded-2xl border border-border bg-surface p-5 ${className}`}>{children}</div>;
}

const setup = computeChipSetup({ kits: 2, players: 4 });
const levels = buildLevels({ stack: setup.stack });
const current = levels[1]!;
const next = levels[2]!;

const PODIUM = [
  { place: 2, name: "Bia", points: 36.28, color: "text-silver", border: "border-silver/60", height: "h-28" },
  { place: 1, name: "Ana", points: 52.07, color: "text-gold", border: "border-gold glow-gold", height: "h-36" },
  { place: 3, name: "Caio", points: 30.55, color: "text-bronze", border: "border-bronze/60", height: "h-24" },
] as const;

export default function DesignPage() {
  return (
    <div className="flex flex-col gap-12 pb-10">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium text-sea">/dev/design</p>
        <h1 className="font-display text-5xl tracking-wide">Design system</h1>
        <p className="max-w-prose text-muted-foreground">
          Tudo da seção &quot;Identidade visual&quot; do CLAUDE.md num lugar só, para validar cores, fontes e componentes.
        </p>
      </header>

      <Section title="Cores">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {PALETTE.map((c) => (
            <div key={c.token} className="overflow-hidden rounded-2xl border border-border bg-surface">
              <div className="h-16 border-b border-border" style={{ background: `var(${c.token})` }} />
              <div className="flex flex-col gap-0.5 p-3">
                <code className="text-sm text-foreground">{c.token}</code>
                <span className="font-numeric text-xs text-muted-foreground">{c.hex}</span>
                <span className="text-xs text-muted-foreground">{c.use}</span>
              </div>
            </div>
          ))}
        </div>
        <Card className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <span>
            Ganhos: <span className="font-numeric text-sea">{formatSignedCents(5600)}</span>
          </span>
          <span>
            Perdas: <span className="font-numeric text-red">{formatSignedCents(-4000)}</span>
          </span>
          <span>
            Valores: <span className="font-numeric text-gold">{formatCents(10_800)}</span>
          </span>
          <a href="#tipografia" className="text-sea underline-offset-4 hover:underline">
            Link em verde-água
          </a>
        </Card>
      </Section>

      <Section title="Tipografia">
        <div id="tipografia" className="grid gap-3 md:grid-cols-3">
          <Card className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">Bebas Neue · títulos, nomes no pódio, níveis</span>
            <span className="font-display text-5xl tracking-wide">NÍVEL 5</span>
            <span className="font-display text-2xl tracking-wide text-gold">SURFOU A MESA INTEIRA</span>
          </Card>
          <Card className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">Inter · texto corrido e UI</span>
            <p>
              Ana caiu na 4ª posição 🌊. Acordo fechado. Bora contar as fichas.
            </p>
            <p className="text-sm text-muted-foreground">Texto secundário em --muted.</p>
          </Card>
          <Card className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">Oswald tabular · todos os números</span>
            <span className="font-numeric text-5xl">
              <ClockDemo />
            </span>
            <span className="font-numeric text-xl text-muted-foreground">
              {formatNumber(1820)} fichas · {formatNumber(15.14)} pts
            </span>
          </Card>
        </div>
        <Card className="flex flex-wrap items-end gap-8">
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">tabular-nums (largura fixa)</span>
            <span className="font-numeric text-4xl">
              <ClockDemo startMs={11_000} />
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">proporcional (pula, não usar)</span>
            <span className="font-numeric text-4xl">
              <ClockDemo startMs={11_000} tabular={false} />
            </span>
          </div>
        </Card>
      </Section>

      <Section title="Botões">
        <Card className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">Dourado é acento: no máximo 1 botão dourado por tela.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button>Finalizar etapa</Button>
            <Button variant="secondary">Rebuy</Button>
            <Button variant="outline">Desfazer</Button>
            <Button variant="ghost">Cancelar</Button>
            <Button variant="destructive">Eliminar</Button>
            <Button variant="link">Ver estrutura</Button>
            <Button variant="secondary" disabled>
              Rebuys esgotados
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm">
              Pequeno
            </Button>
            <Button variant="secondary" size="lg">
              Grande
            </Button>
          </div>
        </Card>
      </Section>

      <Section title="Fichas">
        <Card className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end gap-6">
            {DEFAULT_KIT_COLORS.map((c) => (
              <div key={c.value} className="flex flex-col items-center gap-2">
                <Chip value={c.value} size="lg" />
                <span className="text-xs text-muted-foreground">{c.name}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-4">
            {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
              <Chip key={size} value={25} size={size} />
            ))}
          </div>
        </Card>
        <Card className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            Exemplo real (lib/poker): 2 kits, 4 jogadores, 4 rebuys reservados
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            {CHIP_VALUES.map((value) => (
              <ChipCount key={value} value={value} count={setup.chipsPerColor} />
            ))}
          </div>
          <div className="flex flex-wrap gap-8 font-numeric">
            <span>
              <span className="text-muted-foreground">Stack </span>
              <span className="text-2xl">{formatNumber(setup.stack)}</span>
            </span>
            <span>
              <span className="text-muted-foreground">Rebuys disponíveis </span>
              <span className="text-2xl">{setup.availableRebuys}</span>
            </span>
          </div>
        </Card>
      </Section>

      <Section title="Ondas">
        <Card className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">variant=&quot;line&quot; (rodapé do header)</span>
            <Wave variant="line" className="h-3" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">variant=&quot;fill&quot; (base do timer)</span>
            <Wave className="h-12" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">dourada, sem animação</span>
            <Wave className="h-8" color="var(--gold)" animated={false} />
          </div>
          <p className="text-xs text-muted-foreground">Com &quot;reduzir movimento&quot; ativo no sistema, as ondas ficam paradas.</p>
        </Card>
      </Section>

      <Section title="Feltro · prévia do timer">
        <FeltBackground className="overflow-hidden rounded-2xl border border-border">
          <div className="flex flex-col items-center gap-4 px-4 pt-8 text-center">
            <span className="font-display text-3xl tracking-widest text-foam/80">NÍVEL {current.number}</span>
            <span className="font-numeric text-blinds text-foam">
              {current.smallBlind}/{current.bigBlind}
            </span>
            <span className="font-numeric text-6xl text-foam">
              <ClockDemo startMs={14 * 60_000 + 32_000} />
            </span>
            <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-night/40">
              <div className="h-full w-[27%] rounded-full bg-sea" />
            </div>
            <span className="text-muted-foreground">
              Próximo: <span className="font-numeric">{next.smallBlind}/{next.bigBlind}</span>
            </span>
            <div className="flex flex-wrap justify-center gap-4 pb-2">
              <div className="glow-gold rounded-2xl bg-night/50 px-5 py-3">
                <span className="block text-xs text-muted-foreground">Pote</span>
                <span className="font-numeric text-3xl text-gold">{formatCents(12_000)}</span>
              </div>
              <div className="rounded-2xl border border-border bg-night/50 px-5 py-3">
                <span className="block text-xs text-muted-foreground">Jogadores restantes</span>
                <span className="font-numeric text-3xl">3/4</span>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <span className="rounded-full border border-gold/50 bg-gold/15 px-4 py-1.5 font-display text-xl tracking-wide text-gold">
                ÚLTIMO NÍVEL DE REBUY
              </span>
              <span className="rounded-full border border-sea/50 bg-sea/15 px-4 py-1.5 font-display text-xl tracking-wide text-sea">
                {current.colorUpLabel ?? "COLOR UP: retirem as fichas de 1"}
              </span>
            </div>
            <span className="font-numeric text-4xl text-red motion-safe:animate-pulse">00:42</span>
            <span className="text-xs text-foam/60">Último minuto: relógio pulsa em vermelho</span>
          </div>
          <Wave className="mt-4 h-14" />
        </FeltBackground>
      </Section>

      <Section title="Pódio">
        <div className="grid grid-cols-3 items-end gap-3">
          {PODIUM.map((p) => (
            <div key={p.place} className="flex flex-col items-center gap-2">
              <span className={`font-display text-2xl tracking-wide ${p.color}`}>{p.name}</span>
              <div
                className={`flex w-full flex-col items-center justify-center rounded-2xl border bg-surface ${p.border} ${p.height}`}
              >
                <span className={`font-numeric text-4xl ${p.color}`}>{p.place}º</span>
                <span className="font-numeric text-sm text-muted-foreground">{formatNumber(p.points)} pts</span>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Cards">
        <div className="grid gap-3 sm:grid-cols-2">
          <Card>
            <span className="text-sm text-muted-foreground">surface · rounded-2xl · borda 1px</span>
            <p className="mt-2 font-numeric text-3xl text-gold">{formatCents(4_620)}</p>
            <p className="text-sm text-muted-foreground">Caixinha da temporada</p>
          </Card>
          <div className="rounded-2xl border border-border bg-surface-2 p-5">
            <span className="text-sm text-muted-foreground">surface-2 · card elevado</span>
            <p className="mt-2 text-foreground">Ana caiu na 4ª posição 🌊</p>
            <p className="text-sm text-red">Eliminada por Bia</p>
          </div>
        </div>
      </Section>
    </div>
  );
}
