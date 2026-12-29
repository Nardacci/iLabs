-- Migração 37: Ficha do lote (fatia 4 da Onda 2a). Análise AR-LOT-02, decisões D-LOT2-01 a 04 aprovadas em 31/12/2026.
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
--
-- Só consulta: nenhuma tabela nova, nenhuma situação muda por aqui.
--  1. ilab.ficha_do_lote(lote): origem, inspeção, responsáveis, localização, solicitação de análise, disponibilidade
--     (regra única lote_impedimento) e linha do tempo reunida. Cada parte respeita a função de quem consulta.
--  2. ilab.exportar_ficha_do_lote(lote): a ficha em linhas (seção, campo, valor), com registro de emissão.

create function ilab.ficha_do_lote(p_lote uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual();
  l ilab.lotes; m ilab.materiais; v_un text; v_imp text;
  v_rec boolean; v_rec_hist boolean; v_lot_hist boolean;
  it ilab.recebimento_itens; r ilab.recebimentos; v_origem jsonb; v_resp jsonb; v_insp jsonb; v_loc jsonb; v_sol jsonb;
  v_passos jsonb := '[]'::jsonb; v_rid uuid;
begin
  if v_emp is null or not ilab_interno.pode('estoque.lotes', 'consultar') then
    raise exception 'Você não tem permissão para ver esta parte da ficha do lote.';
  end if;
  select * into l from ilab.lotes where id = p_lote and empresa_id = v_emp;
  if not found then raise exception 'Lote não encontrado.'; end if;
  select * into m from ilab.materiais where id = l.material_id and empresa_id = v_emp;
  select u.sigla into v_un from ilab.unidades_medida u where u.id = l.unidade_id and u.empresa_id = v_emp;
  v_imp := ilab_interno.lote_impedimento(p_lote);
  v_rec := ilab_interno.pode('estoque.recebimento', 'consultar');
  v_rec_hist := ilab_interno.pode('estoque.recebimento', 'historico');
  v_lot_hist := ilab_interno.pode('estoque.lotes', 'historico');

  if not v_rec then
    v_origem := jsonb_build_object('permitido', false);
    v_resp := jsonb_build_object('permitido', false);
    v_insp := jsonb_build_object('permitido', false);
    v_loc := jsonb_build_object('permitido', false);
    v_sol := jsonb_build_object('permitido', false);
  else
    select * into it from ilab.recebimento_itens where lote_id = p_lote and empresa_id = v_emp;
    if not found then
      v_origem := jsonb_build_object('permitido', true, 'avulsa', true);
      v_resp := jsonb_build_object('permitido', true, 'avulsa', true);
      v_insp := jsonb_build_object('permitido', true, 'avulsa', true);
      v_loc := jsonb_build_object('permitido', true, 'avulsa', true);
      v_sol := jsonb_build_object('permitido', true, 'avulsa', true);
    else
      select * into r from ilab.recebimentos where id = it.recebimento_id and empresa_id = v_emp;
      v_rid := r.id;
      v_origem := (
        select jsonb_build_object('permitido', true, 'avulsa', false, 'recebimento', r.numero, 'recebimento_id', r.id,
                 'documento_numero', r.documento_numero, 'documento_data', r.documento_data,
                 'fornecedor', coalesce(nullif(f.nome_fantasia, ''), f.razao_social),
                 'fabricante', (select coalesce(nullif(fb.nome_fantasia, ''), fb.razao_social) from ilab.pessoas_juridicas fb
                                 where fb.id = it.fabricante_id and fb.empresa_id = v_emp),
                 'transportadora', (select coalesce(nullif(t.nome_fantasia, ''), t.razao_social) from ilab.pessoas_juridicas t
                                     where t.id = r.transportadora_id and t.empresa_id = v_emp))
          from ilab.pessoas_juridicas f where f.id = r.fornecedor_id and f.empresa_id = v_emp);
      v_resp := jsonb_build_object('permitido', true, 'avulsa', false,
        'registrado_por', (select u.nome from ilab.usuarios u where u.id = r.registrado_por), 'registrado_em', r.registrado_em,
        'conferido_por', (select u.nome from ilab.usuarios u where u.id = r.conferido_por), 'conferido_em', r.conferido_em,
        'autorizado_por', (select u.nome from ilab.usuarios u where u.id = r.autorizado_por), 'autorizado_em', r.autorizado_em,
        'quantidade_recebida', it.quantidade, 'quantidade_conferida', it.quantidade_conferida,
        'justificativa_divergencia', it.justificativa_divergencia);
      v_insp := (
        select jsonb_build_object('permitido', true, 'avulsa', false, 'placa', i.placa, 'condutor', i.condutor, 'parecer', i.parecer,
                 'inspecionado_em', i.inspecionado_em, 'inspecionado_por', u.nome)
          from ilab.inspecoes_veiculo i left join ilab.usuarios u on u.id = i.inspecionado_por
         where i.id = r.inspecao_id and i.empresa_id = v_emp);
      v_loc := coalesce((
        select jsonb_build_object('permitido', true, 'avulsa', false, 'enderecado', true, 'almoxarifado', a.codigo || ' · ' || a.nome,
                 'tipo_almoxarifado', a.tipo, 'endereco', d.codigo, 'enderecado_em', en.em,
                 'nota', 'Endereço do recebimento. O saldo por endereço vem com a movimentação (Onda 3).')
          from ilab.recebimento_enderecamentos en
          join ilab.enderecos_almoxarifado d on d.id = en.endereco_id and d.empresa_id = en.empresa_id
          join ilab.almoxarifados a on a.id = d.almoxarifado_id and a.empresa_id = d.empresa_id
         where en.item_id = it.id and en.empresa_id = v_emp),
        jsonb_build_object('permitido', true, 'avulsa', false, 'enderecado', false));
      v_sol := coalesce((
        select jsonb_build_object('permitido', true, 'avulsa', false, 'existe', true, 'situacao', s.situacao, 'aberta_em', s.aberta_em)
          from ilab.solicitacoes_analise s where s.lote_id = p_lote and s.empresa_id = v_emp),
        jsonb_build_object('permitido', true, 'avulsa', false, 'existe', false));
    end if;
  end if;

  if v_lot_hist then
    v_passos := v_passos || coalesce((
      select jsonb_agg(jsonb_build_object('em', h.em, 'fonte', 'Lote', 'de', h.de, 'para', h.para, 'motivo', h.motivo,
                                          'quem', coalesce(u.nome, 'Sistema'), 'assinada', false))
        from ilab.lote_historico h left join ilab.usuarios u on u.id = h.usuario_id
       where h.empresa_id = v_emp and h.lote_id = p_lote), '[]'::jsonb);
  end if;
  if v_rec_hist and v_rid is not null then
    v_passos := v_passos || coalesce((
      select jsonb_agg(jsonb_build_object('em', h.em, 'fonte', 'Recebimento', 'de', h.de, 'para', h.para, 'motivo', h.motivo,
                                          'quem', coalesce(u.nome, 'Sistema'), 'assinada', h.assinatura_id is not null))
        from ilab.recebimento_historico h left join ilab.usuarios u on u.id = h.usuario_id
       where h.empresa_id = v_emp and h.recebimento_id = v_rid), '[]'::jsonb);
  end if;
  v_passos := coalesce((select jsonb_agg(x order by x ->> 'em') from jsonb_array_elements(v_passos) x), '[]'::jsonb);

  return jsonb_build_object(
    'lote', jsonb_build_object('id', l.id, 'numero_interno', l.numero_interno, 'lote_fabricante', l.lote_fabricante,
              'material', m.codigo || ' · ' || m.descricao, 'validade', l.validade,
              'vencido', l.validade is not null and l.validade < current_date,
              'quantidade_inicial', l.quantidade_inicial, 'unidade', v_un, 'situacao', l.situacao),
    'disponibilidade', jsonb_build_object('pode', v_imp is null, 'motivo', v_imp),
    'origem', v_origem, 'inspecao', v_insp, 'responsaveis', v_resp, 'localizacao', v_loc, 'analise', v_sol,
    'linha_do_tempo', jsonb_build_object('permitido', v_lot_hist or v_rec_hist, 'passos', v_passos));
end $$;
revoke execute on function ilab.ficha_do_lote(uuid) from public, anon;
grant execute on function ilab.ficha_do_lote(uuid) to authenticated;

create function ilab.exportar_ficha_do_lote(p_lote uuid) returns table (secao text, campo text, valor text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); f jsonb; s record; k record; p jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.lotes', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir ou exportar lotes.';
  end if;
  f := ilab.ficha_do_lote(p_lote);
  perform ilab_interno.registrar_emissao('lotes', 'exportacao', jsonb_build_object('ficha_do_lote', p_lote), 1);
  return query
    select x.secao, x.campo, x.valor from (
      select 1 o, 'Lote'::text secao, e.key campo, e.value #>> '{}' valor from jsonb_each(f -> 'lote') e
      union all select 2, 'Disponibilidade', e.key, e.value #>> '{}' from jsonb_each(f -> 'disponibilidade') e
      union all select 3, 'Origem', e.key, e.value #>> '{}' from jsonb_each(f -> 'origem') e where e.key <> 'recebimento_id'
      union all select 4, 'Inspeção do veículo', e.key, e.value #>> '{}' from jsonb_each(f -> 'inspecao') e
      union all select 5, 'Responsáveis', e.key, e.value #>> '{}' from jsonb_each(f -> 'responsaveis') e
      union all select 6, 'Localização', e.key, e.value #>> '{}' from jsonb_each(f -> 'localizacao') e
      union all select 7, 'Análise', e.key, e.value #>> '{}' from jsonb_each(f -> 'analise') e
      union all select 8, 'Linha do tempo', to_char((q.p ->> 'em')::timestamptz at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'),
                 (q.p ->> 'fonte') || ': ' || coalesce((q.p ->> 'de') || ' → ', '') || (q.p ->> 'para') || ' · ' || (q.p ->> 'quem')
                 || coalesce(' · ' || (q.p ->> 'motivo'), '')
        from jsonb_array_elements(f #> '{linha_do_tempo,passos}') q(p)
    ) x order by x.o;
end $$;
revoke execute on function ilab.exportar_ficha_do_lote(uuid) from public, anon;
grant execute on function ilab.exportar_ficha_do_lote(uuid) to authenticated;

notify pgrst, 'reload schema';
