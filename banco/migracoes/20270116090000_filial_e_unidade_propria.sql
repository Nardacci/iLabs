-- Migração 47: Filial e unidade própria da pessoa jurídica (Principal, fatia P6; AR-PJF-01 v0.2).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
-- A filial é uma pessoa jurídica com CNPJ da mesma raiz da matriz; "unidade própria" é um papel novo;
-- local físico só aceita unidade própria. Nenhuma tabela nova.

-- ---------------------------------------------------------------------------
-- 1. Coluna da matriz e papel novo
-- ---------------------------------------------------------------------------
alter table ilab.pessoas_juridicas add column matriz_id uuid;
alter table ilab.pessoas_juridicas
  add constraint pessoas_juridicas_matriz_fk foreign key (matriz_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id);
create index pessoas_juridicas_matriz on ilab.pessoas_juridicas (matriz_id) where matriz_id is not null;

do $$
declare v_nome text;
begin
  select c.conname into v_nome from pg_constraint c
   where c.conrelid = 'ilab.pessoas_juridicas'::regclass and c.contype = 'c' and pg_get_constraintdef(c.oid) like '%fabricante%';
  if v_nome is not null then execute format('alter table ilab.pessoas_juridicas drop constraint %I', v_nome); end if;
end $$;
alter table ilab.pessoas_juridicas
  add constraint pessoas_juridicas_tipos_check
  check (tipos <@ array['fornecedor', 'fabricante', 'transportadora', 'cliente', 'laboratorio', 'unidade_propria']);

-- ---------------------------------------------------------------------------
-- 2. Regras da matriz e da unidade própria (roda depois da regra principal, com o CNPJ já normalizado)
-- ---------------------------------------------------------------------------
create function ilab_interno.validar_matriz_pj() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_m_sit text;
  v_m_mat uuid;
  v_m_cnpj text;
  v_n     integer;
begin
  if new.matriz_id is not null and (tg_op = 'INSERT' or new.matriz_id is distinct from old.matriz_id) then
    if new.matriz_id = new.id then raise exception 'A pessoa jurídica não pode ser matriz de si mesma.'; end if;
    select m.situacao, m.matriz_id, m.cnpj into v_m_sit, v_m_mat, v_m_cnpj
      from ilab.pessoas_juridicas m where m.id = new.matriz_id and m.empresa_id = new.empresa_id;
    if v_m_sit is distinct from 'ativo' then raise exception 'A matriz escolhida não existe, está inativa ou é de outra empresa.'; end if;
    if v_m_mat is not null then raise exception 'Uma filial não pode ser matriz de outra: escolha a matriz principal.'; end if;
    if tg_op = 'UPDATE' and exists (select 1 from ilab.pessoas_juridicas f where f.matriz_id = new.id and f.empresa_id = new.empresa_id) then
      raise exception 'Esta pessoa jurídica já tem filiais; ela não pode passar a ser filial.';
    end if;
  end if;
  if new.matriz_id is not null and (tg_op = 'INSERT' or new.matriz_id is distinct from old.matriz_id or new.cnpj is distinct from old.cnpj) then
    if v_m_cnpj is null then
      select m.cnpj into v_m_cnpj from ilab.pessoas_juridicas m where m.id = new.matriz_id and m.empresa_id = new.empresa_id;
    end if;
    if left(new.cnpj, 8) is distinct from left(v_m_cnpj, 8) then
      raise exception 'O CNPJ da filial deve ter a mesma raiz do CNPJ da matriz (8 primeiros caracteres).';
    end if;
  end if;
  if tg_op = 'UPDATE' then
    if old.situacao = 'ativo' and new.situacao <> 'ativo'
       and exists (select 1 from ilab.pessoas_juridicas f where f.matriz_id = new.id and f.empresa_id = new.empresa_id and f.situacao = 'ativo') then
      raise exception 'Não é possível inativar: há filiais ativas ligadas a esta matriz.';
    end if;
    if old.situacao <> 'ativo' and new.situacao = 'ativo' and new.matriz_id is not null
       and not exists (select 1 from ilab.pessoas_juridicas m where m.id = new.matriz_id and m.empresa_id = new.empresa_id and m.situacao = 'ativo') then
      raise exception 'Não é possível reativar: a matriz está inativa.';
    end if;
    if 'unidade_propria' = any (old.tipos) and not ('unidade_propria' = any (new.tipos)) then
      select count(*)::integer into v_n from ilab.locais_fisicos l
       where l.unidade_id = old.id and l.empresa_id = old.empresa_id and l.situacao = 'ativo';
      if v_n > 0 then raise exception 'Não é possível retirar o papel Unidade própria: há % local(is) físico(s) ativo(s) nesta unidade.', v_n; end if;
    end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_matriz_pj() from public, anon, authenticated;
create trigger pessoas_juridicas_valida_matriz before insert or update on ilab.pessoas_juridicas
  for each row execute function ilab_interno.validar_matriz_pj();

-- ---------------------------------------------------------------------------
-- 3. Local físico só aceita unidade própria (função reescrita por inteiro; só o trecho da unidade mudou)
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.validar_local_fisico() returns trigger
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
    select p.situacao into v_sit from ilab.pessoas_juridicas p
     where p.id = new.unidade_id and p.empresa_id = new.empresa_id and 'unidade_propria' = any (p.tipos);
    if v_sit is distinct from 'ativo' then raise exception 'A unidade escolhida não existe, está inativa ou não é unidade própria.'; end if;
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
-- 4. Gravação da pessoa jurídica (reescrita por inteiro; só a lista de campos aceitos ganhou matriz_id)
-- ---------------------------------------------------------------------------
create or replace function ilab.salvar_pessoa_juridica(p_id uuid, p_dados jsonb, p_enderecos jsonb, p_contatos jsonb, p_motivo text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp    uuid := ilab_interno.empresa_atual();
  v_editav text[] := array['cnpj', 'razao_social', 'nome_fantasia', 'tipos', 'inscricao_estadual', 'inscricao_municipal', 'site', 'matriz_id'];
  v_dados  jsonb := coalesce(p_dados, '{}'::jsonb);
  v_chaves text[];
  v_chave  text;
  v_cols   text;
  v_vals   text;
  v_id     uuid := p_id;
  v_atual  text;
  v_antes  jsonb;
  v_depois jsonb;
  v_mudou  boolean := false;
  v_cnpj   text;
  v_dup    text;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.pessoas_juridicas', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para esta ação.';
  end if;
  if jsonb_typeof(v_dados) <> 'object' then raise exception 'Dados inválidos.'; end if;
  if p_enderecos is not null and jsonb_typeof(p_enderecos) <> 'array' then raise exception 'Dados inválidos.'; end if;
  if p_contatos is not null and jsonb_typeof(p_contatos) <> 'array' then raise exception 'Dados inválidos.'; end if;
  select array_agg(k) into v_chaves from jsonb_object_keys(v_dados) k;
  foreach v_chave in array coalesce(v_chaves, array[]::text[]) loop
    if not (v_chave = any (v_editav)) then raise exception 'O campo "%" não pode ser gravado.', v_chave; end if;
  end loop;
  if p_id is not null then perform ilab_interno.exigir_motivo(p_motivo); end if;

  if p_id is not null then
    select situacao, to_jsonb(t) into v_atual, v_antes from ilab.pessoas_juridicas t where id = p_id and empresa_id = v_emp;
    if v_atual is null then raise exception 'Registro não encontrado.'; end if;
    if v_atual = 'excluido' then raise exception 'Cadastro excluído não se altera. Restaure antes (exige função própria).'; end if;
  end if;

  if v_dados ? 'cnpj' then
    v_cnpj := upper(regexp_replace(coalesce(v_dados ->> 'cnpj', ''), '[^0-9A-Za-z]', '', 'g'));
    select razao_social into v_dup from ilab.pessoas_juridicas where empresa_id = v_emp and cnpj = v_cnpj and id is distinct from p_id limit 1;
    if v_dup is not null then raise exception 'Já existe uma pessoa jurídica com este CNPJ: %.', v_dup; end if;
  end if;

  begin
    if p_id is null then
      select string_agg(format('%I', k), ', '), string_agg(format('r.%I', k), ', ') into v_cols, v_vals from jsonb_object_keys(v_dados) k;
      if v_cols is null then raise exception 'Preencha os dados da pessoa jurídica.'; end if;
      execute format('insert into ilab.pessoas_juridicas (%s) select %s from jsonb_populate_record(null::ilab.pessoas_juridicas, $1) r returning id', v_cols, v_vals)
        into v_id using v_dados;
    else
      perform ilab_interno.definir_motivo(btrim(p_motivo));
      perform set_config('ilab.alteracao_via_funcao', '1', true);
      select string_agg(format('%I', k), ', '), string_agg(format('r.%I', k), ', ') into v_cols, v_vals from jsonb_object_keys(v_dados) k;
      if v_cols is not null then
        execute format('update ilab.pessoas_juridicas t set (%s) = (select %s from jsonb_populate_record(null::ilab.pessoas_juridicas, $1) r) where t.id = $2 and t.empresa_id = $3', v_cols, v_vals)
          using v_dados, p_id, v_emp;
        select to_jsonb(t) into v_depois from ilab.pessoas_juridicas t where id = p_id;
        v_mudou := (v_depois - 'atualizado_em' - 'atualizado_por') is distinct from (v_antes - 'atualizado_em' - 'atualizado_por');
      end if;
    end if;
  exception when unique_violation then
    raise exception 'Já existe uma pessoa jurídica com este CNPJ.';
  end;

  if p_enderecos is not null then
    if ilab_interno.sincronizar_itens_pj('pessoa_juridica_enderecos', v_id, v_emp, p_enderecos,
         array['tipo', 'cep', 'logradouro', 'numero', 'complemento', 'bairro', 'municipio', 'uf'], p_motivo) then v_mudou := true; end if;
  end if;
  if p_contatos is not null then
    if ilab_interno.sincronizar_itens_pj('pessoa_juridica_contatos', v_id, v_emp, p_contatos,
         array['nome', 'funcao', 'email', 'telefone'], p_motivo) then v_mudou := true; end if;
  end if;

  -- fornecedor e transportadora ativos precisam de um contato com e-mail ou telefone
  if exists (select 1 from ilab.pessoas_juridicas p where p.id = v_id and p.situacao = 'ativo' and p.tipos && array['fornecedor', 'transportadora'])
     and not exists (select 1 from ilab.pessoa_juridica_contatos c where c.pessoa_juridica_id = v_id and c.ativo) then
    raise exception 'Informe pelo menos um contato com e-mail ou telefone.';
  end if;

  if p_id is not null then
    if not v_mudou then raise exception 'Nada mudou.'; end if;   -- desfaz tudo
    perform set_config('ilab.alteracao_via_funcao', '', true);
    perform ilab_interno.definir_motivo('');
  end if;
  return v_id;
end $$;
revoke execute on function ilab.salvar_pessoa_juridica(uuid, jsonb, jsonb, jsonb, text) from public, anon;
grant execute on function ilab.salvar_pessoa_juridica(uuid, jsonb, jsonb, jsonb, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Exportação com a coluna Matriz e o filtro de vínculo (filiais ou matrizes)
-- ---------------------------------------------------------------------------
drop function ilab.exportar_pessoas_juridicas(text, text[], text);
create function ilab.exportar_pessoas_juridicas(p_busca text default null, p_situacoes text[] default null, p_papel text default null, p_vinculo text default null)
returns table (codigo text, razao_social text, nome_fantasia text, cnpj text, papeis text, matriz text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(btrim(coalesce(p_busca, '')), '');
  v_dig   text := nullif(upper(regexp_replace(coalesce(p_busca, ''), '[^0-9A-Za-z]', '', 'g')), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.pessoas_juridicas', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar pessoas jurídicas.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  if p_papel is not null and not (p_papel = any (array['fornecedor', 'fabricante', 'transportadora', 'cliente', 'laboratorio', 'unidade_propria'])) then
    raise exception 'Papel inválido.';
  end if;
  if p_vinculo is not null and p_vinculo not in ('filiais', 'matrizes') then raise exception 'Vínculo inválido.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(b) order by b.razao_social), '[]'::jsonb) into v_n, v_dados
    from (
      select p.codigo, p.razao_social, p.nome_fantasia, p.cnpj, array_to_string(p.tipos, ', ') as papeis,
             m.razao_social as matriz, p.situacao
        from ilab.pessoas_juridicas p
        left join ilab.pessoas_juridicas m on m.id = p.matriz_id and m.empresa_id = p.empresa_id
       where p.empresa_id = v_emp
         and p.situacao = any (v_sit)
         and (p_papel is null or p_papel = any (p.tipos))
         and (p_vinculo is null
              or (p_vinculo = 'filiais' and p.matriz_id is not null)
              or (p_vinculo = 'matrizes' and p.matriz_id is null))
         and (v_busca is null
              or p.codigo ilike '%' || replace(replace(v_busca, '%', ''), '_', '') || '%'
              or p.razao_social ilike '%' || replace(replace(v_busca, '%', ''), '_', '') || '%'
              or coalesce(p.nome_fantasia, '') ilike '%' || replace(replace(v_busca, '%', ''), '_', '') || '%'
              or (v_dig is not null and p.cnpj like '%' || v_dig || '%'))
    ) b;
  perform ilab_interno.registrar_emissao('pessoas_juridicas', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit), 'papel', p_papel, 'vinculo', p_vinculo)), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(
    codigo text, razao_social text, nome_fantasia text, cnpj text, papeis text, matriz text, situacao text);
end $$;
revoke execute on function ilab.exportar_pessoas_juridicas(text, text[], text, text) from public, anon;
grant execute on function ilab.exportar_pessoas_juridicas(text, text[], text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Função genérica de campos editáveis (reescrita por inteiro; pessoas_juridicas ganhou matriz_id)
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.colunas_editaveis(p_tabela text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'        then array['sigla', 'nome', 'grandeza']
    when 'pessoas_juridicas'      then array['cnpj', 'razao_social', 'nome_fantasia', 'tipos', 'inscricao_estadual', 'inscricao_municipal', 'site', 'matriz_id']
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
