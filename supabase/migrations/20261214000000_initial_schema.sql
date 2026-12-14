-- Surfs Poker: schema inicial (ver CLAUDE.md → Banco de dados).
-- Dinheiro sempre em centavos (integer). Pontos e prêmios são calculados por src/lib/poker
-- ao finalizar a etapa e gravados em entries.

create extension if not exists pgcrypto with schema extensions;

create type public.season_status as enum ('active', 'finished');
create type public.event_status as enum ('scheduled', 'running', 'finished');
-- Modo de encerramento (end_mode) e como a etapa de fato terminou (ended_by).
create type public.end_mode as enum ('knockout', 'agreement');

-- ---------------------------------------------------------------------------
-- players
-- ---------------------------------------------------------------------------
create table public.players (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  nickname    text,
  avatar_url  text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- seasons
-- ---------------------------------------------------------------------------
create table public.seasons (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) > 0),
  starts_on  date not null,
  ends_on    date,
  status     public.season_status not null default 'active',
  fund_pct   numeric(5, 2) not null default 10 check (fund_pct between 0 and 100),
  created_at timestamptz not null default now(),
  check (ends_on is null or ends_on >= starts_on)
);

-- Só uma temporada ativa por vez.
create unique index seasons_single_active on public.seasons (status) where status = 'active';

-- ---------------------------------------------------------------------------
-- events (etapas)
-- ---------------------------------------------------------------------------
create table public.events (
  id                 uuid primary key default gen_random_uuid(),
  season_id          uuid not null references public.seasons (id) on delete restrict,
  date               date not null,
  location           text,
  status             public.event_status not null default 'scheduled',
  end_mode           public.end_mode not null default 'knockout',
  ended_by           public.end_mode,
  buy_in_cents       integer not null default 2000 check (buy_in_cents >= 0),
  rebuy_price_cents  integer not null default 2000 check (rebuy_price_cents >= 0),
  kits               integer not null default 1 check (kits >= 1),
  reserved_rebuys    integer not null default 4 check (reserved_rebuys >= 0),
  chips_per_color    integer not null check (chips_per_color >= 1),
  rebuy_until_level  integer not null default 4 check (rebuy_until_level >= 0),
  level_minutes      integer not null default 20 check (level_minutes > 0),
  -- Timer (ver lib/poker/timer.ts): cada cliente calcula o tempo a partir disso.
  started_at         timestamptz,
  paused_at          timestamptz,
  total_paused_ms    bigint not null default 0 check (total_paused_ms >= 0),
  created_at         timestamptz not null default now(),

  -- ended_by só existe (e é obrigatório) quando a etapa terminou.
  constraint events_ended_by_when_finished check ((status = 'finished') = (ended_by is not null)),
  -- Encerramento por acordo só no modo "fim mútuo".
  constraint events_agreement_requires_mode check (ended_by is distinct from 'agreement' or end_mode = 'agreement'),
  constraint events_paused_after_start check (paused_at is null or started_at is not null)
);

create index events_season_id_idx on public.events (season_id, date desc);

-- ---------------------------------------------------------------------------
-- event_levels (estrutura de blinds da etapa, gerada por lib/poker/blinds.ts)
-- ---------------------------------------------------------------------------
create table public.event_levels (
  event_id        uuid not null references public.events (id) on delete cascade,
  idx             integer not null check (idx >= 0),
  small_blind     integer not null check (small_blind > 0),
  big_blind       integer not null check (big_blind > 0),
  minutes         integer not null check (minutes > 0),
  is_break        boolean not null default false,
  rebuy_open      boolean not null default false,
  color_up_label  text,
  primary key (event_id, idx),
  check (small_blind <= big_blind)
);

-- ---------------------------------------------------------------------------
-- entries (participação de um jogador numa etapa)
-- ---------------------------------------------------------------------------
create table public.entries (
  id             uuid primary key default gen_random_uuid(),
  event_id       uuid not null references public.events (id) on delete cascade,
  player_id      uuid not null references public.players (id) on delete restrict,
  rebuys         integer not null default 0 check (rebuys >= 0),
  -- Sem unique: no fim mútuo, empatados em fichas compartilham a posição.
  position       integer check (position >= 1),
  eliminated_by  uuid references public.players (id) on delete set null,
  eliminated_at  timestamptz,
  final_chips    integer check (final_chips >= 0),
  prize_cents    integer not null default 0 check (prize_cents >= 0),
  points         numeric(8, 2) not null default 0 check (points >= 0),
  created_at     timestamptz not null default now(),
  unique (event_id, player_id),
  check (eliminated_by is distinct from player_id)
);

create index entries_player_id_idx on public.entries (player_id);
create index entries_eliminated_by_idx on public.entries (eliminated_by) where eliminated_by is not null;

-- ---------------------------------------------------------------------------
-- season_payouts (caixinha da temporada: top 3 em 50 / 30 / 20)
-- ---------------------------------------------------------------------------
create table public.season_payouts (
  season_id     uuid not null references public.seasons (id) on delete cascade,
  player_id     uuid not null references public.players (id) on delete restrict,
  position      integer not null check (position between 1 and 3),
  amount_cents  integer not null check (amount_cents >= 0),
  primary key (season_id, player_id)
);

create index season_payouts_player_id_idx on public.season_payouts (player_id);

-- ---------------------------------------------------------------------------
-- admins (usuários do Supabase Auth que podem escrever)
-- ---------------------------------------------------------------------------
create table public.admins (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);
