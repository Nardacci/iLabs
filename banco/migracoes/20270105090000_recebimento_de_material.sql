-- Migração 36: Recebimento de material (fatia 3b da Onda 2a). Análise AR-REC-01, decisões D-REC-01 a 07 aprovadas em 30/12/2026.
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
--
--  1. ilab.recebimentos, recebimento_itens, recebimento_historico (imutável), recebimento_enderecamentos (imutável),
--     recebimento_sequencias, solicitacoes_analise (aberta sozinha ao endereçar material que exige análise).
--  2. ilab.registrar_recebimento, conferir_recebimento, autorizar_recebimento, enderecar_item_recebimento, recusar_recebimento.
--  3. ilab.listar_recebimentos, itens_do_recebimento, historico_do_recebimento, exportar_recebimentos.
--  4. Funções de acesso estoque.recebimento, estoque.recebimento_conferir, estoque.recebimento_autorizar,
--     estoque.recebimento_enderecar; parâmetro horas_aviso_recebimento_parado; aviso na Central de Notificações.
--
-- O lote só é criado na autorização (antes disso o material não existe para o estoque).

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.recebimento_sequencias (
  empresa_id uuid not null references ilab.empresas (id),
  ano        integer not null,
  ultimo     integer not null default 0,
  primary key (empresa_id, ano)
);

create table ilab.recebimentos (
  id                   uuid primary key default gen_random_uuid(),
  empresa_id           uuid not null references ilab.empresas (id),
  numero               text not null,
  fornecedor_id        uuid not null,
  transportadora_id    uuid,
  inspecao_id          uuid not null unique,
  documento_numero     text not null check (btrim(documento_numero) <> ''),
  documento_data       date not null,
  observacao           text,
  situacao             text not null default 'registrado' check (situacao in ('registrado', 'conferido', 'autorizado', 'enderecado', 'recusado')),
  versao               integer not null default 1,
  registrado_por       uuid not null default auth.uid(),
  registrado_em        timestamptz not null default now(),
  conferido_por        uuid,
  conferido_em         timestamptz,
  autorizado_por       uuid,
  autorizado_em        timestamptz,
  enderecado_em        timestamptz,
  motivo_recusa        text,
  criado_em            timestamptz not null default now(),
  criado_por           uuid default auth.uid(),
  atualizado_em        timestamptz,
  atualizado_por       uuid,
  unique (id, empresa_id),
  unique (empresa_id, numero),
  foreign key (fornecedor_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id),
  foreign key (transportadora_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id),
  foreign key (inspecao_id, empresa_id) references ilab.inspecoes_veiculo (id, empresa_id)
);
create index recebimentos_situacao on ilab.recebimentos (empresa_id, situacao, registrado_em desc);
create trigger recebimentos_carimbo before update on ilab.recebimentos
  for each row execute function ilab_interno.carimbar();
create trigger recebimentos_auditoria after insert or update on ilab.recebimentos
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.recebimento_itens (
  id                      uuid primary key default gen_random_uuid(),
  empresa_id              uuid not null references ilab.empresas (id),
  recebimento_id          uuid not null,
  ordem                   integer not null check (ordem > 0),
  material_id             uuid not null,
  fabricante_id           uuid,
  lote_fabricante         text not null check (btrim(lote_fabricante) <> ''),
  validade                date,
  quantidade              numeric(18, 4) not null check (quantidade > 0),
  quantidade_conferida    numeric(18, 4) check (quantidade_conferida > 0),
  justificativa_divergencia text,
  lote_id                 uuid,
  criado_em               timestamptz not null default now(),
  criado_por              uuid default auth.uid(),
  atualizado_em           timestamptz,
  atualizado_por          uuid,
  unique (id, empresa_id),
  unique (recebimento_id, ordem),
  foreign key (recebimento_id, empresa_id) references ilab.recebimentos (id, empresa_id),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id),
  foreign key (fabricante_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id)
);
create trigger recebimento_itens_carimbo before update on ilab.recebimento_itens
  for each row execute function ilab_interno.carimbar();
create trigger recebimento_itens_auditoria after insert or update on ilab.recebimento_itens
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.recebimento_historico (
  id              bigint generated always as identity primary key,
  empresa_id      uuid not null references ilab.empresas (id),
  recebimento_id  uuid not null,
  de              text,
  para            text not null,
  motivo          text,
  assinatura_id   bigint unique,
  usuario_id      uuid default auth.uid(),
  em              timestamptz not null default now(),
  foreign key (recebimento_id, empresa_id) references ilab.recebimentos (id, empresa_id)
);
create index recebimento_historico_r on ilab.recebimento_historico (empresa_id, recebimento_id, em);

create table ilab.recebimento_enderecamentos (
  id           bigint generated always as identity primary key,
  empresa_id   uuid not null references ilab.empresas (id),
  item_id      uuid not null unique,
  lote_id      uuid not null,
  endereco_id  uuid not null,
  quantidade   numeric(18, 4) not null check (quantidade > 0),
  usuario_id   uuid default auth.uid(),
  em           timestamptz not null default now(),
  foreign key (item_id, empresa_id) references ilab.recebimento_itens (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id)
);
alter table ilab.enderecos_almoxarifado add constraint enderecos_almoxarifado_id_empresa_unico unique (id, empresa_id);
alter table ilab.recebimento_enderecamentos
  add constraint recebimento_enderecamentos_endereco_fk foreign key (endereco_id, empresa_id) references ilab.enderecos_almoxarifado (id, empresa_id);

-- Aberta sozinha ao endereçar material que exige análise; o Controle da Qualidade (Onda 3) a assume.
create table ilab.solicitacoes_analise (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references ilab.empresas (id),
  lote_id             uuid not null unique,
  recebimento_item_id uuid not null unique,
  origem              text not null default 'recebimento' check (origem in ('recebimento')),
  situacao            text not null default 'aberta' check (situacao in ('aberta', 'em_andamento', 'concluida', 'cancelada')),
  aberta_em           timestamptz not null default now(),
  aberta_por          uuid default auth.uid(),
  unique (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (recebimento_item_id, empresa_id) references ilab.recebimento_itens (id, empresa_id)
);
create trigger solicitacoes_analise_auditoria after insert or update on ilab.solicitacoes_analise
  for each row execute function ilab_interno.registrar_auditoria();

create function ilab_interno.bloquear_registro_do_recebimento() returns trigger
language plpgsql as $$
begin
  raise exception 'Este registro do recebimento não pode ser alterado nem apagado.';
end $$;
revoke execute on function ilab_interno.bloquear_registro_do_recebimento() from public, anon, authenticated;
create trigger recebimento_historico_imutavel before update or delete on ilab.recebimento_historico
  for each row execute function ilab_interno.bloquear_registro_do_recebimento();
create trigger recebimento_historico_sem_truncate before truncate on ilab.recebimento_historico
  for each statement execute function ilab_interno.bloquear_registro_do_recebimento();
create trigger recebimento_enderecamentos_imutavel before update or delete on ilab.recebimento_enderecamentos
  for each row execute function ilab_interno.bloquear_registro_do_recebimento();
create trigger recebimento_enderecamentos_sem_truncate before truncate on ilab.recebimento_enderecamentos
  for each statement execute function ilab_interno.bloquear_registro_do_recebimento();

alter table ilab.recebimento_sequencias enable row level security;
alter table ilab.recebimentos enable row level security;
alter table ilab.recebimento_itens enable row level security;
alter table ilab.recebimento_historico enable row level security;
alter table ilab.recebimento_enderecamentos enable row level security;
alter table ilab.solicitacoes_analise enable row level security;
create policy recebimentos_sel on ilab.recebimentos for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.recebimento', 'consultar'));
create policy recebimento_itens_sel on ilab.recebimento_itens for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.recebimento', 'consultar'));
create policy recebimento_historico_sel on ilab.recebimento_historico for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.recebimento', 'historico'));
create policy recebimento_enderecamentos_sel on ilab.recebimento_enderecamentos for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.recebimento', 'consultar'));
create policy solicitacoes_analise_sel on ilab.solicitacoes_analise for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.recebimento', 'consultar'));

grant select on ilab.recebimentos, ilab.recebimento_itens, ilab.recebimento_historico, ilab.recebimento_enderecamentos, ilab.solicitacoes_analise to authenticated;
revoke all on ilab.recebimento_sequencias, ilab.recebimentos, ilab.recebimento_itens, ilab.recebimento_historico,
  ilab.recebimento_enderecamentos, ilab.solicitacoes_analise from anon;
revoke all on ilab.recebimento_sequencias from authenticated;
revoke insert, update, delete, truncate on ilab.recebimentos, ilab.recebimento_itens, ilab.recebimento_historico,
  ilab.recebimento_enderecamentos, ilab.solicitacoes_analise from authenticated;
grant all on ilab.recebimento_sequencias, ilab.recebimentos, ilab.recebimento_itens, ilab.recebimento_historico,
  ilab.recebimento_enderecamentos, ilab.solicitacoes_analise to service_role;

-- ---------------------------------------------------------------------------
-- 2. Funções de acesso, parâmetro e tipo de aviso
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('estoque.recebimento', 'Estoque', 'Recebimento de material'),
  ('estoque.recebimento_conferir', 'Estoque', 'Conferência do recebimento'),
  ('estoque.recebimento_autorizar', 'Estoque', 'Autorização do recebimento'),
  ('estoque.recebimento_enderecar', 'Estoque', 'Endereçamento do recebimento');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('estoque.recebimento'), ('estoque.recebimento_conferir'),
         ('estoque.recebimento_autorizar'), ('estoque.recebimento_enderecar')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('horas_aviso_recebimento_parado', 'estoque', 'Avisos', 'Avisar recebimento parado depois de (horas)',
   'Depois de quantas horas sem andar (conferir, autorizar ou endereçar) o recebimento aparece na Central de Notificações.',
   'inteiro', 1, 720, null, false, '24', null, false, 'Central de Notificações', 260);

-- ---------------------------------------------------------------------------
-- 3. Apoio interno
-- ---------------------------------------------------------------------------
create function ilab_interno.numero_do_recebimento(p_empresa uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_ano integer := extract(year from (now() at time zone 'America/Sao_Paulo'))::integer; v_n integer;
begin
  insert into ilab.recebimento_sequencias as s (empresa_id, ano, ultimo) values (p_empresa, v_ano, 1)
    on conflict (empresa_id, ano) do update set ultimo = s.ultimo + 1
    returning s.ultimo into v_n;
  return 'REC-' || v_ano || '-' || lpad(v_n::text, 6, '0');
end $$;
revoke execute on function ilab_interno.numero_do_recebimento(uuid) from public, anon, authenticated;

-- A única porta para mudar a situação do recebimento: grava a situação, soma a versão e escreve o histórico.
create function ilab_interno.mudar_situacao_recebimento(p_recebimento uuid, p_de text, p_para text, p_motivo text, p_assinatura bigint)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if not ((p_de = 'registrado' and p_para in ('conferido', 'recusado'))
       or (p_de = 'conferido' and p_para in ('autorizado', 'recusado'))
       or (p_de = 'autorizado' and p_para = 'enderecado')) then
    raise exception 'Mudança de situação do recebimento não permitida: % para %.', p_de, p_para;
  end if;
  update ilab.recebimentos set situacao = p_para, versao = versao + 1,
         conferido_por = case when p_para = 'conferido' then auth.uid() else conferido_por end,
         conferido_em = case when p_para = 'conferido' then now() else conferido_em end,
         autorizado_por = case when p_para = 'autorizado' then auth.uid() else autorizado_por end,
         autorizado_em = case when p_para = 'autorizado' then now() else autorizado_em end,
         enderecado_em = case when p_para = 'enderecado' then now() else enderecado_em end,
         motivo_recusa = case when p_para = 'recusado' then p_motivo else motivo_recusa end
   where id = p_recebimento and empresa_id = v_emp and situacao = p_de;
  if not found then raise exception 'O recebimento mudou desde que você abriu a tela. Atualize e confira.'; end if;
  insert into ilab.recebimento_historico (empresa_id, recebimento_id, de, para, motivo, assinatura_id)
    values (v_emp, p_recebimento, p_de, p_para, p_motivo, p_assinatura);
end $$;
revoke execute on function ilab_interno.mudar_situacao_recebimento(uuid, text, text, text, bigint) from public, anon, authenticated;

-- Assinatura do próprio usuário, no significado pedido, feita há no máximo 10 minutos, depois do passo anterior e ainda não usada.
create function ilab_interno.assinatura_do_passo(p_recebimento uuid, p_significado text, p_depois_de timestamptz) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = 'recebimentos'
     and s.registro_id = p_recebimento::text and s.significado = p_significado
     and s.assinado_em >= now() - interval '10 minutes' and s.assinado_em >= p_depois_de
     and not exists (select 1 from ilab.recebimento_historico h where h.assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;
revoke execute on function ilab_interno.assinatura_do_passo(uuid, text, timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Registrar o recebimento (tudo ou nada)
-- ---------------------------------------------------------------------------
-- p_itens: lista de {material_id, fabricante_id (opcional), lote_fabricante, validade, quantidade}.
-- A quantidade é na unidade do material. O lote é gravado exatamente como digitado (só se tiram espaços das pontas).
create function ilab.registrar_recebimento(p_fornecedor uuid, p_transportadora uuid, p_inspecao uuid, p_documento_numero text,
                                           p_documento_data date, p_observacao text, p_itens jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_id uuid; v_imp text; v_it jsonb; v_ord integer := 0; m ilab.materiais;
  v_lote text; v_val date; v_qtd numeric; v_fab uuid; v_vistos text[] := '{}'; v_chave text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.recebimento', 'incluir') then
    raise exception 'Você não tem permissão para registrar recebimentos.';
  end if;
  if not exists (select 1 from ilab.pessoas_juridicas where id = p_fornecedor and empresa_id = v_emp and situacao = 'ativo' and 'fornecedor' = any (tipos)) then
    raise exception 'Fornecedor não encontrado, inativo ou sem o papel de fornecedor.';
  end if;
  if p_transportadora is not null and not exists (
       select 1 from ilab.pessoas_juridicas where id = p_transportadora and empresa_id = v_emp and situacao = 'ativo' and 'transportadora' = any (tipos)) then
    raise exception 'A transportadora informada não está cadastrada ou não está ativa.';
  end if;
  if nullif(btrim(coalesce(p_documento_numero, '')), '') is null then raise exception 'Informe o número do documento do fornecedor.'; end if;
  if p_documento_data is null or p_documento_data > current_date then raise exception 'Informe a data do documento (não pode ser futura).'; end if;
  v_imp := ilab_interno.inspecao_impedimento(p_inspecao);
  if v_imp is not null then raise exception '%', v_imp; end if;
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Informe pelo menos um item no recebimento.';
  end if;

  insert into ilab.recebimentos (empresa_id, numero, fornecedor_id, transportadora_id, inspecao_id, documento_numero, documento_data, observacao)
    values (v_emp, ilab_interno.numero_do_recebimento(v_emp), p_fornecedor, p_transportadora, p_inspecao, btrim(p_documento_numero),
            p_documento_data, nullif(btrim(coalesce(p_observacao, '')), ''))
    returning id into v_id;

  for v_it in select * from jsonb_array_elements(p_itens) loop
    v_ord := v_ord + 1;
    select * into m from ilab.materiais where id = nullif(v_it ->> 'material_id', '')::uuid and empresa_id = v_emp;
    if not found or m.situacao <> 'ativo' then raise exception 'Item %: material não encontrado ou inativo.', v_ord; end if;
    v_imp := ilab_interno.fornecedor_impedimento(m.id, p_fornecedor, 'fornecedor');
    if v_imp is not null then raise exception '%', v_imp; end if;
    v_fab := nullif(v_it ->> 'fabricante_id', '')::uuid;
    if v_fab is not null then
      if not exists (select 1 from ilab.pessoas_juridicas where id = v_fab and empresa_id = v_emp and situacao = 'ativo' and 'fabricante' = any (tipos)) then
        raise exception 'Item %: fabricante não encontrado, inativo ou sem o papel de fabricante.', v_ord;
      end if;
      v_imp := ilab_interno.fornecedor_impedimento(m.id, v_fab, 'fabricante');
      if v_imp is not null then raise exception '%', v_imp; end if;
    end if;
    v_lote := btrim(coalesce(v_it ->> 'lote_fabricante', ''));
    if v_lote = '' then raise exception 'Item %: informe o lote do fabricante.', v_ord; end if;
    begin
      v_qtd := (v_it ->> 'quantidade')::numeric;
    exception when others then
      raise exception 'Item %: quantidade inválida.', v_ord;
    end;
    if v_qtd is null or v_qtd <= 0 then raise exception 'Item %: a quantidade deve ser maior que zero.', v_ord; end if;
    v_val := nullif(v_it ->> 'validade', '')::date;
    if m.controla_validade and v_val is null then
      raise exception 'Item %: este material controla validade: informe a validade do lote.', v_ord;
    end if;
    if not m.controla_validade then v_val := null; end if;
    if v_val is not null and v_val < current_date then
      raise exception 'Lote «%» vencido em %: não pode ser recebido.', v_lote, to_char(v_val, 'DD/MM/YYYY');
    end if;
    v_chave := m.id::text || '|' || v_lote;
    if v_chave = any (v_vistos) then raise exception 'Item %: o lote «%» está repetido para este material.', v_ord, v_lote; end if;
    v_vistos := v_vistos || v_chave;
    if exists (select 1 from ilab.lotes where empresa_id = v_emp and material_id = m.id and lote_fabricante = v_lote) then
      raise exception 'Item %: o lote «%» já existe para este material.', v_ord, v_lote;
    end if;
    insert into ilab.recebimento_itens (empresa_id, recebimento_id, ordem, material_id, fabricante_id, lote_fabricante, validade, quantidade)
      values (v_emp, v_id, v_ord, m.id, v_fab, v_lote, v_val, v_qtd);
  end loop;

  update ilab.inspecoes_veiculo set recebimento_id = v_id where id = p_inspecao and empresa_id = v_emp;
  insert into ilab.recebimento_historico (empresa_id, recebimento_id, de, para, motivo)
    values (v_emp, v_id, null, 'registrado', 'Recebimento registrado');
  return v_id;
end $$;
revoke execute on function ilab.registrar_recebimento(uuid, uuid, uuid, text, date, text, jsonb) from public, anon;
grant execute on function ilab.registrar_recebimento(uuid, uuid, uuid, text, date, text, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Conferir (assina como revisor)
-- ---------------------------------------------------------------------------
-- p_conferencias: lista de {item_id, quantidade_conferida, justificativa}; todos os itens, uma vez cada.
create function ilab.conferir_recebimento(p_recebimento uuid, p_versao integer, p_conferencias jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_uid uuid := auth.uid(); r ilab.recebimentos; i record; v_c jsonb; v_q numeric;
  v_just text; v_ass bigint; v_n integer := 0;
begin
  if v_emp is null or not ilab_interno.pode('estoque.recebimento_conferir', 'alterar') then
    raise exception 'Você não tem permissão para conferir recebimentos.';
  end if;
  select * into r from ilab.recebimentos where id = p_recebimento and empresa_id = v_emp for update;
  if not found then raise exception 'Recebimento não encontrado.'; end if;
  if r.versao is distinct from p_versao then raise exception 'O recebimento mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if r.situacao <> 'registrado' then raise exception 'Só se confere um recebimento recém-registrado (situação atual: %).', r.situacao; end if;
  if r.registrado_por = v_uid then raise exception 'Quem registrou o recebimento não pode conferi-lo.'; end if;
  if p_conferencias is null or jsonb_typeof(p_conferencias) <> 'array' then raise exception 'Informe a conferência de todos os itens.'; end if;
  for i in select * from ilab.recebimento_itens where recebimento_id = p_recebimento and empresa_id = v_emp order by ordem loop
    select e.value into v_c from jsonb_array_elements(p_conferencias) e where e.value ->> 'item_id' = i.id::text limit 1;
    if v_c is null then raise exception 'Informe a conferência do item %.', i.ordem; end if;
    begin
      v_q := (v_c ->> 'quantidade_conferida')::numeric;
    exception when others then
      raise exception 'Item %: quantidade conferida inválida.', i.ordem;
    end;
    if v_q is null or v_q <= 0 then raise exception 'Item %: a quantidade conferida deve ser maior que zero (se nada chegou, recuse o recebimento).', i.ordem; end if;
    v_just := nullif(btrim(coalesce(v_c ->> 'justificativa', '')), '');
    if v_q <> i.quantidade and v_just is null then
      raise exception 'Item %: a quantidade conferida (%) é diferente da registrada (%): informe a justificativa da divergência.', i.ordem, v_q, i.quantidade;
    end if;
    v_n := v_n + 1;
  end loop;
  if jsonb_array_length(p_conferencias) <> v_n then raise exception 'A conferência não corresponde aos itens do recebimento.'; end if;
  v_ass := ilab_interno.assinatura_do_passo(p_recebimento, 'revisor', r.registrado_em);
  if v_ass is null then raise exception 'Assine a conferência com a sua senha antes de confirmar.'; end if;
  for i in select * from ilab.recebimento_itens where recebimento_id = p_recebimento and empresa_id = v_emp loop
    select e.value into v_c from jsonb_array_elements(p_conferencias) e where e.value ->> 'item_id' = i.id::text limit 1;
    update ilab.recebimento_itens set quantidade_conferida = (v_c ->> 'quantidade_conferida')::numeric,
           justificativa_divergencia = case when (v_c ->> 'quantidade_conferida')::numeric <> i.quantidade
                                            then nullif(btrim(coalesce(v_c ->> 'justificativa', '')), '') end
     where id = i.id;
  end loop;
  perform ilab_interno.mudar_situacao_recebimento(p_recebimento, 'registrado', 'conferido', 'Conferência assinada', v_ass);
end $$;
revoke execute on function ilab.conferir_recebimento(uuid, integer, jsonb) from public, anon;
grant execute on function ilab.conferir_recebimento(uuid, integer, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Autorizar (assina como aprovador; cria os lotes)
-- ---------------------------------------------------------------------------
create function ilab.autorizar_recebimento(p_recebimento uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_uid uuid := auth.uid(); r ilab.recebimentos; i record; v_ass bigint;
  v_imp text; v_lote uuid; v_un uuid;
begin
  if v_emp is null or not ilab_interno.pode('estoque.recebimento_autorizar', 'alterar') then
    raise exception 'Você não tem permissão para autorizar recebimentos.';
  end if;
  select * into r from ilab.recebimentos where id = p_recebimento and empresa_id = v_emp for update;
  if not found then raise exception 'Recebimento não encontrado.'; end if;
  if r.versao is distinct from p_versao then raise exception 'O recebimento mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if r.situacao <> 'conferido' then raise exception 'Só se autoriza um recebimento conferido (situação atual: %).', r.situacao; end if;
  if r.registrado_por = v_uid then raise exception 'Quem registrou o recebimento não pode autorizá-lo.'; end if;
  if r.conferido_por = v_uid then raise exception 'Quem conferiu o recebimento não pode autorizá-lo.'; end if;
  v_ass := ilab_interno.assinatura_do_passo(p_recebimento, 'aprovador', r.conferido_em);
  if v_ass is null then raise exception 'Assine a autorização com a sua senha antes de confirmar.'; end if;
  for i in select it.*, m.unidade_id as unidade from ilab.recebimento_itens it
             join ilab.materiais m on m.id = it.material_id and m.empresa_id = it.empresa_id
            where it.recebimento_id = p_recebimento and it.empresa_id = v_emp order by it.ordem loop
    -- a qualificação do fornecedor é conferida de novo: ela pode ter mudado entre o registro e a autorização
    v_imp := ilab_interno.fornecedor_impedimento(i.material_id, r.fornecedor_id, 'fornecedor');
    if v_imp is not null then raise exception '%', v_imp; end if;
    if i.fabricante_id is not null then
      v_imp := ilab_interno.fornecedor_impedimento(i.material_id, i.fabricante_id, 'fabricante');
      if v_imp is not null then raise exception '%', v_imp; end if;
    end if;
    v_lote := ilab_interno.criar_lote(i.material_id, i.lote_fabricante, i.validade, i.quantidade_conferida, i.unidade);
    update ilab.recebimento_itens set lote_id = v_lote where id = i.id;
  end loop;
  perform ilab_interno.mudar_situacao_recebimento(p_recebimento, 'conferido', 'autorizado', 'Autorização assinada; lotes criados', v_ass);
end $$;
revoke execute on function ilab.autorizar_recebimento(uuid, integer) from public, anon;
grant execute on function ilab.autorizar_recebimento(uuid, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Endereçar cada item
-- ---------------------------------------------------------------------------
-- Material que exige análise só vai para almoxarifado de quarentena e abre a solicitação de análise sozinho.
create function ilab.enderecar_item_recebimento(p_item uuid, p_endereco uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); i ilab.recebimento_itens; r ilab.recebimentos; m ilab.materiais;
  e record; v_pendentes integer; v_sit text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.recebimento_enderecar', 'alterar') then
    raise exception 'Você não tem permissão para endereçar recebimentos.';
  end if;
  select * into i from ilab.recebimento_itens where id = p_item and empresa_id = v_emp;
  if not found then raise exception 'Item do recebimento não encontrado.'; end if;
  select * into r from ilab.recebimentos where id = i.recebimento_id and empresa_id = v_emp for update;
  if r.situacao <> 'autorizado' then raise exception 'Só se endereça um recebimento autorizado (situação atual: %).', r.situacao; end if;
  if exists (select 1 from ilab.recebimento_enderecamentos where item_id = p_item) then
    raise exception 'Este item já foi endereçado.';
  end if;
  select a.id as almox_id, a.tipo, a.ativo as almox_ativo, d.ativo as end_ativo into e
    from ilab.enderecos_almoxarifado d join ilab.almoxarifados a on a.id = d.almoxarifado_id and a.empresa_id = d.empresa_id
   where d.id = p_endereco and d.empresa_id = v_emp;
  if not found or not e.end_ativo or not e.almox_ativo then raise exception 'Endereço não encontrado ou inativo.'; end if;
  select * into m from ilab.materiais where id = i.material_id and empresa_id = v_emp;
  if m.exige_analise and e.tipo <> 'quarentena' then
    raise exception 'Este material exige análise: só pode ser endereçado em almoxarifado de quarentena.';
  end if;
  if not m.exige_analise and e.tipo in ('quarentena', 'reprovado') then
    raise exception 'Este material não exige análise: não pode ser endereçado em almoxarifado de quarentena ou de reprovados.';
  end if;
  insert into ilab.recebimento_enderecamentos (empresa_id, item_id, lote_id, endereco_id, quantidade)
    values (v_emp, p_item, i.lote_id, p_endereco, i.quantidade_conferida);
  if m.exige_analise then
    insert into ilab.solicitacoes_analise (empresa_id, lote_id, recebimento_item_id) values (v_emp, i.lote_id, p_item);
  end if;
  select count(*) into v_pendentes from ilab.recebimento_itens it
   where it.recebimento_id = r.id and it.empresa_id = v_emp and not exists (select 1 from ilab.recebimento_enderecamentos x where x.item_id = it.id);
  v_sit := r.situacao;
  if v_pendentes = 0 then
    perform ilab_interno.mudar_situacao_recebimento(r.id, 'autorizado', 'enderecado', 'Todos os itens endereçados', null);
    v_sit := 'enderecado';
  end if;
  return v_sit;
end $$;
revoke execute on function ilab.enderecar_item_recebimento(uuid, uuid) from public, anon;
grant execute on function ilab.enderecar_item_recebimento(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Recusar
-- ---------------------------------------------------------------------------
-- Só antes da autorização (depois dela o lote já existe: a saída é a retenção do lote). A inspeção do veículo fica consumida.
create function ilab.recusar_recebimento(p_recebimento uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); r ilab.recebimentos; v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.recebimento', 'alterar') then
    raise exception 'Você não tem permissão para recusar recebimentos.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  select * into r from ilab.recebimentos where id = p_recebimento and empresa_id = v_emp for update;
  if not found then raise exception 'Recebimento não encontrado.'; end if;
  if r.versao is distinct from p_versao then raise exception 'O recebimento mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if r.situacao not in ('registrado', 'conferido') then
    raise exception 'Só se recusa um recebimento antes da autorização (situação atual: %). Depois dela, retenha o lote.', r.situacao;
  end if;
  perform ilab_interno.mudar_situacao_recebimento(p_recebimento, r.situacao, 'recusado', v_mot, null);
end $$;
revoke execute on function ilab.recusar_recebimento(uuid, integer, text) from public, anon;
grant execute on function ilab.recusar_recebimento(uuid, integer, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 9. Consulta, histórico e exportação
-- ---------------------------------------------------------------------------
create function ilab.listar_recebimentos(p_situacao text default null, p_busca text default null,
                                         p_limite integer default 50, p_deslocamento integer default 0)
returns table (id uuid, numero text, situacao text, versao integer, documento_numero text, documento_data date,
               fornecedor text, transportadora text, placa text, itens integer, registrado_por text, registrado_em timestamptz,
               parado_horas integer, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.recebimento', 'consultar') then
    raise exception 'Você não tem permissão para consultar recebimentos.';
  end if;
  if p_situacao is not null and p_situacao not in ('registrado', 'conferido', 'autorizado', 'enderecado', 'recusado') then
    raise exception 'Situação inválida.';
  end if;
  return query
    with b as (
      select r.id, r.numero, r.situacao, r.versao, r.documento_numero, r.documento_data,
             coalesce(nullif(f.nome_fantasia, ''), f.razao_social) as fornecedor,
             coalesce(nullif(t.nome_fantasia, ''), t.razao_social) as transportadora, i.placa,
             (select count(*)::integer from ilab.recebimento_itens it where it.recebimento_id = r.id and it.empresa_id = r.empresa_id) as itens,
             u.nome as registrado_por, r.registrado_em,
             case when r.situacao in ('enderecado', 'recusado') then 0
                  else (extract(epoch from now() - (select max(h.em) from ilab.recebimento_historico h where h.recebimento_id = r.id and h.empresa_id = r.empresa_id)) / 3600)::integer end as parado_horas
        from ilab.recebimentos r
        join ilab.pessoas_juridicas f on f.id = r.fornecedor_id and f.empresa_id = r.empresa_id
        join ilab.inspecoes_veiculo i on i.id = r.inspecao_id and i.empresa_id = r.empresa_id
        left join ilab.pessoas_juridicas t on t.id = r.transportadora_id and t.empresa_id = r.empresa_id
        left join ilab.usuarios u on u.id = r.registrado_por
       where r.empresa_id = v_emp)
    select b.id, b.numero, b.situacao, b.versao, b.documento_numero, b.documento_data, b.fornecedor, b.transportadora, b.placa,
           b.itens, b.registrado_por, b.registrado_em, b.parado_horas, count(*) over ()
      from b
     where (p_situacao is null or b.situacao = p_situacao)
       and (p_busca is null or btrim(p_busca) = '' or b.numero ilike '%' || btrim(p_busca) || '%'
            or b.documento_numero ilike '%' || btrim(p_busca) || '%' or b.fornecedor ilike '%' || btrim(p_busca) || '%'
            or exists (select 1 from ilab.recebimento_itens it where it.recebimento_id = b.id and it.empresa_id = v_emp
                          and it.lote_fabricante ilike '%' || btrim(p_busca) || '%'))
     order by b.registrado_em desc
     limit greatest(least(coalesce(p_limite, 50), 200), 1) offset greatest(coalesce(p_deslocamento, 0), 0);
end $$;
revoke execute on function ilab.listar_recebimentos(text, text, integer, integer) from public, anon;
grant execute on function ilab.listar_recebimentos(text, text, integer, integer) to authenticated;

create function ilab.itens_do_recebimento(p_recebimento uuid)
returns table (item_id uuid, ordem integer, material_codigo text, material_descricao text, exige_analise boolean, fabricante text,
               lote_fabricante text, validade date, quantidade numeric, quantidade_conferida numeric, justificativa_divergencia text,
               lote_numero text, lote_situacao text, endereco text, solicitacao_analise text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.recebimento', 'consultar') then
    raise exception 'Você não tem permissão para consultar recebimentos.';
  end if;
  return query
    select it.id, it.ordem, m.codigo, m.descricao, m.exige_analise, coalesce(nullif(fb.nome_fantasia, ''), fb.razao_social),
           it.lote_fabricante, it.validade, it.quantidade, it.quantidade_conferida, it.justificativa_divergencia,
           l.numero_interno, l.situacao, a.codigo || ' / ' || d.codigo, sa.situacao
      from ilab.recebimento_itens it
      join ilab.materiais m on m.id = it.material_id and m.empresa_id = it.empresa_id
      left join ilab.pessoas_juridicas fb on fb.id = it.fabricante_id and fb.empresa_id = it.empresa_id
      left join ilab.lotes l on l.id = it.lote_id and l.empresa_id = it.empresa_id
      left join ilab.recebimento_enderecamentos en on en.item_id = it.id
      left join ilab.enderecos_almoxarifado d on d.id = en.endereco_id and d.empresa_id = it.empresa_id
      left join ilab.almoxarifados a on a.id = d.almoxarifado_id and a.empresa_id = d.empresa_id
      left join ilab.solicitacoes_analise sa on sa.recebimento_item_id = it.id
     where it.empresa_id = v_emp and it.recebimento_id = p_recebimento
     order by it.ordem;
end $$;
revoke execute on function ilab.itens_do_recebimento(uuid) from public, anon;
grant execute on function ilab.itens_do_recebimento(uuid) to authenticated;

create function ilab.historico_do_recebimento(p_recebimento uuid)
returns table (em timestamptz, de text, para text, motivo text, assinada boolean, quem text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.recebimento', 'historico') then
    raise exception 'Você não tem permissão para ver o histórico de recebimentos.';
  end if;
  return query
    select h.em, h.de, h.para, h.motivo, h.assinatura_id is not null, coalesce(u.nome, 'Sistema')
      from ilab.recebimento_historico h left join ilab.usuarios u on u.id = h.usuario_id
     where h.empresa_id = v_emp and h.recebimento_id = p_recebimento order by h.id;
end $$;
revoke execute on function ilab.historico_do_recebimento(uuid) from public, anon;
grant execute on function ilab.historico_do_recebimento(uuid) to authenticated;

create function ilab.exportar_recebimentos(p_situacao text default null)
returns table (numero text, documento text, data_documento text, fornecedor text, placa text, situacao text, itens text, registrado_em text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.recebimento', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir ou exportar recebimentos.';
  end if;
  if p_situacao is not null and p_situacao not in ('registrado', 'conferido', 'autorizado', 'enderecado', 'recusado') then
    raise exception 'Situação inválida.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.ordem_em desc), '[]'::jsonb) into v_n, v_dados
    from (select r.registrado_em as ordem_em, r.numero, r.documento_numero as documento, to_char(r.documento_data, 'DD/MM/YYYY') as data_documento,
                 coalesce(nullif(f.nome_fantasia, ''), f.razao_social) as fornecedor, i.placa,
                 case r.situacao when 'registrado' then 'Registrado' when 'conferido' then 'Conferido' when 'autorizado' then 'Autorizado'
                   when 'enderecado' then 'Endereçado' else 'Recusado' end as situacao,
                 (select string_agg(m.codigo || ' ' || it.lote_fabricante || ' ' || it.quantidade::text, '; ' order by it.ordem)
                    from ilab.recebimento_itens it join ilab.materiais m on m.id = it.material_id and m.empresa_id = it.empresa_id
                   where it.recebimento_id = r.id and it.empresa_id = r.empresa_id) as itens,
                 to_char(r.registrado_em at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') as registrado_em
            from ilab.recebimentos r
            join ilab.pessoas_juridicas f on f.id = r.fornecedor_id and f.empresa_id = r.empresa_id
            join ilab.inspecoes_veiculo i on i.id = r.inspecao_id and i.empresa_id = r.empresa_id
           where r.empresa_id = v_emp and (p_situacao is null or r.situacao = p_situacao)) x;
  perform ilab_interno.registrar_emissao('recebimentos', 'exportacao', jsonb_build_object('situacao', p_situacao), v_n);
  return query select t.numero, t.documento, t.data_documento, t.fornecedor, t.placa, t.situacao, t.itens, t.registrado_em
    from jsonb_to_recordset(v_dados) as t(numero text, documento text, data_documento text, fornecedor text, placa text,
      situacao text, itens text, registrado_em text);
end $$;
revoke execute on function ilab.exportar_recebimentos(text) from public, anon;
grant execute on function ilab.exportar_recebimentos(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 10. Aviso de recebimento parado na Central de Notificações
-- ---------------------------------------------------------------------------
create function ilab_interno.avisos_recebimento_parado(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language plpgsql stable security definer set search_path = '' as $$
declare v_horas integer := greatest(ilab_interno.valor_do_parametro(p_empresa, 'horas_aviso_recebimento_parado')::integer, 1);
begin
  return query
    select r.id::text, r.versao::text,
           'O recebimento ' || r.numero || ' (' || coalesce(nullif(f.nome_fantasia, ''), f.razao_social) || ') está '
             || case r.situacao when 'registrado' then 'aguardando conferência' when 'conferido' then 'aguardando autorização'
                  else 'aguardando endereçamento' end
             || ' há ' || (extract(epoch from now() - u.ultimo) / 3600)::integer || ' hora(s).',
           'estoque/recebimento',
           case when now() - u.ultimo > make_interval(hours => v_horas * 2) then 'critico' else 'atencao' end,
           (u.ultimo at time zone 'America/Sao_Paulo')::date
      from ilab.recebimentos r
      join ilab.pessoas_juridicas f on f.id = r.fornecedor_id and f.empresa_id = r.empresa_id
      join lateral (select max(h.em) as ultimo from ilab.recebimento_historico h where h.recebimento_id = r.id and h.empresa_id = r.empresa_id) u on true
     where r.empresa_id = p_empresa and r.situacao in ('registrado', 'conferido', 'autorizado')
       and u.ultimo < now() - make_interval(hours => v_horas);
end $$;
revoke execute on function ilab_interno.avisos_recebimento_parado(uuid) from public, anon, authenticated;

insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('recebimento_parado', 'Estoque', 'Recebimento parado',
   'Recebimento que não anda (conferência, autorização ou endereçamento) além do prazo definido em Configuração.',
   'estoque.recebimento', 'consultar', 'avisos_recebimento_parado', 60);

notify pgrst, 'reload schema';
