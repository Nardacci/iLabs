-- Migração 43: Ambientes e Pontos de água, Principal fatia P2. Análise AR-AMB-01, decisões D-AMB-01 a 07 aprovadas em 31/12/2026.
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
--
--  1. ilab.ambientes: código (a antiga TAG, obrigatório, único, não muda), nome, localização na estrutura organizacional,
--     grau microbiológico e grau do ar (lista Grau de contaminação). Só se inativa, com motivo, e só sem ponto de água ativo.
--  2. ilab.pontos_agua: código, nome, ambiente (ativo) e tipo de água (lista Tipo de água). Só se inativa, com motivo.
--  3. Exportação das duas listas (permissão "imprimir", registrada na auditoria).
--  4. Os valores das listas simples passam a poder ser lidos por quem usa os cadastros (a tela Listas continua exigindo a sua função).
--  A ligação com equipamentos, instrumentos, utensílios e utilidades fica para a P3.

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.ambientes (
  id                     uuid primary key default gen_random_uuid(),
  empresa_id             uuid not null references ilab.empresas (id),
  codigo                 text not null,
  nome                   text not null check (char_length(btrim(nome)) between 1 and 120),
  local_id               uuid not null,
  grau_microbiologico_id uuid,
  grau_ar_id             uuid,
  situacao               text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo                  boolean generated always as (situacao = 'ativo') stored,
  criado_em              timestamptz not null default now(),
  criado_por             uuid default auth.uid(),
  atualizado_em          timestamptz,
  atualizado_por         uuid,
  unique (id, empresa_id),
  foreign key (local_id, empresa_id) references ilab.estrutura_organizacional (id, empresa_id),
  foreign key (grau_microbiologico_id, empresa_id) references ilab.lista_valores (id, empresa_id),
  foreign key (grau_ar_id, empresa_id) references ilab.lista_valores (id, empresa_id)
);
create unique index ambientes_codigo_vivo on ilab.ambientes (empresa_id, upper(codigo)) where situacao <> 'excluido';
create unique index ambientes_nome_no_local on ilab.ambientes (empresa_id, local_id, lower(btrim(nome))) where situacao <> 'excluido';

create table ilab.pontos_agua (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  codigo         text not null,
  nome           text not null check (char_length(btrim(nome)) between 1 and 120),
  ambiente_id    uuid not null,
  tipo_agua_id   uuid not null,
  situacao       text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo          boolean generated always as (situacao = 'ativo') stored,
  criado_em      timestamptz not null default now(),
  criado_por     uuid default auth.uid(),
  atualizado_em  timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id),
  foreign key (ambiente_id, empresa_id) references ilab.ambientes (id, empresa_id),
  foreign key (tipo_agua_id, empresa_id) references ilab.lista_valores (id, empresa_id)
);
create unique index pontos_agua_codigo_vivo on ilab.pontos_agua (empresa_id, upper(codigo)) where situacao <> 'excluido';
create index pontos_agua_ambiente on ilab.pontos_agua (ambiente_id);

-- ---------------------------------------------------------------------------
-- 2. Regras conferidas em toda gravação
-- ---------------------------------------------------------------------------
-- confere que o valor da lista existe, é da lista e da empresa e está ativo
create function ilab_interno.conferir_valor_de_lista(p_empresa uuid, p_id uuid, p_lista text) returns void
language plpgsql security definer set search_path = '' as $$
declare v ilab.lista_valores;
begin
  select * into v from ilab.lista_valores where id = p_id and empresa_id = p_empresa;
  if not found or v.lista <> p_lista or not v.ativo then
    raise exception 'O valor escolhido não existe, não é desta lista ou está inativo.';
  end if;
end $$;
revoke execute on function ilab_interno.conferir_valor_de_lista(uuid, uuid, text) from public, anon, authenticated;

create function ilab_interno.validar_ambiente() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_sit text;
begin
  new.codigo := upper(btrim(coalesce(new.codigo, '')));
  new.nome := btrim(coalesce(new.nome, ''));
  if new.codigo !~ '^[A-Z0-9._-]{1,20}$' then
    raise exception 'O código do ambiente deve ter de 1 a 20 letras, números, ponto, hífen ou sublinhado.';
  end if;
  if new.nome = '' then raise exception 'Informe o nome do ambiente.'; end if;
  if char_length(new.nome) > 120 then raise exception 'O nome do ambiente aceita até 120 caracteres.'; end if;
  if tg_op = 'UPDATE' and new.codigo is distinct from old.codigo then
    raise exception 'O código não pode ser alterado depois de criado.';
  end if;
  if new.situacao <> 'excluido' then
    if exists (select 1 from ilab.ambientes a where a.empresa_id = new.empresa_id and upper(a.codigo) = new.codigo
                and a.situacao <> 'excluido' and a.id is distinct from new.id) then
      raise exception 'Já existe um ambiente com este código.';
    end if;
    if exists (select 1 from ilab.ambientes a where a.empresa_id = new.empresa_id and a.local_id = new.local_id
                and lower(btrim(a.nome)) = lower(new.nome) and a.situacao <> 'excluido' and a.id is distinct from new.id) then
      raise exception 'Já existe um ambiente com este nome nesta localização.';
    end if;
  end if;
  if tg_op = 'INSERT' or new.local_id is distinct from old.local_id then
    select e.situacao into v_sit from ilab.estrutura_organizacional e where e.id = new.local_id and e.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' then raise exception 'A localização escolhida não existe ou está inativa.'; end if;
  end if;
  if new.grau_microbiologico_id is not null and (tg_op = 'INSERT' or new.grau_microbiologico_id is distinct from old.grau_microbiologico_id) then
    perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.grau_microbiologico_id, 'grau_contaminacao');
  end if;
  if new.grau_ar_id is not null and (tg_op = 'INSERT' or new.grau_ar_id is distinct from old.grau_ar_id) then
    perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.grau_ar_id, 'grau_contaminacao');
  end if;
  if tg_op = 'UPDATE' and old.situacao = 'ativo' and new.situacao <> 'ativo'
     and exists (select 1 from ilab.pontos_agua p where p.ambiente_id = new.id and p.situacao = 'ativo') then
    raise exception 'Não é possível inativar: há pontos de água ativos neste ambiente.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_ambiente() from public, anon, authenticated;

create function ilab_interno.validar_ponto_agua() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_sit text;
begin
  new.codigo := upper(btrim(coalesce(new.codigo, '')));
  new.nome := btrim(coalesce(new.nome, ''));
  if new.codigo !~ '^[A-Z0-9._-]{1,20}$' then
    raise exception 'O código do ponto de água deve ter de 1 a 20 letras, números, ponto, hífen ou sublinhado.';
  end if;
  if new.nome = '' then raise exception 'Informe o nome do ponto de água.'; end if;
  if char_length(new.nome) > 120 then raise exception 'O nome do ponto de água aceita até 120 caracteres.'; end if;
  if tg_op = 'UPDATE' and new.codigo is distinct from old.codigo then
    raise exception 'O código não pode ser alterado depois de criado.';
  end if;
  if new.situacao <> 'excluido' and exists (select 1 from ilab.pontos_agua p where p.empresa_id = new.empresa_id
       and upper(p.codigo) = new.codigo and p.situacao <> 'excluido' and p.id is distinct from new.id) then
    raise exception 'Já existe um ponto de água com este código.';
  end if;
  -- o ambiente precisa estar ativo ao incluir, ao trocar de ambiente e ao reativar o ponto
  if tg_op = 'INSERT' or new.ambiente_id is distinct from old.ambiente_id
     or (new.situacao = 'ativo' and old.situacao is distinct from 'ativo') then
    select a.situacao into v_sit from ilab.ambientes a where a.id = new.ambiente_id and a.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' then raise exception 'O ambiente do ponto deve existir e estar ativo.'; end if;
  end if;
  if tg_op = 'INSERT' or new.tipo_agua_id is distinct from old.tipo_agua_id then
    perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.tipo_agua_id, 'tipo_agua');
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_ponto_agua() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Gatilhos comuns, funções de acesso e proteção por empresa
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['ambientes', 'pontos_agua'] loop
    execute format('create trigger %I before insert on ilab.%I for each row execute function ilab_interno.preencher_empresa()', t || '_empresa', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.carimbar()', t || '_carimbo', t);
    execute format('create trigger %I after insert or update or delete on ilab.%I for each row execute function ilab_interno.registrar_auditoria()', t || '_auditoria', t);
    execute format('create trigger %I before insert or update on ilab.%I for each row execute function ilab_interno.guardar_situacao()', t || '_guarda_situacao', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.exigir_motivo_na_alteracao()', t || '_motivo_na_alteracao', t);
  end loop;
end $$;
create trigger ambientes_valida before insert or update on ilab.ambientes
  for each row execute function ilab_interno.validar_ambiente();
create trigger pontos_agua_valida before insert or update on ilab.pontos_agua
  for each row execute function ilab_interno.validar_ponto_agua();

insert into ilab.funcoes (chave, modulo, nome) values
  ('cadastros.ambientes', 'Cadastros', 'Ambientes'),
  ('cadastros.pontos_agua', 'Cadastros', 'Pontos de água');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('cadastros.ambientes'), ('cadastros.pontos_agua')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

call ilab_interno.proteger_tabela('ambientes', 'cadastros.ambientes');
call ilab_interno.proteger_tabela('pontos_agua', 'cadastros.pontos_agua');
grant select, insert, update on ilab.ambientes, ilab.pontos_agua to authenticated;
revoke delete, truncate on ilab.ambientes, ilab.pontos_agua from authenticated, anon;
grant all on ilab.ambientes, ilab.pontos_agua to service_role;

-- Os valores das listas (grau, tipo de água...) são dados de apoio: quem usa os cadastros precisa lê-los para escolher.
-- A tela Listas e as funções de listagem continuam exigindo cadastros.listas.
drop policy lista_valores_sel on ilab.lista_valores;
create policy lista_valores_sel on ilab.lista_valores for select to authenticated using (empresa_id = ilab_interno.empresa_atual());

-- ---------------------------------------------------------------------------
-- 4. Exportação
-- ---------------------------------------------------------------------------
create function ilab.exportar_ambientes(p_busca text default null, p_situacoes text[] default null)
returns table (codigo text, nome text, localizacao text, grau_microbiologico text, grau_ar text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.ambientes', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar ambientes.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(b) order by b.codigo), '[]'::jsonb) into v_n, v_dados
    from (
      select a.codigo, a.nome, e.nome as localizacao, coalesce(gm.nome, '') as grau_microbiologico,
             coalesce(ga.nome, '') as grau_ar, a.situacao
        from ilab.ambientes a
        join ilab.estrutura_organizacional e on e.id = a.local_id
        left join ilab.lista_valores gm on gm.id = a.grau_microbiologico_id
        left join ilab.lista_valores ga on ga.id = a.grau_ar_id
       where a.empresa_id = v_emp and a.situacao = any (v_sit)
         and (v_busca is null or a.codigo ilike '%' || v_busca || '%' or a.nome ilike '%' || v_busca || '%')
    ) b;
  perform ilab_interno.registrar_emissao('ambientes', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit))), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(
    codigo text, nome text, localizacao text, grau_microbiologico text, grau_ar text, situacao text);
end $$;
revoke execute on function ilab.exportar_ambientes(text, text[]) from public, anon;
grant execute on function ilab.exportar_ambientes(text, text[]) to authenticated;

create function ilab.exportar_pontos_agua(p_busca text default null, p_situacoes text[] default null)
returns table (codigo text, nome text, ambiente text, tipo_agua text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.pontos_agua', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar pontos de água.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(b) order by b.codigo), '[]'::jsonb) into v_n, v_dados
    from (
      select p.codigo, p.nome, a.nome as ambiente, t.nome as tipo_agua, p.situacao
        from ilab.pontos_agua p
        join ilab.ambientes a on a.id = p.ambiente_id
        join ilab.lista_valores t on t.id = p.tipo_agua_id
       where p.empresa_id = v_emp and p.situacao = any (v_sit)
         and (v_busca is null or p.codigo ilike '%' || v_busca || '%' or p.nome ilike '%' || v_busca || '%')
    ) b;
  perform ilab_interno.registrar_emissao('pontos_agua', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit))), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(
    codigo text, nome text, ambiente text, tipo_agua text, situacao text);
end $$;
revoke execute on function ilab.exportar_pontos_agua(text, text[]) from public, anon;
grant execute on function ilab.exportar_pontos_agua(text, text[]) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. As funções genéricas (reescritas por inteiro; texto vigente mais as linhas novas)
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.funcao_do_cadastro(p_tabela text) returns text
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'         then 'cadastros.unidades_medida'
    when 'pessoas_juridicas'       then 'cadastros.pessoas_juridicas'
    when 'pessoa_juridica_enderecos' then 'cadastros.pessoas_juridicas'
    when 'pessoa_juridica_contatos'  then 'cadastros.pessoas_juridicas'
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
    when 'condicoes_armazenagem'   then 'cadastros.condicoes_armazenagem'
    when 'conversoes_unidade'      then 'cadastros.conversoes_unidade'
    when 'ambientes'               then 'cadastros.ambientes'
    when 'pontos_agua'             then 'cadastros.pontos_agua'
    when 'kb_documentos'           then 'kb.documentos'
  end
$$;

create or replace function ilab_interno.colunas_editaveis(p_tabela text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'        then array['sigla', 'nome', 'grandeza']
    when 'pessoas_juridicas'      then array['cnpj', 'razao_social', 'nome_fantasia', 'tipos', 'inscricao_estadual', 'inscricao_municipal', 'site']
    when 'almoxarifados'          then array['nome', 'tipo']
    when 'enderecos_almoxarifado' then array['descricao', 'sigla', 'quarentena', 'refrigerado', 'controlado', 'umidade_controlada', 'refugo', 'condicao_armazenagem_id']
    when 'materiais'              then array['codigo', 'descricao', 'tipo', 'unidade_id', 'controla_lote', 'exige_analise', 'prazo_reteste_dias',
      'classificacao_id', 'ncm', 'controla_validade', 'controla_destruicao', 'exige_teor', 'exige_umidade',
      'exige_amostra_retencao', 'exige_amostra_referencia', 'exige_estudo_estabilidade',
      'controle_anvisa', 'controle_policia_federal', 'controle_exercito', 'substancia_controlada',
      'condicao_armazenagem_id', 'refrigerado', 'estoque_minimo', 'estoque_maximo', 'almoxarifado_padrao_id',
      'exige_fornecedor_aprovado', 'exige_fabricante']
    when 'funcoes_profissionais'  then array['codigo', 'descricao', 'pode_assinar']
    when 'grupos_usuarios'        then array['codigo', 'nome']
    when 'profissionais'          then array['codigo', 'nome', 'cpf', 'grupo_id', 'setor_id', 'usuario_id',
      'data_nascimento', 'sexo', 'mae', 'pai', 'naturalidade_uf', 'naturalidade_municipio_id',
      'identidade', 'orgao_emissor_id', 'data_emissao', 'identidade_profissional', 'orgao_classe_id',
      'tel1_ddi', 'tel1_ddd', 'tel1_numero', 'tel2_ddi', 'tel2_ddd', 'tel2_numero',
      'cel1_ddi', 'cel1_ddd', 'cel1_numero', 'cel1_operadora_id', 'cel2_ddi', 'cel2_ddd', 'cel2_numero', 'cel2_operadora_id',
      'email', 'pais_id', 'cep', 'logradouro', 'endereco_numero', 'complemento', 'uf', 'municipio_id', 'bairro',
      'codigo_postal', 'cidade', 'cargo', 'matricula', 'especializacao',
      'estado_civil', 'escolaridade_id', 'tipo_funcionario_id']
    when 'estrutura_organizacional' then array['codigo', 'nome', 'tipo', 'pai_id', 'responsavel_id']
    when 'centros_custo'          then array['codigo', 'descricao']
    when 'classificacoes_material' then array['codigo', 'nome', 'pai_id']
    when 'materiais_insumo'       then array['dcb', 'importado']
    when 'materiais_medicamento'  then array['notificacao_simplificada', 'registro_anvisa', 'registro_validade', 'validade_produto_meses',
      'classe_terapeutica', 'forma_farmaceutica', 'via_administracao', 'restricao_uso', 'destinacao', 'conservacao', 'composicao', 'gtin']
    when 'materiais_embalagem'    then array['acondicionamento', 'apresentacao']
    when 'materiais_fornecedores' then array['codigo_no_fornecedor']
    when 'condicoes_armazenagem'  then array['nome', 'temperatura_min', 'temperatura_max', 'umidade_max', 'proteger_luz', 'observacoes']
    when 'conversoes_unidade'     then array['fator', 'observacoes']
    -- mantido do banco real (migrações da base de conhecimento, feitas em outra linha de trabalho)
    when 'ambientes'              then array['codigo', 'nome', 'local_id', 'grau_microbiologico_id', 'grau_ar_id']
    when 'pontos_agua'            then array['codigo', 'nome', 'ambiente_id', 'tipo_agua_id']
    when 'kb_documentos'          then array['titulo', 'legenda', 'tipo', 'origem', 'confidencialidade', 'data_fonte', 'identificacao_oficial', 'consultado_em', 'situacao_lida']
  end
$$;

notify pgrst, 'reload schema';
