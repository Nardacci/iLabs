-- Migração 56: Análise do CQ (AR-ANA-01, decisões D-ANA-01 a 10 aprovadas em 31/12/2026).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
--
-- Programar a análise de uma amostragem concluída, digitar o resultado de cada ensaio (com equipamento, padrão
-- e cálculo), o banco classifica dentro ou fora do limite, e concluir com a assinatura do analista.
-- O laudo e a decisão sobre o lote ficam para a fatia 4.

create table ilab.analises (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  numero           text not null,
  solicitacao_id   uuid not null,
  lote_id          uuid not null,
  amostragem_id    uuid not null,
  tipo_analise     text not null check (tipo_analise in ('fisico_quimica', 'microbiologica')),
  analista_id      uuid not null,
  data_inicio      date not null,
  situacao         text not null default 'programada' check (situacao in ('programada', 'em_andamento', 'concluida', 'cancelada')),
  tem_fora_limite  boolean not null default false,
  concluida_em     timestamptz,
  concluida_por    uuid,
  assinatura_id    bigint,
  programada_em    timestamptz not null default now(),
  programada_por   uuid not null default auth.uid(),
  versao           integer not null default 1,
  criado_em        timestamptz not null default now(),
  criado_por       uuid default auth.uid(),
  atualizado_em    timestamptz,
  atualizado_por   uuid,
  unique (id, empresa_id),
  unique (empresa_id, numero),
  foreign key (solicitacao_id, empresa_id) references ilab.solicitacoes_analise (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (amostragem_id, empresa_id) references ilab.amostragens (id, empresa_id)
);
create unique index analises_uma_por_tipo on ilab.analises (empresa_id, solicitacao_id, tipo_analise) where situacao <> 'cancelada';
create index analises_lote on ilab.analises (empresa_id, lote_id);
create index analises_situacao on ilab.analises (empresa_id, situacao, data_inicio);
create trigger analises_carimbo before update on ilab.analises
  for each row execute function ilab_interno.carimbar();
create trigger analises_auditoria after insert or update on ilab.analises
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.analise_ensaios (
  id                 uuid primary key default gen_random_uuid(),
  empresa_id         uuid not null references ilab.empresas (id),
  analise_id         uuid not null,
  ordem              integer not null check (ordem > 0),
  regra_id           uuid not null,
  regra_numero       text not null,
  regra_versao       integer not null,
  ensaio             text not null,
  metodo             text,
  tipo_resultado     text not null check (tipo_resultado in ('faixa', 'conforme')),
  minimo             numeric(18, 6),
  maximo             numeric(18, 6),
  unidade_id         uuid,
  exige_teor         boolean not null default false,
  resultado_num      numeric(18, 6),
  resultado_conforme boolean,
  classificacao      text check (classificacao in ('dentro', 'fora')),
  data_ensaio        date,
  equipamento_id     uuid,
  padrao_id          uuid,
  calculo            text,
  teor               numeric(7, 3) check (teor is null or teor between 0 and 200),
  observacao         text,
  digitado_por       uuid,
  digitado_em        timestamptz,
  unique (id, empresa_id),
  unique (analise_id, ordem),
  foreign key (analise_id, empresa_id) references ilab.analises (id, empresa_id),
  foreign key (regra_id, empresa_id) references ilab.regras_analise (id, empresa_id),
  foreign key (unidade_id, empresa_id) references ilab.unidades_medida (id, empresa_id),
  foreign key (equipamento_id, empresa_id) references ilab.bens (id, empresa_id),
  foreign key (padrao_id, empresa_id) references ilab.padroes_referencia (id, empresa_id)
);
create index analise_ensaios_a on ilab.analise_ensaios (empresa_id, analise_id, ordem);
create trigger analise_ensaios_auditoria after insert or update on ilab.analise_ensaios
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.analise_historico (
  id              bigint generated always as identity primary key,
  empresa_id      uuid not null references ilab.empresas (id),
  analise_id      uuid not null,
  passo           text not null check (passo in ('programada', 'reagendada', 'digitado', 'corrigido', 'concluida', 'cancelada')),
  de              text,
  para            text not null,
  motivo          text,
  ensaio_id       uuid,
  valor_anterior  text,
  assinatura_id   bigint unique,
  usuario_id      uuid default auth.uid(),
  em              timestamptz not null default now(),
  foreign key (analise_id, empresa_id) references ilab.analises (id, empresa_id)
);
create index analise_historico_a on ilab.analise_historico (empresa_id, analise_id, em);

-- ---------------------------------------------------------------------------
-- Proteções: concluída ou cancelada não muda; histórico e ensaios não se apagam
-- ---------------------------------------------------------------------------
create function ilab_interno.bloquear_historico_da_analise() returns trigger
language plpgsql as $$
begin
  raise exception 'O histórico da análise não pode ser alterado nem apagado.';
end $$;
revoke execute on function ilab_interno.bloquear_historico_da_analise() from public, anon, authenticated;
create function ilab_interno.proteger_analise() returns trigger
language plpgsql as $$
begin
  if tg_table_name = 'analises' and tg_op = 'UPDATE' and old.situacao in ('programada', 'em_andamento') then
    return new;
  end if;
  raise exception 'Análise concluída ou cancelada não pode ser alterada nem cancelada.';
end $$;
revoke execute on function ilab_interno.proteger_analise() from public, anon, authenticated;
create trigger analises_protegida before update or delete on ilab.analises
  for each row execute function ilab_interno.proteger_analise();
create trigger analises_sem_truncate before truncate on ilab.analises
  for each statement execute function ilab_interno.proteger_analise();

create function ilab_interno.proteger_ensaio_da_analise() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_sit text;
begin
  if tg_op = 'DELETE' then
    raise exception 'O ensaio de uma análise não pode ser apagado.';
  end if;
  select a.situacao into v_sit from ilab.analises a where a.id = old.analise_id and a.empresa_id = old.empresa_id;
  if v_sit not in ('programada', 'em_andamento') then
    raise exception 'Análise concluída ou cancelada não pode ser alterada nem cancelada.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.proteger_ensaio_da_analise() from public, anon, authenticated;
create trigger analise_ensaios_protegido before update or delete on ilab.analise_ensaios
  for each row execute function ilab_interno.proteger_ensaio_da_analise();
create trigger analise_ensaios_sem_truncate before truncate on ilab.analise_ensaios
  for each statement execute function ilab_interno.bloquear_historico_da_analise();

create trigger analise_historico_imutavel before update or delete on ilab.analise_historico
  for each row execute function ilab_interno.bloquear_historico_da_analise();
create trigger analise_historico_sem_truncate before truncate on ilab.analise_historico
  for each statement execute function ilab_interno.bloquear_historico_da_analise();

-- ---------------------------------------------------------------------------
-- Funções de acesso, parâmetros e avisos
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('qualidade.analise', 'Qualidade', 'Análise: programar e consultar'),
  ('qualidade.analise_fq', 'Qualidade', 'Análise físico-química: digitar resultados e concluir (analista)'),
  ('qualidade.analise_micro', 'Qualidade', 'Análise microbiológica: digitar resultados e concluir (analista)');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('qualidade.analise'), ('qualidade.analise_fq'), ('qualidade.analise_micro')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('analise_exige_treinamento', 'estoque', 'Análise', 'Exigir analista treinado no método',
   'Fica desligado até o treinamento existir no sistema (Garantia da Qualidade). Ligado, o analista precisa estar treinado no método do ensaio.',
   'simnao', null, null, null, false, 'false', 'true', false, 'Controle da Qualidade', 430),
  ('analise_exige_calibracao_valida', 'estoque', 'Análise', 'Exigir equipamento com calibração válida',
   'Fica desligado até a calibração existir no sistema (Produção). A análise já guarda o equipamento usado em cada ensaio.',
   'simnao', null, null, null, false, 'false', 'true', false, 'Controle da Qualidade', 440),
  ('analise_exige_padrao', 'estoque', 'Análise', 'Exigir padrão de referência em todo ensaio',
   'Desligado, o padrão de referência é opcional no ensaio; quando informado, precisa estar ativo e dentro da validade na data do ensaio.',
   'simnao', null, null, null, false, 'false', 'true', false, 'Controle da Qualidade', 450),
  ('analise_dias_sem_laudo', 'estoque', 'Análise', 'Avisar análise concluída sem laudo depois de (dias)',
   'Depois de quantos dias a análise concluída e ainda sem laudo aparece na Central de Notificações.',
   'inteiro', 1, 90, null, false, '5', null, false, 'Central de Notificações', 460);

create function ilab_interno.avisos_analise_atrasada(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language sql stable security definer set search_path = '' as $$
  select a.id::text, a.versao::text,
         'A análise ' || a.numero || ' estava programada para ' || to_char(a.data_inicio, 'DD/MM/YYYY') || ' e ainda não foi iniciada.',
         'qualidade/analises', 'atencao', a.data_inicio
    from ilab.analises a
   where a.empresa_id = p_empresa and a.situacao = 'programada' and a.data_inicio < current_date
$$;
revoke execute on function ilab_interno.avisos_analise_atrasada(uuid) from public, anon, authenticated;

create function ilab_interno.avisos_analise_sem_laudo(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language sql stable security definer set search_path = '' as $$
  select a.id::text, a.versao::text,
         'A análise ' || a.numero || ' foi concluída em ' || to_char(a.concluida_em, 'DD/MM/YYYY') || ' e ainda não tem laudo.',
         'qualidade/analises', 'atencao', a.concluida_em::date
    from ilab.analises a
   where a.empresa_id = p_empresa and a.situacao = 'concluida'
     and a.concluida_em < now() - make_interval(days => ilab_interno.valor_do_parametro(p_empresa, 'analise_dias_sem_laudo')::integer)
$$;
revoke execute on function ilab_interno.avisos_analise_sem_laudo(uuid) from public, anon, authenticated;

insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('analise_atrasada', 'Qualidade', 'Análise atrasada',
   'Análise programada cuja data de início já passou e que ainda não recebeu nenhum resultado.',
   'qualidade.analise', 'consultar', 'avisos_analise_atrasada', 120),
  ('analise_sem_laudo', 'Qualidade', 'Análise concluída sem laudo',
   'Análise concluída há mais dias do que o parâmetro permite e que ainda não tem laudo.',
   'qualidade.analise', 'consultar', 'avisos_analise_sem_laudo', 130);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table ilab.analises enable row level security;
alter table ilab.analise_ensaios enable row level security;
alter table ilab.analise_historico enable row level security;
create policy analises_sel on ilab.analises for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.analise', 'consultar'));
create policy analise_ensaios_sel on ilab.analise_ensaios for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.analise', 'consultar'));
create policy analise_historico_sel on ilab.analise_historico for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.analise', 'historico'));
grant select on ilab.analises, ilab.analise_ensaios, ilab.analise_historico to authenticated;
revoke all on ilab.analises, ilab.analise_ensaios, ilab.analise_historico from anon;
revoke insert, update, delete, truncate on ilab.analises, ilab.analise_ensaios, ilab.analise_historico from authenticated;
grant all on ilab.analises, ilab.analise_ensaios, ilab.analise_historico to service_role;

-- ---------------------------------------------------------------------------
-- Apoio interno
-- ---------------------------------------------------------------------------
create function ilab_interno.funcao_do_analista(p_tipo text) returns text
language sql immutable set search_path = '' as $$
  select case p_tipo when 'fisico_quimica' then 'qualidade.analise_fq' else 'qualidade.analise_micro' end
$$;
revoke execute on function ilab_interno.funcao_do_analista(text) from public, anon, authenticated;

-- ganchos desligados: treinamento (Garantia da Qualidade) e calibração (Produção)
create function ilab_interno.analista_treinado(p_usuario uuid, p_metodo text) returns boolean
language sql stable security definer set search_path = '' as $$ select true $$;
revoke execute on function ilab_interno.analista_treinado(uuid, text) from public, anon, authenticated;

create function ilab_interno.equipamento_calibrado(p_bem uuid) returns boolean
language sql stable security definer set search_path = '' as $$ select true $$;
revoke execute on function ilab_interno.equipamento_calibrado(uuid) from public, anon, authenticated;

create function ilab_interno.carregar_analise(p_id uuid, p_versao integer) returns ilab.analises
language plpgsql security definer set search_path = '' as $$
declare v ilab.analises;
begin
  select * into v from ilab.analises where id = p_id and empresa_id = ilab_interno.empresa_atual() for update;
  if not found then raise exception 'Análise não encontrada.'; end if;
  if p_versao is distinct from v.versao then
    raise exception 'A análise mudou desde que você abriu a tela. Atualize e confira.';
  end if;
  return v;
end $$;
revoke execute on function ilab_interno.carregar_analise(uuid, integer) from public, anon, authenticated;

create function ilab_interno.gravar_passo_analise(p_analise uuid, p_passo text, p_de text, p_para text, p_motivo text,
                                                  p_ensaio uuid, p_valor_anterior text, p_assinatura bigint)
returns void
language sql security definer set search_path = '' as $$
  insert into ilab.analise_historico (empresa_id, analise_id, passo, de, para, motivo, ensaio_id, valor_anterior, assinatura_id)
  values (ilab_interno.empresa_atual(), p_analise, p_passo, p_de, p_para, p_motivo, p_ensaio, p_valor_anterior, p_assinatura)
$$;
revoke execute on function ilab_interno.gravar_passo_analise(uuid, text, text, text, text, uuid, text, bigint) from public, anon, authenticated;

create function ilab_interno.assinatura_da_analise(p_analise uuid, p_depois_de timestamptz) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = 'analises'
     and s.registro_id = p_analise::text and s.significado = 'autor'
     and s.assinado_em >= now() - interval '10 minutes' and s.assinado_em >= p_depois_de
     and not exists (select 1 from ilab.analise_historico h where h.assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;
revoke execute on function ilab_interno.assinatura_da_analise(uuid, timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Programar, reagendar e cancelar
-- ---------------------------------------------------------------------------
create function ilab.programar_analise(p_solicitacao uuid, p_tipo text, p_analista uuid, p_data date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); s ilab.solicitacoes_analise; v_lote ilab.lotes; v_agm uuid; v_id uuid; v_n integer;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.analise', 'incluir') then
    raise exception 'Você não tem permissão para programar análises.';
  end if;
  select * into s from ilab.solicitacoes_analise where id = p_solicitacao and empresa_id = v_emp for update;
  if not found then raise exception 'Solicitação de análise não encontrada.'; end if;
  if s.situacao not in ('aberta', 'em_andamento') then
    raise exception 'A solicitação não está em condição de receber análise (situação: %).', s.situacao;
  end if;
  if p_tipo is null or p_tipo not in ('fisico_quimica', 'microbiologica') then raise exception 'Tipo de análise inválido.'; end if;
  select a.id into v_agm from ilab.amostragens a
   where a.empresa_id = v_emp and a.solicitacao_id = p_solicitacao and a.tipo_analise = p_tipo and a.situacao = 'concluida';
  if v_agm is null then
    raise exception 'Não há amostragem concluída (verificada) deste tipo para esta solicitação.';
  end if;
  if exists (select 1 from ilab.analises x where x.empresa_id = v_emp and x.solicitacao_id = p_solicitacao and x.tipo_analise = p_tipo and x.situacao <> 'cancelada') then
    raise exception 'Já existe análise para esta solicitação e tipo de análise.';
  end if;
  select * into v_lote from ilab.lotes where id = s.lote_id and empresa_id = v_emp;
  select count(*) into v_n from ilab.regras_analise r
   where r.empresa_id = v_emp and r.material_id = v_lote.material_id and r.tipo_analise = p_tipo and r.situacao = 'vigente';
  if v_n = 0 then
    raise exception 'Este material não tem regra de análise vigente para este tipo. Cadastre e aprove a regra antes.';
  end if;
  if p_analista is null or not ilab_interno.usuario_tem_funcao(p_analista, ilab_interno.funcao_do_analista(p_tipo), 'alterar') then
    raise exception 'O analista precisa ter a função de analista deste tipo de análise.';
  end if;
  if p_data is null or p_data < current_date then raise exception 'A data de início não pode ser anterior a hoje.'; end if;
  insert into ilab.analises (empresa_id, numero, solicitacao_id, lote_id, amostragem_id, tipo_analise, analista_id, data_inicio)
    values (v_emp, ilab_interno.numero_da_regra(v_emp, 'ANA-' || to_char(current_date, 'YYYY')), p_solicitacao, s.lote_id, v_agm, p_tipo, p_analista, p_data)
    returning id into v_id;
  insert into ilab.analise_ensaios (empresa_id, analise_id, ordem, regra_id, regra_numero, regra_versao, ensaio, metodo, tipo_resultado,
                                    minimo, maximo, unidade_id, exige_teor)
    select v_emp, v_id, row_number() over (order by r.numero), r.id, r.numero, r.versao_regra, r.ensaio, r.metodo, r.tipo_resultado,
           r.minimo, r.maximo, r.unidade_id, r.exige_teor
      from ilab.regras_analise r
     where r.empresa_id = v_emp and r.material_id = v_lote.material_id and r.tipo_analise = p_tipo and r.situacao = 'vigente';
  update ilab.solicitacoes_analise set situacao = 'em_andamento' where id = p_solicitacao and situacao = 'aberta';
  perform ilab_interno.gravar_passo_analise(v_id, 'programada', null, 'programada', 'Análise programada', null, null, null);
  return v_id;
end $$;
revoke execute on function ilab.programar_analise(uuid, text, uuid, date) from public, anon;
grant execute on function ilab.programar_analise(uuid, text, uuid, date) to authenticated;

create function ilab.reagendar_analise(p_analise uuid, p_versao integer, p_analista uuid, p_data date, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); a ilab.analises; v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.analise', 'alterar') then
    raise exception 'Você não tem permissão para reagendar análises.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  a := ilab_interno.carregar_analise(p_analise, p_versao);
  if a.situacao in ('concluida', 'cancelada') then raise exception 'Análise concluída ou cancelada não pode ser alterada nem cancelada.'; end if;
  if a.situacao <> 'programada' then raise exception 'Só se reagenda uma análise ainda sem resultados.'; end if;
  if p_analista is null or not ilab_interno.usuario_tem_funcao(p_analista, ilab_interno.funcao_do_analista(a.tipo_analise), 'alterar') then
    raise exception 'O analista precisa ter a função de analista deste tipo de análise.';
  end if;
  if p_data is null or p_data < current_date then raise exception 'A data de início não pode ser anterior a hoje.'; end if;
  update ilab.analises set analista_id = p_analista, data_inicio = p_data, versao = versao + 1 where id = a.id;
  perform ilab_interno.gravar_passo_analise(a.id, 'reagendada', 'programada', 'programada',
    v_mot || ' (de ' || to_char(a.data_inicio, 'DD/MM/YYYY') || ' para ' || to_char(p_data, 'DD/MM/YYYY') || ')', null, null, null);
end $$;
revoke execute on function ilab.reagendar_analise(uuid, integer, uuid, date, text) from public, anon;
grant execute on function ilab.reagendar_analise(uuid, integer, uuid, date, text) to authenticated;

create function ilab.cancelar_analise(p_analise uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); a ilab.analises; v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.analise', 'alterar') then
    raise exception 'Você não tem permissão para cancelar análises.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  a := ilab_interno.carregar_analise(p_analise, p_versao);
  if a.situacao not in ('programada', 'em_andamento') then
    raise exception 'Análise concluída ou cancelada não pode ser alterada nem cancelada.';
  end if;
  update ilab.analises set situacao = 'cancelada', versao = versao + 1 where id = a.id;
  perform ilab_interno.gravar_passo_analise(a.id, 'cancelada', a.situacao, 'cancelada', v_mot, null, null, null);
end $$;
revoke execute on function ilab.cancelar_analise(uuid, integer, text) from public, anon;
grant execute on function ilab.cancelar_analise(uuid, integer, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Digitar (ou corrigir) o resultado de um ensaio
-- ---------------------------------------------------------------------------
create function ilab.registrar_resultado(p_analise uuid, p_versao integer, p_ensaio uuid, p_resultado text, p_data date,
                                         p_equipamento uuid, p_padrao uuid, p_calculo text, p_teor numeric, p_observacao text,
                                         p_motivo text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); a ilab.analises; e ilab.analise_ensaios; v_lote ilab.lotes;
  v_txt text; v_num numeric; v_conf boolean; v_class text; v_obs text; v_ant text; v_mot text; v_tem boolean;
  v_bem ilab.bens; v_pad ilab.padroes_referencia;
begin
  if v_emp is null then raise exception 'Você não tem permissão para digitar resultados.'; end if;
  select * into a from ilab.analises where id = p_analise and empresa_id = v_emp;
  if not found then raise exception 'Análise não encontrada.'; end if;
  if not ilab_interno.pode(ilab_interno.funcao_do_analista(a.tipo_analise), 'alterar') then
    raise exception 'Você não tem permissão para digitar resultados.';
  end if;
  a := ilab_interno.carregar_analise(p_analise, p_versao);
  if a.situacao not in ('programada', 'em_andamento') then
    raise exception 'Análise concluída ou cancelada não pode ser alterada nem cancelada.';
  end if;
  if a.analista_id <> auth.uid() then raise exception 'Só o analista programado digita ou conclui esta análise.'; end if;
  if ilab_interno.valor_do_parametro(v_emp, 'analise_exige_treinamento') = 'true' and not ilab_interno.analista_treinado(auth.uid(), null) then
    raise exception 'O analista não está treinado no método.';
  end if;
  select * into e from ilab.analise_ensaios where id = p_ensaio and analise_id = a.id and empresa_id = v_emp for update;
  if not found then raise exception 'Ensaio não encontrado nesta análise.'; end if;
  -- resultado
  if e.tipo_resultado = 'faixa' then
    v_txt := replace(btrim(coalesce(p_resultado, '')), ',', '.');
    if v_txt !~ '^-?[0-9]{1,11}(\.[0-9]{1,6})?$' then
      raise exception 'O resultado não combina com o tipo do ensaio (%).', e.ensaio;
    end if;
    v_num := v_txt::numeric;
    v_class := case when (e.minimo is null or v_num >= e.minimo) and (e.maximo is null or v_num <= e.maximo) then 'dentro' else 'fora' end;
  else
    v_txt := lower(btrim(coalesce(p_resultado, '')));
    v_conf := case when v_txt = 'conforme' then true when v_txt in ('nao conforme', 'não conforme') then false else null end;
    if v_conf is null then raise exception 'O resultado não combina com o tipo do ensaio (%).', e.ensaio; end if;
    v_class := case when v_conf then 'dentro' else 'fora' end;
  end if;
  -- data
  if p_data is null or p_data > current_date or p_data < a.programada_em::date then
    raise exception 'A data do ensaio não pode estar no futuro nem antes da programação.';
  end if;
  -- equipamento
  select * into v_bem from ilab.bens where id = p_equipamento and empresa_id = v_emp;
  if p_equipamento is null or not found or v_bem.situacao <> 'ativo' or v_bem.tipo not in ('equipamento', 'instrumento') then
    raise exception 'Informe o equipamento usado: um bem ativo de categoria equipamento ou instrumento.';
  end if;
  if ilab_interno.valor_do_parametro(v_emp, 'analise_exige_calibracao_valida') = 'true' and not ilab_interno.equipamento_calibrado(p_equipamento) then
    raise exception 'O equipamento não tem calibração válida.';
  end if;
  -- padrão
  if p_padrao is null then
    if ilab_interno.valor_do_parametro(v_emp, 'analise_exige_padrao') = 'true' then
      raise exception 'Informe o padrão de referência usado neste ensaio.';
    end if;
  else
    select * into v_pad from ilab.padroes_referencia where id = p_padrao and empresa_id = v_emp;
    if not found or not v_pad.ativo or v_pad.validade < p_data then
      raise exception 'O padrão de referência está inativo ou vencido na data do ensaio.';
    end if;
  end if;
  -- teor
  if e.exige_teor and (p_teor is null or p_teor < 0 or p_teor > 200) then
    raise exception 'O ensaio % exige o teor.', e.ensaio;
  end if;
  if p_teor is not null and (p_teor < 0 or p_teor > 200) then
    raise exception 'O teor deve estar entre 0 e 200 %%.';
  end if;
  -- observação obrigatória fora do limite
  v_obs := nullif(btrim(coalesce(p_observacao, '')), '');
  if v_class = 'fora' and (v_obs is null or length(v_obs) < 5) then
    raise exception 'O resultado de % está fora do limite: informe a observação.', e.ensaio;
  end if;
  -- correção
  v_tem := e.resultado_num is not null or e.resultado_conforme is not null;
  if v_tem then
    v_mot := ilab_interno.exigir_motivo(p_motivo);
    v_ant := coalesce(trim_scale(e.resultado_num)::text, case when e.resultado_conforme then 'conforme' else 'não conforme' end)
             || ' (' || e.classificacao || ')';
  end if;
  update ilab.analise_ensaios set resultado_num = v_num, resultado_conforme = v_conf, classificacao = v_class, data_ensaio = p_data,
         equipamento_id = p_equipamento, padrao_id = p_padrao, calculo = nullif(btrim(coalesce(p_calculo, '')), ''),
         teor = p_teor, observacao = v_obs, digitado_por = auth.uid(), digitado_em = now()
   where id = e.id;
  update ilab.analises set versao = versao + 1,
         situacao = 'em_andamento',
         tem_fora_limite = exists (select 1 from ilab.analise_ensaios x where x.analise_id = a.id and x.classificacao = 'fora')
   where id = a.id;
  if a.situacao = 'programada' then
    select * into v_lote from ilab.lotes where id = a.lote_id and empresa_id = v_emp;
    if v_lote.situacao = 'quarentena' then
      perform ilab_interno.mudar_situacao_lote(a.lote_id, 'em_analise', 'analise', 'Primeiro resultado da análise ' || a.numero, null);
    end if;
  end if;
  perform ilab_interno.gravar_passo_analise(a.id, case when v_tem then 'corrigido' else 'digitado' end,
    a.situacao, 'em_andamento', coalesce(v_mot, e.ensaio || ': ' || v_class), e.id, v_ant, null);
end $$;
revoke execute on function ilab.registrar_resultado(uuid, integer, uuid, text, date, uuid, uuid, text, numeric, text, text) from public, anon;
grant execute on function ilab.registrar_resultado(uuid, integer, uuid, text, date, uuid, uuid, text, numeric, text, text) to authenticated;

create function ilab.concluir_analise(p_analise uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); a ilab.analises; v_ass bigint;
begin
  if v_emp is null then raise exception 'Você não tem permissão para concluir análises.'; end if;
  select * into a from ilab.analises where id = p_analise and empresa_id = v_emp;
  if not found then raise exception 'Análise não encontrada.'; end if;
  if not ilab_interno.pode(ilab_interno.funcao_do_analista(a.tipo_analise), 'alterar') then
    raise exception 'Você não tem permissão para concluir análises.';
  end if;
  a := ilab_interno.carregar_analise(p_analise, p_versao);
  if a.situacao not in ('programada', 'em_andamento') then
    raise exception 'Análise concluída ou cancelada não pode ser alterada nem cancelada.';
  end if;
  if a.analista_id <> auth.uid() then raise exception 'Só o analista programado digita ou conclui esta análise.'; end if;
  if exists (select 1 from ilab.analise_ensaios e where e.analise_id = a.id and e.resultado_num is null and e.resultado_conforme is null) then
    raise exception 'Há ensaio sem resultado. Preencha todos antes de concluir.';
  end if;
  v_ass := ilab_interno.assinatura_da_analise(a.id, a.programada_em);
  if v_ass is null then raise exception 'Assine com a sua senha antes de concluir.'; end if;
  update ilab.analises set situacao = 'concluida', concluida_em = now(), concluida_por = auth.uid(), assinatura_id = v_ass, versao = versao + 1
   where id = a.id;
  perform ilab_interno.gravar_passo_analise(a.id, 'concluida', a.situacao, 'concluida', 'Concluída com assinatura do analista', null, null, v_ass);
end $$;
revoke execute on function ilab.concluir_analise(uuid, integer) from public, anon;
grant execute on function ilab.concluir_analise(uuid, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Consultas
-- ---------------------------------------------------------------------------
create function ilab.solicitacoes_para_analise()
returns table (id uuid, lote text, lote_fabricante text, material text, tipo_analise text, concluida_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.analise', 'consultar') then
    raise exception 'Você não tem permissão para consultar análises.';
  end if;
  return query
    select s.id, l.numero_interno, l.lote_fabricante, m.codigo || ' · ' || m.descricao, g.tipo_analise, g.verificada_em
      from ilab.amostragens g
      join ilab.solicitacoes_analise s on s.id = g.solicitacao_id and s.empresa_id = g.empresa_id
      join ilab.lotes l on l.id = s.lote_id and l.empresa_id = s.empresa_id
      join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
     where g.empresa_id = v_emp and g.situacao = 'concluida' and s.situacao in ('aberta', 'em_andamento')
       and not exists (select 1 from ilab.analises x where x.empresa_id = g.empresa_id and x.solicitacao_id = g.solicitacao_id
                          and x.tipo_analise = g.tipo_analise and x.situacao <> 'cancelada')
     order by g.verificada_em;
end $$;
revoke execute on function ilab.solicitacoes_para_analise() from public, anon;
grant execute on function ilab.solicitacoes_para_analise() to authenticated;

create function ilab.analistas(p_tipo text)
returns table (id uuid, nome text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.analise', 'consultar') then
    raise exception 'Você não tem permissão para consultar análises.';
  end if;
  return query
    select u.id, u.nome from ilab.usuarios u
     where u.empresa_id = v_emp and u.ativo and ilab_interno.usuario_tem_funcao(u.id, ilab_interno.funcao_do_analista(p_tipo), 'alterar')
     order by u.nome;
end $$;
revoke execute on function ilab.analistas(text) from public, anon;
grant execute on function ilab.analistas(text) to authenticated;

create function ilab.equipamentos_para_analise()
returns table (id uuid, codigo text, descricao text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.analise', 'consultar') then
    raise exception 'Você não tem permissão para consultar análises.';
  end if;
  return query
    select b.id, b.codigo, b.descricao from ilab.bens b
     where b.empresa_id = v_emp and b.situacao = 'ativo' and b.tipo in ('equipamento', 'instrumento') order by b.codigo;
end $$;
revoke execute on function ilab.equipamentos_para_analise() from public, anon;
grant execute on function ilab.equipamentos_para_analise() to authenticated;

create function ilab.padroes_para_analise(p_data date default null)
returns table (id uuid, codigo text, nome text, lote text, validade date)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.analise', 'consultar') then
    raise exception 'Você não tem permissão para consultar análises.';
  end if;
  return query
    select p.id, p.codigo, p.nome, p.lote, p.validade from ilab.padroes_referencia p
     where p.empresa_id = v_emp and p.ativo and p.validade >= coalesce(p_data, current_date) order by p.codigo, p.lote;
end $$;
revoke execute on function ilab.padroes_para_analise(date) from public, anon;
grant execute on function ilab.padroes_para_analise(date) to authenticated;

create function ilab.listar_analises(p_situacao text default null, p_busca text default null, p_tipo text default null,
                                     p_analista uuid default null, p_atrasadas boolean default false,
                                     p_fora_limite boolean default false, p_limite integer default 50, p_deslocamento integer default 0)
returns table (id uuid, numero text, lote text, material text, tipo_analise text, analista text, data_inicio date, situacao text,
               versao integer, ensaios bigint, preenchidos bigint, fora_limite boolean, atrasada boolean, concluida_em timestamptz, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.analise', 'consultar') then
    raise exception 'Você não tem permissão para consultar análises.';
  end if;
  if p_situacao is not null and p_situacao not in ('programada', 'em_andamento', 'concluida', 'cancelada') then raise exception 'Situação inválida.'; end if;
  if p_tipo is not null and p_tipo not in ('fisico_quimica', 'microbiologica') then raise exception 'Tipo de análise inválido.'; end if;
  return query
    with b as (
      select a.id, a.numero, l.numero_interno as lote, m.codigo || ' · ' || m.descricao as material, a.tipo_analise, u.nome as analista,
             a.data_inicio, a.situacao, a.versao, a.analista_id,
             (select count(*) from ilab.analise_ensaios e where e.analise_id = a.id) as ensaios,
             (select count(*) from ilab.analise_ensaios e where e.analise_id = a.id and (e.resultado_num is not null or e.resultado_conforme is not null)) as preenchidos,
             a.tem_fora_limite as fora_limite,
             (a.situacao = 'programada' and a.data_inicio < current_date) as atrasada, a.concluida_em
        from ilab.analises a
        join ilab.lotes l on l.id = a.lote_id and l.empresa_id = a.empresa_id
        join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
        left join ilab.usuarios u on u.id = a.analista_id
       where a.empresa_id = v_emp)
    select b.id, b.numero, b.lote, b.material, b.tipo_analise, b.analista, b.data_inicio, b.situacao, b.versao, b.ensaios, b.preenchidos,
           b.fora_limite, b.atrasada, b.concluida_em, count(*) over ()
      from b
     where (p_situacao is null or b.situacao = p_situacao)
       and (p_tipo is null or b.tipo_analise = p_tipo)
       and (p_analista is null or b.analista_id = p_analista)
       and (not coalesce(p_atrasadas, false) or b.atrasada)
       and (not coalesce(p_fora_limite, false) or b.fora_limite)
       and (p_busca is null or btrim(p_busca) = '' or b.numero ilike '%' || btrim(p_busca) || '%' or b.lote ilike '%' || btrim(p_busca) || '%'
            or b.material ilike '%' || btrim(p_busca) || '%')
     order by b.data_inicio, b.numero
     limit greatest(least(coalesce(p_limite, 50), 200), 1) offset greatest(coalesce(p_deslocamento, 0), 0);
end $$;
revoke execute on function ilab.listar_analises(text, text, text, uuid, boolean, boolean, integer, integer) from public, anon;
grant execute on function ilab.listar_analises(text, text, text, uuid, boolean, boolean, integer, integer) to authenticated;

create function ilab.detalhe_da_analise(p_analise uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); a ilab.analises; v_l ilab.lotes;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.analise', 'consultar') then
    raise exception 'Você não tem permissão para consultar análises.';
  end if;
  select * into a from ilab.analises where id = p_analise and empresa_id = v_emp;
  if not found then raise exception 'Análise não encontrada.'; end if;
  select * into v_l from ilab.lotes where id = a.lote_id and empresa_id = v_emp;
  return to_jsonb(a) || jsonb_build_object(
    'lote_numero', v_l.numero_interno,
    'lote_situacao', v_l.situacao,
    'material_nome', (select m.codigo || ' · ' || m.descricao from ilab.materiais m where m.id = v_l.material_id and m.empresa_id = v_emp),
    'amostragem_numero', (select g.numero from ilab.amostragens g where g.id = a.amostragem_id and g.empresa_id = v_emp),
    'analista_nome', (select u.nome from ilab.usuarios u where u.id = a.analista_id),
    'concluida_por_nome', (select u.nome from ilab.usuarios u where u.id = a.concluida_por),
    'ensaios', coalesce((select jsonb_agg(jsonb_build_object(
        'id', e.id, 'ordem', e.ordem, 'ensaio', e.ensaio, 'metodo', e.metodo, 'tipo_resultado', e.tipo_resultado,
        'minimo', e.minimo, 'maximo', e.maximo, 'unidade', (select u.sigla from ilab.unidades_medida u where u.id = e.unidade_id and u.empresa_id = e.empresa_id),
        'exige_teor', e.exige_teor, 'regra', e.regra_numero || ' v' || e.regra_versao,
        'resultado_num', e.resultado_num, 'resultado_conforme', e.resultado_conforme, 'classificacao', e.classificacao,
        'data_ensaio', e.data_ensaio, 'equipamento_id', e.equipamento_id,
        'equipamento', (select b.codigo || ' · ' || b.descricao from ilab.bens b where b.id = e.equipamento_id and b.empresa_id = e.empresa_id),
        'padrao_id', e.padrao_id,
        'padrao', (select p.codigo || ' · lote ' || p.lote from ilab.padroes_referencia p where p.id = e.padrao_id and p.empresa_id = e.empresa_id),
        'calculo', e.calculo, 'teor', e.teor, 'observacao', e.observacao,
        'digitado_por', (select u.nome from ilab.usuarios u where u.id = e.digitado_por), 'digitado_em', e.digitado_em) order by e.ordem)
        from ilab.analise_ensaios e where e.analise_id = a.id and e.empresa_id = v_emp), '[]'::jsonb));
end $$;
revoke execute on function ilab.detalhe_da_analise(uuid) from public, anon;
grant execute on function ilab.detalhe_da_analise(uuid) to authenticated;

create function ilab.historico_da_analise(p_analise uuid)
returns table (em timestamptz, passo text, de text, para text, motivo text, valor_anterior text, assinada boolean, quem text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.analise', 'historico') then
    raise exception 'Você não tem permissão para ver o histórico de análises.';
  end if;
  return query
    select h.em, h.passo, h.de, h.para, h.motivo, h.valor_anterior, h.assinatura_id is not null, coalesce(u.nome, 'Sistema')
      from ilab.analise_historico h left join ilab.usuarios u on u.id = h.usuario_id
     where h.empresa_id = v_emp and h.analise_id = p_analise order by h.id;
end $$;
revoke execute on function ilab.historico_da_analise(uuid) from public, anon;
grant execute on function ilab.historico_da_analise(uuid) to authenticated;

create function ilab.exportar_analises(p_situacao text default null)
returns table (numero text, lote text, material text, tipo_analise text, analista text, data_inicio text, situacao text, fora_limite text, concluida_em text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.analise', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir ou exportar análises.';
  end if;
  if p_situacao is not null and p_situacao not in ('programada', 'em_andamento', 'concluida', 'cancelada') then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.numero), '[]'::jsonb) into v_n, v_dados
    from (select l.numero, l.lote, l.material,
                 case l.tipo_analise when 'fisico_quimica' then 'Físico-química' else 'Microbiológica' end as tipo_analise,
                 l.analista, to_char(l.data_inicio, 'DD/MM/YYYY') as data_inicio,
                 case l.situacao when 'programada' then 'Programada' when 'em_andamento' then 'Em andamento' when 'concluida' then 'Concluída' else 'Cancelada' end as situacao,
                 case when l.fora_limite then 'Sim' else 'Não' end as fora_limite,
                 coalesce(to_char(l.concluida_em, 'DD/MM/YYYY'), '') as concluida_em
            from ilab.listar_analises(p_situacao, null, null, null, false, false, 200, 0) l) x;
  perform ilab_interno.registrar_emissao('analises', 'exportacao', jsonb_build_object('situacao', p_situacao), v_n);
  return query select t.numero, t.lote, t.material, t.tipo_analise, t.analista, t.data_inicio, t.situacao, t.fora_limite, t.concluida_em
    from jsonb_to_recordset(v_dados) as t(numero text, lote text, material text, tipo_analise text, analista text, data_inicio text,
                                          situacao text, fora_limite text, concluida_em text);
end $$;
revoke execute on function ilab.exportar_analises(text) from public, anon;
grant execute on function ilab.exportar_analises(text) to authenticated;

notify pgrst, 'reload schema';
