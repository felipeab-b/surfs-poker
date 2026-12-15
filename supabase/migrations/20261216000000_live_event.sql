-- Etapa ao vivo: histórico de ações (para desfazer) e operações atômicas.
-- As regras (posição, prêmios, pontos, limite de rebuys) são calculadas em src/lib/poker;
-- estas funções só validam e gravam tudo numa transação, travando a etapa (FOR UPDATE)
-- para que dois toques simultâneos não gerem posições/rebuys duplicados.

create type public.event_action_kind as enum ('rebuy', 'elimination');

create table public.event_actions (
  id          bigint generated always as identity primary key,
  event_id    uuid not null references public.events (id) on delete cascade,
  entry_id    uuid not null references public.entries (id) on delete cascade,
  kind        public.event_action_kind not null,
  created_at  timestamptz not null default now()
);

create index event_actions_event_id_idx on public.event_actions (event_id, id desc);

alter table public.event_actions enable row level security;
revoke all on table public.event_actions from anon, authenticated;
grant select on table public.event_actions to anon, authenticated;
grant insert, update, delete on table public.event_actions to authenticated;
create policy "Leitura pública" on public.event_actions for select to anon, authenticated using (true);
create policy "Admin insere" on public.event_actions for insert to authenticated with check ((select public.is_admin()));
create policy "Admin atualiza" on public.event_actions for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admin apaga" on public.event_actions for delete to authenticated using ((select public.is_admin()));

-- Relógio do servidor: os clientes corrigem a diferença do relógio local (TV x celular).
create or replace function public.server_now()
returns timestamptz
language sql
stable
set search_path = ''
as $$ select now() $$;

revoke all on function public.server_now() from public;
grant execute on function public.server_now() to anon, authenticated;

-- Trava a etapa e garante que ainda não terminou. Retorna o id.
create or replace function public._lock_open_event(p_event_id uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_status public.event_status;
begin
  if not public.is_admin() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;
  select status into v_status from public.events where id = p_event_id for update;
  if not found then
    raise exception 'Etapa não encontrada' using errcode = 'P0002';
  end if;
  if v_status = 'finished' then
    raise exception 'Etapa já encerrada' using errcode = 'P0001';
  end if;
  return p_event_id;
end
$$;

revoke all on function public._lock_open_event(uuid) from public;

-- Rebuy: +1 no jogador, se o total da etapa ainda não chegou ao limite físico do kit.
create or replace function public.add_rebuy(p_entry_id uuid, p_max_total_rebuys integer)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_event_id uuid;
  v_total integer;
begin
  select event_id into v_event_id from public.entries where id = p_entry_id;
  if v_event_id is null then
    raise exception 'Jogador não encontrado na etapa' using errcode = 'P0002';
  end if;
  perform public._lock_open_event(v_event_id);

  if exists (select 1 from public.entries where id = p_entry_id and position is not null) then
    raise exception 'Jogador já foi eliminado' using errcode = 'P0001';
  end if;
  select coalesce(sum(rebuys), 0) into v_total from public.entries where event_id = v_event_id;
  if v_total >= p_max_total_rebuys then
    raise exception 'Rebuys esgotados' using errcode = 'P0001';
  end if;

  update public.entries set rebuys = rebuys + 1 where id = p_entry_id;
  insert into public.event_actions (event_id, entry_id, kind) values (v_event_id, p_entry_id, 'rebuy');
  update public.events set status = 'running' where id = v_event_id and status = 'scheduled';
end
$$;

-- Eliminação: grava posição (calculada em lib/poker) e quem eliminou.
create or replace function public.eliminate_entry(p_entry_id uuid, p_position integer, p_eliminated_by uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_event_id uuid;
begin
  select event_id into v_event_id from public.entries where id = p_entry_id;
  if v_event_id is null then
    raise exception 'Jogador não encontrado na etapa' using errcode = 'P0002';
  end if;
  perform public._lock_open_event(v_event_id);

  if exists (select 1 from public.entries where id = p_entry_id and position is not null) then
    raise exception 'Jogador já foi eliminado' using errcode = 'P0001';
  end if;
  if p_position < 2 then
    raise exception 'Posição inválida' using errcode = 'P0001';
  end if;
  -- Corrida entre dois toques: a posição já foi usada por outra eliminação.
  if exists (select 1 from public.entries where event_id = v_event_id and position = p_position) then
    raise exception 'Posição já ocupada; recarregue a etapa' using errcode = 'P0001';
  end if;
  if p_eliminated_by is not null and not exists (
    select 1 from public.entries
    where event_id = v_event_id and player_id = p_eliminated_by and position is null and id <> p_entry_id
  ) then
    raise exception 'Quem eliminou precisa estar na mesa' using errcode = 'P0001';
  end if;

  update public.entries
     set position = p_position, eliminated_by = p_eliminated_by, eliminated_at = now()
   where id = p_entry_id;
  insert into public.event_actions (event_id, entry_id, kind) values (v_event_id, p_entry_id, 'elimination');
  update public.events set status = 'running' where id = v_event_id and status = 'scheduled';
end
$$;

-- Desfaz a última ação (rebuy ou eliminação). Retorna o tipo desfeito.
create or replace function public.undo_last_action(p_event_id uuid)
returns public.event_action_kind
language plpgsql
set search_path = ''
as $$
declare
  v_action record;
begin
  perform public._lock_open_event(p_event_id);

  select id, entry_id, kind into v_action
    from public.event_actions
   where event_id = p_event_id
   order by id desc
   limit 1;
  if not found then
    raise exception 'Nada para desfazer' using errcode = 'P0001';
  end if;

  if v_action.kind = 'rebuy' then
    update public.entries set rebuys = rebuys - 1 where id = v_action.entry_id and rebuys > 0;
  else
    update public.entries
       set position = null, eliminated_by = null, eliminated_at = null
     where id = v_action.entry_id;
  end if;

  delete from public.event_actions where id = v_action.id;
  return v_action.kind;
end
$$;

-- Finaliza a etapa com os resultados calculados em lib/poker (posições, prêmios, pontos, fichas).
-- p_results: [{ "entry_id": uuid, "position": int, "prize_cents": int, "points": numeric, "final_chips": int|null }]
create or replace function public.finalize_event(p_event_id uuid, p_ended_by public.end_mode, p_results jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_entries integer;
  v_results integer;
  v_updated integer;
begin
  perform public._lock_open_event(p_event_id);

  select count(*) into v_entries from public.entries where event_id = p_event_id;
  select count(distinct (r ->> 'entry_id')) into v_results from jsonb_array_elements(p_results) r;
  if v_results <> v_entries or jsonb_array_length(p_results) <> v_entries then
    raise exception 'Resultado precisa ter todos os jogadores da etapa' using errcode = 'P0001';
  end if;

  update public.entries e
     set position = r.position,
         prize_cents = r.prize_cents,
         points = r.points,
         final_chips = r.final_chips
    from jsonb_to_recordset(p_results)
         as r(entry_id uuid, position integer, prize_cents integer, points numeric, final_chips integer)
   where e.id = r.entry_id and e.event_id = p_event_id;
  get diagnostics v_updated = row_count;
  if v_updated <> v_entries then
    raise exception 'Resultado com jogador de outra etapa' using errcode = 'P0001';
  end if;

  update public.events
     set status = 'finished',
         ended_by = p_ended_by,
         paused_at = case when started_at is not null then coalesce(paused_at, now()) end
   where id = p_event_id;
end
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'add_rebuy(uuid, integer)',
    'eliminate_entry(uuid, integer, uuid)',
    'undo_last_action(uuid)',
    'finalize_event(uuid, public.end_mode, jsonb)'
  ]
  loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end
$$;
grant execute on function public._lock_open_event(uuid) to authenticated;
