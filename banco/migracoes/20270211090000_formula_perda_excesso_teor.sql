-- iLabs, nova versão. Migração 67: Produto completo, 5ª fatia (PRD-5): substância que se perde no processo, excesso e correção por teor.
-- APLICADA no Supabase em 01/01/2027 (autorizada pelo responsável). Testes: banco/testes/testes_formula_perda_excesso.mjs.
--
-- Origem: docs/roadmap/conhecimento-fabril-medicamentos.md (RDC 658/2022, art. 134, III: a fórmula indica a substância que pode
-- desaparecer no processo) e práticas do setor (excesso para compensar perda prevista; correção pelo teor do lote do insumo).
--
--  1. material_composicao_itens: perde_no_processo (solvente, água que evapora), excesso_pct (0 a 50, só insumo ativo, exige
--     justificativa técnica de 10 a 300 caracteres), corrige_por_teor (só insumo ativo).
--  2. Item que se perde no processo não conta na soma dos percentuais do produto final e não tem excesso, correção nem concentração.
--  3. Parâmetro por empresa composicao_permite_excesso (padrão: sim, com justificativa); se desligado, o banco recusa excesso.
--  4. necessidade_da_composicao(produto, quantidade, teores): aplica perda, excesso e correção (quantidade × 100 ÷ teor) e avisa quando
--     o teor do insumo não foi informado (considera 100 %).
--  5. salvar_composicao, nova_versao_composicao, detalhe_da_composicao, conferencia e conferência de percentuais atualizadas.
-- Limite: o sistema ainda não guarda o teor de cada lote; quem consulta a necessidade informa o teor. A exportação continua com as colunas antigas.

alter table ilab.material_composicao_itens
  add column perde_no_processo    boolean not null default false,
  add column excesso_pct          numeric(5, 2) not null default 0 check (excesso_pct between 0 and 50),
  add column justificativa_excesso text check (justificativa_excesso is null or char_length(justificativa_excesso) <= 300),
  add column corrige_por_teor     boolean not null default false,
  add constraint material_composicao_itens_excesso_justificado check (excesso_pct = 0 or char_length(btrim(coalesce(justificativa_excesso, ''))) >= 10);

insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('composicao_permite_excesso', 'estoque', 'Composição', 'Permitir excesso de insumo ativo na fórmula',
   'Excesso é a quantidade extra de um ativo para compensar perda prevista até o fim da validade. Ligado, o excesso é aceito com justificativa técnica; desligado, o banco o recusa.',
   'simnao', null, null, null, false, 'true', 'false', false, 'Produção (composição)', 421);

create or replace function ilab.conferencia_da_composicao(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); c ilab.material_composicoes; v_tot integer; v_com integer; v_soma numeric;
begin
  if v_emp is null or not ilab_interno.pode('principal.composicao', 'consultar') then
    raise exception 'Você não tem permissão para consultar composições.';
  end if;
  select * into c from ilab.material_composicoes where id = p_id and empresa_id = v_emp;
  if not found then raise exception 'Composição não encontrada.'; end if;
  select count(*)::integer, count(i.percentual)::integer, coalesce(sum(i.percentual), 0) into v_tot, v_com, v_soma
    from ilab.material_composicao_itens i where i.composicao_id = p_id and not i.perde_no_processo;
  return jsonb_build_object('itens', v_tot, 'itens_com_percentual', v_com, 'soma_percentual', v_soma,
    'usa_percentual', v_com > 0, 'todos_com_percentual', v_com = v_tot and v_tot > 0,
    'dentro_da_faixa', v_com > 0 and v_soma between 98 and 102,
    'justificativa_soma', c.justificativa_soma);
end $$;

create or replace function ilab_interno.conferir_percentuais_da_composicao(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c ilab.material_composicoes; v_tot integer; v_com integer; v_soma numeric;
begin
  select * into c from ilab.material_composicoes where id = p_id and empresa_id = ilab_interno.empresa_atual();
  select count(*)::integer, count(i.percentual)::integer, coalesce(sum(i.percentual), 0) into v_tot, v_com, v_soma
    from ilab.material_composicao_itens i where i.composicao_id = p_id and not i.perde_no_processo;
  if v_com = 0 then return; end if;
  if v_com <> v_tot then
    raise exception 'Informe o percentual de todos os itens da composição ou de nenhum.';
  end if;
  if v_soma not between 98 and 102 and char_length(btrim(coalesce(c.justificativa_soma, ''))) < 10 then
    raise exception 'A soma dos percentuais é % e precisa ficar entre 98 e 102. Corrija os percentuais ou justifique a diferença (mínimo de 10 caracteres).', trim_scale(v_soma);
  end if;
end $$;

create or replace function ilab.salvar_composicao(p_id uuid, p_versao integer, p_material uuid, p_quantidade_base numeric,
  p_rendimento_min numeric, p_rendimento_max numeric, p_referencia text, p_itens jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); c ilab.material_composicoes; m ilab.materiais; v_id uuid; v_num text; v_ver integer;
  it jsonb; v_ordem integer := 0; v_item uuid; v_q numeric; v_p numeric; v_ids uuid[] := '{}'; mi ilab.materiais;
  v_cv numeric; v_cu uuid; v_pc numeric; v_pt text; v_pp boolean; v_ex numeric; v_je text; v_ct boolean;
begin
  if v_emp is null or not ilab_interno.pode('principal.composicao', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para elaborar composições.';
  end if;
  if p_quantidade_base is null or p_quantidade_base <= 0 or p_rendimento_min is null or p_rendimento_max is null
     or p_rendimento_min < 0 or p_rendimento_max > 200 then
    raise exception 'Confira os números: quantidade-base e quantidades maiores que zero, perda de 0 a 50 %%.';
  end if;
  if p_rendimento_min > p_rendimento_max then raise exception 'O rendimento mínimo não pode ser maior que o máximo.'; end if;
  if p_id is not null then
    c := ilab_interno.carregar_composicao(p_id, p_versao);
    if c.situacao <> 'rascunho' then
      raise exception 'Esta versão já foi enviada ou aprovada e não pode ser alterada. Crie uma nova versão.';
    end if;
    p_material := c.material_id;
  end if;
  select * into m from ilab.materiais where id = p_material and empresa_id = v_emp;
  if not found then raise exception 'Material não encontrado.'; end if;
  if m.tipo not in ('produto_acabado', 'produto_intermediario') then
    raise exception 'Só produto acabado ou produto intermediário tem composição.';
  end if;
  if m.situacao <> 'ativo' then raise exception 'Só material ativo recebe composição.'; end if;
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' then raise exception 'Informe os itens da composição.'; end if;
  -- confere os itens antes de gravar
  for it in select * from jsonb_array_elements(p_itens) loop
    begin
      v_item := (it ->> 'item')::uuid;
      v_q := (it ->> 'quantidade')::numeric;
      v_p := coalesce(nullif(it ->> 'perda', '')::numeric, 0);
      v_cv := nullif(it ->> 'concentracao', '')::numeric;
      v_cu := nullif(it ->> 'concentracao_unidade', '')::uuid;
      v_pc := nullif(it ->> 'percentual', '')::numeric;
      v_pt := coalesce(nullif(it ->> 'parte', ''), 'nucleo');
      v_pp := coalesce(nullif(it ->> 'perde_no_processo', '')::boolean, false);
      v_ex := coalesce(nullif(it ->> 'excesso', '')::numeric, 0);
      v_je := nullif(btrim(coalesce(it ->> 'justificativa_excesso', '')), '');
      v_ct := coalesce(nullif(it ->> 'corrige_por_teor', '')::boolean, false);
    exception when others then
      raise exception 'Confira os números: quantidade-base e quantidades maiores que zero, perda de 0 a 50 %%.';
    end;
    if v_q is null or v_q <= 0 or v_p < 0 or v_p > 50 then
      raise exception 'Confira os números: quantidade-base e quantidades maiores que zero, perda de 0 a 50 %%.';
    end if;
    if (v_cv is null) <> (v_cu is null) or (v_cv is not null and v_cv <= 0) or (v_pc is not null and (v_pc <= 0 or v_pc > 100))
       or v_pt not in ('nucleo', 'revestimento') then
      raise exception 'Confira a concentração (valor e unidade juntos), o percentual (de 0 a 100) e a parte (núcleo ou revestimento).';
    end if;
    if v_cu is not null and not exists (select 1 from ilab.unidades_medida u where u.id = v_cu and u.empresa_id = v_emp) then
      raise exception 'A unidade da concentração não foi encontrada.';
    end if;
    select * into mi from ilab.materiais where id = v_item and empresa_id = v_emp;
    if not found or mi.situacao <> 'ativo' or v_item = p_material or v_item = any (v_ids) then
      raise exception 'O item não pode ser repetido, inativo, o próprio produto, nem formar ciclo com outra composição.';
    end if;
    if mi.tipo = 'produto_acabado' then raise exception 'Um produto acabado não pode ser item de composição.'; end if;
    if v_cv is not null and mi.tipo <> 'insumo_ativo' then raise exception 'A concentração só se informa para insumo ativo.'; end if;
    if v_ex < 0 or v_ex > 50 then raise exception 'O excesso deve ficar entre 0 e 50 %%.'; end if;
    if v_ex > 0 and (v_je is null or char_length(v_je) < 10 or char_length(v_je) > 300) then
      raise exception 'Todo excesso precisa de justificativa técnica (de 10 a 300 caracteres).';
    end if;
    if v_ex > 0 and ilab_interno.valor_do_parametro(v_emp, 'composicao_permite_excesso') <> 'true' then
      raise exception 'A empresa não permite excesso na fórmula.';
    end if;
    if (v_ex > 0 or v_ct) and mi.tipo <> 'insumo_ativo' then
      raise exception 'O excesso e a correção por teor só valem para insumo ativo.';
    end if;
    if v_pp and (v_ex > 0 or v_ct or v_cv is not null) then
      raise exception 'Substância que se perde no processo não tem excesso, correção por teor nem concentração.';
    end if;
    v_ids := v_ids || v_item;
  end loop;
  if ilab_interno.composicao_forma_ciclo(v_emp, p_material, v_ids) then
    raise exception 'O item não pode ser repetido, inativo, o próprio produto, nem formar ciclo com outra composição.';
  end if;
  if p_id is null then
    if exists (select 1 from ilab.material_composicoes x where x.empresa_id = v_emp and x.material_id = p_material and x.situacao = 'vigente') then
      raise exception 'Este material já tem composição vigente: crie uma nova versão.';
    end if;
    if exists (select 1 from ilab.material_composicoes x where x.empresa_id = v_emp and x.material_id = p_material and x.situacao in ('rascunho', 'em_aprovacao')) then
      raise exception 'Este material já tem uma versão em rascunho ou em aprovação.';
    end if;
    select x.numero, max(x.versao_composicao) into v_num, v_ver from ilab.material_composicoes x
     where x.empresa_id = v_emp and x.material_id = p_material group by x.numero order by max(x.versao_composicao) desc limit 1;
    if v_num is null then v_num := ilab_interno.numero_da_regra(v_emp, 'COM'); v_ver := 0; end if;
    insert into ilab.material_composicoes (empresa_id, numero, versao_composicao, material_id, quantidade_base, rendimento_min_pct, rendimento_max_pct, referencia_mudanca)
      values (v_emp, v_num, v_ver + 1, p_material, p_quantidade_base, p_rendimento_min, p_rendimento_max, nullif(btrim(coalesce(p_referencia, '')), ''))
      returning id into v_id;
    insert into ilab.material_composicao_historico (empresa_id, composicao_id, de, para, motivo) values (v_emp, v_id, null, 'rascunho', 'Composição criada');
  else
    v_id := p_id;
    update ilab.material_composicoes set quantidade_base = p_quantidade_base, rendimento_min_pct = p_rendimento_min, rendimento_max_pct = p_rendimento_max,
           referencia_mudanca = nullif(btrim(coalesce(p_referencia, '')), ''), justificativa_soma = null, versao = versao + 1
     where id = p_id and empresa_id = v_emp;
    delete from ilab.material_composicao_itens where composicao_id = p_id and empresa_id = v_emp;
  end if;
  for it in select * from jsonb_array_elements(p_itens) loop
    v_ordem := v_ordem + 1;
    insert into ilab.material_composicao_itens (empresa_id, composicao_id, ordem, item_material_id, quantidade, perda_pct, observacao,
                                                concentracao_valor, concentracao_unidade_id, percentual, parte,
                                                perde_no_processo, excesso_pct, justificativa_excesso, corrige_por_teor)
      values (v_emp, v_id, v_ordem, (it ->> 'item')::uuid, (it ->> 'quantidade')::numeric, coalesce(nullif(it ->> 'perda', '')::numeric, 0),
              nullif(btrim(coalesce(it ->> 'observacao', '')), ''),
              nullif(it ->> 'concentracao', '')::numeric, nullif(it ->> 'concentracao_unidade', '')::uuid, nullif(it ->> 'percentual', '')::numeric,
              coalesce(nullif(it ->> 'parte', ''), 'nucleo'),
              coalesce(nullif(it ->> 'perde_no_processo', '')::boolean, false), coalesce(nullif(it ->> 'excesso', '')::numeric, 0),
              case when coalesce(nullif(it ->> 'excesso', '')::numeric, 0) > 0 then nullif(btrim(coalesce(it ->> 'justificativa_excesso', '')), '') end,
              coalesce(nullif(it ->> 'corrige_por_teor', '')::boolean, false));
  end loop;
  return v_id;
end $$;
revoke execute on function ilab.salvar_composicao(uuid, integer, uuid, numeric, numeric, numeric, text, jsonb) from public, anon;
grant execute on function ilab.salvar_composicao(uuid, integer, uuid, numeric, numeric, numeric, text, jsonb) to authenticated;

create or replace function ilab.nova_versao_composicao(p_id uuid, p_motivo text, p_referencia text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); c ilab.material_composicoes; v_mot text; v_id uuid; v_max integer;
begin
  if v_emp is null or not ilab_interno.pode('principal.composicao', 'incluir') then
    raise exception 'Você não tem permissão para criar versões de composição.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  c := ilab_interno.carregar_composicao(p_id, null);
  if c.situacao <> 'vigente' then raise exception 'Este material não tem composição vigente.'; end if;
  if exists (select 1 from ilab.material_composicoes x where x.empresa_id = v_emp and x.material_id = c.material_id and x.situacao in ('rascunho', 'em_aprovacao')) then
    raise exception 'Este material já tem uma versão em rascunho ou em aprovação.';
  end if;
  select max(x.versao_composicao) into v_max from ilab.material_composicoes x where x.empresa_id = v_emp and x.numero = c.numero;
  insert into ilab.material_composicoes (empresa_id, numero, versao_composicao, material_id, quantidade_base, rendimento_min_pct, rendimento_max_pct,
                                         versao_origem, motivo_versao, referencia_mudanca)
    values (v_emp, c.numero, v_max + 1, c.material_id, c.quantidade_base, c.rendimento_min_pct, c.rendimento_max_pct,
            c.versao_composicao, v_mot, nullif(btrim(coalesce(p_referencia, '')), ''))
    returning id into v_id;
  insert into ilab.material_composicao_itens (empresa_id, composicao_id, ordem, item_material_id, quantidade, perda_pct, observacao,
                                              concentracao_valor, concentracao_unidade_id, percentual, parte,
                                              perde_no_processo, excesso_pct, justificativa_excesso, corrige_por_teor)
    select empresa_id, v_id, ordem, item_material_id, quantidade, perda_pct, observacao,
           concentracao_valor, concentracao_unidade_id, percentual, parte,
           perde_no_processo, excesso_pct, justificativa_excesso, corrige_por_teor
      from ilab.material_composicao_itens where composicao_id = p_id and empresa_id = v_emp;
  insert into ilab.material_composicao_historico (empresa_id, composicao_id, de, para, motivo)
    values (v_emp, v_id, null, 'rascunho', 'Nova versão criada a partir da versão ' || c.versao_composicao || ': ' || v_mot);
  return v_id;
end $$;

create or replace function ilab.detalhe_da_composicao(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); c ilab.material_composicoes;
begin
  if v_emp is null or not ilab_interno.pode('principal.composicao', 'consultar') then
    raise exception 'Você não tem permissão para consultar composições.';
  end if;
  select * into c from ilab.material_composicoes where id = p_id and empresa_id = v_emp;
  if not found then raise exception 'Composição não encontrada.'; end if;
  return to_jsonb(c) || jsonb_build_object(
    'produto', (select m.codigo || ' - ' || m.descricao from ilab.materiais m where m.id = c.material_id),
    'conferencia', ilab.conferencia_da_composicao(c.id),
    'unidade', (select u.sigla from ilab.materiais m join ilab.unidades_medida u on u.id = m.unidade_id where m.id = c.material_id),
    'elaborado_por_nome', (select u.nome from ilab.usuarios u where u.id = c.elaborado_por),
    'aprovado_por_nome', (select u.nome from ilab.usuarios u where u.id = c.aprovado_por),
    'itens', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'ordem', i.ordem, 'item_id', i.item_material_id,
                'item', m.codigo || ' - ' || m.descricao, 'tipo', m.tipo, 'situacao_item', m.situacao, 'unidade', u.sigla,
                'quantidade', i.quantidade, 'perda_pct', i.perda_pct, 'observacao', i.observacao,
                'concentracao_valor', i.concentracao_valor, 'concentracao_unidade_id', i.concentracao_unidade_id,
                'concentracao_unidade', (select cu.sigla from ilab.unidades_medida cu where cu.id = i.concentracao_unidade_id),
                'percentual', i.percentual, 'parte', i.parte,
                'perde_no_processo', i.perde_no_processo, 'excesso_pct', i.excesso_pct,
                'justificativa_excesso', i.justificativa_excesso, 'corrige_por_teor', i.corrige_por_teor) order by i.ordem)
              from ilab.material_composicao_itens i
              join ilab.materiais m on m.id = i.item_material_id and m.empresa_id = i.empresa_id
              join ilab.unidades_medida u on u.id = m.unidade_id and u.empresa_id = m.empresa_id
             where i.composicao_id = c.id), '[]'::jsonb));
end $$;


drop function ilab.necessidade_da_composicao(uuid, numeric);
create function ilab.necessidade_da_composicao(p_material uuid, p_quantidade numeric, p_teores jsonb default null)
returns table (material_id uuid, material text, tipo text, unidade text, quantidade numeric, aviso text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_id uuid;
begin
  if v_emp is null or not ilab_interno.pode('principal.composicao', 'consultar') then
    raise exception 'Você não tem permissão para consultar composições.';
  end if;
  if p_quantidade is null or p_quantidade <= 0 then raise exception 'Informe uma quantidade maior que zero.'; end if;
  if p_teores is not null and jsonb_typeof(p_teores) <> 'object' then raise exception 'Informe os teores como uma lista de material e teor.'; end if;
  select c.id into v_id from ilab.material_composicoes c where c.empresa_id = v_emp and c.material_id = p_material and c.situacao = 'vigente';
  if v_id is null then raise exception 'Este material não tem composição vigente.'; end if;
  return query
    with recursive exp (item_id, qtd, nivel, sem_teor) as (
      select i.item_material_id, p_quantidade / c.quantidade_base * i.quantidade * (1 + i.perda_pct / 100) * (1 + i.excesso_pct / 100)
             * case when i.corrige_por_teor then 100 / coalesce(nullif(p_teores ->> i.item_material_id::text, '')::numeric, 100) else 1 end, 1,
             i.corrige_por_teor and nullif(p_teores ->> i.item_material_id::text, '') is null
        from ilab.material_composicao_itens i join ilab.material_composicoes c on c.id = i.composicao_id
       where c.id = v_id
      union all
      select i2.item_material_id, e.qtd / c2.quantidade_base * i2.quantidade * (1 + i2.perda_pct / 100) * (1 + i2.excesso_pct / 100)
             * case when i2.corrige_por_teor then 100 / coalesce(nullif(p_teores ->> i2.item_material_id::text, '')::numeric, 100) else 1 end, e.nivel + 1,
             i2.corrige_por_teor and nullif(p_teores ->> i2.item_material_id::text, '') is null
        from exp e
        join ilab.material_composicoes c2 on c2.material_id = e.item_id and c2.empresa_id = v_emp and c2.situacao = 'vigente'
        join ilab.material_composicao_itens i2 on i2.composicao_id = c2.id
       where e.nivel < 10)
    select m.id, m.codigo || ' - ' || m.descricao, m.tipo, u.sigla, round(sum(e.qtd), 6),
           case when bool_or(e.sem_teor) then 'Teor não informado: considerado 100 %.' end
      from exp e
      join ilab.materiais m on m.id = e.item_id and m.empresa_id = v_emp
      join ilab.unidades_medida u on u.id = m.unidade_id and u.empresa_id = m.empresa_id
     where not exists (select 1 from ilab.material_composicoes cx where cx.material_id = e.item_id and cx.empresa_id = v_emp and cx.situacao = 'vigente')
     group by m.id, m.codigo, m.descricao, m.tipo, u.sigla
     order by m.codigo;
end $$;
revoke execute on function ilab.necessidade_da_composicao(uuid, numeric, jsonb) from public, anon;
grant execute on function ilab.necessidade_da_composicao(uuid, numeric, jsonb) to authenticated;

notify pgrst, 'reload schema';
