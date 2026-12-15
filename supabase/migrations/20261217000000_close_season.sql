-- Encerramento de temporada: paga a caixinha ao top 3 (50 / 30 / 20).
-- A divisão (e empates) é calculada em src/lib/poker/season.ts; aqui só validamos e gravamos
-- numa transação, travando a temporada.

create or replace function public.close_season(p_season_id uuid, p_payouts jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_status public.season_status;
  v_fund bigint;
  v_paid bigint;
begin
  if not public.is_admin() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;

  select status into v_status from public.seasons where id = p_season_id for update;
  if not found then
    raise exception 'Temporada não encontrada' using errcode = 'P0002';
  end if;
  if v_status = 'finished' then
    raise exception 'Temporada já encerrada' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.events where season_id = p_season_id and status <> 'finished') then
    raise exception 'Há etapas não encerradas nesta temporada' using errcode = 'P0001';
  end if;

  if jsonb_typeof(p_payouts) <> 'array' then
    raise exception 'Pagamentos inválidos' using errcode = 'P0001';
  end if;

  -- Caixinha = soma, por etapa encerrada, de (pote − prêmios pagos), igual a lib/poker/season.ts.
  select coalesce(sum(greatest(0, ev.buy_in_cents * t.players + ev.rebuy_price_cents * t.rebuys - t.prizes)), 0)
    into v_fund
    from public.events ev
    join (
      select event_id, count(*) as players, sum(rebuys) as rebuys, sum(prize_cents) as prizes
        from public.entries
       group by event_id
    ) t on t.event_id = ev.id
   where ev.season_id = p_season_id and ev.status = 'finished';

  select coalesce(sum((p ->> 'amount_cents')::bigint), 0) into v_paid from jsonb_array_elements(p_payouts) p;
  if v_paid <> v_fund then
    raise exception 'Pagamentos (%) não batem com a caixinha (%)', v_paid, v_fund using errcode = 'P0001';
  end if;

  if exists (
    select 1
      from jsonb_to_recordset(p_payouts) as r(player_id uuid, position integer, amount_cents integer)
     where not exists (
       select 1
         from public.entries en
         join public.events ev on ev.id = en.event_id
        where ev.season_id = p_season_id and en.player_id = r.player_id
     )
  ) then
    raise exception 'Pagamento para jogador que não jogou a temporada' using errcode = 'P0001';
  end if;

  insert into public.season_payouts (season_id, player_id, position, amount_cents)
  select p_season_id, r.player_id, r.position, r.amount_cents
    from jsonb_to_recordset(p_payouts) as r(player_id uuid, position integer, amount_cents integer);

  update public.seasons
     set status = 'finished',
         ends_on = coalesce(ends_on, greatest(starts_on, (now() at time zone 'America/Sao_Paulo')::date))
   where id = p_season_id;
end
$$;

revoke all on function public.close_season(uuid, jsonb) from public;
grant execute on function public.close_season(uuid, jsonb) to authenticated;
