-- Migração 45: Plano de contas e Locais físicos, Principal fatia P4.
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
-- Análise AR-PLC-01, decisões D-PLC-01 a 08 aprovadas em 31/12/2026.
--
--  1. ilab.plano_contas: árvore de contas no formato 9.9.9.9.9.99.99 (sete níveis). A conta principal é deduzida do código;
--     o último nível é sempre analítico e os demais sintéticos; código e tipo não mudam; taxa só na analítica.
--  2. ilab.locais_fisicos: nome único por unidade (pessoa jurídica), centro de custo e responsável opcionais.
--     A conta gerencial do legado deixa de existir (a unidade faz o papel dela).

create table ilab.plano_contas (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  codigo         text not null,
  nome           text not null check (char_length(btrim(nome)) between 1 and 255),
  tipo           text not null check (tipo in ('sintetica', 'analitica')),
  pai_id         uuid,
  operacao       text not null default 'depreciacao' check (operacao in ('depreciacao', 'amortizacao')),
  taxa           numeric(7, 4) not null default 0 check (taxa >= 0),
  situacao       text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo          boolean generated always as (situacao = 'ativo') stored,
  criado_em      timestamptz not null default now(),
  criado_por     uuid default auth.uid(),
  atualizado_em  timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id),
  foreign key (pai_id, empresa_id) references ilab.plano_contas (id, empresa_id),
  check (pai_id is null or pai_id <> id)
);
create unique index plano_contas_codigo_vivo on ilab.plano_contas (empresa_id, codigo) where situacao <> 'excluido';
create index plano_contas_pai on ilab.plano_contas (pai_id) where pai_id is not null;

create table ilab.locais_fisicos (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  nome             text not null check (char_length(btrim(nome)) between 1 and 50),
  unidade_id       uuid not null,
  centro_custo_id  uuid,
  responsavel_id   uuid,
  situacao         text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo            boolean generated always as (situacao = 'ativo') stored,
  criado_em        timestamptz not null default now(),
  criado_por       uuid default auth.uid(),
  atualizado_em    timestamptz,
  atualizado_por   uuid,
  unique (id, empresa_id),
  foreign key (unidade_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id),
  foreign key (centro_custo_id, empresa_id) references ilab.centros_custo (id, empresa_id),
  foreign key (responsavel_id, empresa_id) references ilab.profissionais (id, empresa_id)
);
create unique index locais_fisicos_nome_vivo on ilab.locais_fisicos (empresa_id, unidade_id, lower(btrim(nome))) where situacao <> 'excluido';

-- ---------------------------------------------------------------------------
-- Regras conferidas em toda gravação
-- ---------------------------------------------------------------------------
create function ilab_interno.validar_conta() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_larg  int[] := array[1, 1, 1, 1, 1, 2, 2];
  v_partes text[];
  v_niv   int[] := '{}';
  v_nivel int := 0;
  v_i     int;
  v_pai   text;
  v_pai_id uuid;
  v_pai_sit text;
begin
  new.codigo := btrim(coalesce(new.codigo, ''));
  new.nome := btrim(coalesce(new.nome, ''));
  if new.codigo !~ '^[0-9]\.[0-9]\.[0-9]\.[0-9]\.[0-9]\.[0-9]{2}\.[0-9]{2}$' then
    raise exception 'O código da conta deve seguir o formato 9.9.9.9.9.99.99.';
  end if;
  if new.nome = '' then raise exception 'Informe o nome da conta.'; end if;
  if tg_op = 'UPDATE' and (new.codigo is distinct from old.codigo or new.tipo is distinct from old.tipo) then
    raise exception 'O código e o tipo da conta não mudam depois de criados.';
  end if;
  if new.taxa > 999.9999 then raise exception 'A taxa deve estar entre 0 e 999,9999.'; end if;
  if new.situacao <> 'excluido' and exists (select 1 from ilab.plano_contas c where c.empresa_id = new.empresa_id
       and c.codigo = new.codigo and c.situacao <> 'excluido' and c.id is distinct from new.id) then
    raise exception 'Já existe uma conta com este código.';
  end if;
  -- nível da conta: a última parte diferente de zero; nada diferente de zero depois de um zero
  v_partes := string_to_array(new.codigo, '.');
  for v_i in 1..7 loop v_niv := v_niv || v_partes[v_i]::int; end loop;
  for v_i in 1..7 loop
    if v_niv[v_i] <> 0 then v_nivel := v_i; end if;
  end loop;
  if v_nivel = 0 or exists (select 1 from generate_series(1, v_nivel) g where v_niv[g] = 0) then
    raise exception 'O código da conta é inválido: nenhum nível pode ser zero antes do último preenchido.';
  end if;
  if (v_nivel = 7 and new.tipo = 'sintetica') or (v_nivel < 7 and new.tipo = 'analitica') then
    raise exception 'O tipo da conta não combina com o nível do código.';
  end if;
  if new.tipo = 'sintetica' and new.taxa <> 0 then
    raise exception 'A taxa só se aplica à conta analítica.';
  end if;
  -- conta principal: o código com o último nível preenchido zerado
  if v_nivel = 1 then
    new.pai_id := null;
  else
    v_pai := '';
    for v_i in 1..7 loop
      v_pai := v_pai || case when v_i = 1 then '' else '.' end
               || lpad(case when v_i < v_nivel then v_niv[v_i] else 0 end::text, v_larg[v_i], '0');
    end loop;
    select c.id, c.situacao into v_pai_id, v_pai_sit from ilab.plano_contas c
     where c.empresa_id = new.empresa_id and c.codigo = v_pai and c.situacao <> 'excluido';
    if tg_op = 'INSERT' or new.pai_id is distinct from old.pai_id or (new.situacao = 'ativo' and old.situacao is distinct from 'ativo') then
      if v_pai_id is null or v_pai_sit <> 'ativo' then
        raise exception 'A conta principal não existe, está inativa ou não combina com o código.';
      end if;
    end if;
    new.pai_id := v_pai_id;
  end if;
  -- inativar: não pode haver contas ativas abaixo
  if tg_op = 'UPDATE' and old.situacao = 'ativo' and new.situacao <> 'ativo'
     and exists (select 1 from ilab.plano_contas f where f.pai_id = new.id and f.situacao = 'ativo') then
    raise exception 'Não é possível inativar: há contas ativas abaixo desta.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_conta() from public, anon, authenticated;

create function ilab_interno.validar_local_fisico() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_sit text;
begin
  new.nome := btrim(coalesce(new.nome, ''));
  if new.nome = '' then raise exception 'Informe o nome do local físico.'; end if;
  if char_length(new.nome) > 50 then raise exception 'O nome do local físico aceita até 50 caracteres.'; end if;
  if new.situacao <> 'excluido' and exists (select 1 from ilab.locais_fisicos l where l.empresa_id = new.empresa_id
       and l.unidade_id = new.unidade_id and lower(btrim(l.nome)) = lower(new.nome) and l.situacao <> 'excluido' and l.id is distinct from new.id) then
    raise exception 'Já existe um local físico com este nome nesta unidade.';
  end if;
  if tg_op = 'INSERT' or new.unidade_id is distinct from old.unidade_id then
    select p.situacao into v_sit from ilab.pessoas_juridicas p where p.id = new.unidade_id and p.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' then raise exception 'A unidade escolhida não existe ou está inativa.'; end if;
  end if;
  if new.centro_custo_id is not null and (tg_op = 'INSERT' or new.centro_custo_id is distinct from old.centro_custo_id) then
    select c.situacao into v_sit from ilab.centros_custo c where c.id = new.centro_custo_id and c.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' then raise exception 'O centro de custo escolhido não existe ou está inativo.'; end if;
  end if;
  if new.responsavel_id is not null and (tg_op = 'INSERT' or new.responsavel_id is distinct from old.responsavel_id) then
    select p.situacao into v_sit from ilab.profissionais p where p.id = new.responsavel_id and p.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' then raise exception 'O responsável escolhido não existe ou está inativo.'; end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_local_fisico() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Gatilhos comuns, funções de acesso e proteção por empresa
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['plano_contas', 'locais_fisicos'] loop
    execute format('create trigger %I before insert on ilab.%I for each row execute function ilab_interno.preencher_empresa()', t || '_empresa', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.carimbar()', t || '_carimbo', t);
    execute format('create trigger %I after insert or update or delete on ilab.%I for each row execute function ilab_interno.registrar_auditoria()', t || '_auditoria', t);
    execute format('create trigger %I before insert or update on ilab.%I for each row execute function ilab_interno.guardar_situacao()', t || '_guarda_situacao', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.exigir_motivo_na_alteracao()', t || '_motivo_na_alteracao', t);
  end loop;
end $$;
create trigger plano_contas_valida before insert or update on ilab.plano_contas
  for each row execute function ilab_interno.validar_conta();
create trigger locais_fisicos_valida before insert or update on ilab.locais_fisicos
  for each row execute function ilab_interno.validar_local_fisico();

insert into ilab.funcoes (chave, modulo, nome) values
  ('cadastros.plano_contas', 'Cadastros', 'Plano de contas'),
  ('cadastros.locais_fisicos', 'Cadastros', 'Locais físicos');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('cadastros.plano_contas'), ('cadastros.locais_fisicos')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

call ilab_interno.proteger_tabela('plano_contas', 'cadastros.plano_contas');
call ilab_interno.proteger_tabela('locais_fisicos', 'cadastros.locais_fisicos');
grant select, insert, update on ilab.plano_contas, ilab.locais_fisicos to authenticated;
revoke delete, truncate on ilab.plano_contas, ilab.locais_fisicos from authenticated, anon;
grant all on ilab.plano_contas, ilab.locais_fisicos to service_role;

-- ---------------------------------------------------------------------------
-- Exportação
-- ---------------------------------------------------------------------------
create function ilab.exportar_plano_contas(p_busca text default null, p_situacoes text[] default null, p_tipo text default null)
returns table (codigo text, nome text, tipo text, conta_principal text, operacao text, taxa text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.plano_contas', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar o plano de contas.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  if p_tipo is not null and p_tipo not in ('sintetica', 'analitica') then raise exception 'Tipo de conta inválido.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.codigo), '[]'::jsonb) into v_n, v_dados
    from (
      select c.codigo, c.nome, case c.tipo when 'sintetica' then 'Sintética' else 'Analítica' end as tipo,
             coalesce(p.codigo, '') as conta_principal,
             case c.operacao when 'depreciacao' then 'Depreciação' else 'Amortização' end as operacao,
             to_char(c.taxa, 'FM990D0000') as taxa, c.situacao
        from ilab.plano_contas c left join ilab.plano_contas p on p.id = c.pai_id
       where c.empresa_id = v_emp and c.situacao = any (v_sit) and (p_tipo is null or c.tipo = p_tipo)
         and (v_busca is null or c.codigo ilike '%' || v_busca || '%' or c.nome ilike '%' || v_busca || '%')
    ) x;
  perform ilab_interno.registrar_emissao('plano_contas', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit), 'tipo', p_tipo)), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(codigo text, nome text, tipo text, conta_principal text, operacao text, taxa text, situacao text);
end $$;
revoke execute on function ilab.exportar_plano_contas(text, text[], text) from public, anon;
grant execute on function ilab.exportar_plano_contas(text, text[], text) to authenticated;

create function ilab.exportar_locais_fisicos(p_busca text default null, p_situacoes text[] default null, p_unidade uuid default null)
returns table (nome text, unidade text, centro_custo text, responsavel text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.locais_fisicos', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar locais físicos.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.unidade, x.nome), '[]'::jsonb) into v_n, v_dados
    from (
      select l.nome, p.razao_social as unidade, coalesce(c.descricao, '') as centro_custo, coalesce(r.nome, '') as responsavel, l.situacao
        from ilab.locais_fisicos l
        join ilab.pessoas_juridicas p on p.id = l.unidade_id
        left join ilab.centros_custo c on c.id = l.centro_custo_id
        left join ilab.profissionais r on r.id = l.responsavel_id
       where l.empresa_id = v_emp and l.situacao = any (v_sit) and (p_unidade is null or l.unidade_id = p_unidade)
         and (v_busca is null or l.nome ilike '%' || v_busca || '%')
    ) x;
  perform ilab_interno.registrar_emissao('locais_fisicos', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit), 'unidade', p_unidade)), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(nome text, unidade text, centro_custo text, responsavel text, situacao text);
end $$;
revoke execute on function ilab.exportar_locais_fisicos(text, text[], uuid) from public, anon;
grant execute on function ilab.exportar_locais_fisicos(text, text[], uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- As funções genéricas (reescritas por inteiro; texto vigente mais as linhas novas)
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
    when 'bens'                    then 'cadastros.bens'
    when 'bem_ambientes'           then 'cadastros.bens'
    when 'categorias_bem'          then 'cadastros.categorias_bem'
    when 'categorias_bem_manutencao' then 'cadastros.categorias_bem'
    when 'plano_contas'            then 'cadastros.plano_contas'
    when 'locais_fisicos'          then 'cadastros.locais_fisicos'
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
    when 'bens'                   then array['descricao', 'patrimonio', 'modelo', 'numero_serie', 'categoria_id', 'fabricante_id', 'fabricante_outro',
      'fornecedor_id', 'local_id', 'mobilidade', 'capacidade_producao', 'data_fabricacao', 'data_inicio_operacao', 'data_fim_operacao']
    when 'categorias_bem'         then array['nome']
    when 'categorias_bem_manutencao' then array['categoria_id', 'tipo_manutencao_id']
    when 'bem_ambientes'          then array['bem_id', 'ambiente_id']
    when 'plano_contas'           then array['nome', 'operacao', 'taxa']
    when 'locais_fisicos'         then array['nome', 'unidade_id', 'centro_custo_id', 'responsavel_id']
    when 'kb_documentos'          then array['titulo', 'legenda', 'tipo', 'origem', 'confidencialidade', 'data_fonte', 'identificacao_oficial', 'consultado_em', 'situacao_lida']
  end
$$;

notify pgrst, 'reload schema';
