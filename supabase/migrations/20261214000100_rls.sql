-- RLS: leitura pública (anon), escrita só para admins (tabela admins).
-- A tabela admins não tem policy de escrita: só dá para cadastrar admin pelo
-- SQL Editor do Supabase (ou service role). Ninguém se promove pelo app.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Tabelas do jogo: todo mundo lê, só admin escreve.
do $$
declare
  t text;
begin
  foreach t in array array['players', 'seasons', 'events', 'event_levels', 'entries', 'season_payouts']
  loop
    execute format('alter table public.%I enable row level security', t);

    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on table public.%I to authenticated', t);

    execute format(
      'create policy "Leitura pública" on public.%I for select to anon, authenticated using (true)', t);
    execute format(
      'create policy "Admin insere" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format(
      'create policy "Admin atualiza" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format(
      'create policy "Admin apaga" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end
$$;

-- admins: cada usuário logado só enxerga a própria linha (para o app saber se é admin).
alter table public.admins enable row level security;
revoke all on table public.admins from anon, authenticated;
grant select on table public.admins to authenticated;

create policy "Usuário vê o próprio registro" on public.admins
  for select to authenticated
  using (user_id = (select auth.uid()));
