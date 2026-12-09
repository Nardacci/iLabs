-- iLabs, nova versão. Migração 25: Avaliação do iLabs pelo cliente (quatro formulários e o painel de medição).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md). Testes: banco/testes/testes_avaliacao_do_cliente.mjs.
--
-- Origem: docs/roadmap/formularios-de-avaliacao-do-cliente.md (09/12/2026), com base nos arts. 11 a 14, 21, 22, 23, 34 e 35
-- da IN 134/2022. Perguntas, faixas e prazos do documento são PROPOSTAS a validar com o responsável.
--
-- O que cria (tudo por empresa, com RLS, trilha de auditoria e sem exclusão física):
--  A. avaliacoes_fornecedor + avaliacoes_fornecedor_itens: 12 perguntas (A1 a A12); a avaliação só se conclui com todas
--     avaliadas; concluída, não muda mais (corrige-se abrindo outra).
--  B. avaliacoes_funcao: uma por uso de uma tela (tarefa, resultado, notas, tipo e gravidade). Não se altera.
--  C. aceites_versao: decisão sobre uma versão nova. Não aceita se há defeito que impede o uso, se os testes não foram
--     repetidos com sucesso, ou se a pessoa não leu o que mudou. Não se altera.
--  D. avaliacoes_periodicas: avaliação do art. 35 (satisfação, recomendação, incidentes). Não se altera.
--  E. ilab.painel_avaliacoes(): as contas do painel (pontuação do fornecedor, nota das funções, aceite sem regressão,
--     satisfação e NPS), calculadas só sobre a empresa de quem chama (RLS).
-- Hipótese de trabalho: o "assinado por" do aceite (C6) usa, por ora, quem gravou (criado_por); a assinatura eletrônica
-- com segundo fator, já existente, entra na etapa das telas.

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.avaliacoes_fornecedor (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  fornecedor     text not null check (char_length(btrim(fornecedor)) between 1 and 160),
  situacao       text not null default 'em_andamento' check (situacao in ('em_andamento', 'concluida')),
  concluida_em   timestamptz,
  criado_em      timestamptz not null default now(),
  criado_por     uuid default auth.uid(),
  atualizado_em  timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id),
  check ((situacao = 'concluida') = (concluida_em is not null))
);

create table ilab.avaliacoes_fornecedor_itens (
  id                   uuid primary key default gen_random_uuid(),
  empresa_id           uuid not null references ilab.empresas (id),
  avaliacao_id         uuid not null,
  pergunta             text not null check (pergunta ~ '^A([1-9]|1[0-2])$'),
  resposta_fornecedor  text,
  evidencia            text,
  avaliacao            text check (avaliacao in ('atende', 'atende_em_parte', 'nao_atende', 'nao_se_aplica')),
  criado_em            timestamptz not null default now(),
  criado_por           uuid default auth.uid(),
  atualizado_em        timestamptz,
  atualizado_por       uuid,
  unique (avaliacao_id, pergunta),
  foreign key (avaliacao_id, empresa_id) references ilab.avaliacoes_fornecedor (id, empresa_id)
);

create table ilab.avaliacoes_funcao (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references ilab.empresas (id),
  modulo        text not null check (char_length(btrim(modulo)) between 1 and 80),
  tela          text not null check (char_length(btrim(tela)) between 1 and 120),
  tarefa        text not null check (tarefa in ('sim', 'com_ajuda', 'nao')),
  resultado     text not null check (resultado in ('atende', 'atende_em_parte', 'nao_atende')),
  mensagens_nota smallint not null check (mensagens_nota between 1 and 5),
  faltou        text,
  nota_geral    smallint not null check (nota_geral between 1 and 5),
  tipo          text check (tipo in ('defeito', 'melhoria', 'duvida')),
  gravidade     text check (gravidade in ('impede_uso', 'atrapalha', 'pequeno')),
  acao_aberta   text,
  criado_em     timestamptz not null default now(),
  criado_por    uuid default auth.uid(),
  -- gravidade só existe para defeito, e defeito sempre tem gravidade
  check ((tipo = 'defeito') = (gravidade is not null))
);

create table ilab.aceites_versao (
  id                          uuid primary key default gen_random_uuid(),
  empresa_id                  uuid not null references ilab.empresas (id),
  versao                      text not null check (versao ~ '^[0-9A-Za-z][0-9A-Za-z._-]{0,29}$'),
  li_o_que_mudou              boolean not null,
  testes_repetidos            text not null check (testes_repetidos in ('atende', 'atende_em_parte', 'nao_atende')),
  regressao                   boolean not null,
  defeito_impede_uso_aberto   boolean not null,
  decisao                     text not null check (decisao in ('aceita', 'aceita_com_restricao', 'nao_aceita')),
  restricao                   text,
  criado_em                   timestamptz not null default now(),
  criado_por                  uuid default auth.uid(),
  -- só se aceita sem restrição quando nada impede
  check (decisao <> 'aceita' or (li_o_que_mudou and testes_repetidos = 'atende' and not defeito_impede_uso_aberto)),
  -- aceitar com restrição exige dizer qual
  check (decisao <> 'aceita_com_restricao' or char_length(btrim(coalesce(restricao, ''))) > 0),
  -- defeito que impede o uso nunca é aceito, nem com restrição
  check (not (defeito_impede_uso_aberto and decisao <> 'nao_aceita'))
);
create unique index aceites_versao_unico on ilab.aceites_versao (empresa_id, lower(versao)) where decisao <> 'nao_aceita';

create table ilab.avaliacoes_periodicas (
  id                       uuid primary key default gen_random_uuid(),
  empresa_id               uuid not null references ilab.empresas (id),
  periodo                  text not null check (char_length(btrim(periodo)) between 1 and 40),
  adequado                 text not null check (adequado in ('atende', 'atende_em_parte', 'nao_atende')),
  incidentes_no_periodo    integer not null check (incidentes_no_periodo >= 0),
  incidentes_resolvidos    integer not null check (incidentes_resolvidos >= 0),
  mudanca_nao_acompanhada  text,
  satisfacao               smallint not null check (satisfacao between 1 and 5),
  recomendacao             smallint not null check (recomendacao between 0 and 10),
  revalidar                boolean not null,
  revalidar_quais          text,
  criado_em                timestamptz not null default now(),
  criado_por               uuid default auth.uid(),
  check (incidentes_resolvidos <= incidentes_no_periodo),
  check (not revalidar or char_length(btrim(coalesce(revalidar_quais, ''))) > 0)
);

-- ---------------------------------------------------------------------------
-- 2. Regras do formulário A (itens e conclusão)
-- ---------------------------------------------------------------------------
create function ilab_interno.validar_item_avaliacao_fornecedor() returns trigger
language plpgsql set search_path = '' as $$
declare v_sit text;
begin
  select a.situacao into v_sit from ilab.avaliacoes_fornecedor a where a.id = new.avaliacao_id and a.empresa_id = new.empresa_id;
  if v_sit is null then raise exception 'A avaliação do fornecedor não foi encontrada.'; end if;
  if v_sit = 'concluida' then raise exception 'A avaliação já foi concluída e não muda mais. Abra uma nova avaliação.'; end if;
  if tg_op = 'UPDATE' and (new.avaliacao_id <> old.avaliacao_id or new.pergunta <> old.pergunta) then
    raise exception 'A pergunta e a avaliação do item não mudam.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_item_avaliacao_fornecedor() from public, anon, authenticated;

create function ilab_interno.validar_avaliacao_fornecedor() returns trigger
language plpgsql set search_path = '' as $$
declare v_faltam integer;
begin
  if tg_op = 'UPDATE' then
    if old.situacao = 'concluida' then raise exception 'A avaliação já foi concluída e não muda mais. Abra uma nova avaliação.'; end if;
    if new.fornecedor <> old.fornecedor then raise exception 'O fornecedor da avaliação não muda. Abra uma nova avaliação.'; end if;
  end if;
  if new.situacao = 'concluida' then
    select 12 - count(*) filter (where i.avaliacao is not null) into v_faltam
      from ilab.avaliacoes_fornecedor_itens i where i.avaliacao_id = new.id and i.empresa_id = new.empresa_id;
    if v_faltam > 0 then
      raise exception 'Faltam % das 12 perguntas para avaliar antes de concluir.', v_faltam;
    end if;
    new.concluida_em := now();
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_avaliacao_fornecedor() from public, anon, authenticated;

create function ilab_interno.sem_exclusao_fisica_avaliacao() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Este registro não pode ser excluído nem truncado.';
end $$;
revoke execute on function ilab_interno.sem_exclusao_fisica_avaliacao() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Gatilhos comuns
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['avaliacoes_fornecedor', 'avaliacoes_fornecedor_itens', 'avaliacoes_funcao', 'aceites_versao', 'avaliacoes_periodicas'] loop
    execute format('create trigger %I before insert on ilab.%I for each row execute function ilab_interno.preencher_empresa()', t || '_empresa', t);
    execute format('create trigger %I after insert or update on ilab.%I for each row execute function ilab_interno.registrar_auditoria()', t || '_auditoria', t);
    execute format('create trigger %I before delete on ilab.%I for each row execute function ilab_interno.sem_exclusao_fisica_avaliacao()', t || '_sem_exclusao', t);
    execute format('create trigger %I before truncate on ilab.%I for each statement execute function ilab_interno.sem_exclusao_fisica_avaliacao()', t || '_sem_truncate', t);
  end loop;
  foreach t in array array['avaliacoes_fornecedor', 'avaliacoes_fornecedor_itens'] loop
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.carimbar()', t || '_carimbo', t);
  end loop;
  -- B, C e D nunca se alteram: corrige-se com um novo registro
  foreach t in array array['avaliacoes_funcao', 'aceites_versao', 'avaliacoes_periodicas'] loop
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.bloquear_registro_imutavel()', t || '_imutavel', t);
  end loop;
end $$;
create trigger avaliacoes_fornecedor_valida before insert or update on ilab.avaliacoes_fornecedor
  for each row execute function ilab_interno.validar_avaliacao_fornecedor();
create trigger avaliacoes_fornecedor_itens_valida before insert or update on ilab.avaliacoes_fornecedor_itens
  for each row execute function ilab_interno.validar_item_avaliacao_fornecedor();

-- ---------------------------------------------------------------------------
-- 4. Funções do catálogo e acesso por empresa e função (RLS)
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('avaliacao.fornecedor', 'Avaliação do sistema', 'Avaliação do fornecedor'),
  ('avaliacao.funcoes', 'Avaliação do sistema', 'Avaliação de funções'),
  ('avaliacao.aceite_versao', 'Avaliação do sistema', 'Aceite de versão'),
  ('avaliacao.periodica', 'Avaliação do sistema', 'Avaliação periódica');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, true, true, true
    from ilab.perfis p cross join (values ('avaliacao.fornecedor'), ('avaliacao.funcoes'), ('avaliacao.aceite_versao'), ('avaliacao.periodica')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

call ilab_interno.proteger_tabela('avaliacoes_fornecedor', 'avaliacao.fornecedor');
call ilab_interno.proteger_tabela('avaliacoes_fornecedor_itens', 'avaliacao.fornecedor');
call ilab_interno.proteger_tabela('avaliacoes_funcao', 'avaliacao.funcoes');
call ilab_interno.proteger_tabela('aceites_versao', 'avaliacao.aceite_versao');
call ilab_interno.proteger_tabela('avaliacoes_periodicas', 'avaliacao.periodica');

grant select, insert, update on ilab.avaliacoes_fornecedor, ilab.avaliacoes_fornecedor_itens to authenticated;
grant select, insert on ilab.avaliacoes_funcao, ilab.aceites_versao, ilab.avaliacoes_periodicas to authenticated;
revoke delete, truncate on ilab.avaliacoes_fornecedor, ilab.avaliacoes_fornecedor_itens, ilab.avaliacoes_funcao,
  ilab.aceites_versao, ilab.avaliacoes_periodicas from authenticated, anon;
grant all on ilab.avaliacoes_fornecedor, ilab.avaliacoes_fornecedor_itens, ilab.avaliacoes_funcao,
  ilab.aceites_versao, ilab.avaliacoes_periodicas to service_role;

-- ---------------------------------------------------------------------------
-- 5. Painel: as contas do documento (seção 3.1). security invoker: o RLS limita à empresa de quem chama.
-- ---------------------------------------------------------------------------
create function ilab.painel_avaliacoes() returns table (indicador text, valor numeric)
language sql stable security invoker set search_path = '' as $$
  with ult as (
    select a.id from ilab.avaliacoes_fornecedor a where a.situacao = 'concluida' order by a.concluida_em desc limit 1
  ), forn as (
    select sum(case i.avaliacao when 'atende' then 2 when 'atende_em_parte' then 1 else 0 end)::numeric as pts,
           2 * count(*) filter (where i.avaliacao <> 'nao_se_aplica') as maximo
      from ilab.avaliacoes_fornecedor_itens i join ult on ult.id = i.avaliacao_id
  )
  select 'pontuacao_fornecedor', (select round(pts / nullif(maximo, 0), 4) from forn)
  union all select 'funcoes_avaliadas', (select count(*) from ilab.avaliacoes_funcao)
  union all select 'nota_media_funcoes', (select round(avg(nota_geral), 2) from ilab.avaliacoes_funcao)
  union all select 'funcoes_que_atendem', (select round(avg((resultado = 'atende')::int), 4) from ilab.avaliacoes_funcao)
  union all select 'conclusao_da_tarefa', (select round(avg((tarefa = 'sim')::int), 4) from ilab.avaliacoes_funcao)
  union all select 'defeitos_que_impedem_o_uso', (select count(*) from ilab.avaliacoes_funcao where tipo = 'defeito' and gravidade = 'impede_uso')
  union all select 'versoes_avaliadas', (select count(*) from ilab.aceites_versao)
  union all select 'aceite_sem_regressao', (select round(avg((decisao = 'aceita' and not regressao)::int), 4) from ilab.aceites_versao)
  union all select 'satisfacao_media', (select round(avg(satisfacao), 2) from ilab.avaliacoes_periodicas)
  union all select 'nps', (select round(100.0 * (count(*) filter (where recomendacao >= 9) - count(*) filter (where recomendacao <= 6)) / nullif(count(*), 0), 1) from ilab.avaliacoes_periodicas);
$$;
revoke execute on function ilab.painel_avaliacoes() from public, anon;
grant execute on function ilab.painel_avaliacoes() to authenticated;
