import type { Metadata } from "next";

import { Chip, ChipCount } from "@/components/brand/Chip";
import { PlayingCard } from "@/components/cards/PlayingCard";
import { formatCents, formatNumber } from "@/lib/format";
import { HAND_RANKING, parseCards, RANKS } from "@/lib/cards/hands";
import { checkChipCount, totalChipsInPlay } from "@/lib/poker/agreement";
import {
  BIG_BLIND_LADDER,
  buildLevels,
  COLOR_UPS,
  DEFAULT_BREAK_MINUTES,
  DEFAULT_LEVEL_MINUTES,
  DEFAULT_REBUY_UNTIL_LEVEL,
} from "@/lib/poker/blinds";
import {
  availableRebuys,
  CHIP_VALUES,
  CHIPS_PER_COLOR_PER_KIT,
  computeChipSetup,
  DEFAULT_RESERVED_REBUYS,
  STACK_UNIT_VALUE,
} from "@/lib/poker/chips";
import { colorUpChips, colorUpRatio } from "@/lib/poker/colorUp";
import {
  computeEventPayouts,
  DEFAULT_BUY_IN_CENTS,
  DEFAULT_FUND_PCT,
  DEFAULT_REBUY_PRICE_CENTS,
  payoutPercentages,
  SEASON_FUND_SPLIT,
} from "@/lib/poker/payouts";
import { DEFAULT_REBUY_PENALTY, eventPoints, MIN_EVENT_POINTS, PRESENCE_POINTS } from "@/lib/poker/ranking";
import { cn } from "@/lib/utils";

import { ChipCalculator } from "./ChipCalculator";
import { PotSimulator } from "./PotSimulator";

export const metadata: Metadata = {
  title: "Regras",
  description: "Como funciona uma noite de Surfs Poker: fichas, blinds, rebuy, premiação, ranking e o básico do Texas Hold'em.",
};

/* ---------------------------- Valores de exemplo ---------------------------- */

const EXAMPLE = { players: 6, kits: 2 };
const exampleSetup = computeChipSetup({ kits: EXAMPLE.kits, players: EXAMPLE.players });
const exampleLevels = buildLevels({ stack: exampleSetup.stack });
const rebuyEndsAtMin = DEFAULT_REBUY_UNTIL_LEVEL * DEFAULT_LEVEL_MINUTES;
const [ONES, FIVES] = COLOR_UPS;

/** Faixas de divisão do prêmio ("2–5 → 70/30"), derivadas de `payoutPercentages`. */
function payoutBands(): { label: string; pcts: number[] }[] {
  const MAX = 40;
  const bands: { from: number; to: number; pcts: number[] }[] = [];
  for (let n = 2; n <= MAX; n++) {
    const pcts = payoutPercentages(n);
    const last = bands.at(-1);
    if (last && last.pcts.join() === pcts.join()) last.to = n;
    else bands.push({ from: n, to: n, pcts });
  }
  return bands.map((b, i) => ({
    label: i === bands.length - 1 ? `${b.from}+` : b.from === b.to ? `${b.from}` : `${b.from}–${b.to}`,
    pcts: b.pcts,
  }));
}

const SECTIONS = [
  { id: "noite", title: "Como é uma noite" },
  { id: "fichas", title: "Fichas e stack" },
  { id: "blinds", title: "Blinds e tempos" },
  { id: "rebuy", title: "Rebuy" },
  { id: "color-up", title: "Color up" },
  { id: "premiacao", title: "Pote e premiação" },
  { id: "ranking", title: "Ranking" },
  { id: "encerramento", title: "Modos de encerramento" },
  { id: "maos", title: "Ranking das mãos" },
  { id: "ordem", title: "Ordem do jogo" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

/* --------------------------------- Página --------------------------------- */

export default function RulesPage() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-5xl tracking-wide sm:text-6xl">Regras da mesa</h1>
        <p className="max-w-2xl text-muted-foreground">
          Tudo o que vale nas noites do Surfs Poker, mais o básico do Texas Hold&apos;em. Os valores são os padrões do
          grupo; cada temporada pode ajustar a caixinha e a penalidade de rebuy.
        </p>
      </header>

      <nav
        aria-label="Seções das regras"
        className="sticky top-[4.75rem] z-30 -mx-4 border-b border-border bg-night/90 px-4 py-2 backdrop-blur-md"
      >
        <ol className="flex gap-2 overflow-x-auto [scrollbar-width:none] md:flex-wrap md:overflow-visible [&::-webkit-scrollbar]:hidden">
          {SECTIONS.map((s, i) => (
            <li key={s.id} className="shrink-0">
              <a
                href={`#${s.id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:border-sea/60 hover:text-foam focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className="font-numeric text-xs text-sea">{i + 1}</span>
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="flex flex-col gap-14 pt-2">
        <NightSection />
        <ChipsSection />
        <BlindsSection />
        <RebuySection />
        <ColorUpSection />
        <PrizesSection />
        <RankingSection />
        <EndModesSection />
        <HandsSection />
        <GameOrderSection />
      </div>
    </div>
  );
}

/* ------------------------------- Blocos base ------------------------------- */

function Section({ id, children, intro }: { id: SectionId; children: React.ReactNode; intro?: React.ReactNode }) {
  const index = SECTIONS.findIndex((s) => s.id === id);
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-40 flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h2 id={`${id}-title`} className="flex items-baseline gap-3 font-display text-4xl tracking-wide">
          <span className="font-numeric text-2xl text-sea">{String(index + 1).padStart(2, "0")}</span>
          {SECTIONS[index]!.title}
        </h2>
        {intro && <div className="max-w-3xl text-muted-foreground">{intro}</div>}
      </div>
      {children}
    </section>
  );
}

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-2xl border border-border bg-surface p-5", className)}>{children}</div>;
}

const N = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <span className={cn("font-numeric text-foam", className)}>{children}</span>
);

/* ---------------------------- 1. Como é uma noite ---------------------------- */

function NightSection() {
  const steps = [
    { time: "Chegada", title: "Buy-in", text: <>Cada um paga <N className="text-gold">{formatCents(DEFAULT_BUY_IN_CENTS)}</N> e entra na mesa.</> },
    { time: "Início", title: "Fichas", text: <>Todo mundo recebe o mesmo stack, calculado pelo número de jogadores e kits.</> },
    {
      time: "0 min",
      title: "Blinds subindo",
      text: <>Níveis de <N>{DEFAULT_LEVEL_MINUTES}</N> min. A cada nível as apostas obrigatórias aumentam.</>,
    },
    {
      time: `${rebuyEndsAtMin} min`,
      title: "Fim do rebuy",
      text: <>O rebuy vale até o fim do nível <N>{DEFAULT_REBUY_UNTIL_LEVEL}</N> e durante o intervalo.</>,
    },
    { time: `+${DEFAULT_BREAK_MINUTES} min`, title: "Intervalo", text: <>Pausa de <N>{DEFAULT_BREAK_MINUTES}</N> min. Último momento para rebuy.</> },
    { time: "Depois", title: "Reta final", text: <>Color ups, blinds altos e eliminações até sobrar um (ou até um acordo).</> },
    { time: "Fim", title: "Premiação", text: <>Prêmios pagos, caixinha separada e pontos no ranking.</> },
  ];

  return (
    <Section id="noite" intro="Do buy-in à premiação, uma etapa segue sempre esta ordem.">
      <ol className="relative flex flex-col gap-4 border-l-2 border-sea/40 pl-6 md:grid md:grid-cols-7 md:gap-3 md:border-t-2 md:border-l-0 md:pt-6 md:pl-0">
        {steps.map((step, i) => (
          <li key={step.title} className="relative flex flex-col gap-1">
            <span
              aria-hidden
              className={cn(
                "absolute top-1 -left-[1.95rem] size-3.5 rounded-full border-2 border-night md:-top-[2.05rem] md:left-0",
                i === steps.length - 1 ? "bg-gold" : "bg-sea",
              )}
            />
            <span className="font-numeric text-xs tracking-wide text-sea uppercase">{step.time}</span>
            <span className="font-display text-2xl tracking-wide">{step.title}</span>
            <span className="text-sm text-muted-foreground">{step.text}</span>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/* ----------------------------- 2. Fichas e stack ----------------------------- */

function ChipsSection() {
  const kitTotal = CHIPS_PER_COLOR_PER_KIT * CHIP_VALUES.length;
  return (
    <Section
      id="fichas"
      intro={
        <>
          Um kit tem <N>{kitTotal}</N> fichas: <N>{CHIPS_PER_COLOR_PER_KIT}</N> de cada cor. Todo mundo começa com a mesma
          quantidade de cada cor, e sobra fichas guardadas para os rebuys.
        </>
      }
    >
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          {CHIP_VALUES.map((v) => (
            <ChipCount key={v} value={v} count={CHIPS_PER_COLOR_PER_KIT} />
          ))}
          <span className="text-sm text-muted-foreground">por kit</span>
        </div>
        <div className="grid gap-3 text-sm md:grid-cols-3">
          <Formula label="Fichas de cada cor por jogador">
            ({CHIPS_PER_COLOR_PER_KIT} × kits) ÷ (jogadores + {DEFAULT_RESERVED_REBUYS} rebuys reservados), para baixo
          </Formula>
          <Formula label="Valor do stack">
            fichas por cor × {STACK_UNIT_VALUE} <span className="text-muted-foreground">({CHIP_VALUES.join(" + ")})</span>
          </Formula>
          <Formula label="Rebuys que o kit aguenta">
            ({CHIPS_PER_COLOR_PER_KIT} × kits) ÷ fichas por cor − jogadores
          </Formula>
        </div>
      </Card>
      <ChipCalculator defaultPlayers={EXAMPLE.players} defaultKits={EXAMPLE.kits} />
    </Section>
  );
}

function Formula({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl bg-night/40 p-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-numeric text-foam">{children}</span>
    </div>
  );
}

/* ----------------------------- 3. Blinds e tempos ----------------------------- */

function BlindsSection() {
  return (
    <Section
      id="blinds"
      intro={
        <>
          Blinds são apostas obrigatórias que giram pela mesa e garantem que sempre tem algo no pote. O{" "}
          <strong className="text-foam">small blind</strong> (à esquerda do dealer) põe metade, e o{" "}
          <strong className="text-foam">big blind</strong> (à esquerda do small) põe a aposta cheia. O blind inicial é o
          valor da escada mais próximo de stack ÷ <N>100</N>, e a cada <N>{DEFAULT_LEVEL_MINUTES}</N> min sobe um degrau.
        </>
      }
    >
      <Card className="flex flex-col gap-2">
        <span className="text-xs text-muted-foreground">Escada de big blinds (o small é sempre a metade)</span>
        <p className="flex flex-wrap gap-x-3 gap-y-1 font-numeric text-lg text-foam">
          {BIG_BLIND_LADDER.map((bb) => (
            <span key={bb}>{formatNumber(bb)}</span>
          ))}
        </p>
      </Card>

      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">
          Exemplo: <N>{EXAMPLE.players}</N> jogadores, <N>{EXAMPLE.kits}</N> kits, stack de{" "}
          <N>{formatNumber(exampleSetup.stack)}</N>.
        </p>
        <div className="overflow-x-auto rounded-2xl border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-2/60 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium sm:px-4">Nível</th>
                <th scope="col" className="px-3 py-2 font-medium sm:px-4">Blinds</th>
                <th scope="col" className="px-3 py-2 font-medium sm:px-4">Tempo</th>
                <th scope="col" className="px-3 py-2 font-medium sm:px-4">Aviso</th>
              </tr>
            </thead>
            <tbody>
              {exampleLevels.map((level) => {
                const lastRebuy = level.number === DEFAULT_REBUY_UNTIL_LEVEL;
                return (
                  <tr
                    key={level.idx}
                    className={cn(
                      "border-t border-border",
                      level.isBreak && "bg-foam/5",
                      lastRebuy && "bg-gold/10",
                    )}
                  >
                    <td className="px-3 py-2 font-display text-lg tracking-wide whitespace-nowrap sm:px-4">
                      {level.isBreak ? "INTERVALO" : `NÍVEL ${level.number}`}
                    </td>
                    <td className="px-3 py-2 font-numeric text-base text-foam sm:px-4">
                      {level.isBreak ? "–" : `${formatNumber(level.smallBlind)}/${formatNumber(level.bigBlind)}`}
                    </td>
                    <td className="px-3 py-2 font-numeric whitespace-nowrap sm:px-4">{level.minutes} min</td>
                    <td className="px-3 py-2 text-xs sm:px-4">
                      {lastRebuy && <span className="text-gold">Último nível de rebuy</span>}
                      {level.isBreak && <span className="text-foam">Rebuy ainda vale</span>}
                      {level.colorUpLabel && <span className="text-sea">{level.colorUpLabel.replace("COLOR UP: ", "Color up: ")}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">Se os níveis acabarem, o último se repete até o fim.</p>
      </div>
    </Section>
  );
}

/* --------------------------------- 4. Rebuy --------------------------------- */

function RebuySection() {
  const exampleAvailable = availableRebuys({
    kits: EXAMPLE.kits,
    players: EXAMPLE.players,
    chipsPerColor: exampleSetup.chipsPerColor,
  });
  const winWith2 = eventPoints(4, 1, 2);
  const secondClean = eventPoints(4, 2, 0);

  return (
    <Section
      id="rebuy"
      intro={
        <>
          Caiu? Dá para voltar pagando <N className="text-gold">{formatCents(DEFAULT_REBUY_PRICE_CENTS)}</N> e recebendo um
          stack igual ao inicial.
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="flex flex-col gap-2">
          <h3 className="font-display text-2xl tracking-wide">Prazo</h3>
          <p className="text-sm text-muted-foreground">
            Até o fim do nível <N>{DEFAULT_REBUY_UNTIL_LEVEL}</N> e durante o intervalo. Fecha quando começa o nível
            seguinte. O timer avisa no último nível.
          </p>
        </Card>
        <Card className="flex flex-col gap-2">
          <h3 className="font-display text-2xl tracking-wide">Limite do kit</h3>
          <p className="text-sm text-muted-foreground">
            Só dá rebuy enquanto tiver ficha. No exemplo ({EXAMPLE.players} jogadores, {EXAMPLE.kits} kits), cabem{" "}
            <N>{exampleAvailable}</N> rebuys. Depois disso, o botão trava.
          </p>
        </Card>
        <Card className="flex flex-col gap-2 border-red/40">
          <h3 className="font-display text-2xl tracking-wide text-red">Penalidade</h3>
          <p className="text-sm text-muted-foreground">
            Cada rebuy tira <N className="text-red">{DEFAULT_REBUY_PENALTY}</N> pontos do ranking naquela etapa. Ninguém
            fica com menos de <N>{MIN_EVENT_POINTS}</N> ponto.
          </p>
        </Card>
      </div>
      <Card className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">Com 4 jogadores:</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-night/40 p-3">
            <p className="text-xs text-muted-foreground">Campeão com 2 rebuys</p>
            <p className="font-numeric text-3xl">{formatNumber(winWith2)} pts</p>
          </div>
          <div className="rounded-xl bg-night/40 p-3">
            <p className="text-xs text-muted-foreground">2º lugar sem rebuy</p>
            <p className="font-numeric text-3xl text-sea">{formatNumber(secondClean)} pts</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Ganhar comprando fichas vale menos do que chegar longe sem precisar delas.
        </p>
      </Card>
    </Section>
  );
}

/* -------------------------------- 5. Color up -------------------------------- */

function ColorUpSection() {
  const up = colorUpChips(13, ONES);
  const lost = colorUpChips(11, ONES);
  const ratio = colorUpRatio(ONES);

  return (
    <Section
      id="color-up"
      intro="Quando a ficha pequena deixa de fazer diferença nas apostas, ela sai da mesa. Todo mundo troca as suas por fichas maiores."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-4" role="img" aria-label={`${ratio} fichas de ${ONES.chip} viram 1 ficha de ${ONES.to}`}>
            <div className="flex -space-x-3">
              {Array.from({ length: ratio }, (_, i) => (
                <span
                  key={i}
                  className="motion-safe:animate-chip-merge"
                  style={{ "--merge-x": `${(ratio - i) * 0.9 + 2}rem`, animationDelay: `${i * 60}ms` } as React.CSSProperties}
                >
                  <Chip value={ONES.chip} size="md" />
                </span>
              ))}
            </div>
            <span aria-hidden className="text-2xl text-sea">→</span>
            <span className="motion-safe:animate-chip-pop">
              <Chip value={ONES.to} size="lg" />
            </span>
          </div>
          <ul className="flex w-full flex-col gap-2 text-sm">
            {COLOR_UPS.map((cu) => (
              <li key={cu.chip} className="flex flex-wrap items-center gap-2 rounded-xl bg-night/40 px-3 py-2">
                Big blind <N>{cu.atBigBlind}</N>:
                <ChipCount value={cu.chip} count={colorUpRatio(cu)} size="xs" />
                <span className="text-muted-foreground">=</span>
                <ChipCount value={cu.to} count={1} size="xs" />
              </li>
            ))}
          </ul>
        </Card>
        <Card className="flex flex-col gap-3">
          <h3 className="font-display text-2xl tracking-wide">Regra da sobra</h3>
          <p className="text-sm text-muted-foreground">
            O que não fecha uma ficha nova arredonda: se a sobra vale <strong className="text-foam">metade ou mais</strong> da
            ficha nova, ganha uma; se vale menos, perde. Ninguém é eliminado por sobra: quem só tinha a sobra fica com 1 ficha
            nova.
          </p>
          <ColorUpExample count={up.count} chip={ONES.chip} exact={up.exactChips} leftover={up.leftoverValue} result={up.newChips} to={ONES.to} />
          <ColorUpExample count={lost.count} chip={ONES.chip} exact={lost.exactChips} leftover={lost.leftoverValue} result={lost.newChips} to={ONES.to} />
          <p className="text-xs text-muted-foreground">
            O mesmo vale para as fichas de <N>{FIVES.chip}</N> → <N>{FIVES.to}</N> (metade = <N>{formatNumber(FIVES.to / 2)}</N>).
            Na etapa ao vivo, o aviso traz uma calculadora.
          </p>
        </Card>
      </div>
    </Section>
  );
}

function ColorUpExample(props: { count: number; chip: number; exact: number; leftover: number; result: number; to: number }) {
  const half = props.to / 2;
  const roundsUp = props.leftover >= half;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-night/40 px-3 py-2 text-sm">
      <ChipCount value={props.chip} count={props.count} size="xs" />
      <span className="text-muted-foreground">→</span>
      <N>{props.exact}</N> + sobra <N>{props.leftover}</N>
      <span className={roundsUp ? "text-sea" : "text-red"}>
        ({roundsUp ? "≥" : "<"} {formatNumber(half)})
      </span>
      <span className="text-muted-foreground">→</span>
      <ChipCount value={props.to} count={props.result} size="xs" />
    </div>
  );
}

/* ---------------------------- 6. Pote e premiação ---------------------------- */

function PrizesSection() {
  const example = computeEventPayouts({
    buyInCents: DEFAULT_BUY_IN_CENTS,
    rebuyPriceCents: DEFAULT_REBUY_PRICE_CENTS,
    players: 4,
    totalRebuys: 2,
  });

  return (
    <Section
      id="premiacao"
      intro={
        <>
          Pote = buy-in × jogadores + rebuy × rebuys. <N>{DEFAULT_FUND_PCT}%</N> vão para a caixinha da temporada e o resto é
          dividido conforme o número de jogadores (rebuys não contam). Cada prêmio arredonda para baixo em R$ 1,00 e a sobra vai
          para o 1º.
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card className="flex flex-col gap-3">
          <h3 className="font-display text-2xl tracking-wide">Divisão</h3>
          <table className="text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="pb-1 text-left font-medium">Jogadores</th>
                <th scope="col" className="pb-1 text-right font-medium">Prêmios</th>
              </tr>
            </thead>
            <tbody>
              {payoutBands().map((band) => (
                <tr key={band.label} className="border-t border-border">
                  <td className="py-2 font-numeric text-foam">{band.label}</td>
                  <td className="py-2 text-right font-numeric text-foam">{band.pcts.join(" / ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-muted-foreground">
            Ex.: 4 jogadores e 2 rebuys → pote <N className="text-gold">{formatCents(example.potCents)}</N>, caixinha{" "}
            <N>{formatCents(example.fundCents)}</N>, prêmios {example.prizesCents.map((c) => formatCents(c)).join(" / ")}.
          </p>
        </Card>
        <PotSimulator buyInCents={DEFAULT_BUY_IN_CENTS} rebuyPriceCents={DEFAULT_REBUY_PRICE_CENTS} fundPct={DEFAULT_FUND_PCT} />
      </div>
    </Section>
  );
}

/* -------------------------------- 7. Ranking -------------------------------- */

function RankingSection() {
  const positions = Array.from({ length: 8 }, (_, i) => i + 1);
  return (
    <Section
      id="ranking"
      intro="Cada etapa dá pontos para todo mundo que jogou. Quanto mais gente na mesa e melhor a posição, mais pontos."
    >
      <Card className="flex flex-col gap-2">
        <span className="text-xs text-muted-foreground">Pontos na etapa (2 casas)</span>
        <p className="font-numeric text-lg text-foam sm:text-xl">
          10 × √jogadores ÷ √posição + {PRESENCE_POINTS} <span className="text-muted-foreground">(presença)</span> −{" "}
          <span className="text-red">{DEFAULT_REBUY_PENALTY} × rebuys</span>
        </p>
        <p className="text-sm text-muted-foreground">
          Mínimo de <N>{MIN_EVENT_POINTS}</N> ponto por etapa. Ex.: 4º de 4 com 4 rebuys daria{" "}
          <N>{formatNumber(eventPoints(4, 4, 0))}</N> − <N>{4 * DEFAULT_REBUY_PENALTY}</N> → fica com{" "}
          <N>{formatNumber(eventPoints(4, 4, 4))}</N>.
        </p>
      </Card>

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="overflow-x-auto rounded-2xl border border-border">
          <table className="w-full text-sm">
            <caption className="sr-only">Pontos por posição, sem rebuy</caption>
            <thead className="bg-surface-2/60 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2 text-left font-medium">Posição</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">4 jogadores</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">8 jogadores</th>
              </tr>
            </thead>
            <tbody>
              {positions.map((p) => (
                <tr key={p} className="border-t border-border">
                  <th scope="row" className="px-4 py-1.5 text-left font-numeric font-normal text-foam">{p}º</th>
                  <td className="px-4 py-1.5 text-right font-numeric">{p <= 4 ? formatNumber(eventPoints(4, p)) : "–"}</td>
                  <td className="px-4 py-1.5 text-right font-numeric">{formatNumber(eventPoints(8, p))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-2">
            <h3 className="font-display text-2xl tracking-wide">Desempate</h3>
            <ol className="list-inside list-decimal text-sm text-muted-foreground marker:font-numeric marker:text-sea">
              <li>Mais vitórias</li>
              <li>Mais vezes no dinheiro (ITM)</li>
              <li>Melhor posição média</li>
            </ol>
          </Card>
          <Card className="glow-gold flex flex-col gap-2 border-gold/50">
            <h3 className="font-display text-2xl tracking-wide text-gold">Caixinha da temporada</h3>
            <p className="text-sm text-muted-foreground">
              No fim da temporada, a caixinha acumulada é paga ao top 3 do ranking:{" "}
              <N className="text-gold">{SEASON_FUND_SPLIT.join(" / ")}</N>. O ranking geral soma todas as temporadas.
            </p>
          </Card>
        </div>
      </div>
    </Section>
  );
}

/* --------------------------- 8. Modos de encerramento --------------------------- */

function EndModesSection() {
  const stack = computeChipSetup({ kits: 2, players: 4 }).stack;
  const total = totalChipsInPlay(stack, 4, 0);
  // Exemplo do CLAUDE.md: contagem que não fecha com o total em jogo.
  const counted = [2000, 1200, 400];
  const wrong = checkChipCount(counted, total);

  return (
    <Section id="encerramento" intro="Na criação da etapa, o admin escolhe como ela termina.">
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-2">
          <h3 className="font-display text-2xl tracking-wide">Torneio</h3>
          <p className="text-sm text-muted-foreground">Joga até um jogador ficar com todas as fichas.</p>
        </Card>
        <Card className="flex flex-col gap-2 border-sea/40">
          <h3 className="font-display text-2xl tracking-wide text-sea">Fim mútuo</h3>
          <p className="text-sm text-muted-foreground">
            Também pode acabar antes, se <strong className="text-foam">todos</strong> que ainda estão na mesa concordarem.
          </p>
        </Card>
      </div>
      <Card>
        <ol className="flex flex-col gap-3 text-sm">
          {[
            <>O admin toca em <strong className="text-foam">Propor encerramento</strong> e o timer pausa.</>,
            <>Cada jogador na mesa marca &quot;concordo&quot;. Precisa de 100%; se alguém não topar, o jogo segue.</>,
            <>
              O admin conta as fichas de cada um. A soma tem que bater com o total em jogo (stack × (jogadores + rebuys)). Ex.:
              total <N>{formatNumber(total)}</N>, contagem <N>{formatNumber(wrong.total)}</N> → &quot;
              {!wrong.ok && wrong.message}&quot;.
            </>,
            <>Mais fichas = melhor posição. Quem já caiu mantém a posição da eliminação.</>,
            <>Empate em fichas: dividem os prêmios e a média dos pontos das posições que ocupam.</>,
            <>Prêmios e pontos seguem as mesmas regras do torneio. O resumo mostra &quot;Encerrada por acordo&quot;.</>,
          ].map((text, i) => (
            <li key={i} className="flex gap-3">
              <span className="font-numeric text-lg leading-tight text-sea">{i + 1}</span>
              <span className="text-muted-foreground">{text}</span>
            </li>
          ))}
        </ol>
      </Card>
    </Section>
  );
}

/* ----------------------------- 9. Ranking das mãos ----------------------------- */

function HandsSection() {
  return (
    <Section
      id="maos"
      intro="Cada jogador monta a melhor mão de 5 cartas com as 2 da mão e as 5 da mesa. Da mais forte para a mais fraca:"
    >
      <ol className="grid gap-3 md:grid-cols-2">
        {HAND_RANKING.map((hand, i) => (
          <li key={hand.name} className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-baseline gap-3">
              <span className="font-numeric text-xl text-sea">{i + 1}</span>
              <div className="flex flex-col">
                <span className="font-display text-2xl leading-none tracking-wide">{hand.name}</span>
                <span className="text-sm text-muted-foreground">{hand.description}</span>
              </div>
            </div>
            <div className="flex gap-1.5" aria-label={`Exemplo de ${hand.name}`}>
              {hand.cards.map((c) => (
                <PlayingCard key={c.rank + c.suit} rank={c.rank} suit={c.suit} dimmed={c.kicker} />
              ))}
            </div>
          </li>
        ))}
      </ol>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <h3 className="font-display text-2xl tracking-wide">Ordem das cartas</h3>
          <p className="font-numeric text-xl tracking-wider text-foam">{RANKS.join("  ")}</p>
          <p className="text-sm text-muted-foreground">O Ás também vale 1 na sequência mais baixa:</p>
          <div className="flex gap-1.5">
            {parseCards("5♠ 4♥ 3♣ 2♦ A♠").map((c) => (
              <PlayingCard key={c.rank + c.suit} rank={c.rank} suit={c.suit} size="sm" />
            ))}
          </div>
        </Card>
        <Card className="flex flex-col gap-3 text-sm text-muted-foreground">
          <p>
            <strong className="text-foam">Naipes não têm valor.</strong> Um flush de copas não ganha de um de espadas.
          </p>
          <p>
            <strong className="text-foam">Kicker</strong> é a carta que desempata quando a combinação é igual (as esmaecidas
            acima). Par de A com K ganha de par de A com Q.
          </p>
          <p>
            <strong className="text-foam">Empate de verdade</strong> (mesmas 5 cartas de valor): o pote é dividido.
          </p>
        </Card>
      </div>
    </Section>
  );
}

/* ------------------------------ 10. Ordem do jogo ------------------------------ */

const SEATS = 6;
const BUTTONS: Record<number, { label: string; className: string; name: string }> = {
  0: { label: "D", className: "bg-foam text-night", name: "Dealer" },
  1: { label: "SB", className: "bg-sea text-night", name: "Small blind" },
  2: { label: "BB", className: "bg-gold text-night", name: "Big blind" },
};

function TableDiagram() {
  return (
    <div
      role="img"
      aria-label="Mesa com 6 lugares: o dealer, à esquerda dele o small blind e depois o big blind; a ação começa à esquerda do big blind."
      className="relative mx-auto aspect-[16/10] w-full max-w-md"
    >
      <div className="felt absolute inset-[14%] rounded-[999px] border-4 border-[#3a2615] shadow-[inset_0_0_30px_rgb(0_0_0/0.5)]" />
      {Array.from({ length: SEATS }, (_, i) => {
        // Sentido horário a partir do topo-esquerdo; a "esquerda" do jogador é o próximo no sentido horário.
        const angle = (-120 + (360 / SEATS) * i) * (Math.PI / 180);
        const x = 50 + 44 * Math.cos(angle);
        const y = 50 + 42 * Math.sin(angle);
        const bx = 50 + 28 * Math.cos(angle);
        const by = 50 + 24 * Math.sin(angle);
        const button = BUTTONS[i];
        const firstToAct = i === 3;
        return (
          <div key={i}>
            <span
              className={cn(
                "absolute grid size-10 -translate-1/2 place-items-center rounded-full border-2 bg-surface-2 font-numeric text-sm",
                firstToAct ? "border-sea text-sea" : "border-border text-muted-foreground",
              )}
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              {i + 1}
            </span>
            {button && (
              <span
                className={cn(
                  "absolute grid size-7 -translate-1/2 place-items-center rounded-full font-numeric text-[0.65rem] font-bold shadow-[0_2px_4px_rgb(0_0_0/0.5)]",
                  button.className,
                )}
                style={{ left: `${bx}%`, top: `${by}%` }}
              >
                {button.label}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function GameOrderSection() {
  const steps = [
    { title: "Blinds", text: "Small e big blind põem as apostas obrigatórias." },
    { title: "2 cartas para cada", text: "Viradas para baixo, só você vê." },
    { title: "Apostas", text: "Começa à esquerda do big blind.", highlight: true },
    { title: "Flop", text: "3 cartas abertas na mesa." },
    { title: "Apostas", text: "A partir daqui, começa à esquerda do dealer.", highlight: true },
    { title: "Turn", text: "4ª carta na mesa." },
    { title: "Apostas", text: "", highlight: true },
    { title: "River", text: "5ª e última carta." },
    { title: "Apostas", text: "", highlight: true },
    { title: "Showdown", text: "Quem sobrou mostra as cartas; a melhor mão leva o pote." },
  ];
  const actions = [
    { name: "Check", text: "Passa a vez sem apostar (só se ninguém apostou na rodada)." },
    { name: "Call", text: "Paga a aposta atual para continuar." },
    { name: "Raise", text: "Aumenta a aposta; os outros precisam pagar ou sair." },
    { name: "Fold", text: "Larga as cartas e desiste da mão." },
    { name: "All-in", text: "Aposta todas as fichas que tem." },
  ];

  return (
    <Section
      id="ordem"
      intro="O botão de dealer gira uma cadeira para a esquerda a cada mão. Os blinds vêm logo depois dele."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <TableDiagram />
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            {Object.values(BUTTONS).map((b) => (
              <li key={b.label} className="flex items-center gap-1.5">
                <span className={cn("grid size-6 place-items-center rounded-full font-numeric text-[0.6rem] font-bold", b.className)}>
                  {b.label}
                </span>
                {b.name}
              </li>
            ))}
            <li className="flex items-center gap-1.5">
              <span className="size-4 rounded-full border-2 border-sea" />
              Primeiro a falar antes do flop
            </li>
          </ul>
        </Card>
        <Card>
          <ol className="flex flex-col gap-2.5 text-sm">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="w-5 shrink-0 text-right font-numeric text-sea">{i + 1}</span>
                <span>
                  <strong className={cn("font-semibold", s.highlight ? "text-gold" : "text-foam")}>{s.title}</strong>
                  {s.text && <span className="text-muted-foreground"> · {s.text}</span>}
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {actions.map((a) => (
          <div key={a.name} className="rounded-2xl border border-border bg-surface p-4">
            <dt className="font-display text-2xl tracking-wide text-foam">{a.name}</dt>
            <dd className="text-sm text-muted-foreground">{a.text}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
