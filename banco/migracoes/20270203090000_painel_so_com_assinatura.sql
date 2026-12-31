-- Migração 59: painel de avaliações conta só o aceite de versão assinado (pendência "migração 26" do documento dos formulários).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
-- Painel de avaliações: o aceite de versão só vale com a assinatura de aprovador de outra pessoa (formulário C).
-- Até aqui o painel contava toda decisão registrada, assinada ou não. A partir daqui as contas "versões avaliadas" e
-- "aceite sem regressão" só consideram os aceites que têm assinatura de aprovador. A regra "quem registrou não assina"
-- continua sendo conferida na hora de assinar (ilab.assinar_registro); o painel só confere que a assinatura existe.
-- Nenhuma tabela muda; só a função do painel é substituída (mesma assinatura).

create or replace function ilab.painel_avaliacoes() returns table (indicador text, valor numeric)
language sql stable security invoker set search_path = '' as $$
  with ult as (
    select a.id from ilab.avaliacoes_fornecedor a where a.situacao = 'concluida' order by a.concluida_em desc limit 1
  ), forn as (
    select sum(case i.avaliacao when 'atende' then 2 when 'atende_em_parte' then 1 else 0 end)::numeric as pts,
           2 * count(*) filter (where i.avaliacao <> 'nao_se_aplica') as maximo
      from ilab.avaliacoes_fornecedor_itens i join ult on ult.id = i.avaliacao_id
  ), aceites as (
    -- só o aceite com assinatura de aprovador vale
    select v.* from ilab.aceites_versao v
     where exists (select 1 from ilab.assinaturas s
                    where s.empresa_id = v.empresa_id and s.tabela = 'aceites_versao'
                      and s.registro_id = v.id::text and s.significado = 'aprovador')
  )
  select 'pontuacao_fornecedor', (select round(pts / nullif(maximo, 0), 4) from forn)
  union all select 'funcoes_avaliadas', (select count(*) from ilab.avaliacoes_funcao)
  union all select 'nota_media_funcoes', (select round(avg(nota_geral), 2) from ilab.avaliacoes_funcao)
  union all select 'funcoes_que_atendem', (select round(avg((resultado = 'atende')::int), 4) from ilab.avaliacoes_funcao)
  union all select 'conclusao_da_tarefa', (select round(avg((tarefa = 'sim')::int), 4) from ilab.avaliacoes_funcao)
  union all select 'defeitos_que_impedem_o_uso', (select count(*) from ilab.avaliacoes_funcao where tipo = 'defeito' and gravidade = 'impede_uso')
  union all select 'versoes_avaliadas', (select count(*) from aceites)
  union all select 'aceite_sem_regressao', (select round(avg((decisao = 'aceita' and not regressao)::int), 4) from aceites)
  union all select 'satisfacao_media', (select round(avg(satisfacao), 2) from ilab.avaliacoes_periodicas)
  union all select 'nps', (select round(100.0 * (count(*) filter (where recomendacao >= 9) - count(*) filter (where recomendacao <= 6)) / nullif(count(*), 0), 1) from ilab.avaliacoes_periodicas);
$$;
revoke execute on function ilab.painel_avaliacoes() from public, anon;
grant execute on function ilab.painel_avaliacoes() to authenticated;

notify pgrst, 'reload schema';
