-- Migração 49: Solicitação, separação e atendimento de material (Estoque, fatia E2; AR-EST-02 v0.2).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
-- Pedido de material (produção e consumo interno), aprovação assinada, separação com sugestão pelo lote que vence primeiro
-- e RESERVA do saldo, entrega que gera o movimento de saída (E1). A saída e a transferência da E1 passam a respeitar a reserva.
-- Desvios do rascunho, por haver parâmetro ou coluna já existente: a justificativa do lote que não vence primeiro usa o
-- parâmetro que já existia (fefo_exige_justificativa); a pesagem antes da entrega fica para a E7 (o material ainda não
-- tem o campo "exige pesagem"); a linha do tempo vem das colunas da solicitação e da auditoria (sem tabela de histórico).

-- ---------------------------------------------------------------------------
-- 1. Parâmetro novo
-- ---------------------------------------------------------------------------
insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('separacao_exige_conferencia', 'estoque', 'Saída de lotes', 'A separação precisa ser conferida por outra pessoa',
   'Ligado, quem separou não pode confirmar a própria separação; outra pessoa confere e confirma.',
   'simnao', null, null, null, false, 'false', 'true', false, 'Estoque (separação)', 320);

-- ---------------------------------------------------------------------------
-- 2. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.solicitacoes_material (
  id                      uuid primary key default gen_random_uuid(),
  empresa_id              uuid not null references ilab.empresas (id),
  codigo                  text not null,
  tipo                    text not null check (tipo in ('producao', 'consumo')),
  prioridade              text not null check (prioridade in ('baixa', 'normal', 'alta', 'urgente')),
  almoxarifado_id         uuid not null,
  centro_custo_id         uuid not null,
  necessario_em           date,
  referencia              text check (referencia is null or char_length(referencia) <= 60),
  observacao              text check (observacao is null or char_length(observacao) <= 500),
  situacao                text not null default 'aberta'
                          check (situacao in ('aberta', 'aprovada', 'em_separacao', 'separada', 'atendida', 'recusada', 'cancelada')),
  versao                  integer not null default 1,
  solicitante_id          uuid not null default auth.uid(),
  criado_em               timestamptz not null default now(),
  aprovado_por            uuid,
  aprovado_em             timestamptz,
  aprovacao_assinatura_id bigint,
  motivo_decisao          text,
  atendido_por            uuid,
  atendido_em             timestamptz,
  entrega_assinatura_id   bigint,
  justificativa_parcial   text,
  atualizado_em           timestamptz,
  unique (id, empresa_id),
  unique (empresa_id, codigo),
  foreign key (almoxarifado_id, empresa_id) references ilab.almoxarifados (id, empresa_id),
  foreign key (centro_custo_id, empresa_id) references ilab.centros_custo (id, empresa_id)
);
create index solicitacoes_material_situacao on ilab.solicitacoes_material (empresa_id, situacao, criado_em desc);

create table ilab.solicitacao_itens (
  id                 uuid primary key default gen_random_uuid(),
  empresa_id         uuid not null references ilab.empresas (id),
  solicitacao_id     uuid not null,
  material_id        uuid not null,
  quantidade_pedida  numeric(18, 4) not null check (quantidade_pedida > 0),
  quantidade_separada numeric(18, 4) not null default 0 check (quantidade_separada >= 0),
  quantidade_entregue numeric(18, 4) not null default 0 check (quantidade_entregue >= 0),
  nao_atendido       boolean not null default false,
  unique (id, empresa_id),
  unique (solicitacao_id, material_id),
  check (quantidade_separada <= quantidade_pedida and quantidade_entregue <= quantidade_pedida),
  foreign key (solicitacao_id, empresa_id) references ilab.solicitacoes_material (id, empresa_id),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id)
);

create table ilab.separacoes (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references ilab.empresas (id),
  solicitacao_id      uuid not null,
  situacao            text not null default 'em_andamento' check (situacao in ('em_andamento', 'confirmada', 'cancelada', 'entregue')),
  separado_por        uuid not null default auth.uid(),
  iniciada_em         timestamptz not null default now(),
  confirmado_por      uuid,
  confirmado_em       timestamptz,
  motivo_cancelamento text,
  unique (id, empresa_id),
  foreign key (solicitacao_id, empresa_id) references ilab.solicitacoes_material (id, empresa_id)
);
create unique index separacoes_uma_ativa on ilab.separacoes (solicitacao_id) where situacao in ('em_andamento', 'confirmada');

create table ilab.separacao_itens (
  id                 uuid primary key default gen_random_uuid(),
  empresa_id         uuid not null references ilab.empresas (id),
  separacao_id       uuid not null,
  solicitacao_item_id uuid not null,
  lote_id            uuid not null,
  endereco_id        uuid not null,
  quantidade         numeric(18, 4) not null check (quantidade > 0),
  justificativa_fefo text,
  situacao           text not null default 'reservada' check (situacao in ('reservada', 'entregue', 'liberada')),
  movimento_id       uuid,
  criado_em          timestamptz not null default now(),
  foreign key (separacao_id, empresa_id) references ilab.separacoes (id, empresa_id),
  foreign key (solicitacao_item_id, empresa_id) references ilab.solicitacao_itens (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (endereco_id, empresa_id) references ilab.enderecos_almoxarifado (id, empresa_id),
  foreign key (movimento_id, empresa_id) references ilab.movimentacoes (id, empresa_id)
);
create index separacao_itens_reserva on ilab.separacao_itens (lote_id, endereco_id) where situacao = 'reservada';
create index separacao_itens_separacao on ilab.separacao_itens (separacao_id);

create trigger solicitacoes_material_auditoria after insert or update on ilab.solicitacoes_material
  for each row execute function ilab_interno.registrar_auditoria();
create trigger separacoes_auditoria after insert or update on ilab.separacoes
  for each row execute function ilab_interno.registrar_auditoria();
create trigger separacao_itens_auditoria after insert or update on ilab.separacao_itens
  for each row execute function ilab_interno.registrar_auditoria();

-- ---------------------------------------------------------------------------
-- 3. Permissões e RLS (só leitura direta; a escrita é pelas funções)
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('estoque.solicitacao', 'Estoque', 'Solicitação de material'),
  ('estoque.solicitacao_aprovar', 'Estoque', 'Aprovação de solicitação de material'),
  ('estoque.separacao', 'Estoque', 'Separação de material'),
  ('estoque.atendimento', 'Estoque', 'Atendimento de solicitação');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('estoque.solicitacao'), ('estoque.solicitacao_aprovar'), ('estoque.separacao'), ('estoque.atendimento')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

alter table ilab.solicitacoes_material enable row level security;
alter table ilab.solicitacao_itens enable row level security;
alter table ilab.separacoes enable row level security;
alter table ilab.separacao_itens enable row level security;
create policy solicitacoes_material_sel on ilab.solicitacoes_material for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.solicitacao', 'consultar'));
create policy solicitacao_itens_sel on ilab.solicitacao_itens for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.solicitacao', 'consultar'));
create policy separacoes_sel on ilab.separacoes for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.separacao', 'consultar'));
create policy separacao_itens_sel on ilab.separacao_itens for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.separacao', 'consultar'));
grant select on ilab.solicitacoes_material, ilab.solicitacao_itens, ilab.separacoes, ilab.separacao_itens to authenticated;
revoke all on ilab.solicitacoes_material, ilab.solicitacao_itens, ilab.separacoes, ilab.separacao_itens from anon;
revoke insert, update, delete, truncate on ilab.solicitacoes_material, ilab.solicitacao_itens, ilab.separacoes, ilab.separacao_itens from authenticated;
grant all on ilab.solicitacoes_material, ilab.solicitacao_itens, ilab.separacoes, ilab.separacao_itens to service_role;

-- ---------------------------------------------------------------------------
-- 4. Ajudantes internos
-- ---------------------------------------------------------------------------
create function ilab_interno.reservado(p_lote uuid, p_endereco uuid) returns numeric
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(i.quantidade), 0) from ilab.separacao_itens i
   where i.lote_id = p_lote and i.endereco_id = p_endereco and i.situacao = 'reservada'
$$;
revoke execute on function ilab_interno.reservado(uuid, uuid) from public, anon, authenticated;

create function ilab_interno.assinatura_livre(p_tabela text, p_registro text, p_significado text) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = p_tabela
     and s.registro_id = p_registro and s.significado = p_significado
     and s.assinado_em >= now() - interval '10 minutes'
     and not exists (select 1 from ilab.movimentacoes m where m.assinatura_id = s.id)
     and not exists (select 1 from ilab.solicitacoes_material x where x.aprovacao_assinatura_id = s.id or x.entrega_assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;
revoke execute on function ilab_interno.assinatura_livre(text, text, text) from public, anon, authenticated;

create function ilab_interno.exigir_acesso_almoxarifado(p_almoxarifado uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare v_local uuid; v_sit text;
begin
  select a.local_id, a.situacao into v_local, v_sit from ilab.almoxarifados a
   where a.id = p_almoxarifado and a.empresa_id = ilab_interno.empresa_atual();
  if v_sit is null then raise exception 'Almoxarifado não encontrado.'; end if;
  if v_sit <> 'ativo' then raise exception 'O almoxarifado escolhido está inativo.'; end if;
  if v_local is not null and not ilab.setor_permitido(v_local) then
    raise exception 'Você não tem acesso a este almoxarifado.';
  end if;
end $$;
revoke execute on function ilab_interno.exigir_acesso_almoxarifado(uuid) from public, anon, authenticated;

create function ilab_interno.carregar_solicitacao(p_id uuid, p_versao integer) returns ilab.solicitacoes_material
language plpgsql security definer set search_path = '' as $$
declare s ilab.solicitacoes_material;
begin
  select * into s from ilab.solicitacoes_material where id = p_id and empresa_id = ilab_interno.empresa_atual() for update;
  if not found then raise exception 'Solicitação não encontrada.'; end if;
  if p_versao is not null and p_versao <> s.versao then
    raise exception 'A solicitação mudou desde que você abriu. Atualize e tente de novo.';
  end if;
  return s;
end $$;
revoke execute on function ilab_interno.carregar_solicitacao(uuid, integer) from public, anon, authenticated;

create function ilab_interno.passar_solicitacao(p_id uuid, p_de text[], p_para text) returns void
language plpgsql security definer set search_path = '' as $$
declare s ilab.solicitacoes_material;
begin
  select * into s from ilab.solicitacoes_material where id = p_id;
  if not (s.situacao = any (p_de)) then
    raise exception 'Esta solicitação não pode passar de % para %.', replace(s.situacao, '_', ' '), replace(p_para, '_', ' ');
  end if;
  update ilab.solicitacoes_material set situacao = p_para, versao = versao + 1, atualizado_em = now() where id = p_id;
end $$;
revoke execute on function ilab_interno.passar_solicitacao(uuid, text[], text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. A saída e a transferência passam a respeitar a reserva
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.aplicar_item_no_saldo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_atual numeric; v_reservado numeric;
begin
  if new.sentido = 'entrada' then
    insert into ilab.saldos_estoque (empresa_id, lote_id, endereco_id, quantidade)
      values (new.empresa_id, new.lote_id, new.endereco_id, new.quantidade)
    on conflict (lote_id, endereco_id) do update
      set quantidade = ilab.saldos_estoque.quantidade + excluded.quantidade, atualizado_em = now();
  else
    select s.quantidade into v_atual from ilab.saldos_estoque s
     where s.lote_id = new.lote_id and s.endereco_id = new.endereco_id for update;
    v_reservado := ilab_interno.reservado(new.lote_id, new.endereco_id);
    if coalesce(v_atual, 0) - v_reservado < new.quantidade then
      if v_reservado > 0 then
        raise exception 'Saldo insuficiente: há % livres no endereço escolhido (% estão reservados).',
          trim_scale(greatest(coalesce(v_atual, 0) - v_reservado, 0))::text, trim_scale(v_reservado)::text;
      end if;
      raise exception 'Saldo insuficiente: há % no endereço escolhido.', trim_scale(coalesce(v_atual, 0))::text;
    end if;
    update ilab.saldos_estoque set quantidade = quantidade - new.quantidade, atualizado_em = now()
     where lote_id = new.lote_id and endereco_id = new.endereco_id;
  end if;
  return new;
end $$;

-- a disponibilidade mostra o reservado e o livre
drop function ilab.listar_saldos(uuid, uuid, uuid, uuid, text, integer);
create function ilab.listar_saldos(p_material uuid default null, p_lote uuid default null, p_almoxarifado uuid default null,
                                   p_endereco uuid default null, p_busca text default null, p_limite integer default 500)
returns table (lote_id uuid, numero_interno text, lote_fabricante text, material_id uuid, material_codigo text, material_descricao text,
               situacao text, validade date, almoxarifado_id uuid, almoxarifado_codigo text, endereco_id uuid, endereco text,
               quantidade numeric, unidade text, pode_usar boolean, reservado numeric, livre numeric)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
begin
  if v_emp is null or not ilab_interno.pode('estoque.disponibilidade', 'consultar') then
    raise exception 'Você não tem permissão para consultar a disponibilidade de estoque.';
  end if;
  return query
    select l.id, l.numero_interno, l.lote_fabricante, m.id, m.codigo, m.descricao, l.situacao, l.validade,
           a.id, a.codigo, e.id, e.codigo_completo, s.quantidade, u.sigla, (ilab_interno.lote_impedimento(l.id) is null),
           ilab_interno.reservado(l.id, e.id), s.quantidade - ilab_interno.reservado(l.id, e.id)
      from ilab.saldos_estoque s
      join ilab.lotes l on l.id = s.lote_id and l.empresa_id = s.empresa_id
      join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
      join ilab.enderecos_almoxarifado e on e.id = s.endereco_id and e.empresa_id = s.empresa_id
      join ilab.almoxarifados a on a.id = e.almoxarifado_id and a.empresa_id = e.empresa_id
      left join ilab.unidades_medida u on u.id = l.unidade_id and u.empresa_id = l.empresa_id
     where s.empresa_id = v_emp and s.quantidade > 0
       and (p_material is null or m.id = p_material) and (p_lote is null or l.id = p_lote)
       and (p_almoxarifado is null or a.id = p_almoxarifado) and (p_endereco is null or e.id = p_endereco)
       and (v_busca is null or m.codigo ilike '%' || v_busca || '%' or m.descricao ilike '%' || v_busca || '%'
            or l.numero_interno ilike '%' || v_busca || '%' or l.lote_fabricante ilike '%' || v_busca || '%')
       and (a.local_id is null or ilab.setor_permitido(a.local_id))
     order by m.codigo, l.numero_interno, e.codigo_completo
     limit least(greatest(coalesce(p_limite, 500), 1), 2000);
end $$;
revoke execute on function ilab.listar_saldos(uuid, uuid, uuid, uuid, text, integer) from public, anon;
grant execute on function ilab.listar_saldos(uuid, uuid, uuid, uuid, text, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Pedir, aprovar, recusar e cancelar
-- ---------------------------------------------------------------------------
create function ilab.salvar_solicitacao(p_id uuid, p_versao integer, p_tipo text, p_prioridade text, p_almoxarifado uuid,
                                        p_centro_custo uuid, p_necessario_em date, p_referencia text, p_observacao text, p_itens jsonb)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_id uuid := p_id; s ilab.solicitacoes_material; it jsonb; v_qtd numeric; v_mat uuid; n integer;
begin
  if v_emp is null or not ilab_interno.pode('estoque.solicitacao', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para pedir material.';
  end if;
  if p_tipo is null or p_tipo not in ('producao', 'consumo') then raise exception 'Escolha o tipo da solicitação.'; end if;
  if p_prioridade is null or p_prioridade not in ('baixa', 'normal', 'alta', 'urgente') then raise exception 'Escolha a prioridade.'; end if;
  perform ilab_interno.exigir_acesso_almoxarifado(p_almoxarifado);
  if not exists (select 1 from ilab.centros_custo c where c.id = p_centro_custo and c.empresa_id = v_emp and c.situacao = 'ativo') then
    raise exception 'Escolha um centro de custo ativo.';
  end if;
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Informe pelo menos um item.';
  end if;
  if (select count(distinct x ->> 'material') from jsonb_array_elements(p_itens) x) <> jsonb_array_length(p_itens) then
    raise exception 'O mesmo material não pode repetir na solicitação.';
  end if;
  for it in select * from jsonb_array_elements(p_itens) loop
    v_mat := (it ->> 'material')::uuid; v_qtd := (it ->> 'quantidade')::numeric;
    if v_qtd is null or v_qtd <= 0 then raise exception 'Informe uma quantidade maior que zero em cada item.'; end if;
    if not exists (select 1 from ilab.materiais m where m.id = v_mat and m.empresa_id = v_emp and m.situacao = 'ativo') then
      raise exception 'Escolha só materiais ativos.';
    end if;
  end loop;
  if p_id is null then
    insert into ilab.solicitacoes_material (empresa_id, codigo, tipo, prioridade, almoxarifado_id, centro_custo_id, necessario_em, referencia, observacao)
      values (v_emp, 'SOL-' || lpad(ilab_interno.proximo_numero(v_emp, 'solicitacoes_material')::text, 6, '0'), p_tipo, p_prioridade,
              p_almoxarifado, p_centro_custo, p_necessario_em, nullif(btrim(coalesce(p_referencia, '')), ''), nullif(btrim(coalesce(p_observacao, '')), ''))
      returning id into v_id;
  else
    s := ilab_interno.carregar_solicitacao(p_id, p_versao);
    if s.situacao <> 'aberta' then raise exception 'Só se altera solicitação aberta; cancele e peça de novo.'; end if;
    if s.solicitante_id <> auth.uid() then raise exception 'Só quem pediu altera a solicitação.'; end if;
    update ilab.solicitacoes_material set tipo = p_tipo, prioridade = p_prioridade, almoxarifado_id = p_almoxarifado,
           centro_custo_id = p_centro_custo, necessario_em = p_necessario_em, referencia = nullif(btrim(coalesce(p_referencia, '')), ''),
           observacao = nullif(btrim(coalesce(p_observacao, '')), ''), versao = versao + 1, atualizado_em = now()
     where id = p_id;
    delete from ilab.solicitacao_itens where solicitacao_id = p_id;
  end if;
  for it in select * from jsonb_array_elements(p_itens) loop
    insert into ilab.solicitacao_itens (empresa_id, solicitacao_id, material_id, quantidade_pedida)
      values (v_emp, v_id, (it ->> 'material')::uuid, (it ->> 'quantidade')::numeric);
  end loop;
  return v_id;
end $$;
revoke execute on function ilab.salvar_solicitacao(uuid, integer, text, text, uuid, uuid, date, text, text, jsonb) from public, anon;
grant execute on function ilab.salvar_solicitacao(uuid, integer, text, text, uuid, uuid, date, text, text, jsonb) to authenticated;

create function ilab.aprovar_solicitacao(p_id uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); s ilab.solicitacoes_material; v_ass bigint;
begin
  if v_emp is null or not ilab_interno.pode('estoque.solicitacao_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para aprovar solicitações.';
  end if;
  s := ilab_interno.carregar_solicitacao(p_id, p_versao);
  if s.solicitante_id = auth.uid() then raise exception 'Quem pediu não pode aprovar a própria solicitação.'; end if;
  perform ilab_interno.exigir_acesso_almoxarifado(s.almoxarifado_id);
  if s.situacao <> 'aberta' then
    raise exception 'Esta solicitação não pode passar de % para aprovada.', replace(s.situacao, '_', ' ');
  end if;
  v_ass := ilab_interno.assinatura_livre('solicitacoes_material', p_id::text, 'aprovador');
  if v_ass is null then raise exception 'Assine antes (aprovador, sobre a solicitação): a aprovação exige assinatura.'; end if;
  perform ilab_interno.passar_solicitacao(p_id, array['aberta'], 'aprovada');
  update ilab.solicitacoes_material set aprovado_por = auth.uid(), aprovado_em = now(), aprovacao_assinatura_id = v_ass where id = p_id;
end $$;
revoke execute on function ilab.aprovar_solicitacao(uuid, integer) from public, anon;
grant execute on function ilab.aprovar_solicitacao(uuid, integer) to authenticated;

create function ilab.recusar_solicitacao(p_id uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); s ilab.solicitacoes_material; v_motivo text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.solicitacao_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para recusar solicitações.';
  end if;
  v_motivo := ilab_interno.exigir_motivo(p_motivo);
  s := ilab_interno.carregar_solicitacao(p_id, p_versao);
  if s.solicitante_id = auth.uid() then raise exception 'Quem pediu não pode recusar a própria solicitação; cancele-a.'; end if;
  perform ilab_interno.exigir_acesso_almoxarifado(s.almoxarifado_id);
  perform ilab_interno.passar_solicitacao(p_id, array['aberta'], 'recusada');
  update ilab.solicitacoes_material set aprovado_por = auth.uid(), aprovado_em = now(), motivo_decisao = v_motivo where id = p_id;
end $$;
revoke execute on function ilab.recusar_solicitacao(uuid, integer, text) from public, anon;
grant execute on function ilab.recusar_solicitacao(uuid, integer, text) to authenticated;

create function ilab.cancelar_solicitacao(p_id uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); s ilab.solicitacoes_material; v_motivo text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.solicitacao', 'alterar') then
    raise exception 'Você não tem permissão para cancelar solicitações.';
  end if;
  v_motivo := ilab_interno.exigir_motivo(p_motivo);
  s := ilab_interno.carregar_solicitacao(p_id, p_versao);
  if s.situacao = 'atendida' then raise exception 'Solicitação atendida não se cancela; use devolução ou estorne o movimento.'; end if;
  if s.solicitante_id <> auth.uid() and not ilab_interno.pode('estoque.solicitacao_aprovar', 'alterar') then
    raise exception 'Só quem pediu ou quem aprova cancela a solicitação.';
  end if;
  perform ilab_interno.passar_solicitacao(p_id, array['aberta', 'aprovada'], 'cancelada');
  update ilab.solicitacoes_material set motivo_decisao = v_motivo where id = p_id;
end $$;
revoke execute on function ilab.cancelar_solicitacao(uuid, integer, text) from public, anon;
grant execute on function ilab.cancelar_solicitacao(uuid, integer, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Separação (com reserva)
-- ---------------------------------------------------------------------------
create function ilab.iniciar_separacao(p_id uuid, p_versao integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); s ilab.solicitacoes_material; v_sep uuid;
begin
  if v_emp is null or not ilab_interno.pode('estoque.separacao', 'incluir') then
    raise exception 'Você não tem permissão para separar material.';
  end if;
  s := ilab_interno.carregar_solicitacao(p_id, p_versao);
  perform ilab_interno.exigir_acesso_almoxarifado(s.almoxarifado_id);
  perform ilab_interno.passar_solicitacao(p_id, array['aprovada'], 'em_separacao');
  insert into ilab.separacoes (empresa_id, solicitacao_id) values (v_emp, p_id) returning id into v_sep;
  return v_sep;
end $$;
revoke execute on function ilab.iniciar_separacao(uuid, integer) from public, anon;
grant execute on function ilab.iniciar_separacao(uuid, integer) to authenticated;

create function ilab.sugerir_lotes(p_item uuid)
returns table (lote_id uuid, numero_interno text, lote_fabricante text, validade date, endereco_id uuid, endereco text, livre numeric, ordem integer)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_alm uuid; v_mat uuid;
begin
  if v_emp is null or not ilab_interno.pode('estoque.separacao', 'consultar') then
    raise exception 'Você não tem permissão para separar material.';
  end if;
  select s.almoxarifado_id, i.material_id into v_alm, v_mat
    from ilab.solicitacao_itens i join ilab.solicitacoes_material s on s.id = i.solicitacao_id and s.empresa_id = i.empresa_id
   where i.id = p_item and i.empresa_id = v_emp;
  if v_alm is null then raise exception 'Item não encontrado.'; end if;
  return query
    select x.lote_id, x.numero_interno, x.lote_fabricante, x.validade, x.endereco_id, x.endereco, x.livre,
           (row_number() over (order by x.validade nulls last, x.numero_interno, x.endereco))::integer
      from (select l.id as lote_id, l.numero_interno, l.lote_fabricante, l.validade, e.id as endereco_id, e.codigo_completo as endereco,
                   s.quantidade - ilab_interno.reservado(l.id, e.id) as livre
              from ilab.saldos_estoque s
              join ilab.lotes l on l.id = s.lote_id and l.empresa_id = s.empresa_id
              join ilab.enderecos_almoxarifado e on e.id = s.endereco_id and e.empresa_id = s.empresa_id
             where s.empresa_id = v_emp and l.material_id = v_mat and e.almoxarifado_id = v_alm and e.situacao = 'ativo'
               and ilab_interno.lote_impedimento(l.id) is null and ilab_interno.zona_do_endereco(e.id) = 'comum'
               and s.quantidade - ilab_interno.reservado(l.id, e.id) > 0) x
     order by 8;
end $$;
revoke execute on function ilab.sugerir_lotes(uuid) from public, anon;
grant execute on function ilab.sugerir_lotes(uuid) to authenticated;

create function ilab.separar_item(p_separacao uuid, p_item uuid, p_lote uuid, p_endereco uuid, p_quantidade numeric, p_justificativa text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); sp ilab.separacoes; s ilab.solicitacoes_material; it ilab.solicitacao_itens;
  l ilab.lotes; v_imp text; v_saldo numeric; v_livre numeric; v_melhor text; v_just text; v_id uuid;
begin
  if v_emp is null or not ilab_interno.pode('estoque.separacao', 'incluir') then
    raise exception 'Você não tem permissão para separar material.';
  end if;
  if p_quantidade is null or p_quantidade <= 0 then raise exception 'Informe uma quantidade maior que zero.'; end if;
  select * into sp from ilab.separacoes where id = p_separacao and empresa_id = v_emp for update;
  if not found or sp.situacao <> 'em_andamento' then raise exception 'A separação não está em andamento.'; end if;
  select * into s from ilab.solicitacoes_material where id = sp.solicitacao_id;
  select * into it from ilab.solicitacao_itens where id = p_item and solicitacao_id = s.id for update;
  if not found then raise exception 'Item não pertence a esta solicitação.'; end if;
  select * into l from ilab.lotes where id = p_lote and empresa_id = v_emp;
  if not found or l.material_id <> it.material_id then raise exception 'O lote não é do material pedido.'; end if;
  if not exists (select 1 from ilab.enderecos_almoxarifado e where e.id = p_endereco and e.empresa_id = v_emp
                  and e.almoxarifado_id = s.almoxarifado_id and e.situacao = 'ativo') then
    raise exception 'O endereço precisa ser ativo e do almoxarifado da solicitação.';
  end if;
  v_imp := ilab_interno.lote_impedimento(p_lote);
  if v_imp is not null then raise exception 'Lote % não pode ser usado: %', l.numero_interno, v_imp; end if;
  if ilab_interno.zona_do_endereco(p_endereco) <> 'comum' then
    raise exception 'Só se separa de endereço comum (não de quarentena, refugo ou amostras).';
  end if;
  select q.quantidade into v_saldo from ilab.saldos_estoque q where q.lote_id = p_lote and q.endereco_id = p_endereco for update;
  v_livre := coalesce(v_saldo, 0) - ilab_interno.reservado(p_lote, p_endereco);
  if p_quantidade > v_livre then
    raise exception 'Só há % livres deste lote no endereço escolhido (o resto está reservado).', trim_scale(greatest(v_livre, 0))::text;
  end if;
  if it.quantidade_separada + p_quantidade > it.quantidade_pedida then
    raise exception 'A quantidade separada não pode passar da pedida.';
  end if;
  if ilab_interno.valor_do_parametro(v_emp, 'fefo_exige_justificativa') = 'true' then
    select o.numero_interno into v_melhor
      from ilab.lotes o
     where o.empresa_id = v_emp and o.material_id = l.material_id and o.id <> l.id
       and ((o.validade is not null and (l.validade is null or o.validade < l.validade)))
       and ilab_interno.lote_impedimento(o.id) is null
       and exists (select 1 from ilab.saldos_estoque q2
                     join ilab.enderecos_almoxarifado e2 on e2.id = q2.endereco_id and e2.empresa_id = q2.empresa_id
                    where q2.lote_id = o.id and e2.almoxarifado_id = s.almoxarifado_id and e2.situacao = 'ativo'
                      and ilab_interno.zona_do_endereco(e2.id) = 'comum'
                      and q2.quantidade - ilab_interno.reservado(o.id, e2.id) > 0)
     order by o.validade limit 1;
    if v_melhor is not null then
      if p_justificativa is null or char_length(btrim(p_justificativa)) < 5 then
        raise exception 'Este lote vence depois do lote %, que está disponível: informe a justificativa (pelo menos 5 caracteres).', v_melhor;
      end if;
      v_just := btrim(p_justificativa);
    end if;
  end if;
  insert into ilab.separacao_itens (empresa_id, separacao_id, solicitacao_item_id, lote_id, endereco_id, quantidade, justificativa_fefo)
    values (v_emp, p_separacao, p_item, p_lote, p_endereco, p_quantidade, v_just) returning id into v_id;
  update ilab.solicitacao_itens set quantidade_separada = quantidade_separada + p_quantidade where id = p_item;
  return v_id;
end $$;
revoke execute on function ilab.separar_item(uuid, uuid, uuid, uuid, numeric, text) from public, anon;
grant execute on function ilab.separar_item(uuid, uuid, uuid, uuid, numeric, text) to authenticated;

create function ilab.remover_linha_da_separacao(p_linha uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); li ilab.separacao_itens; sp ilab.separacoes;
begin
  if v_emp is null or not ilab_interno.pode('estoque.separacao', 'incluir') then
    raise exception 'Você não tem permissão para separar material.';
  end if;
  select * into li from ilab.separacao_itens where id = p_linha and empresa_id = v_emp for update;
  if not found or li.situacao <> 'reservada' then raise exception 'Linha não encontrada ou já liberada.'; end if;
  select * into sp from ilab.separacoes where id = li.separacao_id;
  if sp.situacao <> 'em_andamento' then raise exception 'A separação já foi confirmada; cancele-a para refazer.'; end if;
  update ilab.separacao_itens set situacao = 'liberada' where id = p_linha;
  update ilab.solicitacao_itens set quantidade_separada = quantidade_separada - li.quantidade where id = li.solicitacao_item_id;
end $$;
revoke execute on function ilab.remover_linha_da_separacao(uuid) from public, anon;
grant execute on function ilab.remover_linha_da_separacao(uuid) to authenticated;

create function ilab.confirmar_separacao(p_separacao uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); sp ilab.separacoes; s ilab.solicitacoes_material;
begin
  if v_emp is null or not ilab_interno.pode('estoque.separacao', 'alterar') then
    raise exception 'Você não tem permissão para confirmar a separação.';
  end if;
  select * into sp from ilab.separacoes where id = p_separacao and empresa_id = v_emp for update;
  if not found or sp.situacao <> 'em_andamento' then raise exception 'A separação não está em andamento.'; end if;
  s := ilab_interno.carregar_solicitacao(sp.solicitacao_id, p_versao);
  if not exists (select 1 from ilab.separacao_itens i where i.separacao_id = p_separacao and i.situacao = 'reservada') then
    raise exception 'Separe pelo menos um item antes de confirmar.';
  end if;
  if ilab_interno.valor_do_parametro(v_emp, 'separacao_exige_conferencia') = 'true' and sp.separado_por = auth.uid() then
    raise exception 'A conferência da separação deve ser feita por outra pessoa.';
  end if;
  update ilab.separacoes set situacao = 'confirmada', confirmado_por = auth.uid(), confirmado_em = now() where id = p_separacao;
  perform ilab_interno.passar_solicitacao(s.id, array['em_separacao'], 'separada');
end $$;
revoke execute on function ilab.confirmar_separacao(uuid, integer) from public, anon;
grant execute on function ilab.confirmar_separacao(uuid, integer) to authenticated;

create function ilab.cancelar_separacao(p_separacao uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); sp ilab.separacoes; v_motivo text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.separacao', 'alterar') then
    raise exception 'Você não tem permissão para cancelar a separação.';
  end if;
  v_motivo := ilab_interno.exigir_motivo(p_motivo);
  select * into sp from ilab.separacoes where id = p_separacao and empresa_id = v_emp for update;
  if not found or sp.situacao not in ('em_andamento', 'confirmada') then raise exception 'Esta separação não pode ser cancelada.'; end if;
  perform ilab_interno.carregar_solicitacao(sp.solicitacao_id, null);
  update ilab.separacao_itens set situacao = 'liberada' where separacao_id = p_separacao and situacao = 'reservada';
  update ilab.solicitacao_itens set quantidade_separada = 0 where solicitacao_id = sp.solicitacao_id;
  update ilab.separacoes set situacao = 'cancelada', motivo_cancelamento = v_motivo where id = p_separacao;
  perform ilab_interno.passar_solicitacao(sp.solicitacao_id, array['em_separacao', 'separada'], 'aprovada');
end $$;
revoke execute on function ilab.cancelar_separacao(uuid, text) from public, anon;
grant execute on function ilab.cancelar_separacao(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Entrega (atendimento): gera o movimento de saída da E1
-- ---------------------------------------------------------------------------
create function ilab.entregar_solicitacao(p_id uuid, p_versao integer, p_justificativa text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); s ilab.solicitacoes_material; sp ilab.separacoes; v_ass bigint; li record;
  v_linhas jsonb := '[]'::jsonb; v_mov uuid; v_motivo uuid; v_falta boolean; v_just text; v_imp text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.atendimento', 'incluir') then
    raise exception 'Você não tem permissão para entregar material.';
  end if;
  s := ilab_interno.carregar_solicitacao(p_id, p_versao);
  perform ilab_interno.exigir_acesso_almoxarifado(s.almoxarifado_id);
  if s.situacao <> 'separada' then
    raise exception 'Esta solicitação não pode passar de % para atendida.', replace(s.situacao, '_', ' ');
  end if;
  v_ass := ilab_interno.assinatura_livre('solicitacoes_material', p_id::text, 'autor');
  if v_ass is null then raise exception 'Assine antes (autor, sobre a solicitação): a entrega exige assinatura.'; end if;
  select * into sp from ilab.separacoes where solicitacao_id = p_id and situacao = 'confirmada' for update;
  if not found then raise exception 'Não há separação confirmada.'; end if;
  select exists (select 1 from ilab.solicitacao_itens i
                  where i.solicitacao_id = p_id and i.quantidade_separada < i.quantidade_pedida) into v_falta;
  if v_falta then
    if p_justificativa is null or char_length(btrim(p_justificativa)) < 5 then
      raise exception 'Entrega parcial: informe a justificativa (pelo menos 5 caracteres).';
    end if;
    v_just := btrim(p_justificativa);
  end if;
  for li in select * from ilab.separacao_itens where separacao_id = sp.id and situacao = 'reservada' order by criado_em, id loop
    v_imp := ilab_interno.lote_impedimento(li.lote_id);
    if v_imp is not null then raise exception 'Lote não pode mais ser usado: %', v_imp; end if;
    if ilab_interno.zona_do_endereco(li.endereco_id) <> 'comum' then
      raise exception 'O endereço do lote não é mais comum; refaça a separação.';
    end if;
    v_linhas := v_linhas || jsonb_build_array(jsonb_build_object('lote', li.lote_id, 'endereco', li.endereco_id, 'sentido', 'saida', 'quantidade', li.quantidade));
  end loop;
  select m.id into v_motivo from ilab.motivos_movimentacao m
   where m.empresa_id = v_emp and m.codigo = case s.tipo when 'producao' then 'CONSUMO-PRD' else 'CONSUMO-ANL' end and m.situacao = 'ativo';
  -- libera a reserva ao entregar; o movimento recusado desfaz tudo (mesma transação)
  update ilab.separacao_itens set situacao = 'entregue' where separacao_id = sp.id and situacao = 'reservada';
  v_mov := ilab_interno.gravar_movimento(v_emp, 'saida', v_motivo, 'Entrega da solicitação ' || s.codigo, 'solicitacoes_material', s.id::text, null, v_ass, v_linhas);
  update ilab.separacao_itens set movimento_id = v_mov where separacao_id = sp.id and situacao = 'entregue';
  update ilab.solicitacao_itens i set quantidade_entregue = coalesce((select sum(x.quantidade) from ilab.separacao_itens x
                                                                      where x.solicitacao_item_id = i.id and x.situacao = 'entregue'), 0),
         nao_atendido = (i.quantidade_separada < i.quantidade_pedida)
   where i.solicitacao_id = p_id;
  update ilab.separacoes set situacao = 'entregue' where id = sp.id;
  perform ilab_interno.passar_solicitacao(p_id, array['separada'], 'atendida');
  update ilab.solicitacoes_material set atendido_por = auth.uid(), atendido_em = now(), entrega_assinatura_id = v_ass,
         justificativa_parcial = v_just where id = p_id;
  return (select codigo from ilab.movimentacoes where id = v_mov);
end $$;
revoke execute on function ilab.entregar_solicitacao(uuid, integer, text) from public, anon;
grant execute on function ilab.entregar_solicitacao(uuid, integer, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 9. Consultas e exportação
-- ---------------------------------------------------------------------------
create function ilab.listar_solicitacoes(p_situacao text default null, p_tipo text default null, p_busca text default null,
                                         p_limite integer default 50, p_deslocamento integer default 0)
returns table (id uuid, codigo text, tipo text, prioridade text, situacao text, versao integer, almoxarifado text, centro_custo text,
               necessario_em date, referencia text, solicitante text, solicitante_id uuid, criado_em timestamptz, itens bigint, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
begin
  if v_emp is null or not ilab_interno.pode('estoque.solicitacao', 'consultar') then
    raise exception 'Você não tem permissão para consultar solicitações.';
  end if;
  return query
    select s.id, s.codigo, s.tipo, s.prioridade, s.situacao, s.versao, a.codigo, c.codigo || ' - ' || c.descricao, s.necessario_em,
           s.referencia, coalesce(u.nome, 'Sistema'), s.solicitante_id, s.criado_em,
           (select count(*) from ilab.solicitacao_itens i where i.solicitacao_id = s.id), count(*) over ()
      from ilab.solicitacoes_material s
      join ilab.almoxarifados a on a.id = s.almoxarifado_id and a.empresa_id = s.empresa_id
      join ilab.centros_custo c on c.id = s.centro_custo_id and c.empresa_id = s.empresa_id
      left join ilab.usuarios u on u.id = s.solicitante_id
     where s.empresa_id = v_emp and (p_situacao is null or s.situacao = p_situacao) and (p_tipo is null or s.tipo = p_tipo)
       and (v_busca is null or s.codigo ilike '%' || v_busca || '%' or s.referencia ilike '%' || v_busca || '%'
            or exists (select 1 from ilab.solicitacao_itens i join ilab.materiais m on m.id = i.material_id and m.empresa_id = i.empresa_id
                        where i.solicitacao_id = s.id and (m.codigo ilike '%' || v_busca || '%' or m.descricao ilike '%' || v_busca || '%')))
       and (a.local_id is null or ilab.setor_permitido(a.local_id))
     order by case s.prioridade when 'urgente' then 1 when 'alta' then 2 when 'normal' then 3 else 4 end, s.criado_em desc
     limit least(greatest(coalesce(p_limite, 50), 1), 200) offset greatest(coalesce(p_deslocamento, 0), 0);
end $$;
revoke execute on function ilab.listar_solicitacoes(text, text, text, integer, integer) from public, anon;
grant execute on function ilab.listar_solicitacoes(text, text, text, integer, integer) to authenticated;

create function ilab.ficha_da_solicitacao(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); s ilab.solicitacoes_material; v_alm text; v_cc text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.solicitacao', 'consultar') then
    raise exception 'Você não tem permissão para consultar solicitações.';
  end if;
  select * into s from ilab.solicitacoes_material where id = p_id and empresa_id = v_emp;
  if not found then raise exception 'Solicitação não encontrada.'; end if;
  select a.codigo into v_alm from ilab.almoxarifados a where a.id = s.almoxarifado_id;
  select c.codigo || ' - ' || c.descricao into v_cc from ilab.centros_custo c where c.id = s.centro_custo_id;
  return jsonb_build_object(
    'solicitacao', jsonb_build_object('id', s.id, 'codigo', s.codigo, 'tipo', s.tipo, 'prioridade', s.prioridade, 'situacao', s.situacao,
        'versao', s.versao, 'almoxarifado', v_alm, 'centro_custo', v_cc, 'necessario_em', s.necessario_em, 'referencia', s.referencia,
        'observacao', s.observacao, 'motivo_decisao', s.motivo_decisao, 'justificativa_parcial', s.justificativa_parcial,
        'solicitante_id', s.solicitante_id),
    'itens', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'material', m.codigo || ' - ' || m.descricao, 'unidade', un.sigla,
                'pedida', i.quantidade_pedida, 'separada', i.quantidade_separada, 'entregue', i.quantidade_entregue, 'nao_atendido', i.nao_atendido)
                order by m.codigo)
          from ilab.solicitacao_itens i join ilab.materiais m on m.id = i.material_id and m.empresa_id = i.empresa_id
          left join ilab.unidades_medida un on un.id = m.unidade_id and un.empresa_id = m.empresa_id
         where i.solicitacao_id = s.id), '[]'::jsonb),
    'separacao', (select jsonb_build_object('id', sp.id, 'situacao', sp.situacao, 'separado_por', coalesce(u.nome, 'Sistema'),
                    'confirmado_por', uc.nome, 'motivo_cancelamento', sp.motivo_cancelamento)
                    from ilab.separacoes sp left join ilab.usuarios u on u.id = sp.separado_por left join ilab.usuarios uc on uc.id = sp.confirmado_por
                   where sp.solicitacao_id = s.id and sp.situacao <> 'cancelada' order by sp.iniciada_em desc limit 1),
    'linhas', coalesce((select jsonb_agg(jsonb_build_object('id', li.id, 'item_id', li.solicitacao_item_id, 'lote_id', li.lote_id,
                'lote', l.numero_interno, 'validade', l.validade, 'endereco', e.codigo_completo, 'quantidade', li.quantidade,
                'situacao', li.situacao, 'justificativa_fefo', li.justificativa_fefo) order by li.criado_em, li.id)
          from ilab.separacao_itens li
          join ilab.separacoes sp on sp.id = li.separacao_id and sp.situacao <> 'cancelada' and sp.solicitacao_id = s.id
          join ilab.lotes l on l.id = li.lote_id and l.empresa_id = li.empresa_id
          join ilab.enderecos_almoxarifado e on e.id = li.endereco_id and e.empresa_id = li.empresa_id
         where li.situacao <> 'liberada'), '[]'::jsonb),
    'linha_do_tempo', (select jsonb_agg(p order by (p ->> 'em')) from (
        select jsonb_build_object('em', s.criado_em, 'passo', 'Pedido', 'quem', coalesce((select nome from ilab.usuarios where id = s.solicitante_id), 'Sistema')) p
        union all
        select jsonb_build_object('em', s.aprovado_em, 'passo', case when s.situacao = 'recusada' then 'Recusa' else 'Aprovação' end,
                 'quem', (select nome from ilab.usuarios where id = s.aprovado_por), 'motivo', s.motivo_decisao) where s.aprovado_em is not null
        union all
        select jsonb_build_object('em', sp.iniciada_em, 'passo', 'Separação iniciada', 'quem', (select nome from ilab.usuarios where id = sp.separado_por))
          from ilab.separacoes sp where sp.solicitacao_id = s.id
        union all
        select jsonb_build_object('em', sp.confirmado_em, 'passo', 'Separação confirmada', 'quem', (select nome from ilab.usuarios where id = sp.confirmado_por))
          from ilab.separacoes sp where sp.solicitacao_id = s.id and sp.confirmado_em is not null
        union all
        select jsonb_build_object('em', s.atendido_em, 'passo', 'Entrega', 'quem', (select nome from ilab.usuarios where id = s.atendido_por),
                 'motivo', s.justificativa_parcial) where s.atendido_em is not null
        union all
        select jsonb_build_object('em', s.atualizado_em, 'passo', 'Cancelamento', 'motivo', s.motivo_decisao) where s.situacao = 'cancelada') t));
end $$;
revoke execute on function ilab.ficha_da_solicitacao(uuid) from public, anon;
grant execute on function ilab.ficha_da_solicitacao(uuid) to authenticated;

create function ilab.exportar_solicitacoes(p_situacao text default null)
returns table (codigo text, tipo text, prioridade text, situacao text, almoxarifado text, centro_custo text, necessario_em text, referencia text, solicitante text, criado_em text, itens text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.solicitacao', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar as solicitações.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.codigo), '[]'::jsonb) into v_n, v_dados
    from (select l.codigo, case l.tipo when 'producao' then 'Produção' else 'Consumo interno' end as tipo,
                 case l.prioridade when 'urgente' then 'Urgente' when 'alta' then 'Alta' when 'normal' then 'Normal' else 'Baixa' end as prioridade,
                 replace(l.situacao, '_', ' ') as situacao, l.almoxarifado, l.centro_custo,
                 coalesce(to_char(l.necessario_em, 'DD/MM/YYYY'), '') as necessario_em, coalesce(l.referencia, '') as referencia,
                 l.solicitante, to_char(l.criado_em, 'DD/MM/YYYY HH24:MI') as criado_em, l.itens::text as itens
            from ilab.listar_solicitacoes(p_situacao, null, null, 200, 0) l) x;
  perform ilab_interno.registrar_emissao('solicitacoes_material', 'exportacao', jsonb_strip_nulls(jsonb_build_object('situacao', p_situacao)), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(codigo text, tipo text, prioridade text, situacao text, almoxarifado text,
    centro_custo text, necessario_em text, referencia text, solicitante text, criado_em text, itens text);
end $$;
revoke execute on function ilab.exportar_solicitacoes(text) from public, anon;
grant execute on function ilab.exportar_solicitacoes(text) to authenticated;

notify pgrst, 'reload schema';
