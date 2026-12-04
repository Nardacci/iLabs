-- iLabs, nova versão. Migração 24: Cadastro único de material (um só cadastro, com extensões).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md). Testes: banco/testes/testes_material_cadastro_unico.mjs.
--
-- Origem: docs/roadmap/cadastro-unico-de-material.md (04/12/2026). O legado guardava produto, item e material em 20
-- cadastros (Estoque, Produção, CQ e GQ): o Item no Estoque, o Produto e três Insumos na Produção, quatro classificações
-- do item, apresentações e embalagens duplicadas, o "item de análise" do CQ e o histórico do produto na ANVISA.
-- Decisões do responsável (04/12/2026): um só cadastro de material, no Principal, com tipo e extensões; os
-- padrões propostos (decisões 2 a 10 do documento) valem até o responsável corrigir.
--
-- O que muda:
--  1. ilab.materiais (que já existe, mínima) ganha o NÚCLEO COMPLETO: classificação, NCM, um só conjunto de controles de
--     qualidade e regulatórios, armazenagem e fornecedor. O tipo ganha "material_apoio" (limpeza e consumo, o antigo
--     "Insumos diversos").
--  2. ilab.classificacoes_material: UMA árvore no lugar de Grupo, Subgrupo, Classe, Classificação do item, Categoria de
--     produto e Classificação de insumos (no máximo 4 níveis).
--  3. Extensões, uma para um, só quando o tipo pede: materiais_insumo (insumo farmacêutico: DCB), materiais_medicamento
--     (registro na ANVISA, forma, via, GTIN...) e materiais_embalagem (acondicionamento e apresentação).
--  4. ilab.materiais_fornecedores: pessoa jurídica (fornecedor ou fabricante) por material. A qualificação do fornecedor
--     (Garantia da Qualidade) vai ligar a este vínculo, e não à nota fiscal.
--  5. Regras no banco (a tela só mostra): o tipo define a extensão; insumo ativo exige DCB; medicamento exige registro
--     (ou notificação simplificada) e não aceita registro vencido; GTIN com dígito verificador; estoque mínimo não passa do
--     máximo; o material usado por outro registro não muda de tipo nem dos controles de lote e validade; código e
--     descrição únicos entre os não excluídos; código sem perder letras, ponto ou hífen.
--  6. ilab.registros_a_vencer(dias): o alerta de vencimento do registro na ANVISA.
--
-- Hipóteses de trabalho (a validar com a Qualidade): lista de tipos; DCB, classe terapêutica, forma e via como texto até
-- existirem as listas de apoio no Principal; "exige_analise" já cobre a quarentena (não se cria outro campo para ela).

-- ---------------------------------------------------------------------------
-- 1. Chaves compostas que os vínculos precisam (id + empresa)
-- ---------------------------------------------------------------------------
alter table ilab.materiais add constraint materiais_id_empresa_unico unique (id, empresa_id);
alter table ilab.pessoas_juridicas add constraint pessoas_juridicas_id_empresa_unico unique (id, empresa_id);

-- ---------------------------------------------------------------------------
-- 2. Classificação do material (uma árvore)
-- ---------------------------------------------------------------------------
create table ilab.classificacoes_material (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  codigo         text not null check (codigo ~ '^[A-Za-z0-9._-]{1,20}$'),
  nome           text not null check (char_length(btrim(nome)) between 1 and 120),
  pai_id         uuid,
  situacao       text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo          boolean generated always as (situacao = 'ativo') stored,
  criado_em      timestamptz not null default now(),
  criado_por     uuid default auth.uid(),
  atualizado_em  timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id),
  foreign key (pai_id, empresa_id) references ilab.classificacoes_material (id, empresa_id),
  check (pai_id is null or pai_id <> id)
);
create unique index classificacoes_material_codigo_vivo on ilab.classificacoes_material (empresa_id, upper(codigo)) where situacao <> 'excluido';
create unique index classificacoes_material_nome_vivo on ilab.classificacoes_material
  (empresa_id, coalesce(pai_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(btrim(nome))) where situacao <> 'excluido';

-- ---------------------------------------------------------------------------
-- 3. Núcleo do material (colunas novas na tabela que já existe)
-- ---------------------------------------------------------------------------
do $$
declare v_nome text;
begin
  select c.conname into v_nome from pg_constraint c
   where c.conrelid = 'ilab.materiais'::regclass and c.contype = 'c' and pg_get_constraintdef(c.oid) like '%insumo_ativo%';
  if v_nome is null then raise exception 'Restrição do tipo do material não encontrada.'; end if;
  execute format('alter table ilab.materiais drop constraint %I', v_nome);
end $$;
alter table ilab.materiais add constraint materiais_tipo_valido check (tipo in (
  'insumo_ativo', 'excipiente', 'embalagem_primaria', 'embalagem_secundaria', 'material_apoio',
  'produto_intermediario', 'produto_acabado'));

alter table ilab.materiais
  add column classificacao_id            uuid,
  add column ncm                         text,
  add column controla_validade           boolean not null default true,
  add column controla_destruicao         boolean not null default false,
  add column exige_teor                  boolean not null default false,
  add column exige_umidade               boolean not null default false,
  add column exige_amostra_retencao      boolean not null default false,
  add column exige_amostra_referencia    boolean not null default false,
  add column exige_estudo_estabilidade   boolean not null default false,
  add column controle_anvisa             boolean not null default false,
  add column controle_policia_federal    boolean not null default false,
  add column controle_exercito           boolean not null default false,
  add column substancia_controlada       boolean not null default false,
  add column condicao_armazenagem        text,
  add column refrigerado                 boolean not null default false,
  add column estoque_minimo              numeric(18, 3),
  add column estoque_maximo              numeric(18, 3),
  add column almoxarifado_padrao_id      uuid,
  add column exige_fornecedor_aprovado   boolean not null default true,
  add column exige_fabricante            boolean not null default false;

alter table ilab.materiais
  add foreign key (classificacao_id, empresa_id) references ilab.classificacoes_material (id, empresa_id),
  add foreign key (almoxarifado_padrao_id, empresa_id) references ilab.almoxarifados (id, empresa_id);

-- NOT VALID: vale para o que for gravado daqui em diante, sem derrubar o que já existe.
alter table ilab.materiais
  add constraint materiais_codigo_formato check (codigo ~ '^[A-Za-z0-9._-]{1,30}$') not valid,
  add constraint materiais_ncm_formato check (ncm is null or ncm ~ '^[0-9]{8}$') not valid,
  add constraint materiais_condicao_tamanho check (condicao_armazenagem is null or char_length(btrim(condicao_armazenagem)) between 1 and 120) not valid,
  add constraint materiais_estoque_valido check (
    (estoque_minimo is null or estoque_minimo >= 0) and (estoque_maximo is null or estoque_maximo >= 0)
    and (estoque_minimo is null or estoque_maximo is null or estoque_minimo <= estoque_maximo)) not valid;

create unique index materiais_descricao_viva on ilab.materiais (empresa_id, lower(btrim(descricao))) where situacao <> 'excluido';

-- ---------------------------------------------------------------------------
-- 4. Extensões (uma para um) e fornecedores do material
-- ---------------------------------------------------------------------------
create table ilab.materiais_insumo (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  material_id    uuid not null,
  dcb            text check (dcb is null or char_length(btrim(dcb)) between 1 and 200),
  importado      boolean not null default false,
  situacao       text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo          boolean generated always as (situacao = 'ativo') stored,
  criado_em      timestamptz not null default now(),
  criado_por     uuid default auth.uid(),
  atualizado_em  timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id)
);
create unique index materiais_insumo_vivo on ilab.materiais_insumo (material_id) where situacao <> 'excluido';

create table ilab.materiais_medicamento (
  id                       uuid primary key default gen_random_uuid(),
  empresa_id               uuid not null references ilab.empresas (id),
  material_id              uuid not null,
  notificacao_simplificada boolean not null default false,
  registro_anvisa          text check (registro_anvisa is null or char_length(btrim(registro_anvisa)) between 5 and 30),
  registro_validade        date,
  validade_produto_meses   integer check (validade_produto_meses is null or validade_produto_meses > 0),
  classe_terapeutica       text check (classe_terapeutica is null or char_length(btrim(classe_terapeutica)) between 1 and 120),
  forma_farmaceutica       text check (forma_farmaceutica is null or char_length(btrim(forma_farmaceutica)) between 1 and 120),
  via_administracao        text check (via_administracao is null or char_length(btrim(via_administracao)) between 1 and 120),
  restricao_uso            text check (restricao_uso is null or char_length(restricao_uso) <= 500),
  destinacao               text check (destinacao is null or char_length(destinacao) <= 500),
  conservacao              text check (conservacao is null or char_length(conservacao) <= 500),
  composicao               text check (composicao is null or char_length(composicao) <= 2000),
  gtin                     text,
  situacao                 text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo                    boolean generated always as (situacao = 'ativo') stored,
  criado_em                timestamptz not null default now(),
  criado_por               uuid default auth.uid(),
  atualizado_em            timestamptz,
  atualizado_por           uuid,
  unique (id, empresa_id),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id),
  -- registro e validade, ou notificação simplificada (o produto notificado não tem número de registro)
  check (notificacao_simplificada or (registro_anvisa is not null and registro_validade is not null))
);
create unique index materiais_medicamento_vivo on ilab.materiais_medicamento (material_id) where situacao <> 'excluido';

create table ilab.materiais_embalagem (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  material_id      uuid not null,
  acondicionamento text check (acondicionamento is null or char_length(btrim(acondicionamento)) between 1 and 120),
  apresentacao     text check (apresentacao is null or char_length(btrim(apresentacao)) between 1 and 120),
  situacao         text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo            boolean generated always as (situacao = 'ativo') stored,
  criado_em        timestamptz not null default now(),
  criado_por       uuid default auth.uid(),
  atualizado_em    timestamptz,
  atualizado_por   uuid,
  unique (id, empresa_id),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id),
  check (acondicionamento is not null or apresentacao is not null)
);
create unique index materiais_embalagem_vivo on ilab.materiais_embalagem (material_id) where situacao <> 'excluido';

create table ilab.materiais_fornecedores (
  id                   uuid primary key default gen_random_uuid(),
  empresa_id           uuid not null references ilab.empresas (id),
  material_id          uuid not null,
  pessoa_juridica_id   uuid not null,
  papel                text not null check (papel in ('fornecedor', 'fabricante')),
  codigo_no_fornecedor text check (codigo_no_fornecedor is null or char_length(btrim(codigo_no_fornecedor)) between 1 and 60),
  situacao             text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo                boolean generated always as (situacao = 'ativo') stored,
  criado_em            timestamptz not null default now(),
  criado_por           uuid default auth.uid(),
  atualizado_em        timestamptz,
  atualizado_por       uuid,
  unique (id, empresa_id),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id),
  foreign key (pessoa_juridica_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id)
);
create unique index materiais_fornecedores_vivo on ilab.materiais_fornecedores (material_id, pessoa_juridica_id, papel) where situacao <> 'excluido';

-- ---------------------------------------------------------------------------
-- 5. Regras no banco (a tela só mostra)
-- ---------------------------------------------------------------------------
-- 5a. GTIN: 8, 12, 13 ou 14 dígitos e dígito verificador correto (módulo 10 do GS1)
create function ilab_interno.gtin_valido(p text) returns boolean
language sql immutable set search_path = '' as $$
  select case when p ~ '^([0-9]{8}|[0-9]{12,14})$' then
    ((10 - (select coalesce(sum(substr(p, length(p) - 1 - i, 1)::int * case when i % 2 = 0 then 3 else 1 end), 0)
              from generate_series(0, length(p) - 2) i) % 10) % 10) = substr(p, length(p), 1)::int
  else false end
$$;
revoke execute on function ilab_interno.gtin_valido(text) from public, anon;
grant execute on function ilab_interno.gtin_valido(text) to authenticated;

alter table ilab.materiais_medicamento
  add constraint materiais_medicamento_gtin_valido check (gtin is null or ilab_interno.gtin_valido(gtin));

-- 5b. Quais extensões valem para cada tipo de material
create function ilab_interno.tipo_compativel(p_extensao text, p_tipo text) returns boolean
language sql immutable set search_path = '' as $$
  select case p_extensao
    when 'insumo'       then p_tipo in ('insumo_ativo', 'excipiente')
    when 'medicamento'  then p_tipo = 'produto_acabado'
    when 'embalagem'    then p_tipo in ('embalagem_primaria', 'embalagem_secundaria')
    else false end
$$;
revoke execute on function ilab_interno.tipo_compativel(text, text) from public, anon, authenticated;

-- 5c. Classificação: sem ciclo e no máximo 4 níveis (contando o que já está dentro dela)
create function ilab_interno.validar_classificacao_material() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_pai_sit   text;
  v_acima     integer := 0;
  v_ciclo     boolean := false;
  v_abaixo    integer := 0;
begin
  if new.pai_id is not null then
    select p.situacao into v_pai_sit from ilab.classificacoes_material p where p.id = new.pai_id and p.empresa_id = new.empresa_id;
    if v_pai_sit is null then raise exception 'A classificação de cima não foi encontrada.'; end if;
    if v_pai_sit = 'excluido' and (tg_op = 'INSERT' or new.pai_id is distinct from old.pai_id) then
      raise exception 'A classificação de cima está excluída.';
    end if;
    with recursive acima (id, pai_id, n) as (
      select c.id, c.pai_id, 1 from ilab.classificacoes_material c where c.id = new.pai_id and c.empresa_id = new.empresa_id
      union all
      select c.id, c.pai_id, a.n + 1 from ilab.classificacoes_material c join acima a on c.id = a.pai_id where a.n < 20)
    select coalesce(max(n), 0), coalesce(bool_or(id = new.id), false) into v_acima, v_ciclo from acima;
    if v_ciclo then raise exception 'A classificação não pode ficar dentro dela mesma nem de uma classificação que está dentro dela.'; end if;
  end if;
  if tg_op = 'UPDATE' then
    with recursive abaixo (id, n) as (
      select c.id, 1 from ilab.classificacoes_material c where c.pai_id = new.id and c.empresa_id = new.empresa_id and c.situacao <> 'excluido'
      union all
      select c.id, b.n + 1 from ilab.classificacoes_material c join abaixo b on c.pai_id = b.id where b.n < 20 and c.situacao <> 'excluido')
    select coalesce(max(n), 0) into v_abaixo from abaixo;
  end if;
  if v_acima + 1 + v_abaixo > 4 then
    raise exception 'A classificação do material tem no máximo 4 níveis.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_classificacao_material() from public, anon, authenticated;

-- 5d. Material: classificação viva, tipo e controles que não mudam depois de usado, extensões compatíveis
create function ilab_interno.validar_material() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.classificacao_id is not null and (tg_op = 'INSERT' or new.classificacao_id is distinct from old.classificacao_id) then
    if exists (select 1 from ilab.classificacoes_material c
                where c.id = new.classificacao_id and c.empresa_id = new.empresa_id and c.situacao = 'excluido') then
      raise exception 'A classificação está excluída.';
    end if;
  end if;
  if tg_op = 'UPDATE' then
    if (new.tipo is distinct from old.tipo or new.controla_lote is distinct from old.controla_lote
        or new.controla_validade is distinct from old.controla_validade)
       and ilab_interno.contar_usos('materiais', old.id) > 0 then
      raise exception 'Este material já foi usado: o tipo e os controles de lote e validade não mudam mais. Inative-o e cadastre outro.';
    end if;
    if new.tipo is distinct from old.tipo then
      if exists (select 1 from ilab.materiais_insumo e where e.material_id = new.id and e.situacao <> 'excluido')
         and not ilab_interno.tipo_compativel('insumo', new.tipo) then
        raise exception 'O material tem dados de insumo farmacêutico que não valem para o novo tipo. Retire-os antes.';
      end if;
      if exists (select 1 from ilab.materiais_medicamento e where e.material_id = new.id and e.situacao <> 'excluido')
         and not ilab_interno.tipo_compativel('medicamento', new.tipo) then
        raise exception 'O material tem dados de medicamento que não valem para o novo tipo. Retire-os antes.';
      end if;
      if exists (select 1 from ilab.materiais_embalagem e where e.material_id = new.id and e.situacao <> 'excluido')
         and not ilab_interno.tipo_compativel('embalagem', new.tipo) then
        raise exception 'O material tem dados de embalagem que não valem para o novo tipo. Retire-os antes.';
      end if;
      if new.tipo = 'insumo_ativo' and exists (select 1 from ilab.materiais_insumo e
            where e.material_id = new.id and e.situacao <> 'excluido' and nullif(btrim(coalesce(e.dcb, '')), '') is null) then
        raise exception 'O insumo ativo precisa da DCB (nome oficial da substância): informe-a nos dados do insumo antes.';
      end if;
    end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_material() from public, anon, authenticated;

-- 5e. Extensões: o material existe, é da mesma empresa e o tipo permite
create function ilab_interno.tipo_do_material_da_extensao(p_material uuid, p_empresa uuid, p_extensao text, p_inserindo boolean) returns text
language plpgsql set search_path = '' as $$
declare
  v_tipo text;
  v_sit  text;
begin
  select m.tipo, m.situacao into v_tipo, v_sit from ilab.materiais m where m.id = p_material and m.empresa_id = p_empresa;
  if v_tipo is null then raise exception 'O material não foi encontrado.'; end if;
  if not ilab_interno.tipo_compativel(p_extensao, v_tipo) then
    raise exception 'Os dados de % não valem para este tipo de material.',
      case p_extensao when 'insumo' then 'insumo farmacêutico' when 'medicamento' then 'medicamento' else 'embalagem' end;
  end if;
  if p_inserindo and v_sit = 'excluido' then raise exception 'O material está excluído.'; end if;
  return v_tipo;
end $$;
revoke execute on function ilab_interno.tipo_do_material_da_extensao(uuid, uuid, text, boolean) from public, anon, authenticated;

create function ilab_interno.validar_material_insumo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_tipo text;
begin
  v_tipo := ilab_interno.tipo_do_material_da_extensao(new.material_id, new.empresa_id, 'insumo', tg_op = 'INSERT');
  if tg_op = 'UPDATE' and new.material_id is distinct from old.material_id then
    raise exception 'Os dados não passam de um material para outro.';
  end if;
  if v_tipo = 'insumo_ativo' and nullif(btrim(coalesce(new.dcb, '')), '') is null then
    raise exception 'O insumo ativo precisa da DCB (nome oficial da substância).';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_material_insumo() from public, anon, authenticated;

create function ilab_interno.validar_material_medicamento() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform ilab_interno.tipo_do_material_da_extensao(new.material_id, new.empresa_id, 'medicamento', tg_op = 'INSERT');
  if tg_op = 'UPDATE' and new.material_id is distinct from old.material_id then
    raise exception 'Os dados não passam de um material para outro.';
  end if;
  -- registro vencido não entra (nem volta a valer sem informar o registro renovado)
  if new.situacao = 'ativo' and not new.notificacao_simplificada and new.registro_validade < current_date
     and (tg_op = 'INSERT' or new.registro_validade is distinct from old.registro_validade
          or new.registro_anvisa is distinct from old.registro_anvisa
          or new.notificacao_simplificada is distinct from old.notificacao_simplificada) then
    raise exception 'O registro na ANVISA está vencido. Informe o registro renovado.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_material_medicamento() from public, anon, authenticated;

create function ilab_interno.validar_material_embalagem() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform ilab_interno.tipo_do_material_da_extensao(new.material_id, new.empresa_id, 'embalagem', tg_op = 'INSERT');
  if tg_op = 'UPDATE' and new.material_id is distinct from old.material_id then
    raise exception 'Os dados não passam de um material para outro.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_material_embalagem() from public, anon, authenticated;

-- 5f. Fornecedor do material: a pessoa jurídica precisa ter o papel
create function ilab_interno.validar_material_fornecedor() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_tipos text[];
  v_sit   text;
  v_msit  text;
begin
  if tg_op = 'UPDATE' and (new.material_id is distinct from old.material_id
       or new.pessoa_juridica_id is distinct from old.pessoa_juridica_id or new.papel is distinct from old.papel) then
    raise exception 'O vínculo não troca de material, de pessoa jurídica nem de papel: inative-o e crie outro.';
  end if;
  if tg_op = 'INSERT' then
    select p.tipos, p.situacao into v_tipos, v_sit from ilab.pessoas_juridicas p
     where p.id = new.pessoa_juridica_id and p.empresa_id = new.empresa_id;
    if v_tipos is null then raise exception 'A pessoa jurídica não foi encontrada.'; end if;
    if v_sit = 'excluido' then raise exception 'A pessoa jurídica está excluída.'; end if;
    if not (new.papel = any (v_tipos)) then
      raise exception 'A pessoa jurídica não está cadastrada como %.', new.papel;
    end if;
    select m.situacao into v_msit from ilab.materiais m where m.id = new.material_id and m.empresa_id = new.empresa_id;
    if v_msit is null then raise exception 'O material não foi encontrado.'; end if;
    if v_msit = 'excluido' then raise exception 'O material está excluído.'; end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_material_fornecedor() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. Gatilhos comuns (empresa, carimbo, auditoria, situação, motivo) e as regras acima
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['classificacoes_material', 'materiais_insumo', 'materiais_medicamento', 'materiais_embalagem', 'materiais_fornecedores'] loop
    execute format('create trigger %I before insert on ilab.%I for each row execute function ilab_interno.preencher_empresa()', t || '_empresa', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.carimbar()', t || '_carimbo', t);
    execute format('create trigger %I after insert or update or delete on ilab.%I for each row execute function ilab_interno.registrar_auditoria()', t || '_auditoria', t);
    execute format('create trigger %I before insert or update on ilab.%I for each row execute function ilab_interno.guardar_situacao()', t || '_guarda_situacao', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.exigir_motivo_na_alteracao()', t || '_motivo_na_alteracao', t);
  end loop;
end $$;
-- as regras conferem depois dos gatilhos de empresa (a empresa precisa estar preenchida): o nome "_valida" vem depois
create trigger classificacoes_material_valida before insert or update on ilab.classificacoes_material
  for each row execute function ilab_interno.validar_classificacao_material();
create trigger materiais_valida before insert or update on ilab.materiais
  for each row execute function ilab_interno.validar_material();
create trigger materiais_insumo_valida before insert or update on ilab.materiais_insumo
  for each row execute function ilab_interno.validar_material_insumo();
create trigger materiais_medicamento_valida before insert or update on ilab.materiais_medicamento
  for each row execute function ilab_interno.validar_material_medicamento();
create trigger materiais_embalagem_valida before insert or update on ilab.materiais_embalagem
  for each row execute function ilab_interno.validar_material_embalagem();
create trigger materiais_fornecedores_valida before insert or update on ilab.materiais_fornecedores
  for each row execute function ilab_interno.validar_material_fornecedor();

-- ---------------------------------------------------------------------------
-- 7. Função do catálogo e acesso por empresa e função (RLS)
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('cadastros.classificacoes_material', 'Cadastros', 'Classificação do material');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, 'cadastros.classificacoes_material', true, true, true, true, true, true
    from ilab.perfis p where p.nome = 'Administrador'
  on conflict do nothing;

call ilab_interno.proteger_tabela('classificacoes_material', 'cadastros.classificacoes_material');
call ilab_interno.proteger_tabela('materiais_insumo', 'cadastros.materiais');
call ilab_interno.proteger_tabela('materiais_medicamento', 'cadastros.materiais');
call ilab_interno.proteger_tabela('materiais_embalagem', 'cadastros.materiais');
call ilab_interno.proteger_tabela('materiais_fornecedores', 'cadastros.materiais');

grant select, insert, update on ilab.classificacoes_material, ilab.materiais_insumo, ilab.materiais_medicamento,
  ilab.materiais_embalagem, ilab.materiais_fornecedores to authenticated;
revoke delete, truncate on ilab.classificacoes_material, ilab.materiais_insumo, ilab.materiais_medicamento,
  ilab.materiais_embalagem, ilab.materiais_fornecedores from authenticated, anon;
grant all on ilab.classificacoes_material, ilab.materiais_insumo, ilab.materiais_medicamento,
  ilab.materiais_embalagem, ilab.materiais_fornecedores to service_role;

-- ---------------------------------------------------------------------------
-- 8. Os cadastros novos entram nas funções genéricas das migrações 9, 10 e 11
--    (as três funções são reescritas por inteiro; o texto vigente foi mantido e só as linhas novas foram acrescentadas)
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.funcao_do_cadastro(p_tabela text) returns text
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'         then 'cadastros.unidades_medida'
    when 'pessoas_juridicas'       then 'cadastros.pessoas_juridicas'
    when 'almoxarifados'           then 'cadastros.almoxarifados'
    when 'enderecos_almoxarifado'  then 'cadastros.almoxarifados'
    when 'materiais'               then 'cadastros.materiais'
    when 'funcoes_profissionais'   then 'acesso.funcoes_profissionais'
    when 'grupos_usuarios'         then 'acesso.grupos_usuarios'
    when 'profissionais'           then 'acesso.profissionais'
    when 'estrutura_organizacional' then 'organizacao.estrutura'
    when 'centros_custo'           then 'organizacao.centros_custo'
    when 'classificacoes_material' then 'cadastros.classificacoes_material'
    when 'materiais_insumo'        then 'cadastros.materiais'
    when 'materiais_medicamento'   then 'cadastros.materiais'
    when 'materiais_embalagem'     then 'cadastros.materiais'
    when 'materiais_fornecedores'  then 'cadastros.materiais'
    when 'kb_documentos'           then 'kb.documentos'
  end
$$;

create or replace function ilab_interno.colunas_editaveis(p_tabela text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'        then array['sigla', 'nome', 'grandeza']
    when 'pessoas_juridicas'      then array['cnpj', 'razao_social', 'nome_fantasia', 'tipos']
    when 'almoxarifados'          then array['codigo', 'nome', 'tipo']
    when 'enderecos_almoxarifado' then array['codigo', 'descricao']
    when 'materiais'              then array['codigo', 'descricao', 'tipo', 'unidade_id', 'controla_lote', 'exige_analise', 'prazo_reteste_dias',
      'classificacao_id', 'ncm', 'controla_validade', 'controla_destruicao', 'exige_teor', 'exige_umidade',
      'exige_amostra_retencao', 'exige_amostra_referencia', 'exige_estudo_estabilidade',
      'controle_anvisa', 'controle_policia_federal', 'controle_exercito', 'substancia_controlada',
      'condicao_armazenagem', 'refrigerado', 'estoque_minimo', 'estoque_maximo', 'almoxarifado_padrao_id',
      'exige_fornecedor_aprovado', 'exige_fabricante']
    when 'funcoes_profissionais'  then array['codigo', 'descricao', 'pode_assinar']
    when 'grupos_usuarios'        then array['codigo', 'nome']
    when 'profissionais'          then array['codigo', 'nome', 'cpf', 'grupo_id', 'setor_id', 'usuario_id',
      'data_nascimento', 'sexo', 'mae', 'pai', 'naturalidade_uf', 'naturalidade_municipio_id',
      'identidade', 'orgao_emissor_id', 'data_emissao', 'identidade_profissional', 'orgao_classe_id',
      'tel1_ddi', 'tel1_ddd', 'tel1_numero', 'tel2_ddi', 'tel2_ddd', 'tel2_numero',
      'cel1_ddi', 'cel1_ddd', 'cel1_numero', 'cel1_operadora_id', 'cel2_ddi', 'cel2_ddd', 'cel2_numero', 'cel2_operadora_id',
      'email', 'pais_id', 'cep', 'logradouro', 'endereco_numero', 'complemento', 'uf', 'municipio_id', 'bairro',
      'codigo_postal', 'cidade', 'cargo', 'matricula', 'especializacao']
    when 'estrutura_organizacional' then array['codigo', 'nome', 'tipo', 'pai_id', 'responsavel_id']
    when 'centros_custo'          then array['codigo', 'descricao']
    when 'classificacoes_material' then array['codigo', 'nome', 'pai_id']
    when 'materiais_insumo'       then array['dcb', 'importado']
    when 'materiais_medicamento'  then array['notificacao_simplificada', 'registro_anvisa', 'registro_validade', 'validade_produto_meses',
      'classe_terapeutica', 'forma_farmaceutica', 'via_administracao', 'restricao_uso', 'destinacao', 'conservacao', 'composicao', 'gtin']
    when 'materiais_embalagem'    then array['acondicionamento', 'apresentacao']
    when 'materiais_fornecedores' then array['codigo_no_fornecedor']
    -- mantido do banco real (migrações da base de conhecimento, feitas em outra linha de trabalho): esta lista é
    -- reescrita inteira, então a entrada dele precisa continuar aqui
    when 'kb_documentos'          then array['titulo', 'legenda', 'tipo', 'origem', 'confidencialidade', 'data_fonte', 'identificacao_oficial', 'consultado_em', 'situacao_lida']
  end
$$;

-- Os dados do próprio material (extensões e fornecedores) não são "uso" por outros registros: não impedem a exclusão de
-- um material que nunca foi usado nem travam o tipo e os controles. A classificação, o almoxarifado padrão e tudo o que
-- vier a apontar para o material (lote, fórmula, regra de análise) continuam contando.
create or replace function ilab_interno.contar_usos(p_tabela text, p_id uuid) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare
  r       record;
  v_cond  text;
  v_n     integer;
  v_total integer := 0;
begin
  for r in
    select c.conrelid, c.conrelid::regclass::text as origem, c.conkey, c.confkey
      from pg_constraint c
     where c.contype = 'f' and c.confrelid = ('ilab.' || quote_ident(p_tabela))::regclass
       and not (p_tabela = 'profissionais'
                and c.conrelid in ('ilab.profissional_ocupacoes'::regclass, 'ilab.profissional_funcoes'::regclass))
       and not (p_tabela = 'materiais'
                and c.conrelid in ('ilab.materiais_insumo'::regclass, 'ilab.materiais_medicamento'::regclass,
                                   'ilab.materiais_embalagem'::regclass, 'ilab.materiais_fornecedores'::regclass))
  loop
    select string_agg(format('o.%I = t.%I', ao.attname, ar.attname), ' and ' order by k.ord) into v_cond
      from unnest(r.conkey, r.confkey) with ordinality as k(o, ref, ord)
      join pg_attribute ao on ao.attrelid = r.conrelid and ao.attnum = k.o
      join pg_attribute ar on ar.attrelid = ('ilab.' || quote_ident(p_tabela))::regclass and ar.attnum = k.ref;
    execute format('select count(*)::int from %s o join ilab.%I t on %s where t.id = $1', r.origem, p_tabela, v_cond)
      into v_n using p_id;
    v_total := v_total + v_n;
  end loop;
  return v_total;
end $$;

-- ---------------------------------------------------------------------------
-- 9. Alerta de vencimento do registro na ANVISA (respeita a empresa e a permissão de quem chama)
-- ---------------------------------------------------------------------------
create function ilab.registros_a_vencer(p_dias integer default 90)
returns table (material_id uuid, codigo text, descricao text, registro_anvisa text, registro_validade date, dias_restantes integer)
language sql stable security invoker set search_path = '' as $$
  select m.id, m.codigo, m.descricao, e.registro_anvisa, e.registro_validade, (e.registro_validade - current_date)
    from ilab.materiais_medicamento e
    join ilab.materiais m on m.id = e.material_id and m.empresa_id = e.empresa_id
   where e.situacao = 'ativo' and m.situacao = 'ativo' and not e.notificacao_simplificada
     and e.registro_validade is not null and e.registro_validade <= current_date + greatest(coalesce(p_dias, 90), 0)
   order by e.registro_validade, m.codigo
$$;
revoke execute on function ilab.registros_a_vencer(integer) from public, anon;
grant execute on function ilab.registros_a_vencer(integer) to authenticated;

notify pgrst, 'reload schema';
