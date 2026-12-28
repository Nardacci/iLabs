-- iLabs, nova versão. Migração 30: gravação do material "tudo ou nada" e exportações de Material e Classificação do material.
-- APLICADA no Supabase em 29/12/2026, com autorização do responsável (nome lá: salvar_material_e_exportacoes). Testes: banco/testes/testes_salvar_material.mjs.
--
-- Origem: docs/roadmap/requisitos-material-e-classificacao.md (AR-MA-01, 29/12/2026) e as decisões D-MA-01 a 06,
-- aprovadas pelo responsável em 29/12/2026.
--  1. ilab.salvar_material(id, dados, extensão, fornecedores, motivo): grava o material, os dados do seu tipo (insumo,
--     medicamento ou embalagem) e os fornecedores numa transação só. Qualquer falha desfaz tudo (RF-MA-012, RNF-MA-003).
--     Cobre a lacuna que as regras por tabela deixavam: insumo ativo sem DCB, produto acabado sem os dados de medicamento
--     e embalagem sem acondicionamento/apresentação não entram mais ("sem material pela metade").
--  2. ilab.exportar_materiais e ilab.exportar_classificacoes_material (permissão "imprimir", registradas na auditoria).
-- As funções genéricas (funcao_do_cadastro, colunas_editaveis) NÃO mudam nesta migração.

-- ---------------------------------------------------------------------------
-- 1. Salvar o material inteiro
-- ---------------------------------------------------------------------------
create function ilab.salvar_material(p_id uuid, p_dados jsonb, p_extensao jsonb, p_fornecedores jsonb, p_motivo text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp     uuid := ilab_interno.empresa_atual();
  v_editav  text[] := ilab_interno.colunas_editaveis('materiais');
  v_dados   jsonb := coalesce(p_dados, '{}'::jsonb);
  v_chaves  text[];
  v_chave   text;
  v_cols    text;
  v_vals    text;
  v_id      uuid := p_id;
  v_atual   text;
  v_antes   jsonb;
  v_depois  jsonb;
  v_mudou   boolean := false;
  v_tipo    text;
  v_msit    text;
  v_tab     text;
  v_ext     jsonb := p_extensao;
  v_eid     uuid;
  v_eantes  jsonb;
  v_it      jsonb;
  v_iid     uuid;
  v_ids     uuid[] := array[]::uuid[];
  v_pj      uuid;
  v_papel   text;
  v_forn    record;
  v_n       integer;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.materiais', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para esta ação.';
  end if;
  if jsonb_typeof(v_dados) <> 'object' then raise exception 'Dados inválidos.'; end if;
  if v_ext is not null and jsonb_typeof(v_ext) <> 'object' then raise exception 'Dados inválidos.'; end if;
  if p_fornecedores is not null and jsonb_typeof(p_fornecedores) <> 'array' then raise exception 'Dados inválidos.'; end if;
  select array_agg(k) into v_chaves from jsonb_object_keys(v_dados) k;
  foreach v_chave in array coalesce(v_chaves, array[]::text[]) loop
    if not (v_chave = any (v_editav)) then raise exception 'O campo "%" não pode ser gravado.', v_chave; end if;
  end loop;
  if p_id is not null then perform ilab_interno.exigir_motivo(p_motivo); end if;

  if p_id is not null then
    select situacao, to_jsonb(t) into v_atual, v_antes from ilab.materiais t where id = p_id and empresa_id = v_emp;
    if v_atual is null then raise exception 'Registro não encontrado.'; end if;
    if v_atual = 'excluido' then raise exception 'Cadastro excluído não se altera. Restaure antes (exige função própria).'; end if;
    perform ilab_interno.definir_motivo(btrim(p_motivo));
    perform set_config('ilab.alteracao_via_funcao', '1', true);
  end if;

  -- 1) o material
  begin
    select string_agg(format('%I', k), ', '), string_agg(format('r.%I', k), ', ') into v_cols, v_vals from jsonb_object_keys(v_dados) k;
    if p_id is null then
      if v_cols is null then raise exception 'Preencha os dados do material.'; end if;
      execute format('insert into ilab.materiais (%s) select %s from jsonb_populate_record(null::ilab.materiais, $1) r returning id', v_cols, v_vals)
        into v_id using v_dados;
      v_mudou := true;
    elsif v_cols is not null then
      execute format('update ilab.materiais t set (%s) = (select %s from jsonb_populate_record(null::ilab.materiais, $1) r) where t.id = $2 and t.empresa_id = $3', v_cols, v_vals)
        using v_dados, p_id, v_emp;
      select to_jsonb(t) into v_depois from ilab.materiais t where id = p_id;
      v_mudou := (v_depois - 'atualizado_em' - 'atualizado_por') is distinct from (v_antes - 'atualizado_em' - 'atualizado_por');
    end if;
  exception when unique_violation then
    raise exception 'Já existe um material com este código ou esta descrição.';
  end;

  select tipo, situacao into v_tipo, v_msit from ilab.materiais where id = v_id;
  v_tab := case v_tipo
    when 'insumo_ativo' then 'materiais_insumo' when 'excipiente' then 'materiais_insumo'
    when 'produto_acabado' then 'materiais_medicamento'
    when 'embalagem_primaria' then 'materiais_embalagem' when 'embalagem_secundaria' then 'materiais_embalagem' end;

  -- 2) os dados do tipo (insumo, medicamento ou embalagem)
  if v_ext is not null and v_ext <> '{}'::jsonb then
    if v_tab is null then raise exception 'Este tipo de material não tem dados complementares.'; end if;
    select array_agg(k) into v_chaves from jsonb_object_keys(v_ext) k;
    foreach v_chave in array coalesce(v_chaves, array[]::text[]) loop
      if not (v_chave = any (ilab_interno.colunas_editaveis(v_tab))) then raise exception 'O campo "%" não pode ser gravado.', v_chave; end if;
    end loop;
    execute format('select id, to_jsonb(t) from ilab.%I t where t.material_id = $1 and t.empresa_id = $2 and t.situacao <> ''excluido''', v_tab)
      into v_eid, v_eantes using v_id, v_emp;
    select string_agg(format('%I', k), ', '), string_agg(format('r.%I', k), ', ') into v_cols, v_vals from jsonb_object_keys(v_ext) k;
    if v_eid is null then
      execute format('insert into ilab.%I (empresa_id, material_id, %s) select $1, $2, %s from jsonb_populate_record(null::ilab.%I, $3) r', v_tab, v_cols, v_vals, v_tab)
        using v_emp, v_id, v_ext;
      v_mudou := true;
    else
      execute format('update ilab.%I t set (%s) = (select %s from jsonb_populate_record(null::ilab.%I, $1) r) where t.id = $2', v_tab, v_cols, v_vals, v_tab)
        using v_ext, v_eid;
      execute format('select to_jsonb(t) from ilab.%I t where t.id = $1', v_tab) into v_depois using v_eid;
      if (v_depois - 'atualizado_em' - 'atualizado_por') is distinct from (v_eantes - 'atualizado_em' - 'atualizado_por') then v_mudou := true; end if;
    end if;
  end if;

  -- 3) os fornecedores e fabricantes (o item com id é alterado, o sem id entra ou reativa, o que não veio fica inativo)
  if p_fornecedores is not null then
    for v_it in select e from jsonb_array_elements(p_fornecedores) e loop
      if jsonb_typeof(v_it) <> 'object' then raise exception 'Dados inválidos.'; end if;
      for v_chave in select k from jsonb_object_keys(v_it) k loop
        if v_chave not in ('id', 'pessoa_juridica_id', 'papel', 'codigo_no_fornecedor') then raise exception 'O campo "%" não pode ser gravado.', v_chave; end if;
      end loop;
      v_iid := nullif(v_it ->> 'id', '')::uuid;
      if v_iid is null then
        v_pj := nullif(v_it ->> 'pessoa_juridica_id', '')::uuid;
        v_papel := v_it ->> 'papel';
        if v_pj is null or v_papel is null then raise exception 'Informe a pessoa jurídica e o papel (fornecedor ou fabricante).'; end if;
        select f.id, f.situacao, f.codigo_no_fornecedor into v_forn from ilab.materiais_fornecedores f
         where f.material_id = v_id and f.empresa_id = v_emp and f.pessoa_juridica_id = v_pj and f.papel = v_papel and f.situacao <> 'excluido';
        if v_forn.id is null then
          insert into ilab.materiais_fornecedores (empresa_id, material_id, pessoa_juridica_id, papel, codigo_no_fornecedor)
            values (v_emp, v_id, v_pj, v_papel, nullif(btrim(coalesce(v_it ->> 'codigo_no_fornecedor', '')), ''))
            returning id into v_iid;
          v_mudou := true;
        else
          v_iid := v_forn.id;
          if v_forn.situacao = 'inativo' then
            perform set_config('ilab.situacao_via_funcao', '1', true);
            update ilab.materiais_fornecedores set situacao = 'ativo' where id = v_iid;
            perform set_config('ilab.situacao_via_funcao', '', true);
            v_mudou := true;
          end if;
          if v_it ? 'codigo_no_fornecedor'
             and nullif(btrim(coalesce(v_it ->> 'codigo_no_fornecedor', '')), '') is distinct from v_forn.codigo_no_fornecedor then
            update ilab.materiais_fornecedores set codigo_no_fornecedor = nullif(btrim(coalesce(v_it ->> 'codigo_no_fornecedor', '')), '') where id = v_iid;
            v_mudou := true;
          end if;
        end if;
      else
        select f.codigo_no_fornecedor into v_forn from ilab.materiais_fornecedores f
         where f.id = v_iid and f.material_id = v_id and f.empresa_id = v_emp and f.situacao = 'ativo';
        if not found then raise exception 'O vínculo informado não pertence a este material ou já foi retirado.'; end if;
        if v_it ? 'codigo_no_fornecedor'
           and nullif(btrim(coalesce(v_it ->> 'codigo_no_fornecedor', '')), '') is distinct from v_forn.codigo_no_fornecedor then
          update ilab.materiais_fornecedores set codigo_no_fornecedor = nullif(btrim(coalesce(v_it ->> 'codigo_no_fornecedor', '')), '') where id = v_iid;
          v_mudou := true;
        end if;
      end if;
      v_ids := v_ids || v_iid;
    end loop;
    perform set_config('ilab.situacao_via_funcao', '1', true);
    update ilab.materiais_fornecedores set situacao = 'inativo'
     where material_id = v_id and empresa_id = v_emp and situacao = 'ativo' and not (id = any (v_ids));
    get diagnostics v_n = row_count;
    perform set_config('ilab.situacao_via_funcao', '', true);
    if v_n > 0 then v_mudou := true; end if;
  end if;

  -- 4) o que o tipo exige (não se grava material pela metade)
  if v_msit = 'ativo' then
    if v_tipo = 'insumo_ativo' and not exists (select 1 from ilab.materiais_insumo e where e.material_id = v_id and e.situacao = 'ativo'
                                                 and nullif(btrim(coalesce(e.dcb, '')), '') is not null) then
      raise exception 'O insumo ativo precisa da DCB (nome oficial da substância).';
    end if;
    if v_tipo = 'produto_acabado' and not exists (select 1 from ilab.materiais_medicamento e where e.material_id = v_id and e.situacao = 'ativo') then
      raise exception 'O produto acabado precisa dos dados de medicamento: registro na ANVISA e validade, ou notificação simplificada.';
    end if;
    if v_tipo in ('embalagem_primaria', 'embalagem_secundaria')
       and not exists (select 1 from ilab.materiais_embalagem e where e.material_id = v_id and e.situacao = 'ativo') then
      raise exception 'A embalagem precisa de acondicionamento ou de apresentação.';
    end if;
  end if;

  if p_id is not null then
    if not v_mudou then raise exception 'Nada mudou.'; end if;   -- desfaz tudo
    perform set_config('ilab.alteracao_via_funcao', '', true);
    perform ilab_interno.definir_motivo('');
  end if;
  return v_id;
end $$;
revoke execute on function ilab.salvar_material(uuid, jsonb, jsonb, jsonb, text) from public, anon;
grant execute on function ilab.salvar_material(uuid, jsonb, jsonb, jsonb, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Exportações (os mesmos filtros da lista; permissão "imprimir"; registradas)
-- ---------------------------------------------------------------------------
create function ilab.exportar_materiais(p_busca text default null, p_situacoes text[] default null,
                                        p_tipo text default null, p_classificacao uuid default null)
returns table (codigo text, descricao text, tipo text, unidade text, classificacao text, ncm text,
               controla_lote text, controla_validade text, refrigerado text, condicao_armazenagem text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.materiais', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar materiais.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(b) order by b.codigo), '[]'::jsonb) into v_n, v_dados
    from (select m.codigo, m.descricao, m.tipo, u.sigla as unidade, coalesce(c.nome, '') as classificacao, coalesce(m.ncm, '') as ncm,
                 case when m.controla_lote then 'Sim' else 'Não' end as controla_lote,
                 case when m.controla_validade then 'Sim' else 'Não' end as controla_validade,
                 case when m.refrigerado then 'Sim' else 'Não' end as refrigerado,
                 coalesce(ca.nome, '') as condicao_armazenagem, m.situacao
            from ilab.materiais m
            join ilab.unidades_medida u on u.id = m.unidade_id
            left join ilab.classificacoes_material c on c.id = m.classificacao_id
            left join ilab.condicoes_armazenagem ca on ca.id = m.condicao_armazenagem_id
           where m.empresa_id = v_emp and m.situacao = any (v_sit)
             and (p_tipo is null or m.tipo = p_tipo) and (p_classificacao is null or m.classificacao_id = p_classificacao)
             and (v_busca is null or m.codigo ilike '%' || v_busca || '%' or m.descricao ilike '%' || v_busca || '%')) b;
  perform ilab_interno.registrar_emissao('materiais', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit), 'tipo', p_tipo, 'classificacao_id', p_classificacao)), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(
    codigo text, descricao text, tipo text, unidade text, classificacao text, ncm text,
    controla_lote text, controla_validade text, refrigerado text, condicao_armazenagem text, situacao text);
end $$;
revoke execute on function ilab.exportar_materiais(text, text[], text, uuid) from public, anon;
grant execute on function ilab.exportar_materiais(text, text[], text, uuid) to authenticated;

create function ilab.exportar_classificacoes_material(p_busca text default null, p_situacoes text[] default null)
returns table (codigo text, nome text, dentro_de text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.classificacoes_material', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar classificações do material.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(b) order by b.codigo), '[]'::jsonb) into v_n, v_dados
    from (select c.codigo, c.nome, coalesce(p.nome, '') as dentro_de, c.situacao
            from ilab.classificacoes_material c left join ilab.classificacoes_material p on p.id = c.pai_id
           where c.empresa_id = v_emp and c.situacao = any (v_sit)
             and (v_busca is null or c.codigo ilike '%' || v_busca || '%' or c.nome ilike '%' || v_busca || '%')) b;
  perform ilab_interno.registrar_emissao('classificacoes_material', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit))), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(codigo text, nome text, dentro_de text, situacao text);
end $$;
revoke execute on function ilab.exportar_classificacoes_material(text, text[]) from public, anon;
grant execute on function ilab.exportar_classificacoes_material(text, text[]) to authenticated;

notify pgrst, 'reload schema';
