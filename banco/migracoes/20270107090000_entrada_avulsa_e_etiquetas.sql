-- Migração 38: Entrada avulsa e etiquetas do lote (fatia 5 da Onda 2a). Análise AR-ENT-01, decisões D-ENT-01 a 06 aprovadas em 31/12/2026.
-- APLICADA em 31/12/2026, com autorização do responsável.: depende da autorização do responsável (CLAUDE.md).
--
--  1. motivos_entrada, entradas, entrada_itens, entrada_historico (imutável), entrada_enderecamentos (imutável), entrada_sequencias.
--  2. solicitacoes_analise passa a aceitar a origem "entrada" e ganha o tipo de análise (normal ou produto acabado).
--  3. registrar_entrada, autorizar_entrada (cria os lotes), enderecar_item_entrada, recusar_entrada.
--  4. listar_entradas, itens_da_entrada, historico_da_entrada, exportar_entradas, salvar_motivo_entrada, listar_motivos_entrada.
--  5. Etiquetas: etiqueta_emissoes (imutável), emitir_etiqueta_lote, listar_etiquetas_do_lote.
--  6. Funções de acesso estoque.entrada, estoque.entrada_autorizar, estoque.entrada_enderecar, estoque.motivos_entrada,
--     estoque.etiquetas; aviso entrada_parada (usa o parâmetro horas_aviso_recebimento_parado).

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.entrada_sequencias (
  empresa_id uuid not null references ilab.empresas (id),
  ano        integer not null,
  ultimo     integer not null default 0,
  primary key (empresa_id, ano)
);

create table ilab.motivos_entrada (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references ilab.empresas (id),
  codigo        text not null check (btrim(codigo) <> ''),
  nome          text not null check (btrim(nome) <> ''),
  tipo_aplicavel text not null default 'todos' check (tipo_aplicavel in ('produto_acabado', 'devolucao', 'outras', 'todos')),
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  criado_por    uuid default auth.uid(),
  atualizado_em timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id),
  unique (empresa_id, codigo)
);
create trigger motivos_entrada_carimbo before update on ilab.motivos_entrada
  for each row execute function ilab_interno.carimbar();
create trigger motivos_entrada_auditoria after insert or update on ilab.motivos_entrada
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.entradas (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  numero           text not null,
  tipo             text not null check (tipo in ('produto_acabado', 'devolucao', 'outras')),
  motivo_id        uuid not null,
  ordem_producao   text,
  justificativa    text not null check (length(btrim(justificativa)) >= 5),
  situacao         text not null default 'registrada' check (situacao in ('registrada', 'autorizada', 'enderecada', 'recusada')),
  versao           integer not null default 1,
  registrado_por   uuid not null default auth.uid(),
  registrado_em    timestamptz not null default now(),
  autorizado_por   uuid,
  autorizado_em    timestamptz,
  enderecado_em    timestamptz,
  motivo_recusa    text,
  criado_em        timestamptz not null default now(),
  criado_por       uuid default auth.uid(),
  atualizado_em    timestamptz,
  atualizado_por   uuid,
  unique (id, empresa_id),
  unique (empresa_id, numero),
  foreign key (motivo_id, empresa_id) references ilab.motivos_entrada (id, empresa_id)
);
create index entradas_situacao on ilab.entradas (empresa_id, situacao, registrado_em desc);
create trigger entradas_carimbo before update on ilab.entradas
  for each row execute function ilab_interno.carimbar();
create trigger entradas_auditoria after insert or update on ilab.entradas
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.entrada_itens (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  entrada_id       uuid not null,
  ordem            integer not null check (ordem > 0),
  material_id      uuid not null,
  fabricante_id    uuid,
  lote_fabricante  text not null check (btrim(lote_fabricante) <> ''),
  validade         date,
  quantidade       numeric(18, 4) not null check (quantidade > 0),
  lote_origem_id   uuid,
  lote_id          uuid,
  criado_em        timestamptz not null default now(),
  criado_por       uuid default auth.uid(),
  atualizado_em    timestamptz,
  atualizado_por   uuid,
  unique (id, empresa_id),
  unique (entrada_id, ordem),
  foreign key (entrada_id, empresa_id) references ilab.entradas (id, empresa_id),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id),
  foreign key (fabricante_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id),
  foreign key (lote_origem_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id)
);
create trigger entrada_itens_carimbo before update on ilab.entrada_itens
  for each row execute function ilab_interno.carimbar();
create trigger entrada_itens_auditoria after insert or update on ilab.entrada_itens
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.entrada_historico (
  id             bigint generated always as identity primary key,
  empresa_id     uuid not null references ilab.empresas (id),
  entrada_id     uuid not null,
  de             text,
  para           text not null,
  motivo         text,
  assinatura_id  bigint unique,
  usuario_id     uuid default auth.uid(),
  em             timestamptz not null default now(),
  foreign key (entrada_id, empresa_id) references ilab.entradas (id, empresa_id)
);
create index entrada_historico_e on ilab.entrada_historico (empresa_id, entrada_id, em);

create table ilab.entrada_enderecamentos (
  id           bigint generated always as identity primary key,
  empresa_id   uuid not null references ilab.empresas (id),
  item_id      uuid not null unique,
  lote_id      uuid not null,
  endereco_id  uuid not null,
  quantidade   numeric(18, 4) not null check (quantidade > 0),
  usuario_id   uuid default auth.uid(),
  em           timestamptz not null default now(),
  foreign key (item_id, empresa_id) references ilab.entrada_itens (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (endereco_id, empresa_id) references ilab.enderecos_almoxarifado (id, empresa_id)
);

create table ilab.etiqueta_emissoes (
  id          bigint generated always as identity primary key,
  empresa_id  uuid not null references ilab.empresas (id),
  lote_id     uuid not null,
  via         integer not null check (via > 0),
  situacao    text not null,
  motivo      text,
  usuario_id  uuid default auth.uid(),
  em          timestamptz not null default now(),
  unique (lote_id, via),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id)
);

-- A solicitação de análise passa a nascer também da entrada, com o tipo de análise correto (DV-EST-026).
alter table ilab.solicitacoes_analise alter column recebimento_item_id drop not null;
alter table ilab.solicitacoes_analise add column entrada_item_id uuid unique;
alter table ilab.solicitacoes_analise add column tipo text not null default 'normal' check (tipo in ('normal', 'produto_acabado'));
alter table ilab.solicitacoes_analise add constraint solicitacoes_analise_entrada_fk
  foreign key (entrada_item_id, empresa_id) references ilab.entrada_itens (id, empresa_id);
alter table ilab.solicitacoes_analise drop constraint solicitacoes_analise_origem_check;
alter table ilab.solicitacoes_analise add constraint solicitacoes_analise_origem_check check (origem in ('recebimento', 'entrada'));
alter table ilab.solicitacoes_analise add constraint solicitacoes_analise_uma_origem
  check ((recebimento_item_id is not null) <> (entrada_item_id is not null));

create function ilab_interno.bloquear_registro_da_entrada() returns trigger
language plpgsql as $$
begin
  raise exception 'Este registro não pode ser alterado nem apagado.';
end $$;
revoke execute on function ilab_interno.bloquear_registro_da_entrada() from public, anon, authenticated;
create trigger entrada_historico_imutavel before update or delete on ilab.entrada_historico
  for each row execute function ilab_interno.bloquear_registro_da_entrada();
create trigger entrada_historico_sem_truncate before truncate on ilab.entrada_historico
  for each statement execute function ilab_interno.bloquear_registro_da_entrada();
create trigger entrada_enderecamentos_imutavel before update or delete on ilab.entrada_enderecamentos
  for each row execute function ilab_interno.bloquear_registro_da_entrada();
create trigger entrada_enderecamentos_sem_truncate before truncate on ilab.entrada_enderecamentos
  for each statement execute function ilab_interno.bloquear_registro_da_entrada();
create trigger etiqueta_emissoes_imutavel before update or delete on ilab.etiqueta_emissoes
  for each row execute function ilab_interno.bloquear_registro_da_entrada();
create trigger etiqueta_emissoes_sem_truncate before truncate on ilab.etiqueta_emissoes
  for each statement execute function ilab_interno.bloquear_registro_da_entrada();

alter table ilab.entrada_sequencias enable row level security;
alter table ilab.motivos_entrada enable row level security;
alter table ilab.entradas enable row level security;
alter table ilab.entrada_itens enable row level security;
alter table ilab.entrada_historico enable row level security;
alter table ilab.entrada_enderecamentos enable row level security;
alter table ilab.etiqueta_emissoes enable row level security;
create policy motivos_entrada_sel on ilab.motivos_entrada for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.motivos_entrada', 'consultar'));
create policy entradas_sel on ilab.entradas for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.entrada', 'consultar'));
create policy entrada_itens_sel on ilab.entrada_itens for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.entrada', 'consultar'));
create policy entrada_historico_sel on ilab.entrada_historico for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.entrada', 'historico'));
create policy entrada_enderecamentos_sel on ilab.entrada_enderecamentos for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.entrada', 'consultar'));
create policy etiqueta_emissoes_sel on ilab.etiqueta_emissoes for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.etiquetas', 'consultar'));

grant select on ilab.motivos_entrada, ilab.entradas, ilab.entrada_itens, ilab.entrada_historico,
  ilab.entrada_enderecamentos, ilab.etiqueta_emissoes to authenticated;
revoke all on ilab.entrada_sequencias, ilab.motivos_entrada, ilab.entradas, ilab.entrada_itens, ilab.entrada_historico,
  ilab.entrada_enderecamentos, ilab.etiqueta_emissoes from anon;
revoke all on ilab.entrada_sequencias from authenticated;
revoke insert, update, delete, truncate on ilab.motivos_entrada, ilab.entradas, ilab.entrada_itens, ilab.entrada_historico,
  ilab.entrada_enderecamentos, ilab.etiqueta_emissoes from authenticated;
grant all on ilab.entrada_sequencias, ilab.motivos_entrada, ilab.entradas, ilab.entrada_itens, ilab.entrada_historico,
  ilab.entrada_enderecamentos, ilab.etiqueta_emissoes to service_role;

-- ---------------------------------------------------------------------------
-- 2. Funções de acesso e tipo de aviso
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('estoque.entrada', 'Estoque', 'Entrada de material'),
  ('estoque.entrada_autorizar', 'Estoque', 'Autorização da entrada de material'),
  ('estoque.entrada_enderecar', 'Estoque', 'Endereçamento da entrada de material'),
  ('estoque.motivos_entrada', 'Estoque', 'Motivos de entrada'),
  ('estoque.etiquetas', 'Estoque', 'Etiquetas do lote');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('estoque.entrada'), ('estoque.entrada_autorizar'), ('estoque.entrada_enderecar'),
         ('estoque.motivos_entrada'), ('estoque.etiquetas')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

-- ---------------------------------------------------------------------------
-- 3. Apoio interno
-- ---------------------------------------------------------------------------
create function ilab_interno.numero_da_entrada(p_empresa uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_ano integer := extract(year from (now() at time zone 'America/Sao_Paulo'))::integer; v_n integer;
begin
  insert into ilab.entrada_sequencias as s (empresa_id, ano, ultimo) values (p_empresa, v_ano, 1)
    on conflict (empresa_id, ano) do update set ultimo = s.ultimo + 1
    returning s.ultimo into v_n;
  return 'ENT-' || v_ano || '-' || lpad(v_n::text, 6, '0');
end $$;
revoke execute on function ilab_interno.numero_da_entrada(uuid) from public, anon, authenticated;

create function ilab_interno.mudar_situacao_entrada(p_entrada uuid, p_de text, p_para text, p_motivo text, p_assinatura bigint)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if not ((p_de = 'registrada' and p_para in ('autorizada', 'recusada')) or (p_de = 'autorizada' and p_para = 'enderecada')) then
    raise exception 'Mudança de situação da entrada não permitida: % para %.', p_de, p_para;
  end if;
  update ilab.entradas set situacao = p_para, versao = versao + 1,
         autorizado_por = case when p_para = 'autorizada' then auth.uid() else autorizado_por end,
         autorizado_em = case when p_para = 'autorizada' then now() else autorizado_em end,
         enderecado_em = case when p_para = 'enderecada' then now() else enderecado_em end,
         motivo_recusa = case when p_para = 'recusada' then p_motivo else motivo_recusa end
   where id = p_entrada and empresa_id = v_emp and situacao = p_de;
  if not found then raise exception 'A entrada mudou desde que você abriu a tela. Atualize e confira.'; end if;
  insert into ilab.entrada_historico (empresa_id, entrada_id, de, para, motivo, assinatura_id)
    values (v_emp, p_entrada, p_de, p_para, p_motivo, p_assinatura);
end $$;
revoke execute on function ilab_interno.mudar_situacao_entrada(uuid, text, text, text, bigint) from public, anon, authenticated;

create function ilab_interno.assinatura_do_passo_entrada(p_entrada uuid, p_significado text, p_depois_de timestamptz) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = 'entradas'
     and s.registro_id = p_entrada::text and s.significado = p_significado
     and s.assinado_em >= now() - interval '10 minutes' and s.assinado_em >= p_depois_de
     and not exists (select 1 from ilab.entrada_historico h where h.assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;
revoke execute on function ilab_interno.assinatura_do_passo_entrada(uuid, text, timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Motivos de entrada
-- ---------------------------------------------------------------------------
create function ilab.salvar_motivo_entrada(p_id uuid, p_codigo text, p_nome text, p_tipo text, p_ativo boolean, p_motivo text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_id uuid;
begin
  if v_emp is null or not ilab_interno.pode('estoque.motivos_entrada', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para cadastrar motivos de entrada.';
  end if;
  if nullif(btrim(coalesce(p_codigo, '')), '') is null or nullif(btrim(coalesce(p_nome, '')), '') is null then
    raise exception 'Informe o código e o nome do motivo.';
  end if;
  if p_tipo is null or p_tipo not in ('produto_acabado', 'devolucao', 'outras', 'todos') then
    raise exception 'Tipo de entrada inválido.';
  end if;
  if p_id is null then
    insert into ilab.motivos_entrada (empresa_id, codigo, nome, tipo_aplicavel, ativo)
      values (v_emp, btrim(p_codigo), btrim(p_nome), p_tipo, coalesce(p_ativo, true)) returning id into v_id;
  else
    perform ilab_interno.definir_motivo(ilab_interno.exigir_motivo(p_motivo));
    update ilab.motivos_entrada set codigo = btrim(p_codigo), nome = btrim(p_nome), tipo_aplicavel = p_tipo, ativo = coalesce(p_ativo, ativo)
     where id = p_id and empresa_id = v_emp returning id into v_id;
    if v_id is null then raise exception 'Motivo não encontrado.'; end if;
  end if;
  return v_id;
exception when unique_violation then
  raise exception 'Já existe um motivo de entrada com este código.';
end $$;
revoke execute on function ilab.salvar_motivo_entrada(uuid, text, text, text, boolean, text) from public, anon;
grant execute on function ilab.salvar_motivo_entrada(uuid, text, text, text, boolean, text) to authenticated;

create function ilab.listar_motivos_entrada(p_somente_ativos boolean default false)
returns table (id uuid, codigo text, nome text, tipo_aplicavel text, ativo boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if ilab_interno.empresa_atual() is null
     or not (ilab_interno.pode('estoque.motivos_entrada', 'consultar') or ilab_interno.pode('estoque.entrada', 'incluir')) then
    raise exception 'Você não tem permissão para consultar motivos de entrada.';
  end if;
  return query select m.id, m.codigo, m.nome, m.tipo_aplicavel, m.ativo from ilab.motivos_entrada m
    where m.empresa_id = ilab_interno.empresa_atual() and (not p_somente_ativos or m.ativo) order by m.codigo;
end $$;
revoke execute on function ilab.listar_motivos_entrada(boolean) from public, anon;
grant execute on function ilab.listar_motivos_entrada(boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Registrar a entrada (tudo ou nada)
-- ---------------------------------------------------------------------------
-- p_itens: lista de {material_id, fabricante_id (opcional), lote_fabricante, validade, quantidade, lote_origem_id (devolução)}.
-- Devolução: o lote novo recebe o número do lote de origem + "-DEV" + sequência, e a validade do lote de origem.
create function ilab.registrar_entrada(p_tipo text, p_motivo uuid, p_ordem_producao text, p_justificativa text, p_itens jsonb)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_id uuid; v_imp text; v_it jsonb; v_ord integer := 0; m ilab.materiais; mo ilab.motivos_entrada;
  v_lote text; v_val date; v_qtd numeric; v_fab uuid; v_vistos text[] := '{}'; v_chave text; v_org ilab.lotes; v_orgid uuid; v_n integer;
begin
  if v_emp is null or not ilab_interno.pode('estoque.entrada', 'incluir') then
    raise exception 'Você não tem permissão para registrar entradas.';
  end if;
  if p_tipo is null or p_tipo not in ('produto_acabado', 'devolucao', 'outras') then raise exception 'Tipo de entrada inválido.'; end if;
  select * into mo from ilab.motivos_entrada where id = p_motivo and empresa_id = v_emp;
  if not found or not mo.ativo or mo.tipo_aplicavel not in ('todos', p_tipo) then
    raise exception 'Material, motivo ou fabricante não encontrado ou inativo.';
  end if;
  if p_justificativa is null or length(btrim(p_justificativa)) < 5 then
    raise exception 'Informe a justificativa da entrada (pelo menos 5 caracteres).';
  end if;
  if p_tipo = 'produto_acabado' and nullif(btrim(coalesce(p_ordem_producao, '')), '') is null then
    raise exception 'Informe o número da ordem de produção do produto acabado.';
  end if;
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Informe pelo menos um item na entrada.';
  end if;

  insert into ilab.entradas (empresa_id, numero, tipo, motivo_id, ordem_producao, justificativa)
    values (v_emp, ilab_interno.numero_da_entrada(v_emp), p_tipo, p_motivo,
            case when p_tipo = 'produto_acabado' then btrim(p_ordem_producao) end, btrim(p_justificativa))
    returning id into v_id;

  for v_it in select * from jsonb_array_elements(p_itens) loop
    v_ord := v_ord + 1;
    select * into m from ilab.materiais where id = nullif(v_it ->> 'material_id', '')::uuid and empresa_id = v_emp;
    if not found or m.situacao <> 'ativo' then raise exception 'Item %: material, motivo ou fabricante não encontrado ou inativo.', v_ord; end if;
    v_fab := nullif(v_it ->> 'fabricante_id', '')::uuid;
    if v_fab is not null then
      if not exists (select 1 from ilab.pessoas_juridicas where id = v_fab and empresa_id = v_emp and situacao = 'ativo' and 'fabricante' = any (tipos)) then
        raise exception 'Item %: material, motivo ou fabricante não encontrado ou inativo.', v_ord;
      end if;
      v_imp := ilab_interno.fornecedor_impedimento(m.id, v_fab, 'fabricante');
      if v_imp is not null then raise exception '%', v_imp; end if;
    end if;
    begin
      v_qtd := (v_it ->> 'quantidade')::numeric;
    exception when others then
      raise exception 'Item %: a quantidade deve ser maior que zero.', v_ord;
    end;
    if v_qtd is null or v_qtd <= 0 then raise exception 'Item %: a quantidade deve ser maior que zero.', v_ord; end if;
    v_orgid := null;
    if p_tipo = 'devolucao' then
      select * into v_org from ilab.lotes where id = nullif(v_it ->> 'lote_origem_id', '')::uuid and empresa_id = v_emp and material_id = m.id;
      if not found then raise exception 'Item %: o lote de origem não existe ou é de outro material.', v_ord; end if;
      v_orgid := v_org.id;
      select count(*) + 1 into v_n from ilab.entrada_itens where lote_origem_id = v_orgid and empresa_id = v_emp;
      v_lote := v_org.lote_fabricante || '-DEV' || v_n;
      v_val := v_org.validade;
    else
      v_lote := btrim(coalesce(v_it ->> 'lote_fabricante', ''));
      if v_lote = '' then raise exception 'Item %: informe o lote do fabricante.', v_ord; end if;
      v_val := nullif(v_it ->> 'validade', '')::date;
      if not m.controla_validade then v_val := null; end if;
    end if;
    if m.controla_validade and v_val is null then
      raise exception 'Item %: este material controla validade: informe a validade do lote.', v_ord;
    end if;
    if v_val is not null and v_val < current_date then
      raise exception 'Lote «%» vencido em %: não pode ser recebido.', v_lote, to_char(v_val, 'DD/MM/YYYY');
    end if;
    v_chave := m.id::text || '|' || v_lote;
    if v_chave = any (v_vistos) then raise exception 'Item %: o lote «%» está repetido para este material.', v_ord, v_lote; end if;
    v_vistos := v_vistos || v_chave;
    if exists (select 1 from ilab.lotes where empresa_id = v_emp and material_id = m.id and lote_fabricante = v_lote)
       or exists (select 1 from ilab.entrada_itens ei join ilab.entradas e on e.id = ei.entrada_id and e.empresa_id = ei.empresa_id
                   where ei.empresa_id = v_emp and ei.material_id = m.id and ei.lote_fabricante = v_lote and e.situacao in ('registrada', 'autorizada', 'enderecada')
                     and e.id <> v_id) then
      raise exception 'O lote «%» já existe para este material.', v_lote;
    end if;
    insert into ilab.entrada_itens (empresa_id, entrada_id, ordem, material_id, fabricante_id, lote_fabricante, validade, quantidade, lote_origem_id)
      values (v_emp, v_id, v_ord, m.id, v_fab, v_lote, v_val, v_qtd, v_orgid);
  end loop;

  insert into ilab.entrada_historico (empresa_id, entrada_id, de, para, motivo) values (v_emp, v_id, null, 'registrada', 'Entrada registrada');
  return v_id;
end $$;
revoke execute on function ilab.registrar_entrada(text, uuid, text, text, jsonb) from public, anon;
grant execute on function ilab.registrar_entrada(text, uuid, text, text, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Autorizar (assina como aprovador; cria os lotes)
-- ---------------------------------------------------------------------------
create function ilab.autorizar_entrada(p_entrada uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); e ilab.entradas; i record; v_ass bigint; v_imp text; v_lote uuid;
begin
  if v_emp is null or not ilab_interno.pode('estoque.entrada_autorizar', 'alterar') then
    raise exception 'Você não tem permissão para autorizar entradas.';
  end if;
  select * into e from ilab.entradas where id = p_entrada and empresa_id = v_emp for update;
  if not found then raise exception 'Entrada não encontrada.'; end if;
  if e.versao is distinct from p_versao then raise exception 'A entrada mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if e.situacao <> 'registrada' then raise exception 'Só se autoriza uma entrada registrada (situação atual: %).', e.situacao; end if;
  if e.registrado_por = auth.uid() then raise exception 'Quem registrou a entrada não pode autorizá-la.'; end if;
  v_ass := ilab_interno.assinatura_do_passo_entrada(p_entrada, 'aprovador', e.registrado_em);
  if v_ass is null then raise exception 'Assine a autorização com a sua senha antes de confirmar.'; end if;
  for i in select it.*, m.unidade_id as unidade from ilab.entrada_itens it
             join ilab.materiais m on m.id = it.material_id and m.empresa_id = it.empresa_id
            where it.entrada_id = p_entrada and it.empresa_id = v_emp order by it.ordem loop
    if i.fabricante_id is not null then
      v_imp := ilab_interno.fornecedor_impedimento(i.material_id, i.fabricante_id, 'fabricante');
      if v_imp is not null then raise exception '%', v_imp; end if;
    end if;
    v_lote := ilab_interno.criar_lote(i.material_id, i.lote_fabricante, i.validade, i.quantidade, i.unidade);
    update ilab.entrada_itens set lote_id = v_lote where id = i.id;
  end loop;
  perform ilab_interno.mudar_situacao_entrada(p_entrada, 'registrada', 'autorizada', 'Autorização assinada; lotes criados', v_ass);
end $$;
revoke execute on function ilab.autorizar_entrada(uuid, integer) from public, anon;
grant execute on function ilab.autorizar_entrada(uuid, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Endereçar cada item
-- ---------------------------------------------------------------------------
create function ilab.enderecar_item_entrada(p_item uuid, p_endereco uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); i ilab.entrada_itens; e ilab.entradas; m ilab.materiais; d record; v_pend integer; v_sit text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.entrada_enderecar', 'alterar') then
    raise exception 'Você não tem permissão para endereçar entradas.';
  end if;
  select * into i from ilab.entrada_itens where id = p_item and empresa_id = v_emp;
  if not found then raise exception 'Item da entrada não encontrado.'; end if;
  select * into e from ilab.entradas where id = i.entrada_id and empresa_id = v_emp for update;
  if e.situacao <> 'autorizada' then raise exception 'Só se endereça uma entrada autorizada (situação atual: %).', e.situacao; end if;
  if exists (select 1 from ilab.entrada_enderecamentos where item_id = p_item) then raise exception 'Este item já foi endereçado.'; end if;
  select a.tipo, a.ativo as almox_ativo, x.ativo as end_ativo into d
    from ilab.enderecos_almoxarifado x join ilab.almoxarifados a on a.id = x.almoxarifado_id and a.empresa_id = x.empresa_id
   where x.id = p_endereco and x.empresa_id = v_emp;
  if not found or not d.end_ativo or not d.almox_ativo then raise exception 'Endereço não encontrado ou inativo.'; end if;
  select * into m from ilab.materiais where id = i.material_id and empresa_id = v_emp;
  if m.exige_analise and d.tipo <> 'quarentena' then
    raise exception 'Este material exige análise: só pode ser endereçado em almoxarifado de quarentena.';
  end if;
  if not m.exige_analise and d.tipo in ('quarentena', 'reprovado') then
    raise exception 'Este material não exige análise: não pode ser endereçado em almoxarifado de quarentena ou de reprovados.';
  end if;
  insert into ilab.entrada_enderecamentos (empresa_id, item_id, lote_id, endereco_id, quantidade)
    values (v_emp, p_item, i.lote_id, p_endereco, i.quantidade);
  if m.exige_analise then
    insert into ilab.solicitacoes_analise (empresa_id, lote_id, entrada_item_id, origem, tipo)
      values (v_emp, i.lote_id, p_item, 'entrada', case when e.tipo = 'produto_acabado' then 'produto_acabado' else 'normal' end);
  end if;
  select count(*) into v_pend from ilab.entrada_itens it
   where it.entrada_id = e.id and it.empresa_id = v_emp and not exists (select 1 from ilab.entrada_enderecamentos x where x.item_id = it.id);
  v_sit := e.situacao;
  if v_pend = 0 then
    perform ilab_interno.mudar_situacao_entrada(e.id, 'autorizada', 'enderecada', 'Todos os itens endereçados', null);
    v_sit := 'enderecada';
  end if;
  return v_sit;
end $$;
revoke execute on function ilab.enderecar_item_entrada(uuid, uuid) from public, anon;
grant execute on function ilab.enderecar_item_entrada(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Recusar
-- ---------------------------------------------------------------------------
create function ilab.recusar_entrada(p_entrada uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); e ilab.entradas; v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.entrada', 'alterar') then
    raise exception 'Você não tem permissão para recusar entradas.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  select * into e from ilab.entradas where id = p_entrada and empresa_id = v_emp for update;
  if not found then raise exception 'Entrada não encontrada.'; end if;
  if e.versao is distinct from p_versao then raise exception 'A entrada mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if e.situacao <> 'registrada' then
    raise exception 'Só se recusa uma entrada antes da autorização (situação atual: %). Depois dela, retenha o lote.', e.situacao;
  end if;
  perform ilab_interno.mudar_situacao_entrada(p_entrada, 'registrada', 'recusada', v_mot, null);
end $$;
revoke execute on function ilab.recusar_entrada(uuid, integer, text) from public, anon;
grant execute on function ilab.recusar_entrada(uuid, integer, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 9. Consulta, histórico e exportação
-- ---------------------------------------------------------------------------
create function ilab.listar_entradas(p_situacao text default null, p_busca text default null,
                                     p_limite integer default 50, p_deslocamento integer default 0)
returns table (id uuid, numero text, tipo text, motivo text, situacao text, versao integer, ordem_producao text,
               justificativa text, itens integer, registrado_por text, registrado_em timestamptz, parado_horas integer, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.entrada', 'consultar') then
    raise exception 'Você não tem permissão para consultar entradas.';
  end if;
  if p_situacao is not null and p_situacao not in ('registrada', 'autorizada', 'enderecada', 'recusada') then
    raise exception 'Situação inválida.';
  end if;
  return query
    with b as (
      select e.id, e.numero, e.tipo, mo.nome as motivo, e.situacao, e.versao, e.ordem_producao, e.justificativa,
             (select count(*)::integer from ilab.entrada_itens it where it.entrada_id = e.id and it.empresa_id = e.empresa_id) as itens,
             u.nome as registrado_por, e.registrado_em,
             case when e.situacao in ('enderecada', 'recusada') then 0
                  else (extract(epoch from now() - (select max(h.em) from ilab.entrada_historico h where h.entrada_id = e.id and h.empresa_id = e.empresa_id)) / 3600)::integer end as parado_horas
        from ilab.entradas e
        join ilab.motivos_entrada mo on mo.id = e.motivo_id and mo.empresa_id = e.empresa_id
        left join ilab.usuarios u on u.id = e.registrado_por
       where e.empresa_id = v_emp)
    select b.id, b.numero, b.tipo, b.motivo, b.situacao, b.versao, b.ordem_producao, b.justificativa, b.itens, b.registrado_por,
           b.registrado_em, b.parado_horas, count(*) over ()
      from b
     where (p_situacao is null or b.situacao = p_situacao)
       and (p_busca is null or btrim(p_busca) = '' or b.numero ilike '%' || btrim(p_busca) || '%'
            or coalesce(b.ordem_producao, '') ilike '%' || btrim(p_busca) || '%'
            or exists (select 1 from ilab.entrada_itens it where it.entrada_id = b.id and it.empresa_id = v_emp
                          and it.lote_fabricante ilike '%' || btrim(p_busca) || '%'))
     order by b.registrado_em desc
     limit greatest(least(coalesce(p_limite, 50), 200), 1) offset greatest(coalesce(p_deslocamento, 0), 0);
end $$;
revoke execute on function ilab.listar_entradas(text, text, integer, integer) from public, anon;
grant execute on function ilab.listar_entradas(text, text, integer, integer) to authenticated;

create function ilab.itens_da_entrada(p_entrada uuid)
returns table (item_id uuid, ordem integer, material_codigo text, material_descricao text, exige_analise boolean, fabricante text,
               lote_fabricante text, validade date, quantidade numeric, lote_origem text, lote_numero text, lote_situacao text,
               endereco text, solicitacao_analise text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.entrada', 'consultar') then
    raise exception 'Você não tem permissão para consultar entradas.';
  end if;
  return query
    select it.id, it.ordem, m.codigo, m.descricao, m.exige_analise, coalesce(nullif(fb.nome_fantasia, ''), fb.razao_social),
           it.lote_fabricante, it.validade, it.quantidade, lo.numero_interno, l.numero_interno, l.situacao,
           a.codigo || ' / ' || d.codigo, sa.situacao
      from ilab.entrada_itens it
      join ilab.materiais m on m.id = it.material_id and m.empresa_id = it.empresa_id
      left join ilab.pessoas_juridicas fb on fb.id = it.fabricante_id and fb.empresa_id = it.empresa_id
      left join ilab.lotes lo on lo.id = it.lote_origem_id and lo.empresa_id = it.empresa_id
      left join ilab.lotes l on l.id = it.lote_id and l.empresa_id = it.empresa_id
      left join ilab.entrada_enderecamentos en on en.item_id = it.id
      left join ilab.enderecos_almoxarifado d on d.id = en.endereco_id and d.empresa_id = it.empresa_id
      left join ilab.almoxarifados a on a.id = d.almoxarifado_id and a.empresa_id = d.empresa_id
      left join ilab.solicitacoes_analise sa on sa.entrada_item_id = it.id
     where it.empresa_id = v_emp and it.entrada_id = p_entrada
     order by it.ordem;
end $$;
revoke execute on function ilab.itens_da_entrada(uuid) from public, anon;
grant execute on function ilab.itens_da_entrada(uuid) to authenticated;

create function ilab.historico_da_entrada(p_entrada uuid)
returns table (em timestamptz, de text, para text, motivo text, assinada boolean, quem text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.entrada', 'historico') then
    raise exception 'Você não tem permissão para ver o histórico de entradas.';
  end if;
  return query
    select h.em, h.de, h.para, h.motivo, h.assinatura_id is not null, coalesce(u.nome, 'Sistema')
      from ilab.entrada_historico h left join ilab.usuarios u on u.id = h.usuario_id
     where h.empresa_id = v_emp and h.entrada_id = p_entrada order by h.id;
end $$;
revoke execute on function ilab.historico_da_entrada(uuid) from public, anon;
grant execute on function ilab.historico_da_entrada(uuid) to authenticated;

create function ilab.exportar_entradas(p_situacao text default null)
returns table (numero text, tipo text, motivo text, ordem_producao text, situacao text, itens text, registrado_em text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.entrada', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir ou exportar entradas.';
  end if;
  if p_situacao is not null and p_situacao not in ('registrada', 'autorizada', 'enderecada', 'recusada') then
    raise exception 'Situação inválida.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.ordem_em desc), '[]'::jsonb) into v_n, v_dados
    from (select e.registrado_em as ordem_em, e.numero,
                 case e.tipo when 'produto_acabado' then 'Produto acabado' when 'devolucao' then 'Devolução' else 'Outras' end as tipo,
                 mo.nome as motivo, e.ordem_producao,
                 case e.situacao when 'registrada' then 'Registrada' when 'autorizada' then 'Autorizada'
                   when 'enderecada' then 'Endereçada' else 'Recusada' end as situacao,
                 (select string_agg(m.codigo || ' ' || it.lote_fabricante || ' ' || it.quantidade::text, '; ' order by it.ordem)
                    from ilab.entrada_itens it join ilab.materiais m on m.id = it.material_id and m.empresa_id = it.empresa_id
                   where it.entrada_id = e.id and it.empresa_id = e.empresa_id) as itens,
                 to_char(e.registrado_em at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') as registrado_em
            from ilab.entradas e join ilab.motivos_entrada mo on mo.id = e.motivo_id and mo.empresa_id = e.empresa_id
           where e.empresa_id = v_emp and (p_situacao is null or e.situacao = p_situacao)) x;
  perform ilab_interno.registrar_emissao('entradas', 'exportacao', jsonb_build_object('situacao', p_situacao), v_n);
  return query select t.numero, t.tipo, t.motivo, t.ordem_producao, t.situacao, t.itens, t.registrado_em
    from jsonb_to_recordset(v_dados) as t(numero text, tipo text, motivo text, ordem_producao text, situacao text, itens text, registrado_em text);
end $$;
revoke execute on function ilab.exportar_entradas(text) from public, anon;
grant execute on function ilab.exportar_entradas(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 10. Etiquetas do lote
-- ---------------------------------------------------------------------------
-- A etiqueta traz a situação REAL do lote no momento da emissão. Quem pede "somente aprovado" só recebe se o lote
-- está aprovado e dentro da validade. Da segunda via em diante o motivo é obrigatório.
create function ilab.emitir_etiqueta_lote(p_lote uuid, p_motivo text default null, p_somente_aprovado boolean default false)
returns table (via integer, numero_interno text, lote_fabricante text, material text, validade date, quantidade numeric,
               unidade text, situacao text, destaque text, emitida_em timestamptz, emitida_por text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); l ilab.lotes; m ilab.materiais; v_un text; v_via integer; v_dest text; v_imp text;
  v_mot text; v_quem text; v_em timestamptz;
begin
  if v_emp is null or not ilab_interno.pode('estoque.etiquetas', 'incluir') then
    raise exception 'Você não tem permissão para emitir etiquetas.';
  end if;
  select * into l from ilab.lotes where id = p_lote and empresa_id = v_emp for update;
  if not found then raise exception 'Lote não encontrado.'; end if;
  v_imp := ilab_interno.lote_impedimento(p_lote);
  if p_somente_aprovado and v_imp is not null then
    raise exception 'Só lote aprovado e dentro da validade pode receber etiqueta de aprovado.';
  end if;
  select coalesce(max(e.via), 0) + 1 into v_via from ilab.etiqueta_emissoes e where e.lote_id = p_lote and e.empresa_id = v_emp;
  if v_via > 1 then
    if p_motivo is null or length(btrim(p_motivo)) < 5 then raise exception 'Informe o motivo da segunda via da etiqueta.'; end if;
    v_mot := btrim(p_motivo);
  end if;
  v_dest := case
    when l.validade is not null and l.validade < current_date then 'VENCIDO: NÃO USAR'
    else case l.situacao when 'quarentena' then 'QUARENTENA: NÃO USAR' when 'em_analise' then 'EM ANÁLISE: NÃO USAR'
           when 'aprovado' then 'APROVADO' when 'reprovado' then 'REPROVADO: NÃO USAR' else 'RETIDO: NÃO USAR' end end;
  insert into ilab.etiqueta_emissoes (empresa_id, lote_id, via, situacao, motivo) values (v_emp, p_lote, v_via, l.situacao, v_mot)
    returning em into v_em;
  select * into m from ilab.materiais where id = l.material_id and empresa_id = v_emp;
  select u.sigla into v_un from ilab.unidades_medida u where u.id = l.unidade_id and u.empresa_id = v_emp;
  select u.nome into v_quem from ilab.usuarios u where u.id = auth.uid();
  return query select v_via, l.numero_interno, l.lote_fabricante, m.codigo || ' · ' || m.descricao, l.validade, l.quantidade_inicial,
                      v_un, l.situacao, v_dest, v_em, v_quem;
end $$;
revoke execute on function ilab.emitir_etiqueta_lote(uuid, text, boolean) from public, anon;
grant execute on function ilab.emitir_etiqueta_lote(uuid, text, boolean) to authenticated;

create function ilab.listar_etiquetas_do_lote(p_lote uuid)
returns table (via integer, situacao text, motivo text, emitida_em timestamptz, emitida_por text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.etiquetas', 'consultar') then
    raise exception 'Você não tem permissão para consultar etiquetas.';
  end if;
  return query select e.via, e.situacao, e.motivo, e.em, coalesce(u.nome, 'Sistema')
    from ilab.etiqueta_emissoes e left join ilab.usuarios u on u.id = e.usuario_id
   where e.empresa_id = v_emp and e.lote_id = p_lote order by e.via;
end $$;
revoke execute on function ilab.listar_etiquetas_do_lote(uuid) from public, anon;
grant execute on function ilab.listar_etiquetas_do_lote(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 11. Aviso de entrada parada
-- ---------------------------------------------------------------------------
create function ilab_interno.avisos_entrada_parada(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language plpgsql stable security definer set search_path = '' as $$
declare v_horas integer := greatest(ilab_interno.valor_do_parametro(p_empresa, 'horas_aviso_recebimento_parado')::integer, 1);
begin
  return query
    select e.id::text, e.versao::text,
           'A entrada ' || e.numero || ' está ' || case e.situacao when 'registrada' then 'aguardando autorização'
             else 'aguardando endereçamento' end || ' há ' || (extract(epoch from now() - u.ultimo) / 3600)::integer || ' hora(s).',
           'estoque/entrada-de-material',
           case when now() - u.ultimo > make_interval(hours => v_horas * 2) then 'critico' else 'atencao' end,
           (u.ultimo at time zone 'America/Sao_Paulo')::date
      from ilab.entradas e
      join lateral (select max(h.em) as ultimo from ilab.entrada_historico h where h.entrada_id = e.id and h.empresa_id = e.empresa_id) u on true
     where e.empresa_id = p_empresa and e.situacao in ('registrada', 'autorizada') and u.ultimo < now() - make_interval(hours => v_horas);
end $$;
revoke execute on function ilab_interno.avisos_entrada_parada(uuid) from public, anon, authenticated;

insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('entrada_parada', 'Estoque', 'Entrada de material parada',
   'Entrada avulsa que não anda (autorização ou endereçamento) além do prazo definido em Configuração.',
   'estoque.entrada', 'consultar', 'avisos_entrada_parada', 70);

notify pgrst, 'reload schema';
