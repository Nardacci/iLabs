-- iLabs, nova versão. Migração 68: Produto completo, 6ª fatia (PRD-6): estrutura (fórmula) informada junto com o produto novo.
-- APLICADA no Supabase em 01/01/2027 (autorizada pelo responsável). Testes: banco/testes/testes_produto_com_estrutura.mjs.
--
-- Origem: pedido do responsável em 01/01/2027: no cadastro de Produto novo, a aba "Estrutura e fórmula" deve permitir incluir
-- um ou mais itens com a quantidade e mostrá-los numa grade, antes de gravar.
--
--  1. ilab.salvar_material aceita, só na inclusão, a chave especial "estrutura" em p_dados:
--     {quantidade_base, rendimento_min, rendimento_max, itens: [...]} (os itens seguem o formato de salvar_composicao).
--  2. A estrutura vira uma composição em rascunho, na mesma transação. Toda a conferência continua em salvar_composicao (permissão,
--     tipo, itens ativos, ciclo, excesso, percentuais). Se ela recusar, o produto também não é gravado.
--  3. Na alteração de produto já gravado a chave é recusada: a fórmula tem versão e aprovação próprias (tela de composições).
-- Limite: a composição nasce em rascunho; enviar para aprovação continua na tela de composições.

create or replace function ilab.salvar_material(p_id uuid, p_dados jsonb, p_extensao jsonb, p_fornecedores jsonb, p_motivo text)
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
  v_med     ilab.materiais_medicamento;
  v_falta   text[];
  v_alm     jsonb;
  v_cod     jsonb;
  v_aid     uuid;
  v_aids    uuid[] := array[]::uuid[];
  v_cids    uuid[] := array[]::uuid[];
  v_cr      record;
  v_m       ilab.materiais;
  v_est     jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.materiais', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para esta ação.';
  end if;
  if jsonb_typeof(v_dados) <> 'object' then raise exception 'Dados inválidos.'; end if;
  -- almoxarifados permitidos e códigos externos vêm junto, mas moram em tabelas próprias
  v_alm := v_dados -> 'almoxarifados_permitidos';
  v_cod := v_dados -> 'codigos_externos';
  v_est := v_dados -> 'estrutura';
  v_dados := v_dados - 'almoxarifados_permitidos' - 'codigos_externos' - 'estrutura';
  if v_est is not null and (p_id is not null or jsonb_typeof(v_est) <> 'object' or jsonb_typeof(v_est -> 'itens') is distinct from 'array') then
    raise exception 'Dados inválidos.';
  end if;
  if (v_alm is not null and jsonb_typeof(v_alm) <> 'array') or (v_cod is not null and jsonb_typeof(v_cod) <> 'array') then
    raise exception 'Dados inválidos.';
  end if;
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
    raise exception 'Já existe um material com este código, esta descrição ou este GTIN.';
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
  if v_alm is not null then
    v_aids := array[]::uuid[];
    for v_it in select e from jsonb_array_elements(v_alm) e loop
      begin
        v_aid := (v_it #>> '{}')::uuid;
      exception when others then
        raise exception 'Dados inválidos.';
      end;
      if v_aid = any (v_aids) then raise exception 'O mesmo almoxarifado foi escolhido duas vezes.'; end if;
      if not exists (select 1 from ilab.almoxarifados a where a.id = v_aid and a.empresa_id = v_emp and a.situacao = 'ativo') then
        raise exception 'Almoxarifado não encontrado ou inativo.';
      end if;
      v_aids := v_aids || v_aid;
      select x.id, x.situacao into v_cr from ilab.material_almoxarifados x
       where x.material_id = v_id and x.almoxarifado_id = v_aid and x.situacao <> 'excluido';
      if v_cr.id is null then
        insert into ilab.material_almoxarifados (empresa_id, material_id, almoxarifado_id) values (v_emp, v_id, v_aid);
        v_mudou := true;
      elsif v_cr.situacao = 'inativo' then
        perform set_config('ilab.situacao_via_funcao', '1', true);
        update ilab.material_almoxarifados set situacao = 'ativo' where id = v_cr.id;
        perform set_config('ilab.situacao_via_funcao', '', true);
        v_mudou := true;
      end if;
    end loop;
    perform set_config('ilab.situacao_via_funcao', '1', true);
    update ilab.material_almoxarifados set situacao = 'inativo'
     where material_id = v_id and empresa_id = v_emp and situacao = 'ativo' and not (almoxarifado_id = any (v_aids));
    get diagnostics v_n = row_count;
    perform set_config('ilab.situacao_via_funcao', '', true);
    if v_n > 0 then v_mudou := true; end if;
  end if;

  if v_cod is not null then
    v_cids := array[]::uuid[];
    for v_it in select e from jsonb_array_elements(v_cod) e loop
      if jsonb_typeof(v_it) <> 'object' then raise exception 'Dados inválidos.'; end if;
      for v_chave in select k from jsonb_object_keys(v_it) k loop
        if v_chave not in ('sistema', 'codigo') then raise exception 'O campo "%" não pode ser gravado.', v_chave; end if;
      end loop;
      if char_length(btrim(coalesce(v_it ->> 'sistema', ''))) not between 2 and 40
         or char_length(btrim(coalesce(v_it ->> 'codigo', ''))) not between 1 and 60 then
        raise exception 'Informe o sistema (2 a 40 caracteres) e o código (1 a 60 caracteres) de cada código externo.';
      end if;
      select x.id, x.situacao into v_cr from ilab.material_codigos_externos x
       where x.material_id = v_id and lower(x.sistema) = lower(btrim(v_it ->> 'sistema')) and x.codigo = btrim(v_it ->> 'codigo') and x.situacao <> 'excluido';
      if v_cr.id is null then
        insert into ilab.material_codigos_externos (empresa_id, material_id, sistema, codigo)
          values (v_emp, v_id, btrim(v_it ->> 'sistema'), btrim(v_it ->> 'codigo')) returning id into v_iid;
        v_mudou := true;
      else
        v_iid := v_cr.id;
        if v_cr.situacao = 'inativo' then
          perform set_config('ilab.situacao_via_funcao', '1', true);
          update ilab.material_codigos_externos set situacao = 'ativo' where id = v_iid;
          perform set_config('ilab.situacao_via_funcao', '', true);
          v_mudou := true;
        end if;
      end if;
      if v_iid = any (v_cids) then raise exception 'O mesmo código externo foi informado duas vezes.'; end if;
      v_cids := v_cids || v_iid;
    end loop;
    perform set_config('ilab.situacao_via_funcao', '1', true);
    update ilab.material_codigos_externos set situacao = 'inativo'
     where material_id = v_id and empresa_id = v_emp and situacao = 'ativo' and not (id = any (v_cids));
    get diagnostics v_n = row_count;
    perform set_config('ilab.situacao_via_funcao', '', true);
    if v_n > 0 then v_mudou := true; end if;
  end if;

  if v_msit = 'ativo' then
    v_falta := ilab_interno.faltas_do_material(v_id);
    if coalesce(cardinality(v_falta), 0) > 0 then
      raise exception 'O material precisa de: %.', array_to_string(v_falta, '; ');
    end if;
  end if;

  -- 5) a estrutura (fórmula) informada na inclusão nasce como rascunho, na mesma transação: se a fórmula for recusada, o produto também não é gravado
  if v_est is not null and jsonb_array_length(v_est -> 'itens') > 0 then
    begin
      perform ilab.salvar_composicao(null, null, v_id, (v_est ->> 'quantidade_base')::numeric,
        (v_est ->> 'rendimento_min')::numeric, (v_est ->> 'rendimento_max')::numeric, null, v_est -> 'itens');
    exception when invalid_text_representation or numeric_value_out_of_range then
      raise exception 'Confira a quantidade-base e os rendimentos da estrutura.';
    end;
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

notify pgrst, 'reload schema';
