-- Endurecimento das funções de escrita.
-- 1) O Supabase dá EXECUTE direto para anon em funções novas (default privileges), e
--    `revoke ... from public` não tira isso. Visitante sem login não precisa chamar nenhuma delas.
-- 2) add_rebuy / eliminate_entry checam admin antes de procurar o jogador (antes, um anon
--    conseguia descobrir se um id existia pela mensagem de erro).

create or replace function public.add_rebuy(p_entry_id uuid, p_max_total_rebuys integer)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_event_id uuid;
  v_total integer;
begin
  if not public.is_admin() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;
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


create or replace function public.eliminate_entry(p_entry_id uuid, p_position integer, p_eliminated_by uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_event_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;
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


do $$
declare
  f text;
begin
  foreach f in array array[
    '_lock_open_event(uuid)',
    'add_rebuy(uuid, integer)',
    'eliminate_entry(uuid, integer, uuid)',
    'undo_last_action(uuid)',
    'finalize_event(uuid, public.end_mode, jsonb)',
    'close_season(uuid, jsonb)'
  ]
  loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end
$$;
