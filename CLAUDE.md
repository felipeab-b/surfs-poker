# ♠️🌊 Surfs Poker — CLAUDE.md

**Surfs Poker** é o sistema web do grupo de poker (Texas Hold'em) da galera: temporadas, etapas, ranking,
timer de blinds, cálculo de fichas, premiação e estatísticas.

> Este arquivo é a fonte da verdade sobre as **regras do grupo** e a **arquitetura**.
> Se uma regra de negócio mudar, atualize este arquivo antes (ou junto) do código.

---

## 🧱 Stack

- **Next.js** (App Router) + **TypeScript** (strict)
- **Tailwind CSS** + **shadcn/ui**
- **Supabase** (Postgres + Auth + RLS)
- **Vitest** para testes da lógica de negócio
- Deploy na **Vercel**
- Gerenciador de pacotes: **pnpm**

## 📐 Convenções

- Código (variáveis, funções, tabelas, colunas) em **inglês**; **interface 100% em pt-BR**.
- Valores em dinheiro sempre em **centavos (integer)** no banco e na lógica; formatação só na UI (`R$ 20,00`).
- Toda regra de negócio fica em funções **puras** em `src/lib/poker/` e **tem teste**. Componentes não calculam nada.
- Server Components por padrão; `"use client"` só onde houver interatividade (timer, botões da etapa ao vivo).
- Mutations via **Server Actions** validadas com **zod**.
- Mobile-first: o grupo vai usar no celular, na mesa. A tela do timer também precisa ficar boa na TV.
- **Commits:** só uma linha de título, sem corpo/descrição e sem trailer `Co-Authored-By`.
  Ex.: `feat: add blind timer`.
- Antes de considerar uma tarefa pronta: `pnpm lint && pnpm typecheck && pnpm test`.

## 📁 Estrutura

```
src/
  app/
    (site)/                   # grupo com header (layout.tsx); o timer da TV fica fora, sem header
    page.tsx                  # ranking da temporada atual
    dev/design/page.tsx       # vitrine do design system (noindex)
    ranking/geral/page.tsx    # ranking all-time
    etapas/page.tsx           # histórico de etapas
    etapas/nova/page.tsx      # criar etapa (admin)
    etapas/[id]/page.tsx      # etapa ao vivo / resumo
    etapas/[id]/timer/page.tsx# timer em tela cheia (TV)
    jogadores/[id]/page.tsx   # perfil + estatísticas
    regras/page.tsx           # página de regras
    admin/                    # jogadores, temporadas
  lib/
    poker/                    # regras de negócio (puras + testadas)
      chips.ts
      blinds.ts
      payouts.ts
      ranking.ts
      timer.ts
      stats.ts
      colorUp.ts
    cards/hands.ts            # baralho e ranking das mãos (conteúdo de /regras)
    supabase/                 # clients server/browser
  components/
supabase/migrations/
```

---

## 🎨 Identidade visual — "Surfs Poker"

**Conceito:** um cassino à meia-noite na beira do mar. O clima é de sala de torneio online de alto nível
(fundo escuro, feltro, dourado, números grandes), com a identidade própria do **surf**: ondas, verde-água,
espuma. Deve passar sensação de premium e competição, nunca de site genérico.

> ⚠️ É uma identidade **original**. Não usar logo, estrela, nomes ou assets de PokerStars ou outras marcas.

### Logo
- `public/brand/logo.svg`: espada (♠) com uma onda dentro, contorno dourado + wordmark "SURFS / POKER".
- `public/brand/icon.svg`: só a espada-onda. Usar como favicon, ícone de PWA e avatar padrão.
- Na UI, usar `<Logo />` (`components/brand/Logo.tsx`): `icon.svg` + wordmark em HTML com Bebas Neue.
  O `logo.svg` usa `<text>`, e SVG em `<img>` não carrega as fontes da página (o texto sai cortado).

### Paleta (CSS variables em `globals.css`, mapeadas no Tailwind)
| token | hex | uso |
|-------|-----|-----|
| `--night` | `#070B14` | fundo da página |
| `--surface` | `#0E1626` | cards |
| `--surface-2` | `#15203A` | cards elevados, inputs, hover |
| `--border` | `#22304D` | bordas sutis |
| `--felt` | `#0B5D4B` | feltro: área da etapa ao vivo, destaques de mesa |
| `--sea` | `#1FB5A8` | acento secundário: links, foco, progresso do timer, ondas |
| `--gold` | `#E8B84A` | acento principal: botões primários, 1º lugar, pote, valores em R$ |
| `--gold-deep` | `#C8922E` | gradiente/hover do dourado |
| `--foam` | `#F2EEE3` | texto principal (creme, não branco puro) |
| `--muted` | `#8A93A6` | texto secundário |
| `--red` | `#E0463C` | eliminações, perigo, ♥♦ |
| `--silver` | `#C9D1DC` | 2º lugar |
| `--bronze` | `#C47A45` | 3º lugar |

- Dourado é **acento**: no máximo 1 botão dourado por tela. O resto é `surface` com borda.
- Ganhos em `--sea`, perdas em `--red`.

### Tipografia (Google Fonts via `next/font`)
- **Bebas Neue**: títulos, nome de jogador no pódio, nomes de nível ("NÍVEL 5").
- **Inter**: texto corrido e UI.
- **Oswald** com `font-variant-numeric: tabular-nums`: **todos os números** (timer, blinds, fichas,
  pontos, R$). Os dígitos não podem "pular" quando o timer muda.

### Texturas e efeitos
- **Feltro:** `radial-gradient` de `--felt` para um tom mais escuro nas bordas + ruído SVG sutil (opacity ~0.06).
  Usar na tela da etapa ao vivo e no timer.
- **Ondas:** um divisor SVG de onda (`components/brand/Wave.tsx`) no rodapé do header e na base do timer,
  com animação lenta de translateX (~20s, `prefers-reduced-motion` desliga).
- **Brilho dourado:** `box-shadow` com glow dourado só no 1º lugar e no pote.
- Cantos `rounded-2xl` nos cards e bordas de 1px `--border`. Nada de sombra pesada.

### Fichas na UI
- Componente `<Chip value={25} />`: ficha em CSS (círculo + borda tracejada com `repeating-conic-gradient`
  + valor no centro). Usar na calculadora de fichas e na criação da etapa ("10 × ●25").
- Cores das fichas **configuráveis** (`lib/poker/chipColors.ts`) para bater com o kit físico. Padrão:
  1 branco · 5 vermelho · 10 azul · 25 verde · 50 preto.

### Telas-chave
- **Ranking (home):** pódio top 3 com cartas de baralho viradas (ouro/prata/bronze), avatar,
  pontos em Oswald grande. Abaixo, a tabela com posição, variação (▲▼ em relação à última etapa), pontos,
  vitórias e ITM. Card fixo com o valor acumulado da **caixinha da temporada**.
- **Timer (TV):** fundo de feltro, blinds atuais **gigantes** (`clamp(6rem, 18vw, 16rem)`, com teto de `24vh`
  para caber em celular deitado; telas com menos de 500px de altura usam um layout compacto), relógio
  regressivo, barra de progresso `--sea` em forma de onda, próximos blinds em `--muted`, pote em dourado,
  "jogadores restantes". Banners animados: "ÚLTIMO NÍVEL DE REBUY", "INTERVALO", "COLOR UP: retirem as
  fichas de 1". No último minuto o relógio pulsa em `--red`.
- **Etapa ao vivo:** lista de jogadores como "assentos" (avatar + fichas de rebuy); tocar abre a ação
  (Rebuy / Eliminar). Eliminado fica com o avatar em escala de cinza e a posição em `--red`.
- **Resumo da etapa:** campeão em destaque com efeito de confete dourado/verde-água (uma vez só).
- **Perfil:** "carta de jogador": avatar, apelido, stats principais em grid, carrasco/freguês com avatar.

### Microinterações
- Rebuy: animação de fichas "caindo" no pote (Framer Motion, 400ms).
- Eliminação: carta do jogador vira (flip) e fica cinza.
- Troca de nível no timer: transição de slide + som curto.
- Sempre respeitar `prefers-reduced-motion`.

### Tom de voz (pt-BR, descontraído)
- Vazio de etapas: "Nenhuma etapa ainda. Bora marcar a primeira?"
- Eliminação: "{nome} caiu na {posição}ª posição 🌊"
- Campeão: "{nome} surfou a mesa inteira! 🏆"
- Fim mútuo: "Acordo fechado. Bora contar as fichas."

---

## 🃏 Regras do grupo (regras de negócio)

### Formato
Cada etapa escolhe um **modo de encerramento** (`endMode`) na criação:

| modo | `endMode` | como termina |
|------|-----------|--------------|
| **Torneio** | `knockout` | Joga até um jogador ter todas as fichas. |
| **Fim mútuo** | `agreement` | Também pode terminar antes, se **todos os jogadores ainda na mesa** concordarem. |

- **Buy-in:** R$ 20. **Rebuy:** R$ 20, dá um stack **igual ao inicial**.
- Rebuy permitido **até o fim do nível 4** (configurável por etapa: `rebuyUntilLevel`)
  **e durante o intervalo** que vem logo depois. Fecha quando começa o nível seguinte.
- Sem add-on por enquanto (deixar o modelo preparado para adicionar depois).

### Fichas (`lib/poker/chips.ts`)
- Kit padrão: **200 fichas**, **40 de cada cor**, valores **1, 5, 10, 25, 50**.
- Pode haver mais de um kit na etapa (`kits`).
- Fichas de cada cor por stack:
  ```
  chipsPerColor = floor((40 × kits) / (players + reservedRebuys))
  ```
  - `reservedRebuys` padrão = 4 (editável na criação da etapa).
- Valor do stack: `chipsPerColor × (1 + 5 + 10 + 25 + 50) = chipsPerColor × 91`.
- Rebuys realmente disponíveis: `floor((40 × kits) / chipsPerColor) − players`.
- Quando os rebuys acabarem fisicamente, o botão de rebuy fica desabilitado (mesmo dentro do período).
- Exemplos (devem virar testes):

  | kits | players | reserved | chipsPerColor | stack |
  |------|---------|----------|---------------|-------|
  | 1    | 4       | 4        | 5             | 455   |
  | 2    | 4       | 4        | 10            | 910   |
  | 2    | 6       | 4        | 8             | 728   |
  | 2    | 8       | 4        | 6             | 546   |

### Blinds (`lib/poker/blinds.ts`)
- Níveis de **20 min** (configurável).
- Escada de big blinds (small = metade):
  `4, 10, 20, 30, 50, 100, 150, 200, 300, 400, 600, 800, 1000, 1500, 2000`
  (pares: 2/4, 5/10, 10/20, 15/30, 25/50, 50/100, 75/150, 100/200, 150/300, 200/400, 300/600, …)
- **Blind inicial:** o big blind da escada mais próximo de `stack / 100`.
  - stack 455 → 2/4 · stack 910 → 5/10
- **Intervalo** de 10 min logo após o último nível de rebuy.
- **Color up** (avisar na tela):
  - fichas de **1** saem quando o big blind chegar a **20**;
  - fichas de **5** saem quando o big blind chegar a **200**.
- Gerar ~10 níveis; se acabar, continua repetindo o último nível.

### Premiação (`lib/poker/payouts.ts`)
- `pote = buyIn × players + rebuyPrice × totalRebuys`
- **Caixinha da temporada:** 10% do pote (configurável por temporada). O resto é o prêmio da etapa.
- Divisão pelo **número de jogadores distintos** (não conta rebuys):

  | jogadores | divisão |
  |-----------|---------|
  | 2–5       | 70 / 30 |
  | 6–8       | 50 / 30 / 20 |
  | 9+        | 45 / 27 / 18 / 10 |

- Arredondar cada prêmio para **R$ 1,00 inteiro para baixo**; a sobra vai para o 1º lugar.
- Exemplo (teste): 4 jogadores, 2 rebuys → pote R$ 120 → caixinha R$ 12 → prêmios R$ 76 / R$ 32.

### Ranking (`lib/poker/ranking.ts`)
- Pontos por etapa: `10 × √(players) / √(position)` + **1 ponto de presença** − **3 pontos por rebuy**.
  Arredondar para 2 casas.
  - A penalidade é configurável por temporada (`rebuy_penalty`, padrão 3).
  - Piso: ninguém fica com menos de **1 ponto** na etapa (a presença está garantida).
  - Ideia: com 4 jogadores, ganhar com 2 rebuys (21 − 6 = 15) vale menos que ficar em 2º sem rebuy (15,14).
  - Exemplos (testes), 4 jogadores: 1º com 0 rebuys = 21,00 · 1º com 2 rebuys = 15,00 ·
    4º com 4 rebuys = 11 − 12 → 1,00 (piso).
  - Os pontos são gravados em `entries` ao finalizar: mudar a penalidade não recalcula etapas já encerradas.
- Ranking da temporada = soma dos pontos das etapas da temporada.
- Desempate: mais vitórias → mais ITM → melhor média de posição.
- Ranking geral (all-time) = soma de todas as temporadas.
- **Fim da temporada:** caixinha paga ao top 3 do ranking em **50 / 30 / 20**.
  - Caixinha acumulada = soma, por etapa encerrada, de `pote − prêmios pagos` (`lib/poker/season.ts`).
  - Cada fatia arredonda para R$ 1,00 para baixo e a sobra vai para o 1º. Empate total no ranking:
    os empatados dividem as fatias das posições que ocupam. Menos de 3 no ranking: a fatia que sobra vai para o 1º.
  - Só dá para encerrar com todas as etapas da temporada encerradas (RPC `close_season`).

### Eliminações
- Ao eliminar, registrar **quem eliminou** (opcional).
- A posição é atribuída automaticamente: o primeiro eliminado fica em último lugar, e assim por diante.
- Dois eliminados na mesma mão: quem tinha **mais fichas no início da mão** fica melhor colocado.
  O admin escolhe a ordem na UI.
- Botão de **desfazer** a última eliminação/rebuy (erro na mesa acontece).

### Color up (`lib/poker/colorUp.ts`)
Quando uma ficha pequena deixa de ser útil, todos trocam essas fichas por fichas maiores.
- No big blind **20**: as fichas de **1** saem e viram fichas de **5** (5 × 1 = 1 × 5).
- No big blind **200**: as fichas de **5** saem e viram fichas de **25** (5 × 5 = 1 × 25).
- **Sobra** que não fecha uma ficha nova: arredonda. Se a sobra vale **metade ou mais** da ficha nova,
  o jogador ganha uma ficha nova; se vale menos, perde a sobra.
  - Ex.: 13 fichas de 1 → 2 fichas de 5 + sobra 3 (≥ 2,5) → 3 fichas de 5.
  - Ex.: 11 fichas de 1 → 2 fichas de 5 + sobra 1 (< 2,5) → 2 fichas de 5.
- Ninguém é eliminado por perder sobra: um jogador cuja única ficha seja a sobra fica com 1 ficha nova.
- Na etapa ao vivo, o aviso de color up mostra a regra e uma calculadora rápida ("quantas fichas de 1 você tem?").

### Fim mútuo (`lib/poker/agreement.ts`) — só no modo `agreement`
1. O admin toca em **"Propor encerramento"**. O timer pausa.
2. Aparece a lista de **todos os jogadores ainda na mesa**, cada um com um checkbox "concordo".
   O encerramento só é liberado com **100% marcados**. Se alguém não concordar, cancela e o timer retoma.
3. O admin informa a **contagem de fichas** de cada jogador restante.
   - **Validação:** a soma tem que bater com o total em jogo: `stack × (players + totalRebuys)`.
     Se não bater, mostrar a diferença e não deixar finalizar (pega erro de contagem).
4. **Posições:** os restantes são ordenados por fichas (mais fichas = melhor posição). Os já eliminados
   mantêm a posição pela ordem de eliminação.
5. **Empate em fichas:** os empatados dividem igualmente a soma dos prêmios das posições que ocupam,
   e cada um recebe a média dos pontos dessas posições.
6. Premiação e ranking seguem as **mesmas regras** do torneio.
7. A etapa fica marcada como `ended_by = 'agreement'`, e o resumo mostra "Encerrada por acordo" e as fichas finais.
- Exemplo (teste): 4 jogadores, 0 rebuys, stack 910 → total 3640. Restantes A=2000, B=1200, C=440 e
  D eliminado → posições A 1º, B 2º, C 3º, D 4º.
- Exemplo (teste): contagem somando 3600 com total 3640 → erro "faltam 40 fichas".

### Estatísticas (`lib/poker/stats.ts`)
- Etapas jogadas, vitórias, ITM (vezes no dinheiro) e ITM%, posição média.
- **Lucro:** `prêmios − (buyIn + rebuys × rebuyPrice)` (caixinha de temporada recebida também conta).
- **Carrasco:** quem mais te eliminou. **Freguês:** quem você mais eliminou.
- Conquistas (`lib/poker/achievements.ts`): **Primeira vitória**; **Bicampeão seguido** (ganhar duas etapas
  seguidas do grupo); **Fênix** (ganhar após rebuy); **Na grana** (3 ITM seguidos nas etapas que jogou);
  **Tubarão** (eliminar 3+ na mesma etapa); **Mesa cheia** (ganhar com 9+ jogadores); **Fiel da mesa**
  (10 etapas jogadas); **Rei da temporada** (1º no encerramento de uma temporada).
- Evolução (`lib/poker/progress.ts`): pontos acumulados e posição no ranking depois de cada etapa da temporada.

---

## 📖 Página de regras (`/regras`)

Uma página pública, bonita e didática, explicando **todas as regras do grupo** e o básico do Texas Hold'em.
Acessível pelo header, pela etapa ao vivo e por um botão "?" discreto no timer.

- **Nenhum número escrito à mão:** valores, tabelas e exemplos saem das constantes e funções de
  `lib/poker/` (buy-in, penalidade, divisão do pote, escada de blinds). Mudou a regra, a página muda junto.
- Visuais feitos com componentes próprios (`PlayingCard`, `Chip`, diagramas em SVG/CSS), sem imagens externas.
- Índice fixo no topo (âncoras); no celular vira um menu horizontal rolável.

### Seções
1. **Como é uma noite:** linha do tempo visual (chegada → fichas → blinds subindo → fim do rebuy →
   intervalo → reta final → premiação).
2. **Fichas e stack:** fórmula das fichas por cor e uma mini calculadora (jogadores + kits → fichas por pessoa),
   usando `Chip`.
3. **Blinds e tempos:** tabela de níveis gerada por `blinds.ts`, destacando o último nível de rebuy, o
   intervalo e os color ups. Explicar o que são small e big blind.
4. **Rebuy:** preço, prazo, limite físico do kit e a penalidade de pontos, com exemplo.
5. **Color up:** ilustração "5 fichas de 1 → 1 ficha de 5" com `Chip` animado, regra da sobra e exemplos.
6. **Pote e premiação:** simulador com sliders (jogadores, rebuys) mostrando pote, caixinha e prêmios
   ao vivo, via `payouts.ts`.
7. **Ranking:** fórmula, tabela de exemplo (4 e 8 jogadores), penalidade de rebuy, desempate e
   caixinha da temporada.
8. **Modos de encerramento:** torneio × fim mútuo, com o passo a passo do acordo e da contagem.
9. **Ranking das mãos** (da mais forte para a mais fraca), cada uma com 5 `PlayingCard`; as cartas que
   formam a mão ficam em destaque e as que só desempatam (kickers) ficam esmaecidas:

   | # | Mão | Exemplo |
   |---|-----|---------|
   | 1 | Royal Flush | A♠ K♠ Q♠ J♠ 10♠ |
   | 2 | Straight Flush | 9♥ 8♥ 7♥ 6♥ 5♥ |
   | 3 | Quadra | K♣ K♦ K♥ K♠ · 3♦ |
   | 4 | Full House | Q♠ Q♥ Q♦ 7♣ 7♠ |
   | 5 | Flush | A♦ J♦ 8♦ 6♦ 2♦ |
   | 6 | Sequência | 10♣ 9♦ 8♠ 7♥ 6♣ |
   | 7 | Trinca | 7♠ 7♥ 7♦ · K♣ 2♠ |
   | 8 | Dois Pares | J♥ J♣ 4♠ 4♦ · A♥ |
   | 9 | Um Par | A♠ A♦ · 9♣ 6♥ 3♠ |
   | 10 | Carta Alta | A♣ · Q♦ 9♠ 5♥ 3♣ |

   Logo abaixo: **ordem das cartas** (A K Q J 10 9 8 7 6 5 4 3 2, com o Ás também valendo 1 na sequência
   A-2-3-4-5), **naipes não têm valor**, kicker e pote dividido em empate.
10. **Ordem do jogo:** diagrama da mesa com Dealer, Small e Big (usando o visual dos botões) e a ordem
    de uma mão: blinds → 2 cartas para cada → apostas (começa à esquerda do big) → flop → apostas
    (começa à esquerda do dealer) → turn → apostas → river → apostas → showdown. Explicar check, call,
    raise, fold e all-in em uma linha cada.

### Componente `PlayingCard`
- Props: `rank`, `suit`, `size` (`sm|md|lg`), `dimmed`, `faceDown`.
- Frente creme (`--foam`), ♥♦ em `--red` e ♠♣ em `--night`; verso com o padrão de ondas do baralho Surfs.

---

---

## ⏱️ Timer (`lib/poker/timer.ts`)

Sem websocket. O estado do timer fica no banco e cada cliente calcula sozinho:

```
elapsed = now − startedAt − totalPausedMs − (pausedAt ? now − pausedAt : 0)
```

Com `elapsed` + a lista de níveis → nível atual, tempo restante, próximo nível.
- Clientes fazem refetch do estado a cada ~10s (ou Supabase Realtime, se for trivial) e animam localmente a cada 1s.
- Controles (admin): iniciar, pausar, retomar, pular nível, voltar nível (ajusta `startedAt`).
- Tela `/etapas/[id]/timer`: tela cheia, fonte gigante, blinds atuais e próximos, pote, jogadores restantes,
  avisos de **"último nível de rebuy"**, **"intervalo"** e **"color up"**.
- Som de alerta 1 min antes e na troca de nível. Usar **Wake Lock API** para a tela não apagar.

---

## 🗄️ Banco de dados

```sql
players       (id, name, nickname, avatar_url, created_at)
seasons       (id, name, starts_on, ends_on, status['active','finished'], fund_pct default 10,
               rebuy_penalty numeric default 3)
events        (id, season_id, date, location, status['scheduled','running','finished'],
               end_mode['knockout','agreement'] default 'knockout',
               ended_by['knockout','agreement'] null,
               buy_in_cents, rebuy_price_cents, kits, reserved_rebuys, chips_per_color,
               rebuy_until_level, level_minutes,
               started_at, paused_at, total_paused_ms)
event_levels  (event_id, idx, small_blind, big_blind, minutes, is_break, rebuy_open,
               color_up_label null)
entries       (id, event_id, player_id, rebuys, position null, eliminated_by null,
               eliminated_at null, final_chips null, prize_cents default 0,
               points numeric default 0)
season_payouts(season_id, player_id, position, amount_cents)
event_actions (id, event_id, entry_id, kind['rebuy','elimination'], created_at)  -- log p/ desfazer
```

- Pontos e prêmios são **calculados pela lógica em `lib/poker`** ao finalizar a etapa e gravados em `entries`.
- Mutações da etapa ao vivo passam por RPCs `security definer` que travam a etapa (`add_rebuy`,
  `eliminate_entry`, `undo_last_action`, `finalize_event`); `server_now()` corrige o relógio dos clientes.
- Encerrar temporada: RPC `close_season` (grava `season_payouts` e marca a temporada como `finished`).
- **RLS:** leitura pública (`anon`), escrita só para usuários admin (tabela `admins(user_id)`).
  Funções de escrita (RPC) não podem ser executadas por `anon` (o Supabase concede EXECUTE a `anon` por
  padrão: toda função nova precisa de `revoke ... from public, anon`) e checam `is_admin()` antes de tudo.
- **Storage:** bucket público `avatars` (`players/{id}/…`), escrita só admin. O navegador reduz a foto
  para 512 px (WebP) antes do upload.
- Auth: magic link do Supabase, só para o admin. O resto do grupo acessa sem login.

---

## 🗺️ Roadmap

**Fase 1 — Fundação**
- Setup Next + Supabase + Tailwind/shadcn + Vitest
- Design system: tokens da paleta, fontes, `Chip`, `Wave`, textura de feltro, logo/favicon em `public/brand/`
- Migrations + RLS
- `lib/poker/*` completo **com testes** (chips, blinds, payouts, ranking, timer, agreement, colorUp)

**Fase 2 — Etapa ao vivo (MVP para a próxima noite)**
- CRUD de jogadores e temporadas (admin)
- Criar etapa: escolher jogadores + kits + modo (torneio / fim mútuo) → mostrar fichas por cor, stack,
  rebuys, estrutura de blinds
- Fluxo de fim mútuo: propor → todos concordam → contagem de fichas validada → finalizar
- Tela ao vivo: timer, rebuy, eliminação (com quem eliminou), desfazer, pote/premiação ao vivo
- Tela de timer para TV
- Finalizar etapa → grava posições, prêmios e pontos

**Fase 3 — Ranking e histórico**
- Ranking da temporada e geral, histórico de etapas, resumo de cada etapa
- Encerrar temporada → paga caixinha
- Página `/regras` completa, com `PlayingCard`, simulador de pote e ranking das mãos

**Fase 4 — Firulas**
- Perfil com estatísticas, carrasco/freguês, conquistas, gráficos de evolução no ranking

---

## ✅ Status

<!-- Atualize ao terminar cada fase -->
- [x] Fase 1
- [x] Fase 2
- [x] Fase 3
- [x] Fase 4
