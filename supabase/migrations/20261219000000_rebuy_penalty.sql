-- Penalidade de rebuy no ranking: pontos descontados por rebuy em cada etapa (padrão 3).
-- Os pontos são calculados em src/lib/poker/ranking.ts ao finalizar a etapa e gravados em entries;
-- etapas já encerradas mantêm os pontos que foram gravados.

alter table public.seasons
  add column rebuy_penalty numeric(5, 2) not null default 3
  constraint seasons_rebuy_penalty_check check (rebuy_penalty >= 0 and rebuy_penalty <= 100);
