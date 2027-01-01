-- iLabs, nova versão. Migração 66: Produto completo, 4ª fatia (AR-PRD-01, PRD-4): duplicar produto e pendências do produto.
-- APLICADA no Supabase em 01/01/2027 (autorizada pelo responsável). Testes: banco/testes/testes_produto_duplicar.mjs (3305 verificações do banco passaram).
--
-- Origem: docs/roadmap/analise-produto-item-legado.md (ponto 4 e 34; D-PRD-09).
--
--  1. materiais.origem_id: de qual produto este foi duplicado (rastro).
--  2. ilab_interno.faltas_do_material: UMA lista do que falta para o material poder estar ativo (a mesma regra vale ao salvar
--     e ao ativar; antes só valia ao salvar). Quem tenta ativar um material incompleto é recusado.
--  3. ilab.pendencias_do_produto: o que bloqueia a ativação e o que só é aviso (produto sem composição vigente, sem GTIN...).
--  4. ilab.duplicar_material: copia o produto (dados, extensão, fornecedores e almoxarifados permitidos), grava a origem e
--     deixa a cópia INATIVA ("rascunho": cadastros nascem ativos e só o material completo pode ser ativado) e sem registro na
--     ANVISA, sem GTIN e sem composição. Para isso a regra "registro ou notificação simplificada" passa a aceitar registro
--     ainda não informado (os dois campos vazios); o produto ativo continua exigindo o registro (regra acima).
-- Limites: a composição não é copiada (tem versão e aprovação próprias); os códigos externos não são copiados.

alter table ilab.materiais add column origem_id uuid;
alter table ilab.materiais add constraint materiais_origem_fk foreign key (origem_id, empresa_id) references ilab.materiais (id, empresa_id);

do $$
declare v_nome text;
begin
  select c.conname into v_nome from pg_constraint c
   where c.conrelid = 'ilab.materiais_medicamento'::regclass and c.contype = 'c'
     and pg_get_constraintdef(c.oid) like '%notificacao_simplificada OR%registro_anvisa IS NOT NULL%';
  if v_nome is null then raise exception 'Restrição de registro não encontrada.'; end if;
  execute format('alter table ilab.materiais_medicamento drop constraint %I', v_nome);
end $$;
alter table ilab.materiais_medicamento add constraint materiais_medicamento_registro_completo
  check (notificacao_simplificada or ((registro_anvisa is null) = (registro_validade is null)));

create function ilab_interno.exigir_registro_do_medicamento() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not new.notificacao_simplificada and (new.registro_anvisa is null or new.registro_validade is null)
     and exists (select 1 from ilab.materiais m where m.id = new.material_id and m.empresa_id = new.empresa_id and m.situacao = 'ativo') then
    raise exception 'O medicamento de um produto ativo precisa do registro na ANVISA e da validade do registro.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.exigir_registro_do_medicamento() from public, anon, authenticated;
create trigger materiais_medicamento_exige_registro before insert or update on ilab.materiais_medicamento
  for each row execute function ilab_interno.exigir_registro_do_medicamento();

create function ilab_interno.faltas_do_material(p_id uuid) returns text[]
language plpgsql stable security definer set search_path = '' as $$
declare
  m       ilab.materiais;
  v_med   ilab.materiais_medicamento;
  v_falta text[] := array[]::text[];
begin
  select * into m from ilab.materiais where id = p_id;
  if not found then return v_falta; end if;
  if m.exige_teor and m.grau_pureza_pct is null then
    v_falta := v_falta || 'grau de pureza esperado (o material exige teor)'::text;
  end if;
  if m.substancia_controlada and m.tipo_substancia_id is null then
    v_falta := v_falta || 'tipo de substância da Portaria 344 (a substância é controlada)'::text;
  end if;
  if m.almoxarifado_padrao_id is not null
     and exists (select 1 from ilab.material_almoxarifados x where x.material_id = m.id and x.situacao = 'ativo')
     and not exists (select 1 from ilab.material_almoxarifados x where x.material_id = m.id and x.situacao = 'ativo'
                      and x.almoxarifado_id = m.almoxarifado_padrao_id) then
    v_falta := v_falta || 'almoxarifado padrão entre os almoxarifados permitidos do produto'::text;
  end if;
  if m.tipo = 'insumo_ativo' and not exists (select 1 from ilab.materiais_insumo e where e.material_id = m.id and e.situacao = 'ativo'
                                               and nullif(btrim(coalesce(e.dcb, '')), '') is not null) then
    v_falta := v_falta || 'DCB (nome oficial da substância)'::text;
  end if;
  if m.tipo = 'produto_acabado' then
    select * into v_med from ilab.materiais_medicamento e where e.material_id = m.id and e.situacao = 'ativo';
    if not found then
      v_falta := v_falta || 'dados de medicamento (registro na ANVISA e validade, ou notificação simplificada)'::text;
    else
      v_falta := v_falta || array_remove(array[
        case when not v_med.notificacao_simplificada and (v_med.registro_anvisa is null or v_med.registro_validade is null)
             then 'registro na ANVISA e validade do registro' end,
        case when not v_med.notificacao_simplificada and v_med.data_registro is null then 'data do registro' end,
        case when v_med.classe_terapeutica_id is null then 'classe terapêutica' end,
        case when v_med.forma_farmaceutica_id is null then 'forma farmacêutica' end,
        case when v_med.via_administracao_id is null then 'via de administração' end,
        case when not (v_med.uso_adulto or v_med.uso_pediatrico) then 'uso adulto ou pediátrico' end,
        case when v_med.validade_produto_valor is null then 'validade do produto' end,
        case when v_med.restricao_venda_id is null then 'restrição de uso e venda' end,
        case when coalesce(cardinality(v_med.destinacoes), 0) = 0 then 'destinação' end,
        case when v_med.acondicionamento_id is null then 'acondicionamento' end,
        case when v_med.apresentacao_id is null then 'embalagem de apresentação' end,
        case when coalesce(cardinality(v_med.cuidados_conservacao), 0) = 0 then 'cuidados de conservação' end,
        case when m.classificacao_id is null then 'classificação' end
      ], null);
    end if;
  end if;
  if m.tipo in ('embalagem_primaria', 'embalagem_secundaria')
     and not exists (select 1 from ilab.materiais_embalagem e where e.material_id = m.id and e.situacao = 'ativo') then
    v_falta := v_falta || 'acondicionamento ou apresentação da embalagem'::text;
  end if;
  return v_falta;
end $$;
revoke execute on function ilab_interno.faltas_do_material(uuid) from public, anon, authenticated;

create or replace function ilab_interno.validar_material() returns trigger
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
  if tg_op = 'UPDATE' and new.situacao = 'ativo' and old.situacao <> 'ativo' then
    if coalesce(cardinality(ilab_interno.faltas_do_material(new.id)), 0) > 0 then
      raise exception 'Para ativar o material faltam: %.', array_to_string(ilab_interno.faltas_do_material(new.id), '; ');
    end if;
  end if;
  perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.tipo_substancia_id,
    case when tg_op = 'UPDATE' then old.tipo_substancia_id end, 'tipo_substancia', 'Tipo de substância');
  return new;
end $$;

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
begin
  if v_emp is null or not ilab_interno.pode('cadastros.materiais', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para esta ação.';
  end if;
  if jsonb_typeof(v_dados) <> 'object' then raise exception 'Dados inválidos.'; end if;
  -- almoxarifados permitidos e códigos externos vêm junto, mas moram em tabelas próprias
  v_alm := v_dados -> 'almoxarifados_permitidos';
  v_cod := v_dados -> 'codigos_externos';
  v_dados := v_dados - 'almoxarifados_permitidos' - 'codigos_externos';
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

  if p_id is not null then
    if not v_mudou then raise exception 'Nada mudou.'; end if;   -- desfaz tudo
    perform set_config('ilab.alteracao_via_funcao', '', true);
    perform ilab_interno.definir_motivo('');
  end if;
  return v_id;
end $$;
revoke execute on function ilab.salvar_material(uuid, jsonb, jsonb, jsonb, text) from public, anon;
grant execute on function ilab.salvar_material(uuid, jsonb, jsonb, jsonb, text) to authenticated;

create function ilab.pendencias_do_produto(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_emp    uuid := ilab_interno.empresa_atual();
  m        ilab.materiais;
  v_avisos text[] := array[]::text[];
begin
  if v_emp is null or not ilab_interno.pode('cadastros.materiais', 'consultar') then
    raise exception 'Você não tem permissão para esta ação.';
  end if;
  select * into m from ilab.materiais where id = p_id and empresa_id = v_emp;
  if not found then raise exception 'Registro não encontrado.'; end if;
  if m.tipo in ('produto_acabado', 'produto_intermediario')
     and not exists (select 1 from ilab.material_composicoes c where c.material_id = m.id and c.situacao = 'vigente') then
    v_avisos := v_avisos || 'Sem composição vigente: cadastre a fórmula e leve à aprovação.'::text;
  end if;
  if m.tipo = 'produto_acabado' and m.comercializado and m.gtin is null then
    v_avisos := v_avisos || 'Produto comercializado sem GTIN (código de barras).'::text;
  end if;
  if m.tipo in ('produto_acabado', 'produto_intermediario') and m.almoxarifado_padrao_id is null then
    v_avisos := v_avisos || 'Sem almoxarifado padrão.'::text;
  end if;
  if m.tipo in ('insumo_ativo', 'excipiente') and not exists (
       select 1 from ilab.materiais_fornecedores f where f.material_id = m.id and f.situacao = 'ativo' and f.papel = 'fornecedor') then
    v_avisos := v_avisos || 'Sem fornecedor cadastrado.'::text;
  end if;
  return jsonb_build_object(
    'bloqueiam', to_jsonb(ilab_interno.faltas_do_material(m.id)),
    'avisos', to_jsonb(v_avisos),
    'origem', (select jsonb_build_object('id', o.id, 'codigo', o.codigo, 'descricao', o.descricao)
                 from ilab.materiais o where o.id = m.origem_id and o.empresa_id = v_emp));
end $$;
revoke execute on function ilab.pendencias_do_produto(uuid) from public, anon;
grant execute on function ilab.pendencias_do_produto(uuid) to authenticated;

create function ilab_interno.copiar_filha_do_material(p_tabela text, p_origem uuid, p_novo uuid, p_excluir text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v_cols text;
begin
  select string_agg(format('%I', a.attname), ', ' order by a.attnum) into v_cols
    from pg_attribute a
   where a.attrelid = ('ilab.' || quote_ident(p_tabela))::regclass and a.attnum > 0 and not a.attisdropped and a.attgenerated = ''
     and a.attname <> all (array['id', 'empresa_id', 'material_id', 'situacao', 'criado_em', 'criado_por', 'atualizado_em', 'atualizado_por'] || p_excluir);
  execute format('insert into ilab.%I (empresa_id, material_id, %s) select empresa_id, $2, %s from ilab.%I where material_id = $1 and situacao = ''ativo''',
                 p_tabela, v_cols, v_cols, p_tabela) using p_origem, p_novo;
end $$;
revoke execute on function ilab_interno.copiar_filha_do_material(text, uuid, uuid, text[]) from public, anon, authenticated;

create function ilab.duplicar_material(p_origem uuid, p_codigo text, p_descricao text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp  uuid := ilab_interno.empresa_atual();
  v_cols text;
  v_novo uuid;
  v_cod  text := btrim(coalesce(p_codigo, ''));
  v_desc text := btrim(coalesce(p_descricao, ''));
begin
  if v_emp is null or not ilab_interno.pode('cadastros.materiais', 'incluir') then
    raise exception 'Você não tem permissão para esta ação.';
  end if;
  if v_cod = '' or v_desc = '' then raise exception 'Informe o código e a descrição do novo produto.'; end if;
  if not exists (select 1 from ilab.materiais m where m.id = p_origem and m.empresa_id = v_emp and m.situacao <> 'excluido') then
    raise exception 'Registro não encontrado.';
  end if;
  select string_agg(format('%I', a.attname), ', ' order by a.attnum) into v_cols
    from pg_attribute a
   where a.attrelid = 'ilab.materiais'::regclass and a.attnum > 0 and not a.attisdropped and a.attgenerated = ''
     and a.attname <> all (array['id', 'empresa_id', 'codigo', 'descricao', 'gtin', 'situacao', 'origem_id',
                                 'criado_em', 'criado_por', 'atualizado_em', 'atualizado_por']);
  begin
    execute format('insert into ilab.materiais (empresa_id, codigo, descricao, origem_id, %s) select empresa_id, $2, $3, id, %s from ilab.materiais where id = $1 returning id',
                   v_cols, v_cols) into v_novo using p_origem, v_cod, v_desc;
  exception when unique_violation then
    raise exception 'Já existe um material com este código, esta descrição ou este GTIN.';
  end;
  perform ilab_interno.definir_motivo('Rascunho criado por duplicação');
  perform set_config('ilab.situacao_via_funcao', '1', true);
  update ilab.materiais set situacao = 'inativo' where id = v_novo;
  perform set_config('ilab.situacao_via_funcao', '', true);
  perform ilab_interno.definir_motivo('');
  perform ilab_interno.copiar_filha_do_material('materiais_insumo', p_origem, v_novo, array[]::text[]);
  perform ilab_interno.copiar_filha_do_material('materiais_medicamento', p_origem, v_novo, array['registro_anvisa', 'registro_validade', 'data_registro']);
  perform ilab_interno.copiar_filha_do_material('materiais_embalagem', p_origem, v_novo, array[]::text[]);
  perform ilab_interno.copiar_filha_do_material('materiais_fornecedores', p_origem, v_novo, array[]::text[]);
  perform ilab_interno.copiar_filha_do_material('material_almoxarifados', p_origem, v_novo, array[]::text[]);
  return v_novo;
end $$;
revoke execute on function ilab.duplicar_material(uuid, text, text) from public, anon;
grant execute on function ilab.duplicar_material(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';
