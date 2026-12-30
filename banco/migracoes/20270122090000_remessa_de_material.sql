-- Migração 53: Remessa de material (Estoque, fatia E6; AR-EST-06 v0.2, D-REM-01 a 10 aprovadas).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
-- Duas tabelas (remessas, remessa_itens), 3 funções de acesso, 2 parâmetros (dias_estorno_remessa, remessa_exige_justificativa_fefo),
-- motivo de movimentação REMESSA. O item montado reserva o saldo; liberar baixa tudo num só movimento assinado; estorno por outra
-- pessoa, assinado e com prazo; consulta "destinos do lote" para recolhimento.

-- ---------------------------------------------------------------------------
-- 1. Parâmetros
-- ---------------------------------------------------------------------------
insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('dias_estorno_remessa', 'estoque', 'Remessa', 'Prazo para estornar uma remessa liberada (dias)',
   'Depois deste prazo a remessa liberada não pode mais ser estornada; o engano passa a ser tratado por devolução.',
   'inteiro', 1, 365, null, false, '3', null, false, 'Estoque', 360),
  ('remessa_exige_justificativa_fefo', 'estoque', 'Remessa', 'Exigir justificativa quando sair lote que vence depois de outro disponível',
   'Ligado (recomendado), quem inclui na remessa um lote com validade posterior à de outro lote disponível do mesmo material precisa justificar.',
   'simnao', null, null, null, false, 'true', 'true', false, 'Estoque', 370);

-- ---------------------------------------------------------------------------
-- 2. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.remessas (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references ilab.empresas (id),
  codigo              text not null,
  almoxarifado_id     uuid not null,
  destino_id          uuid not null,
  transportadora_id   uuid,
  motivo              text not null check (motivo in ('venda', 'consignacao', 'transferencia', 'amostra_gratis', 'doacao', 'outro')),
  observacao          text,
  local_entrega       text not null check (char_length(btrim(local_entrega)) >= 3),
  documento           text,
  situacao            text not null default 'aberta' check (situacao in ('aberta', 'liberada', 'cancelada', 'estornada')),
  versao              integer not null default 1,
  montado_por         uuid not null default auth.uid(),
  montado_em          timestamptz not null default now(),
  liberado_por        uuid,
  liberado_em         timestamptz,
  assinatura_id       bigint,
  movimento_id        uuid,
  estorno_movimento_id uuid,
  estornado_por       uuid,
  estornado_em        timestamptz,
  motivo_decisao      text,
  atualizado_em       timestamptz,
  unique (id, empresa_id),
  unique (empresa_id, codigo),
  foreign key (almoxarifado_id, empresa_id) references ilab.almoxarifados (id, empresa_id),
  foreign key (destino_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id),
  foreign key (transportadora_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id),
  foreign key (movimento_id, empresa_id) references ilab.movimentacoes (id, empresa_id),
  foreign key (estorno_movimento_id, empresa_id) references ilab.movimentacoes (id, empresa_id)
);
create index remessas_situacao on ilab.remessas (empresa_id, situacao, montado_em desc);

create table ilab.remessa_itens (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references ilab.empresas (id),
  remessa_id          uuid not null,
  lote_id             uuid not null,
  endereco_id         uuid not null,
  quantidade          numeric(18, 4) not null check (quantidade > 0),
  valor_unitario      numeric(18, 4) check (valor_unitario is null or valor_unitario >= 0),
  justificativa_fefo  text,
  situacao            text not null default 'reservada' check (situacao in ('reservada', 'liberada', 'removida', 'cancelada', 'estornada')),
  criado_por          uuid not null default auth.uid(),
  criado_em           timestamptz not null default now(),
  unique (id, empresa_id),
  foreign key (remessa_id, empresa_id) references ilab.remessas (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (endereco_id, empresa_id) references ilab.enderecos_almoxarifado (id, empresa_id)
);
create unique index remessa_itens_unico on ilab.remessa_itens (remessa_id, lote_id, endereco_id) where situacao <> 'removida';
create index remessa_itens_lote on ilab.remessa_itens (empresa_id, lote_id);

create trigger remessas_auditoria after insert or update on ilab.remessas
  for each row execute function ilab_interno.registrar_auditoria();
create trigger remessa_itens_auditoria after insert or update on ilab.remessa_itens
  for each row execute function ilab_interno.registrar_auditoria();

-- ---------------------------------------------------------------------------
-- 3. Funções de acesso, RLS e motivo REMESSA
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('estoque.remessa', 'Estoque', 'Remessa de material: montar e consultar'),
  ('estoque.remessa_liberar', 'Estoque', 'Remessa de material: liberar o embarque'),
  ('estoque.remessa_estornar', 'Estoque', 'Remessa de material: estornar');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('estoque.remessa'), ('estoque.remessa_liberar'), ('estoque.remessa_estornar')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

alter table ilab.remessas enable row level security;
alter table ilab.remessa_itens enable row level security;
create policy remessas_sel on ilab.remessas for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.remessa', 'consultar'));
create policy remessa_itens_sel on ilab.remessa_itens for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.remessa', 'consultar'));
grant select on ilab.remessas, ilab.remessa_itens to authenticated;
revoke all on ilab.remessas, ilab.remessa_itens from anon;
revoke insert, update, delete, truncate on ilab.remessas, ilab.remessa_itens from authenticated;
grant all on ilab.remessas, ilab.remessa_itens to service_role;

create or replace function ilab_interno.semear_motivos_movimentacao(p_empresa uuid) returns void
language sql security definer set search_path = '' as $$
  insert into ilab.motivos_movimentacao (empresa_id, codigo, nome, natureza)
    select p_empresa, v.codigo, v.nome, v.natureza
      from (values
        ('CONSUMO-PRD', 'Consumo em produção', 'consumo'),
        ('CONSUMO-ANL', 'Consumo em análise', 'consumo'),
        ('DESC-VENC', 'Descarte por vencimento', 'descarte'),
        ('DESC-REPR', 'Descarte por reprovação', 'descarte'),
        ('DEV-FORN', 'Devolução ao fornecedor', 'devolucao_fornecedor'),
        ('TRANSF-ORG', 'Reorganização do estoque', 'transferencia'),
        ('AJ-INV', 'Ajuste de inventário', 'outra'),
        ('REMESSA', 'Remessa de material', 'outra')) v(codigo, nome, natureza)
  on conflict do nothing
$$;
select ilab_interno.semear_motivos_movimentacao(e.id) from ilab.empresas e;

-- ---------------------------------------------------------------------------
-- 4. A reserva da remessa entra na conta do saldo livre; a assinatura de remessa é de uso único
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.reservado(p_lote uuid, p_endereco uuid) returns numeric
language sql stable security definer set search_path = '' as $$
  select coalesce((select sum(i.quantidade) from ilab.separacao_itens i
                    where i.lote_id = p_lote and i.endereco_id = p_endereco and i.situacao = 'reservada'), 0)
       + coalesce((select sum(r.quantidade) from ilab.remessa_itens r
                    where r.lote_id = p_lote and r.endereco_id = p_endereco and r.situacao = 'reservada'), 0)
$$;

create or replace function ilab_interno.assinatura_livre(p_tabela text, p_registro text, p_significado text) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = p_tabela
     and s.registro_id = p_registro and s.significado = p_significado
     and s.assinado_em >= now() - interval '10 minutes'
     and not exists (select 1 from ilab.movimentacoes m where m.assinatura_id = s.id)
     and not exists (select 1 from ilab.solicitacoes_material x where x.aprovacao_assinatura_id = s.id or x.entrega_assinatura_id = s.id)
     and not exists (select 1 from ilab.devolucoes d where d.assinatura_id = s.id)
     and not exists (select 1 from ilab.inventarios v where v.assinatura_id = s.id or v.assinatura_qualidade_id = s.id)
     and not exists (select 1 from ilab.remessas r where r.assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;

-- ---------------------------------------------------------------------------
-- 5. Apoio interno
-- ---------------------------------------------------------------------------
create function ilab_interno.carregar_remessa(p_id uuid, p_versao integer) returns ilab.remessas
language plpgsql security definer set search_path = '' as $$
declare v ilab.remessas;
begin
  select * into v from ilab.remessas where id = p_id and empresa_id = ilab_interno.empresa_atual() for update;
  if not found then raise exception 'Remessa não encontrada.'; end if;
  if p_versao is not null and p_versao <> v.versao then
    raise exception 'A remessa mudou desde que você abriu. Atualize e tente de novo.';
  end if;
  return v;
end $$;
revoke execute on function ilab_interno.carregar_remessa(uuid, integer) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. API
-- ---------------------------------------------------------------------------
create function ilab.criar_remessa(p_almoxarifado uuid, p_destino uuid, p_transportadora uuid, p_motivo text, p_local_entrega text,
                                   p_documento text default null, p_observacao text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_id uuid; v_obs text := nullif(btrim(coalesce(p_observacao, '')), '');
begin
  if v_emp is null or not ilab_interno.pode('estoque.remessa', 'incluir') then
    raise exception 'Você não tem permissão para montar remessas.';
  end if;
  if p_motivo is null or not (p_motivo = any (array['venda', 'consignacao', 'transferencia', 'amostra_gratis', 'doacao', 'outro'])) then
    raise exception 'Escolha o motivo da remessa.';
  end if;
  if p_motivo = 'outro' and v_obs is null then raise exception 'Para o motivo «outro», descreva na observação.'; end if;
  if char_length(btrim(coalesce(p_local_entrega, ''))) < 3 then raise exception 'Informe o local de entrega.'; end if;
  perform ilab_interno.exigir_acesso_almoxarifado(p_almoxarifado);
  if not exists (select 1 from ilab.almoxarifados a where a.id = p_almoxarifado and a.empresa_id = v_emp and a.ativo) then
    raise exception 'O almoxarifado precisa estar ativo.';
  end if;
  if not exists (select 1 from ilab.pessoas_juridicas p where p.id = p_destino and p.empresa_id = v_emp and p.situacao = 'ativo') then
    raise exception 'O destino precisa ser uma pessoa jurídica ativa.';
  end if;
  if p_transportadora is not null and not exists (select 1 from ilab.pessoas_juridicas p where p.id = p_transportadora and p.empresa_id = v_emp
        and p.situacao = 'ativo' and 'transportadora' = any (p.tipos)) then
    raise exception 'A transportadora precisa ser uma pessoa jurídica ativa do tipo transportadora.';
  end if;
  insert into ilab.remessas (empresa_id, codigo, almoxarifado_id, destino_id, transportadora_id, motivo, observacao, local_entrega, documento)
    values (v_emp, 'REM-' || lpad(ilab_interno.proximo_numero(v_emp, 'remessas')::text, 6, '0'), p_almoxarifado, p_destino, p_transportadora,
            p_motivo, v_obs, btrim(p_local_entrega), nullif(btrim(coalesce(p_documento, '')), ''))
    returning id into v_id;
  return v_id;
end $$;
revoke execute on function ilab.criar_remessa(uuid, uuid, uuid, text, text, text, text) from public, anon;
grant execute on function ilab.criar_remessa(uuid, uuid, uuid, text, text, text, text) to authenticated;

create function ilab.incluir_item_remessa(p_remessa uuid, p_lote uuid, p_endereco uuid, p_quantidade numeric,
                                          p_valor_unitario numeric default null, p_justificativa_fefo text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); rm ilab.remessas; l ilab.lotes; v_imp text; v_saldo numeric; v_livre numeric; v_id uuid;
  v_antes text; v_just text := nullif(btrim(coalesce(p_justificativa_fefo, '')), ''); v_emp_inv text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.remessa', 'incluir') then
    raise exception 'Você não tem permissão para montar remessas.';
  end if;
  if p_quantidade is null or p_quantidade <= 0 then raise exception 'Informe uma quantidade maior que zero.'; end if;
  if p_valor_unitario is not null and p_valor_unitario < 0 then raise exception 'O valor unitário não pode ser negativo.'; end if;
  rm := ilab_interno.carregar_remessa(p_remessa, null);
  if rm.situacao <> 'aberta' then raise exception 'A remessa não está aberta.'; end if;
  select * into l from ilab.lotes where id = p_lote and empresa_id = v_emp;
  if not found then raise exception 'Lote não encontrado.'; end if;
  if not exists (select 1 from ilab.enderecos_almoxarifado e where e.id = p_endereco and e.empresa_id = v_emp
                  and e.almoxarifado_id = rm.almoxarifado_id and e.situacao = 'ativo') then
    raise exception 'O endereço precisa ser ativo e do almoxarifado da remessa.';
  end if;
  perform ilab_interno.exigir_acesso_endereco(p_endereco);
  v_imp := ilab_interno.lote_impedimento(p_lote);
  if v_imp is not null then raise exception 'O lote não pode sair: %', v_imp; end if;
  if ilab_interno.zona_do_endereco(p_endereco) <> 'comum' then
    raise exception 'Só sai de endereço comum (não de quarentena, refugo ou amostras).';
  end if;
  v_emp_inv := ilab_interno.endereco_em_inventario(p_endereco);
  if v_emp_inv is not null then raise exception 'O endereço está em inventário (%).', v_emp_inv; end if;
  if exists (select 1 from ilab.remessa_itens i where i.remessa_id = p_remessa and i.lote_id = p_lote and i.endereco_id = p_endereco and i.situacao <> 'removida') then
    raise exception 'Este lote já está na remessa.';
  end if;
  select q.quantidade into v_saldo from ilab.saldos_estoque q where q.lote_id = p_lote and q.endereco_id = p_endereco for update;
  v_livre := coalesce(v_saldo, 0) - ilab_interno.reservado(p_lote, p_endereco);
  if p_quantidade > v_livre then
    raise exception 'Só há % livres neste endereço (o resto está reservado).', trim_scale(greatest(v_livre, 0))::text;
  end if;
  if l.validade is not null and ilab_interno.valor_do_parametro(v_emp, 'remessa_exige_justificativa_fefo') = 'true' then
    select o.lote_fabricante into v_antes
      from ilab.lotes o join ilab.saldos_estoque q on q.lote_id = o.id and q.empresa_id = o.empresa_id
      join ilab.enderecos_almoxarifado e on e.id = q.endereco_id and e.empresa_id = q.empresa_id
     where o.empresa_id = v_emp and o.material_id = l.material_id and o.id <> l.id and o.validade is not null and o.validade < l.validade
       and e.almoxarifado_id = rm.almoxarifado_id and ilab_interno.zona_do_endereco(e.id) = 'comum'
       and ilab_interno.lote_impedimento(o.id) is null and q.quantidade - ilab_interno.reservado(o.id, q.endereco_id) > 0
     order by o.validade limit 1;
    if v_antes is not null and (v_just is null or char_length(v_just) < 5) then
      raise exception 'Há outro lote deste material que vence antes (%): justifique (pelo menos 5 caracteres).', v_antes;
    end if;
  end if;
  insert into ilab.remessa_itens (empresa_id, remessa_id, lote_id, endereco_id, quantidade, valor_unitario, justificativa_fefo)
    values (v_emp, p_remessa, p_lote, p_endereco, p_quantidade, p_valor_unitario, case when v_antes is not null then v_just end)
    returning id into v_id;
  update ilab.remessas set versao = versao + 1, atualizado_em = now() where id = p_remessa;
  return v_id;
end $$;
revoke execute on function ilab.incluir_item_remessa(uuid, uuid, uuid, numeric, numeric, text) from public, anon;
grant execute on function ilab.incluir_item_remessa(uuid, uuid, uuid, numeric, numeric, text) to authenticated;

create function ilab.remover_item_remessa(p_item uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare it ilab.remessa_itens;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('estoque.remessa', 'alterar') then
    raise exception 'Você não tem permissão para alterar remessas.';
  end if;
  select * into it from ilab.remessa_itens where id = p_item and empresa_id = ilab_interno.empresa_atual() for update;
  if not found then raise exception 'Item não encontrado.'; end if;
  perform ilab_interno.carregar_remessa(it.remessa_id, null);
  if not exists (select 1 from ilab.remessas where id = it.remessa_id and situacao = 'aberta') then
    raise exception 'A remessa não está aberta.';
  end if;
  update ilab.remessa_itens set situacao = 'removida' where id = p_item;
  update ilab.remessas set versao = versao + 1, atualizado_em = now() where id = it.remessa_id;
end $$;
revoke execute on function ilab.remover_item_remessa(uuid) from public, anon;
grant execute on function ilab.remover_item_remessa(uuid) to authenticated;

create function ilab.liberar_remessa(p_id uuid, p_versao integer) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); rm ilab.remessas; it record; v_ass bigint; v_imp text; v_linhas jsonb := '[]'::jsonb;
  v_motivo uuid; v_mov uuid; v_n integer := 0; v_inv text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.remessa_liberar', 'alterar') then
    raise exception 'Você não tem permissão para liberar remessas.';
  end if;
  rm := ilab_interno.carregar_remessa(p_id, p_versao);
  if rm.situacao <> 'aberta' then raise exception 'Esta remessa não pode passar de % para liberada.', rm.situacao; end if;
  if rm.montado_por = auth.uid() then raise exception 'Quem montou a remessa não a libera.'; end if;
  for it in select * from ilab.remessa_itens where remessa_id = p_id and situacao = 'reservada' order by id loop
    v_n := v_n + 1;
    v_imp := ilab_interno.lote_impedimento(it.lote_id);
    if v_imp is not null then raise exception 'O lote não pode sair: %', v_imp; end if;
    if ilab_interno.zona_do_endereco(it.endereco_id) <> 'comum' then raise exception 'Só sai de endereço comum.'; end if;
    v_inv := ilab_interno.endereco_em_inventario(it.endereco_id);
    if v_inv is not null then raise exception 'O endereço está em inventário (%).', v_inv; end if;
    perform ilab_interno.exigir_acesso_endereco(it.endereco_id);
    v_linhas := v_linhas || jsonb_build_array(jsonb_build_object('lote', it.lote_id, 'endereco', it.endereco_id,
                  'sentido', 'saida', 'quantidade', it.quantidade));
  end loop;
  if v_n = 0 then raise exception 'A remessa não tem itens.'; end if;
  v_ass := ilab_interno.assinatura_livre('remessas', p_id::text, 'autor');
  if v_ass is null then raise exception 'Assine antes (autor, sobre a remessa): a liberação exige assinatura.'; end if;
  select m.id into v_motivo from ilab.motivos_movimentacao m where m.empresa_id = v_emp and m.codigo = 'REMESSA' and m.situacao = 'ativo';
  -- os itens deixam de reservar antes da baixa, para a reserva não bloquear a própria saída
  update ilab.remessa_itens set situacao = 'liberada' where remessa_id = p_id and situacao = 'reservada';
  v_mov := ilab_interno.gravar_movimento(v_emp, 'saida', v_motivo, 'Remessa ' || rm.codigo, 'remessas', p_id::text, null, v_ass, v_linhas);
  update ilab.remessas set situacao = 'liberada', liberado_por = auth.uid(), liberado_em = now(), assinatura_id = v_ass, movimento_id = v_mov,
         versao = versao + 1, atualizado_em = now() where id = p_id;
  return (select codigo from ilab.movimentacoes where id = v_mov);
end $$;
revoke execute on function ilab.liberar_remessa(uuid, integer) from public, anon;
grant execute on function ilab.liberar_remessa(uuid, integer) to authenticated;

create function ilab.cancelar_remessa(p_id uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare rm ilab.remessas; v_mot text;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('estoque.remessa', 'alterar') then
    raise exception 'Você não tem permissão para cancelar remessas.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  rm := ilab_interno.carregar_remessa(p_id, p_versao);
  if rm.situacao <> 'aberta' then raise exception 'Esta remessa não pode passar de % para cancelada.', rm.situacao; end if;
  perform ilab_interno.definir_motivo(v_mot);
  update ilab.remessa_itens set situacao = 'cancelada' where remessa_id = p_id and situacao = 'reservada';
  update ilab.remessas set situacao = 'cancelada', motivo_decisao = v_mot, versao = versao + 1, atualizado_em = now() where id = p_id;
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab.cancelar_remessa(uuid, integer, text) from public, anon;
grant execute on function ilab.cancelar_remessa(uuid, integer, text) to authenticated;

create function ilab.estornar_remessa(p_id uuid, p_versao integer, p_motivo text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); rm ilab.remessas; v_mot text; v_ass bigint; v_dias integer; v_linhas jsonb := '[]'::jsonb;
  it record; v_mov uuid;
begin
  if v_emp is null or not ilab_interno.pode('estoque.remessa_estornar', 'alterar') then
    raise exception 'Você não tem permissão para estornar remessas.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  rm := ilab_interno.carregar_remessa(p_id, p_versao);
  if rm.situacao <> 'liberada' then raise exception 'Esta remessa não pode passar de % para estornada.', rm.situacao; end if;
  if rm.liberado_por = auth.uid() then raise exception 'Quem liberou a remessa não a estorna.'; end if;
  v_dias := ilab_interno.valor_do_parametro(v_emp, 'dias_estorno_remessa')::integer;
  if rm.liberado_em < now() - make_interval(days => v_dias) then
    raise exception 'O prazo de estorno (% dias) passou.', v_dias;
  end if;
  v_ass := ilab_interno.assinatura_livre('remessas', p_id::text, 'anulador');
  if v_ass is null then raise exception 'Assine antes o estorno (anulador, sobre a remessa).'; end if;
  for it in select * from ilab.remessa_itens where remessa_id = p_id and situacao = 'liberada' order by id loop
    perform ilab_interno.exigir_acesso_endereco(it.endereco_id);
    v_linhas := v_linhas || jsonb_build_array(jsonb_build_object('lote', it.lote_id, 'endereco', it.endereco_id,
                  'sentido', 'entrada', 'quantidade', it.quantidade));
  end loop;
  v_mov := ilab_interno.gravar_movimento(v_emp, 'estorno', (select m.motivo_id from ilab.movimentacoes m where m.id = rm.movimento_id),
             v_mot, null, null, rm.movimento_id, v_ass, v_linhas);
  perform ilab_interno.definir_motivo(v_mot);
  update ilab.remessa_itens set situacao = 'estornada' where remessa_id = p_id and situacao = 'liberada';
  update ilab.remessas set situacao = 'estornada', estorno_movimento_id = v_mov, estornado_por = auth.uid(), estornado_em = now(),
         motivo_decisao = v_mot, versao = versao + 1, atualizado_em = now() where id = p_id;
  perform ilab_interno.definir_motivo('');
  return (select codigo from ilab.movimentacoes where id = v_mov);
end $$;
revoke execute on function ilab.estornar_remessa(uuid, integer, text) from public, anon;
grant execute on function ilab.estornar_remessa(uuid, integer, text) to authenticated;

create function ilab.listar_remessas(p_situacao text default null, p_limite integer default 100)
returns table (id uuid, codigo text, situacao text, versao integer, almoxarifado text, destino text, transportadora text, motivo text,
               documento text, itens bigint, montado_por text, montado_em timestamptz, liberado_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.remessa', 'consultar') then
    raise exception 'Você não tem permissão para consultar remessas.';
  end if;
  return query
    select r.id, r.codigo, r.situacao, r.versao, a.nome, d.razao_social, t.razao_social, r.motivo, r.documento,
           (select count(*) from ilab.remessa_itens i where i.remessa_id = r.id and i.situacao <> 'removida'),
           coalesce(u.nome, 'Sistema'), r.montado_em, r.liberado_em
      from ilab.remessas r
      join ilab.almoxarifados a on a.id = r.almoxarifado_id and a.empresa_id = r.empresa_id
      join ilab.pessoas_juridicas d on d.id = r.destino_id and d.empresa_id = r.empresa_id
      left join ilab.pessoas_juridicas t on t.id = r.transportadora_id and t.empresa_id = r.empresa_id
      left join ilab.usuarios u on u.id = r.montado_por
     where r.empresa_id = v_emp and (p_situacao is null or r.situacao = p_situacao)
     order by r.montado_em desc
     limit least(greatest(coalesce(p_limite, 100), 1), 300);
end $$;
revoke execute on function ilab.listar_remessas(text, integer) from public, anon;
grant execute on function ilab.listar_remessas(text, integer) to authenticated;

create function ilab.ficha_da_remessa(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); r ilab.remessas;
begin
  if v_emp is null or not ilab_interno.pode('estoque.remessa', 'consultar') then
    raise exception 'Você não tem permissão para consultar remessas.';
  end if;
  select * into r from ilab.remessas where id = p_id and empresa_id = v_emp;
  if not found then raise exception 'Remessa não encontrada.'; end if;
  return jsonb_build_object(
    'remessa', jsonb_build_object('id', r.id, 'codigo', r.codigo, 'situacao', r.situacao, 'versao', r.versao, 'motivo', r.motivo,
        'observacao', r.observacao, 'local_entrega', r.local_entrega, 'documento', r.documento, 'motivo_decisao', r.motivo_decisao,
        'almoxarifado_id', r.almoxarifado_id,
        'destino', (select p.razao_social from ilab.pessoas_juridicas p where p.id = r.destino_id),
        'transportadora', (select p.razao_social from ilab.pessoas_juridicas p where p.id = r.transportadora_id),
        'montado_por', (select u.nome from ilab.usuarios u where u.id = r.montado_por), 'montado_em', r.montado_em,
        'liberado_por', (select u.nome from ilab.usuarios u where u.id = r.liberado_por), 'liberado_em', r.liberado_em,
        'movimento', (select m.codigo from ilab.movimentacoes m where m.id = r.movimento_id),
        'estorno', (select m.codigo from ilab.movimentacoes m where m.id = r.estorno_movimento_id)),
    'itens', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'lote', l.numero_interno, 'lote_fabricante', l.lote_fabricante,
                'material', m.codigo || ' - ' || m.descricao, 'endereco', e.codigo_completo, 'quantidade', i.quantidade,
                'valor_unitario', i.valor_unitario, 'justificativa_fefo', i.justificativa_fefo, 'situacao', i.situacao) order by i.criado_em)
          from ilab.remessa_itens i join ilab.lotes l on l.id = i.lote_id and l.empresa_id = i.empresa_id
          join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
          join ilab.enderecos_almoxarifado e on e.id = i.endereco_id and e.empresa_id = i.empresa_id
         where i.remessa_id = r.id and i.situacao <> 'removida'), '[]'::jsonb));
end $$;
revoke execute on function ilab.ficha_da_remessa(uuid) from public, anon;
grant execute on function ilab.ficha_da_remessa(uuid) to authenticated;

create function ilab.destinos_do_lote(p_lote uuid)
returns table (remessa_id uuid, codigo text, situacao text, destino text, cnpj text, local_entrega text, quantidade numeric, liberado_em timestamptz,
               liberado_por text, motivo text, documento text, transportadora text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.remessa', 'consultar') then
    raise exception 'Você não tem permissão para consultar remessas.';
  end if;
  return query
    select r.id, r.codigo, r.situacao, d.razao_social, d.cnpj, r.local_entrega, sum(i.quantidade), r.liberado_em, coalesce(u.nome, 'Sistema'),
           r.motivo, r.documento, t.razao_social
      from ilab.remessa_itens i
      join ilab.remessas r on r.id = i.remessa_id and r.empresa_id = i.empresa_id
      join ilab.pessoas_juridicas d on d.id = r.destino_id and d.empresa_id = r.empresa_id
      left join ilab.pessoas_juridicas t on t.id = r.transportadora_id and t.empresa_id = r.empresa_id
      left join ilab.usuarios u on u.id = r.liberado_por
     where i.empresa_id = v_emp and i.lote_id = p_lote and i.situacao in ('liberada', 'estornada')
     group by r.id, r.codigo, r.situacao, d.razao_social, d.cnpj, r.local_entrega, r.liberado_em, u.nome, r.motivo, r.documento, t.razao_social
     order by r.liberado_em desc;
end $$;
revoke execute on function ilab.destinos_do_lote(uuid) from public, anon;
grant execute on function ilab.destinos_do_lote(uuid) to authenticated;

create function ilab.exportar_remessas(p_situacao text default null)
returns table (remessa text, situacao text, destino text, transportadora text, motivo text, documento text, lote text, material text,
               endereco text, quantidade text, valor_unitario text, liberado_em text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.remessa', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar remessas.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.remessa, x.lote), '[]'::jsonb) into v_n, v_dados
    from (select r.codigo as remessa, r.situacao, d.razao_social as destino, coalesce(t.razao_social, '') as transportadora, r.motivo,
                 coalesce(r.documento, '') as documento, l.numero_interno as lote, m.codigo || ' - ' || m.descricao as material,
                 e.codigo_completo as endereco, trim_scale(i.quantidade)::text as quantidade, coalesce(trim_scale(i.valor_unitario)::text, '') as valor_unitario,
                 coalesce(to_char(r.liberado_em, 'DD/MM/YYYY HH24:MI'), '') as liberado_em
            from ilab.remessa_itens i join ilab.remessas r on r.id = i.remessa_id and r.empresa_id = i.empresa_id
            join ilab.pessoas_juridicas d on d.id = r.destino_id and d.empresa_id = r.empresa_id
            left join ilab.pessoas_juridicas t on t.id = r.transportadora_id and t.empresa_id = r.empresa_id
            join ilab.lotes l on l.id = i.lote_id and l.empresa_id = i.empresa_id
            join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
            join ilab.enderecos_almoxarifado e on e.id = i.endereco_id and e.empresa_id = i.empresa_id
           where i.empresa_id = v_emp and i.situacao <> 'removida' and (p_situacao is null or r.situacao = p_situacao)) x;
  perform ilab_interno.registrar_emissao('remessas', 'exportacao', jsonb_build_object('situacao', p_situacao), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(remessa text, situacao text, destino text, transportadora text, motivo text,
    documento text, lote text, material text, endereco text, quantidade text, valor_unitario text, liberado_em text);
end $$;
revoke execute on function ilab.exportar_remessas(text) from public, anon;
grant execute on function ilab.exportar_remessas(text) to authenticated;

notify pgrst, 'reload schema';
