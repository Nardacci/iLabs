-- Migração 57: Laudo do CQ (AR-LAU-01, decisões D-LAU-01 a 10 aprovadas em 31/12/2026).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
--
-- Emitir o laudo (aprovado ou reprovado) de uma análise concluída, com assinatura do chefe do CQ, segregação de
-- funções e trava de resultado fora do limite; o lote muda de situação na mesma transação. Reabrir o laudo com
-- justificativa e assinatura. Etiqueta só de laudo vigente. A análise de reanálise e de revalidação passa a existir
-- (pedido aberto) e o laudo dela conclui o pedido.

-- 1. A análise pode pertencer a um pedido de reanálise ou revalidação
alter table ilab.analises add column pedido_id uuid;
alter table ilab.analises add foreign key (pedido_id, empresa_id) references ilab.pedidos_reanalise (id, empresa_id);
drop index ilab.analises_uma_por_tipo;
create unique index analises_uma_por_tipo on ilab.analises
  (empresa_id, solicitacao_id, tipo_analise, coalesce(pedido_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where situacao <> 'cancelada';

-- 2. Tabelas
create table ilab.laudos (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  numero           text not null,
  analise_id       uuid not null,
  lote_id          uuid not null,
  solicitacao_id   uuid not null,
  pedido_id        uuid,
  tipo_analise     text not null check (tipo_analise in ('fisico_quimica', 'microbiologica')),
  decisao          text not null check (decisao in ('aprovado', 'reprovado')),
  motivo           text,
  validade_laudo   date,
  situacao         text not null default 'vigente' check (situacao in ('vigente', 'substituido')),
  assinatura_id    bigint not null,
  emitido_em       timestamptz not null default now(),
  emitido_por      uuid not null default auth.uid(),
  substituido_em   timestamptz,
  versao           integer not null default 1,
  criado_em        timestamptz not null default now(),
  criado_por       uuid default auth.uid(),
  atualizado_em    timestamptz,
  atualizado_por   uuid,
  unique (id, empresa_id),
  unique (empresa_id, numero),
  check (decisao = 'reprovado' or validade_laudo is not null),
  check (decisao = 'aprovado' or char_length(btrim(coalesce(motivo, ''))) >= 5),
  foreign key (analise_id, empresa_id) references ilab.analises (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (solicitacao_id, empresa_id) references ilab.solicitacoes_analise (id, empresa_id),
  foreign key (pedido_id, empresa_id) references ilab.pedidos_reanalise (id, empresa_id)
);
create unique index laudos_um_vigente on ilab.laudos (analise_id) where situacao = 'vigente';
create index laudos_lote on ilab.laudos (empresa_id, lote_id);
create index laudos_situacao on ilab.laudos (empresa_id, situacao, emitido_em desc);
create trigger laudos_carimbo before update on ilab.laudos
  for each row execute function ilab_interno.carimbar();
create trigger laudos_auditoria after insert or update on ilab.laudos
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.laudo_historico (
  id              bigint generated always as identity primary key,
  empresa_id      uuid not null references ilab.empresas (id),
  laudo_id        uuid not null,
  passo           text not null check (passo in ('emitido', 'reaberto', 'etiqueta')),
  motivo          text,
  copias          integer check (copias is null or copias between 1 and 20),
  assinatura_id   bigint unique,
  usuario_id      uuid default auth.uid(),
  em              timestamptz not null default now(),
  foreign key (laudo_id, empresa_id) references ilab.laudos (id, empresa_id)
);
create index laudo_historico_l on ilab.laudo_historico (empresa_id, laudo_id, em);

create function ilab_interno.bloquear_historico_do_laudo() returns trigger
language plpgsql as $$
begin
  raise exception 'O histórico do laudo não pode ser alterado nem apagado.';
end $$;
revoke execute on function ilab_interno.bloquear_historico_do_laudo() from public, anon, authenticated;
create trigger laudo_historico_imutavel before update or delete on ilab.laudo_historico
  for each row execute function ilab_interno.bloquear_historico_do_laudo();
create trigger laudo_historico_sem_truncate before truncate on ilab.laudo_historico
  for each statement execute function ilab_interno.bloquear_historico_do_laudo();

-- laudo emitido não se altera: só passa de vigente para substituído (reabertura), sem mexer no resto
create function ilab_interno.proteger_laudo() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    if old.situacao = 'vigente' and new.situacao = 'substituido'
       and (new.numero, new.analise_id, new.lote_id, new.decisao, new.motivo, new.validade_laudo, new.assinatura_id, new.emitido_por, new.emitido_em)
           is not distinct from
           (old.numero, old.analise_id, old.lote_id, old.decisao, old.motivo, old.validade_laudo, old.assinatura_id, old.emitido_por, old.emitido_em) then
      return new;
    end if;
  end if;
  raise exception 'Laudo emitido não pode ser alterado nem cancelado. Para corrigir, reabra com justificativa.';
end $$;
revoke execute on function ilab_interno.proteger_laudo() from public, anon, authenticated;
create trigger laudos_protegido before update or delete on ilab.laudos
  for each row execute function ilab_interno.proteger_laudo();
create trigger laudos_sem_truncate before truncate on ilab.laudos
  for each statement execute function ilab_interno.proteger_laudo();

alter table ilab.laudos enable row level security;
alter table ilab.laudo_historico enable row level security;
create policy laudos_sel on ilab.laudos for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.laudo', 'consultar'));
create policy laudo_historico_sel on ilab.laudo_historico for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.laudo', 'historico'));
grant select on ilab.laudos, ilab.laudo_historico to authenticated;
revoke all on ilab.laudos, ilab.laudo_historico from anon;
revoke insert, update, delete, truncate on ilab.laudos, ilab.laudo_historico from authenticated;
grant all on ilab.laudos, ilab.laudo_historico to service_role;

-- 3. Funções de acesso, parâmetros e avisos
insert into ilab.funcoes (chave, modulo, nome) values
  ('qualidade.laudo', 'Qualidade', 'Laudo: emitir, reabrir e consultar (chefe do CQ)'),
  ('qualidade.etiqueta', 'Qualidade', 'Etiqueta de aprovado ou reprovado: consultar e imprimir');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('qualidade.laudo'), ('qualidade.etiqueta')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('laudo_validade_padrao_dias', 'estoque', 'Laudo', 'Validade sugerida para o laudo (dias)',
   'Prazo que a tela sugere ao aprovar um laudo. Quem emite pode mudar a data.',
   'inteiro', 1, 3650, null, false, '365', null, false, 'Controle da Qualidade', 470),
  ('laudo_dias_aviso_vencer', 'estoque', 'Laudo', 'Avisar laudo a vencer com antecedência de (dias)',
   'Quantos dias antes do fim da validade do laudo ele aparece na Central de Notificações.',
   'inteiro', 1, 365, null, false, '30', null, false, 'Central de Notificações', 480);

create function ilab_interno.avisos_laudo_a_vencer(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language sql stable security definer set search_path = '' as $$
  select l.id::text, l.versao::text,
         'O laudo ' || l.numero || ' vence em ' || to_char(l.validade_laudo, 'DD/MM/YYYY') || '.',
         'qualidade/laudos', 'atencao', l.validade_laudo
    from ilab.laudos l
   where l.empresa_id = p_empresa and l.situacao = 'vigente' and l.decisao = 'aprovado'
     and l.validade_laudo <= current_date + ilab_interno.valor_do_parametro(p_empresa, 'laudo_dias_aviso_vencer')::integer
$$;
revoke execute on function ilab_interno.avisos_laudo_a_vencer(uuid) from public, anon, authenticated;
insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('laudo_a_vencer', 'Qualidade', 'Laudo a vencer',
   'Laudo aprovado cuja validade termina dentro do prazo definido em Configuração.',
   'qualidade.laudo', 'consultar', 'avisos_laudo_a_vencer', 140);

-- 4. O laudo é o único caminho para aprovar ou reprovar; reabrir devolve o lote a "em análise"
create or replace function ilab_interno.mudar_situacao_lote(p_lote uuid, p_para text, p_origem text, p_motivo text,
                                                 p_situacao_esperada text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); l ilab.lotes; v_ok boolean;
begin
  if v_emp is null then raise exception 'Sem permissão.'; end if;
  select * into l from ilab.lotes where id = p_lote and empresa_id = v_emp for update;
  if not found then raise exception 'Lote não encontrado.'; end if;
  if p_situacao_esperada is not null and l.situacao <> p_situacao_esperada then
    raise exception 'A situação deste lote mudou. Atualize a tela e confira.';
  end if;
  if p_origem <> 'laudo' and p_para in ('aprovado', 'reprovado') and p_origem not in ('liberacao', 'reanalise', 'revalidacao') then
    raise exception 'Aprovar ou reprovar um lote só é possível pelo laudo do CQ.';
  end if;
  v_ok := (l.situacao, p_para, p_origem) in (
    ('quarentena', 'em_analise', 'analise'),
    ('em_analise', 'aprovado', 'laudo'),
    ('em_analise', 'reprovado', 'laudo'),
    ('aprovado', 'em_analise', 'laudo'),
    ('reprovado', 'em_analise', 'laudo'),
    ('quarentena', 'retido', 'retencao'),
    ('em_analise', 'retido', 'retencao'),
    ('aprovado', 'retido', 'retencao'),
    ('aprovado', 'em_analise', 'reanalise'),
    ('aprovado', 'em_analise', 'revalidacao'),
    ('em_analise', 'aprovado', 'reanalise'),
    ('em_analise', 'aprovado', 'revalidacao'))
    or (l.situacao = 'retido' and p_origem = 'liberacao' and p_para = l.situacao_antes_retencao);
  if not v_ok then
    if l.situacao = 'reprovado' then raise exception 'Lote reprovado não pode ser retido nem liberado por aqui.'; end if;
    raise exception 'Mudança de situação não permitida: de % para %.', l.situacao, p_para;
  end if;
  update ilab.lotes set situacao = p_para,
         situacao_antes_retencao = case when p_para = 'retido' then l.situacao end
   where id = l.id;
  insert into ilab.lote_historico (empresa_id, lote_id, de, para, motivo, origem)
    values (v_emp, l.id, l.situacao, p_para, p_motivo, p_origem);
end $$;

-- 5. Análise de reanálise e de revalidação: programar aceita a solicitação já concluída quando há pedido aberto
create or replace function ilab.programar_analise(p_solicitacao uuid, p_tipo text, p_analista uuid, p_data date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); s ilab.solicitacoes_analise; v_lote ilab.lotes; v_agm uuid; v_id uuid; v_n integer;
  v_ped uuid;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.analise', 'incluir') then
    raise exception 'Você não tem permissão para programar análises.';
  end if;
  select * into s from ilab.solicitacoes_analise where id = p_solicitacao and empresa_id = v_emp for update;
  if not found then raise exception 'Solicitação de análise não encontrada.'; end if;
  select p.id into v_ped from ilab.pedidos_reanalise p where p.empresa_id = v_emp and p.lote_id = s.lote_id and p.situacao = 'aberto';
  if v_ped is null then
    if s.situacao not in ('aberta', 'em_andamento') then
      raise exception 'A solicitação não está em condição de receber análise (situação: %).', s.situacao;
    end if;
  elsif s.situacao <> 'concluida' then
    raise exception 'A solicitação não está em condição de receber análise (situação: %).', s.situacao;
  end if;
  if p_tipo is null or p_tipo not in ('fisico_quimica', 'microbiologica') then raise exception 'Tipo de análise inválido.'; end if;
  select a.id into v_agm from ilab.amostragens a
   where a.empresa_id = v_emp and a.solicitacao_id = p_solicitacao and a.tipo_analise = p_tipo and a.situacao = 'concluida';
  if v_agm is null then
    raise exception 'Não há amostragem concluída (verificada) deste tipo para esta solicitação.';
  end if;
  if exists (select 1 from ilab.analises x where x.empresa_id = v_emp and x.solicitacao_id = p_solicitacao and x.tipo_analise = p_tipo
                and x.situacao <> 'cancelada' and x.pedido_id is not distinct from v_ped) then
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
  insert into ilab.analises (empresa_id, numero, solicitacao_id, lote_id, amostragem_id, tipo_analise, analista_id, data_inicio, pedido_id)
    values (v_emp, ilab_interno.numero_da_regra(v_emp, 'ANA-' || to_char(current_date, 'YYYY')), p_solicitacao, s.lote_id, v_agm, p_tipo, p_analista, p_data, v_ped)
    returning id into v_id;
  insert into ilab.analise_ensaios (empresa_id, analise_id, ordem, regra_id, regra_numero, regra_versao, ensaio, metodo, tipo_resultado,
                                    minimo, maximo, unidade_id, exige_teor)
    select v_emp, v_id, row_number() over (order by r.numero), r.id, r.numero, r.versao_regra, r.ensaio, r.metodo, r.tipo_resultado,
           r.minimo, r.maximo, r.unidade_id, r.exige_teor
      from ilab.regras_analise r
     where r.empresa_id = v_emp and r.material_id = v_lote.material_id and r.tipo_analise = p_tipo and r.situacao = 'vigente';
  update ilab.solicitacoes_analise set situacao = 'em_andamento' where id = p_solicitacao and situacao = 'aberta';
  perform ilab_interno.gravar_passo_analise(v_id, 'programada', null, 'programada',
    case when v_ped is null then 'Análise programada' else 'Análise programada para o pedido de reanálise ou revalidação' end, null, null, null);
  return v_id;
end $$;

create or replace function ilab.solicitacoes_para_analise()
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
      left join ilab.pedidos_reanalise p on p.lote_id = s.lote_id and p.empresa_id = s.empresa_id and p.situacao = 'aberto'
     where g.empresa_id = v_emp and g.situacao = 'concluida'
       and ((p.id is null and s.situacao in ('aberta', 'em_andamento')) or (p.id is not null and s.situacao = 'concluida'))
       and not exists (select 1 from ilab.analises x where x.empresa_id = g.empresa_id and x.solicitacao_id = g.solicitacao_id
                          and x.tipo_analise = g.tipo_analise and x.situacao <> 'cancelada' and x.pedido_id is not distinct from p.id)
     order by g.verificada_em;
end $$;

-- 6. Ajudas internas
create function ilab_interno.assinatura_do_laudo(p_tabela text, p_registro text, p_depois_de timestamptz) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = p_tabela
     and s.registro_id = p_registro and s.significado = 'aprovador'
     and s.assinado_em >= now() - interval '10 minutes' and s.assinado_em >= p_depois_de
     and not exists (select 1 from ilab.laudo_historico h where h.assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;
revoke execute on function ilab_interno.assinatura_do_laudo(text, text, timestamptz) from public, anon, authenticated;

create function ilab_interno.gravar_passo_laudo(p_laudo uuid, p_passo text, p_motivo text, p_copias integer, p_assinatura bigint)
returns void
language sql security definer set search_path = '' as $$
  insert into ilab.laudo_historico (empresa_id, laudo_id, passo, motivo, copias, assinatura_id)
  values (ilab_interno.empresa_atual(), p_laudo, p_passo, p_motivo, p_copias, p_assinatura)
$$;
revoke execute on function ilab_interno.gravar_passo_laudo(uuid, text, text, integer, bigint) from public, anon, authenticated;

-- decisão do conjunto de laudos vigentes da mesma rodada (solicitação e pedido): 'reprovado', 'aprovado' ou null (falta laudo)
create function ilab_interno.decisao_da_rodada(p_solicitacao uuid, p_pedido uuid, p_material uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_rep boolean; v_pend boolean;
begin
  select exists (select 1 from ilab.laudos x join ilab.analises y on y.id = x.analise_id and y.empresa_id = x.empresa_id
                  where x.empresa_id = v_emp and y.solicitacao_id = p_solicitacao and y.pedido_id is not distinct from p_pedido
                    and x.situacao = 'vigente' and x.decisao = 'reprovado') into v_rep;
  if v_rep then return 'reprovado'; end if;
  select exists (
    select 1 from (
      select r.tipo_analise from ilab.regras_analise r where r.empresa_id = v_emp and r.material_id = p_material and r.situacao = 'vigente'
      union
      select y.tipo_analise from ilab.analises y where y.empresa_id = v_emp and y.solicitacao_id = p_solicitacao
         and y.pedido_id is not distinct from p_pedido and y.situacao <> 'cancelada') t
     where not exists (select 1 from ilab.laudos x join ilab.analises y on y.id = x.analise_id and y.empresa_id = x.empresa_id
                        where x.empresa_id = v_emp and y.solicitacao_id = p_solicitacao and y.pedido_id is not distinct from p_pedido
                          and y.tipo_analise = t.tipo_analise and x.situacao = 'vigente' and x.decisao = 'aprovado')) into v_pend;
  return case when v_pend then null else 'aprovado' end;
end $$;
revoke execute on function ilab_interno.decisao_da_rodada(uuid, uuid, uuid) from public, anon, authenticated;

-- 7. Emitir e reabrir
create function ilab.emitir_laudo(p_analise uuid, p_versao integer, p_decisao text, p_motivo text, p_validade date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); a ilab.analises; v_lote ilab.lotes; v_ass bigint; v_id uuid; v_num text;
  v_mot text := nullif(btrim(coalesce(p_motivo, '')), ''); v_res text; v_ped ilab.pedidos_reanalise;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.laudo', 'incluir') then
    raise exception 'Você não tem permissão para emitir laudos.';
  end if;
  a := ilab_interno.carregar_analise(p_analise, p_versao);
  if a.situacao <> 'concluida' or exists (select 1 from ilab.laudos x where x.analise_id = a.id and x.situacao = 'vigente') then
    raise exception 'Só se emite laudo de análise concluída e ainda sem laudo vigente.';
  end if;
  if p_decisao is null or p_decisao not in ('aprovado', 'reprovado') then raise exception 'Escolha a decisão: aprovado ou reprovado.'; end if;
  if p_decisao = 'reprovado' and (v_mot is null or char_length(v_mot) < 5) then
    raise exception 'Informe o motivo da reprovação (pelo menos 5 caracteres).';
  end if;
  if exists (select 1 from ilab.analise_historico h where h.analise_id = a.id and h.usuario_id = auth.uid() and h.passo in ('digitado', 'corrigido', 'concluida'))
     or a.analista_id = auth.uid() then
    raise exception 'Quem digitou ou concluiu os ensaios desta análise não pode emitir o laudo.';
  end if;
  if p_decisao = 'aprovado' then
    if a.tem_fora_limite then raise exception 'Há resultado fora do limite: este laudo só pode ser reprovado.'; end if;
    if p_validade is null or p_validade <= current_date then raise exception 'Informe a validade do laudo, posterior a hoje.'; end if;
  end if;
  select * into v_lote from ilab.lotes where id = a.lote_id and empresa_id = v_emp for update;
  if v_lote.situacao not in ('em_analise', 'reprovado') then
    raise exception 'O lote não está em análise (situação: %).', replace(v_lote.situacao, '_', ' ');
  end if;
  v_ass := ilab_interno.assinatura_do_laudo('analises', a.id::text, a.concluida_em);
  if v_ass is null then raise exception 'Assine com a sua senha antes de emitir o laudo.'; end if;
  v_num := ilab_interno.numero_da_regra(v_emp, 'LAU-' || to_char(current_date, 'YYYY'));
  insert into ilab.laudos (empresa_id, numero, analise_id, lote_id, solicitacao_id, pedido_id, tipo_analise, decisao, motivo, validade_laudo, assinatura_id)
    values (v_emp, v_num, a.id, a.lote_id, a.solicitacao_id, a.pedido_id, a.tipo_analise, p_decisao, v_mot,
            case when p_decisao = 'aprovado' then p_validade end, v_ass)
    returning id into v_id;
  perform ilab_interno.gravar_passo_laudo(v_id, 'emitido', coalesce(v_mot, 'Laudo aprovado'), null, v_ass);
  v_res := ilab_interno.decisao_da_rodada(a.solicitacao_id, a.pedido_id, v_lote.material_id);
  if v_res is not null and v_lote.situacao = 'em_analise' then
    if a.pedido_id is not null then
      perform ilab_interno.concluir_pedido_reanalise(a.pedido_id, v_res, case when v_res = 'aprovado' then p_validade end, 'Laudo ' || v_num);
    else
      perform ilab_interno.definir_motivo('Laudo ' || v_num);
      perform ilab_interno.mudar_situacao_lote(a.lote_id, v_res, 'laudo', 'Laudo ' || v_num, 'em_analise');
      perform ilab_interno.definir_motivo('');
      update ilab.solicitacoes_analise set situacao = 'concluida' where id = a.solicitacao_id and empresa_id = v_emp and situacao <> 'concluida';
    end if;
  end if;
  return v_id;
end $$;
revoke execute on function ilab.emitir_laudo(uuid, integer, text, text, date) from public, anon;
grant execute on function ilab.emitir_laudo(uuid, integer, text, text, date) to authenticated;

create function ilab.reabrir_laudo(p_laudo uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); l ilab.laudos; v_lote ilab.lotes; v_mot text; v_ass bigint; v_outro boolean;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.laudo', 'alterar') then
    raise exception 'Você não tem permissão para reabrir laudos.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  select * into l from ilab.laudos where id = p_laudo and empresa_id = v_emp for update;
  if not found then raise exception 'Laudo não encontrado.'; end if;
  if p_versao is distinct from l.versao then raise exception 'O laudo mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if l.situacao <> 'vigente' then raise exception 'Laudo emitido não pode ser alterado nem cancelado. Para corrigir, reabra com justificativa.'; end if;
  if l.pedido_id is not null then
    raise exception 'O laudo de uma reanálise ou revalidação não se reabre: faça um novo pedido.';
  end if;
  v_ass := ilab_interno.assinatura_do_laudo('analises', l.analise_id::text, l.emitido_em);
  if v_ass is null then raise exception 'Reabrir o laudo exige justificativa e assinatura.'; end if;
  select * into v_lote from ilab.lotes where id = l.lote_id and empresa_id = v_emp for update;
  if v_lote.situacao not in ('aprovado', 'reprovado', 'em_analise') then
    raise exception 'O lote não permite reabrir o laudo (situação: %).', replace(v_lote.situacao, '_', ' ');
  end if;
  if v_lote.situacao = 'aprovado' and exists (select 1 from ilab.separacao_itens i where i.lote_id = l.lote_id and i.situacao = 'reservada') then
    raise exception 'O lote tem saldo reservado: conclua ou cancele a separação antes de reabrir o laudo.';
  end if;
  update ilab.laudos set situacao = 'substituido', substituido_em = now(), versao = versao + 1 where id = l.id;
  perform ilab_interno.gravar_passo_laudo(l.id, 'reaberto', v_mot, null, v_ass);
  select exists (select 1 from ilab.laudos x join ilab.analises y on y.id = x.analise_id and y.empresa_id = x.empresa_id
                  where x.empresa_id = v_emp and y.solicitacao_id = l.solicitacao_id and y.pedido_id is null
                    and x.situacao = 'vigente' and x.decisao = 'reprovado') into v_outro;
  if v_lote.situacao in ('aprovado', 'reprovado') and not v_outro then
    perform ilab_interno.definir_motivo(v_mot);
    perform ilab_interno.mudar_situacao_lote(l.lote_id, 'em_analise', 'laudo', 'Laudo ' || l.numero || ' reaberto: ' || v_mot, v_lote.situacao);
    perform ilab_interno.definir_motivo('');
    update ilab.solicitacoes_analise set situacao = 'em_andamento' where id = l.solicitacao_id and empresa_id = v_emp and situacao = 'concluida';
  end if;
end $$;
revoke execute on function ilab.reabrir_laudo(uuid, integer, text) from public, anon;
grant execute on function ilab.reabrir_laudo(uuid, integer, text) to authenticated;

-- 8. Consultas
create function ilab.analises_para_laudo()
returns table (id uuid, numero text, versao integer, lote text, material text, tipo_analise text, fora_limite boolean,
               concluida_em timestamptz, concluida_por text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.laudo', 'consultar') then
    raise exception 'Você não tem permissão para consultar laudos.';
  end if;
  return query
    select a.id, a.numero, a.versao, l.numero_interno, m.codigo || ' · ' || m.descricao, a.tipo_analise, a.tem_fora_limite, a.concluida_em, u.nome
      from ilab.analises a
      join ilab.lotes l on l.id = a.lote_id and l.empresa_id = a.empresa_id
      join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
      left join ilab.usuarios u on u.id = a.concluida_por
     where a.empresa_id = v_emp and a.situacao = 'concluida' and l.situacao in ('em_analise', 'reprovado')
       and not exists (select 1 from ilab.laudos x where x.analise_id = a.id and x.situacao = 'vigente')
     order by a.concluida_em;
end $$;
revoke execute on function ilab.analises_para_laudo() from public, anon;
grant execute on function ilab.analises_para_laudo() to authenticated;

create function ilab.ensaios_para_laudo(p_analise uuid)
returns table (ordem integer, ensaio text, limite text, resultado text, classificacao text, equipamento text, observacao text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.laudo', 'consultar') then
    raise exception 'Você não tem permissão para consultar laudos.';
  end if;
  return query
    select e.ordem, e.ensaio,
           case when e.tipo_resultado = 'conforme' then 'conforme'
                else btrim(coalesce('mín. ' || trim_scale(e.minimo)::text, '') || ' ' || coalesce('máx. ' || trim_scale(e.maximo)::text, '')
                           || ' ' || coalesce((select u.sigla from ilab.unidades_medida u where u.id = e.unidade_id and u.empresa_id = e.empresa_id), '')) end,
           coalesce(trim_scale(e.resultado_num)::text, case e.resultado_conforme when true then 'conforme' when false then 'não conforme' end),
           e.classificacao,
           (select b.codigo || ' · ' || b.descricao from ilab.bens b where b.id = e.equipamento_id and b.empresa_id = e.empresa_id),
           e.observacao
      from ilab.analise_ensaios e where e.analise_id = p_analise and e.empresa_id = v_emp order by e.ordem;
end $$;
revoke execute on function ilab.ensaios_para_laudo(uuid) from public, anon;
grant execute on function ilab.ensaios_para_laudo(uuid) to authenticated;

create function ilab.listar_laudos(p_situacao text default null, p_decisao text default null, p_tipo text default null,
                                   p_busca text default null, p_limite integer default 50, p_deslocamento integer default 0)
returns table (id uuid, numero text, analise text, analise_id uuid, lote text, material text, tipo_analise text, decisao text, motivo text,
               validade_laudo date, situacao text, emitido_em timestamptz, emitido_por text, versao integer, pedido boolean, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.laudo', 'consultar') then
    raise exception 'Você não tem permissão para consultar laudos.';
  end if;
  if p_situacao is not null and p_situacao not in ('vigente', 'substituido') then raise exception 'Situação inválida.'; end if;
  if p_decisao is not null and p_decisao not in ('aprovado', 'reprovado') then raise exception 'Decisão inválida.'; end if;
  if p_tipo is not null and p_tipo not in ('fisico_quimica', 'microbiologica') then raise exception 'Tipo de análise inválido.'; end if;
  return query
    with b as (
      select x.id, x.numero, a.numero as analise, a.id as analise_id, l.numero_interno as lote, m.codigo || ' · ' || m.descricao as material, x.tipo_analise,
             x.decisao, x.motivo, x.validade_laudo, x.situacao, x.emitido_em, u.nome as emitido_por, x.versao, x.pedido_id is not null as pedido
        from ilab.laudos x
        join ilab.analises a on a.id = x.analise_id and a.empresa_id = x.empresa_id
        join ilab.lotes l on l.id = x.lote_id and l.empresa_id = x.empresa_id
        join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
        left join ilab.usuarios u on u.id = x.emitido_por
       where x.empresa_id = v_emp)
    select b.id, b.numero, b.analise, b.analise_id, b.lote, b.material, b.tipo_analise, b.decisao, b.motivo, b.validade_laudo, b.situacao, b.emitido_em,
           b.emitido_por, b.versao, b.pedido, count(*) over ()
      from b
     where (p_situacao is null or b.situacao = p_situacao) and (p_decisao is null or b.decisao = p_decisao)
       and (p_tipo is null or b.tipo_analise = p_tipo)
       and (p_busca is null or btrim(p_busca) = '' or b.numero ilike '%' || btrim(p_busca) || '%' or b.lote ilike '%' || btrim(p_busca) || '%'
            or b.material ilike '%' || btrim(p_busca) || '%' or b.analise ilike '%' || btrim(p_busca) || '%')
     order by b.emitido_em desc, b.numero
     limit greatest(least(coalesce(p_limite, 50), 200), 1) offset greatest(coalesce(p_deslocamento, 0), 0);
end $$;
revoke execute on function ilab.listar_laudos(text, text, text, text, integer, integer) from public, anon;
grant execute on function ilab.listar_laudos(text, text, text, text, integer, integer) to authenticated;

create function ilab.historico_do_laudo(p_laudo uuid)
returns table (em timestamptz, passo text, motivo text, copias integer, assinada boolean, quem text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.laudo', 'historico') then
    raise exception 'Você não tem permissão para ver o histórico de laudos.';
  end if;
  return query
    select h.em, h.passo, h.motivo, h.copias, h.assinatura_id is not null, coalesce(u.nome, 'Sistema')
      from ilab.laudo_historico h left join ilab.usuarios u on u.id = h.usuario_id
     where h.empresa_id = v_emp and h.laudo_id = p_laudo order by h.id;
end $$;
revoke execute on function ilab.historico_do_laudo(uuid) from public, anon;
grant execute on function ilab.historico_do_laudo(uuid) to authenticated;

create function ilab.exportar_laudos(p_situacao text default null)
returns table (numero text, analise text, lote text, material text, tipo_analise text, decisao text, validade_laudo text, situacao text,
               emitido_em text, emitido_por text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.laudo', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir ou exportar laudos.';
  end if;
  if p_situacao is not null and p_situacao not in ('vigente', 'substituido') then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.numero), '[]'::jsonb) into v_n, v_dados
    from (select l.numero, l.analise, l.lote, l.material,
                 case l.tipo_analise when 'fisico_quimica' then 'Físico-química' else 'Microbiológica' end as tipo_analise,
                 case l.decisao when 'aprovado' then 'Aprovado' else 'Reprovado' end as decisao,
                 coalesce(to_char(l.validade_laudo, 'DD/MM/YYYY'), '') as validade_laudo,
                 case l.situacao when 'vigente' then 'Vigente' else 'Substituído' end as situacao,
                 to_char(l.emitido_em, 'DD/MM/YYYY') as emitido_em, l.emitido_por
            from ilab.listar_laudos(p_situacao, null, null, null, 200, 0) l) x;
  perform ilab_interno.registrar_emissao('laudos', 'exportacao', jsonb_build_object('situacao', p_situacao), v_n);
  return query select t.numero, t.analise, t.lote, t.material, t.tipo_analise, t.decisao, t.validade_laudo, t.situacao, t.emitido_em, t.emitido_por
    from jsonb_to_recordset(v_dados) as t(numero text, analise text, lote text, material text, tipo_analise text, decisao text,
                                          validade_laudo text, situacao text, emitido_em text, emitido_por text);
end $$;
revoke execute on function ilab.exportar_laudos(text) from public, anon;
grant execute on function ilab.exportar_laudos(text) to authenticated;

-- 9. Etiqueta
create function ilab.laudos_para_etiqueta(p_busca text default null)
returns table (id uuid, numero text, lote text, lote_fabricante text, material text, decisao text, validade_laudo date, copias bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.etiqueta', 'consultar') then
    raise exception 'Você não tem permissão para consultar etiquetas.';
  end if;
  return query
    select x.id, x.numero, l.numero_interno, l.lote_fabricante, m.codigo || ' · ' || m.descricao, x.decisao, x.validade_laudo,
           coalesce((select sum(h.copias) from ilab.laudo_historico h where h.laudo_id = x.id and h.passo = 'etiqueta'), 0)::bigint
      from ilab.laudos x
      join ilab.lotes l on l.id = x.lote_id and l.empresa_id = x.empresa_id
      join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
     where x.empresa_id = v_emp and x.situacao = 'vigente'
       and (p_busca is null or btrim(p_busca) = '' or x.numero ilike '%' || btrim(p_busca) || '%' or l.numero_interno ilike '%' || btrim(p_busca) || '%'
            or l.lote_fabricante ilike '%' || btrim(p_busca) || '%' or m.descricao ilike '%' || btrim(p_busca) || '%')
     order by x.emitido_em desc limit 200;
end $$;
revoke execute on function ilab.laudos_para_etiqueta(text) from public, anon;
grant execute on function ilab.laudos_para_etiqueta(text) to authenticated;

create function ilab.registrar_etiqueta(p_laudo uuid, p_copias integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); x ilab.laudos; l ilab.lotes;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.etiqueta', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir etiquetas.';
  end if;
  if p_copias is null or p_copias < 1 or p_copias > 20 then raise exception 'Informe de 1 a 20 cópias.'; end if;
  select * into x from ilab.laudos where id = p_laudo and empresa_id = v_emp;
  if not found or x.situacao <> 'vigente' then raise exception 'A etiqueta só sai de laudo vigente.'; end if;
  select * into l from ilab.lotes where id = x.lote_id and empresa_id = v_emp;
  perform ilab_interno.gravar_passo_laudo(x.id, 'etiqueta', null, p_copias, null);
  return jsonb_build_object(
    'laudo', x.numero, 'decisao', x.decisao, 'validade_laudo', x.validade_laudo, 'emitido_em', x.emitido_em,
    'lote', l.numero_interno, 'lote_fabricante', l.lote_fabricante, 'validade_lote', l.validade,
    'material', (select m.codigo || ' · ' || m.descricao from ilab.materiais m where m.id = l.material_id and m.empresa_id = v_emp),
    'copias', p_copias);
end $$;
revoke execute on function ilab.registrar_etiqueta(uuid, integer) from public, anon;
grant execute on function ilab.registrar_etiqueta(uuid, integer) to authenticated;

notify pgrst, 'reload schema';
