-- Migração 50: Devolução da sobra da produção e devolução ao fornecedor (Estoque, fatia E3; AR-EST-03 v0.2, D-DEV-01 a 08 aprovadas).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
-- Duas tabelas (devolucoes, devolucao_itens), 2 funções de acesso, 1 parâmetro (devolucao_sobra_direta, padrão desligado).
-- A sobra volta pela entrada de devolução (migração 38, lote …-DEVn com análise do CQ) ou, se o parâmetro estiver ligado,
-- direto ao mesmo lote em endereço comum. A devolução ao fornecedor gera a saída (motivo DEV-FORN) com aprovação e assinatura.

insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('devolucao_sobra_direta', 'estoque', 'Saída de lotes', 'A sobra da produção volta direto ao mesmo lote',
   'Desligado (recomendado), a sobra entra como devolução com análise do CQ, em lote novo. Ligado, volta ao mesmo lote em endereço comum, se o lote ainda puder ser usado.',
   'simnao', null, null, null, false, 'false', 'false', false, 'Estoque (devolução)', 330);

create table ilab.devolucoes (
  id                uuid primary key default gen_random_uuid(),
  empresa_id        uuid not null references ilab.empresas (id),
  codigo            text not null,
  tipo              text not null check (tipo in ('sobra', 'fornecedor')),
  justificativa     text not null check (char_length(btrim(justificativa)) >= 5),
  solicitacao_id    uuid,
  fornecedor_id     uuid,
  nota_devolucao    text check (nota_devolucao is null or char_length(nota_devolucao) <= 40),
  situacao          text not null default 'registrada' check (situacao in ('registrada', 'aprovada', 'concluida', 'recusada', 'cancelada')),
  versao            integer not null default 1,
  registrado_por    uuid not null default auth.uid(),
  registrado_em     timestamptz not null default now(),
  aprovado_por      uuid,
  aprovado_em       timestamptz,
  motivo_decisao    text,
  concluido_por     uuid,
  concluido_em      timestamptz,
  assinatura_id     bigint,
  movimento_id      uuid,
  entrada_id        uuid,
  atualizado_em     timestamptz,
  unique (id, empresa_id),
  unique (empresa_id, codigo),
  check ((tipo = 'sobra' and solicitacao_id is not null and fornecedor_id is null)
      or (tipo = 'fornecedor' and fornecedor_id is not null and solicitacao_id is null and nota_devolucao is not null)),
  foreign key (solicitacao_id, empresa_id) references ilab.solicitacoes_material (id, empresa_id),
  foreign key (fornecedor_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id),
  foreign key (movimento_id, empresa_id) references ilab.movimentacoes (id, empresa_id),
  foreign key (entrada_id, empresa_id) references ilab.entradas (id, empresa_id)
);
create index devolucoes_situacao on ilab.devolucoes (empresa_id, situacao, registrado_em desc);

create table ilab.devolucao_itens (
  id           uuid primary key default gen_random_uuid(),
  empresa_id   uuid not null references ilab.empresas (id),
  devolucao_id uuid not null,
  lote_id      uuid not null,
  endereco_id  uuid,
  quantidade   numeric(18, 4) not null check (quantidade > 0),
  unique (id, empresa_id),
  foreign key (devolucao_id, empresa_id) references ilab.devolucoes (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (endereco_id, empresa_id) references ilab.enderecos_almoxarifado (id, empresa_id)
);
create unique index devolucao_itens_unico on ilab.devolucao_itens (devolucao_id, lote_id, coalesce(endereco_id, '00000000-0000-0000-0000-000000000000'::uuid));

create trigger devolucoes_auditoria after insert or update on ilab.devolucoes
  for each row execute function ilab_interno.registrar_auditoria();
create trigger devolucao_itens_auditoria after insert or update on ilab.devolucao_itens
  for each row execute function ilab_interno.registrar_auditoria();

insert into ilab.funcoes (chave, modulo, nome) values
  ('estoque.devolucao', 'Estoque', 'Devolução da produção e ao fornecedor'),
  ('estoque.devolucao_aprovar', 'Estoque', 'Aprovação de devolução');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('estoque.devolucao'), ('estoque.devolucao_aprovar')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

alter table ilab.devolucoes enable row level security;
alter table ilab.devolucao_itens enable row level security;
create policy devolucoes_sel on ilab.devolucoes for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.devolucao', 'consultar'));
create policy devolucao_itens_sel on ilab.devolucao_itens for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.devolucao', 'consultar'));
grant select on ilab.devolucoes, ilab.devolucao_itens to authenticated;
revoke all on ilab.devolucoes, ilab.devolucao_itens from anon;
revoke insert, update, delete, truncate on ilab.devolucoes, ilab.devolucao_itens from authenticated;
grant all on ilab.devolucoes, ilab.devolucao_itens to service_role;

-- a assinatura de uma devolução também não vale duas vezes
create or replace function ilab_interno.assinatura_livre(p_tabela text, p_registro text, p_significado text) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = p_tabela
     and s.registro_id = p_registro and s.significado = p_significado
     and s.assinado_em >= now() - interval '10 minutes'
     and not exists (select 1 from ilab.movimentacoes m where m.assinatura_id = s.id)
     and not exists (select 1 from ilab.solicitacoes_material x where x.aprovacao_assinatura_id = s.id or x.entrega_assinatura_id = s.id)
     and not exists (select 1 from ilab.devolucoes d where d.assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;

create function ilab_interno.carregar_devolucao(p_id uuid, p_versao integer) returns ilab.devolucoes
language plpgsql security definer set search_path = '' as $$
declare d ilab.devolucoes;
begin
  select * into d from ilab.devolucoes where id = p_id and empresa_id = ilab_interno.empresa_atual() for update;
  if not found then raise exception 'Devolução não encontrada.'; end if;
  if p_versao is not null and p_versao <> d.versao then
    raise exception 'A devolução mudou desde que você abriu. Atualize e tente de novo.';
  end if;
  return d;
end $$;
revoke execute on function ilab_interno.carregar_devolucao(uuid, integer) from public, anon, authenticated;

create function ilab_interno.passar_devolucao(p_id uuid, p_de text[], p_para text) returns void
language plpgsql security definer set search_path = '' as $$
declare d ilab.devolucoes;
begin
  select * into d from ilab.devolucoes where id = p_id;
  if not (d.situacao = any (p_de)) then
    raise exception 'Esta devolução não pode passar de % para %.', d.situacao, p_para;
  end if;
  update ilab.devolucoes set situacao = p_para, versao = versao + 1, atualizado_em = now() where id = p_id;
end $$;
revoke execute on function ilab_interno.passar_devolucao(uuid, text[], text) from public, anon, authenticated;

-- quanto de cada lote foi entregue na solicitação e quanto já está devolvido (ou em devolução)
create function ilab_interno.sobra_do_lote(p_solicitacao uuid, p_lote uuid, p_ignorar uuid default null)
returns table (entregue numeric, devolvido numeric)
language sql stable security definer set search_path = '' as $$
  select coalesce((select sum(si.quantidade) from ilab.separacao_itens si join ilab.separacoes sp on sp.id = si.separacao_id
                    where sp.solicitacao_id = p_solicitacao and si.lote_id = p_lote and si.situacao = 'entregue'), 0),
         coalesce((select sum(di.quantidade) from ilab.devolucao_itens di join ilab.devolucoes d on d.id = di.devolucao_id
                    where d.tipo = 'sobra' and d.solicitacao_id = p_solicitacao and di.lote_id = p_lote
                      and d.situacao in ('registrada', 'aprovada', 'concluida') and d.id is distinct from p_ignorar), 0)
$$;
revoke execute on function ilab_interno.sobra_do_lote(uuid, uuid, uuid) from public, anon, authenticated;

create function ilab.registrar_devolucao(p_tipo text, p_solicitacao uuid, p_fornecedor uuid, p_nota text, p_justificativa text, p_itens jsonb)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_id uuid; it jsonb; v_lote uuid; v_end uuid; v_qtd numeric; r record; s ilab.solicitacoes_material;
  v_livre numeric; v_nota text := nullif(btrim(coalesce(p_nota, '')), '');
begin
  if v_emp is null or not ilab_interno.pode('estoque.devolucao', 'incluir') then
    raise exception 'Você não tem permissão para registrar devoluções.';
  end if;
  if p_tipo is null or p_tipo not in ('sobra', 'fornecedor') then raise exception 'Escolha o tipo da devolução.'; end if;
  if p_justificativa is null or char_length(btrim(p_justificativa)) < 5 then
    raise exception 'Informe a justificativa (pelo menos 5 caracteres).';
  end if;
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Informe pelo menos um item.';
  end if;
  if p_tipo = 'sobra' then
    select * into s from ilab.solicitacoes_material where id = p_solicitacao and empresa_id = v_emp for update;
    if not found or s.situacao <> 'atendida' then raise exception 'Só se devolve sobra de solicitação atendida.'; end if;
    perform ilab_interno.exigir_acesso_almoxarifado(s.almoxarifado_id);
  else
    if p_fornecedor is null or not exists (select 1 from ilab.pessoas_juridicas where id = p_fornecedor and empresa_id = v_emp
                                            and situacao = 'ativo' and 'fornecedor' = any (tipos)) then
      raise exception 'Escolha um fornecedor ativo.';
    end if;
    if v_nota is null then raise exception 'Informe o número da nota de devolução.'; end if;
  end if;
  insert into ilab.devolucoes (empresa_id, codigo, tipo, justificativa, solicitacao_id, fornecedor_id, nota_devolucao)
    values (v_emp, 'DEV-' || lpad(ilab_interno.proximo_numero(v_emp, 'devolucoes')::text, 6, '0'), p_tipo, btrim(p_justificativa),
            case when p_tipo = 'sobra' then p_solicitacao end, case when p_tipo = 'fornecedor' then p_fornecedor end,
            case when p_tipo = 'fornecedor' then v_nota end)
    returning id into v_id;
  for it in select * from jsonb_array_elements(p_itens) loop
    v_lote := nullif(it ->> 'lote', '')::uuid; v_end := nullif(it ->> 'endereco', '')::uuid; v_qtd := (it ->> 'quantidade')::numeric;
    if v_qtd is null or v_qtd <= 0 then raise exception 'Informe uma quantidade maior que zero em cada item.'; end if;
    if not exists (select 1 from ilab.lotes where id = v_lote and empresa_id = v_emp) then raise exception 'Lote não encontrado.'; end if;
    if p_tipo = 'sobra' then
      select * into r from ilab_interno.sobra_do_lote(p_solicitacao, v_lote, v_id);
      if r.entregue = 0 then raise exception 'Este lote não foi entregue nesta solicitação.'; end if;
      if v_qtd > r.entregue - r.devolvido then
        raise exception 'A devolução passa do que foi entregue: ainda podem voltar % deste lote.', trim_scale(r.entregue - r.devolvido)::text;
      end if;
      v_end := null;
    else
      if v_end is null then raise exception 'Informe o endereço de onde o lote sai.'; end if;
      perform ilab_interno.exigir_acesso_endereco(v_end);
      select coalesce(q.quantidade, 0) - ilab_interno.reservado(v_lote, v_end) into v_livre
        from (select 1) x left join ilab.saldos_estoque q on q.lote_id = v_lote and q.endereco_id = v_end;
      if v_qtd > coalesce(v_livre, 0) then
        raise exception 'Saldo insuficiente: há % livres no endereço escolhido.', trim_scale(greatest(coalesce(v_livre, 0), 0))::text;
      end if;
    end if;
    insert into ilab.devolucao_itens (empresa_id, devolucao_id, lote_id, endereco_id, quantidade) values (v_emp, v_id, v_lote, v_end, v_qtd);
  end loop;
  return v_id;
end $$;
revoke execute on function ilab.registrar_devolucao(text, uuid, uuid, text, text, jsonb) from public, anon;
grant execute on function ilab.registrar_devolucao(text, uuid, uuid, text, text, jsonb) to authenticated;

create function ilab.aprovar_devolucao(p_id uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare d ilab.devolucoes;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('estoque.devolucao_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para aprovar devoluções.';
  end if;
  d := ilab_interno.carregar_devolucao(p_id, p_versao);
  if d.registrado_por = auth.uid() then raise exception 'Quem registrou não pode aprovar a própria devolução.'; end if;
  perform ilab_interno.passar_devolucao(p_id, array['registrada'], 'aprovada');
  update ilab.devolucoes set aprovado_por = auth.uid(), aprovado_em = now() where id = p_id;
end $$;
revoke execute on function ilab.aprovar_devolucao(uuid, integer) from public, anon;
grant execute on function ilab.aprovar_devolucao(uuid, integer) to authenticated;

create function ilab.recusar_devolucao(p_id uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare d ilab.devolucoes; v_motivo text;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('estoque.devolucao_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para recusar devoluções.';
  end if;
  v_motivo := ilab_interno.exigir_motivo(p_motivo);
  d := ilab_interno.carregar_devolucao(p_id, p_versao);
  if d.registrado_por = auth.uid() then raise exception 'Quem registrou não pode recusar a própria devolução; cancele-a.'; end if;
  perform ilab_interno.passar_devolucao(p_id, array['registrada'], 'recusada');
  update ilab.devolucoes set aprovado_por = auth.uid(), aprovado_em = now(), motivo_decisao = v_motivo where id = p_id;
end $$;
revoke execute on function ilab.recusar_devolucao(uuid, integer, text) from public, anon;
grant execute on function ilab.recusar_devolucao(uuid, integer, text) to authenticated;

create function ilab.cancelar_devolucao(p_id uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare d ilab.devolucoes; v_motivo text;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('estoque.devolucao', 'alterar') then
    raise exception 'Você não tem permissão para cancelar devoluções.';
  end if;
  v_motivo := ilab_interno.exigir_motivo(p_motivo);
  d := ilab_interno.carregar_devolucao(p_id, p_versao);
  if d.registrado_por <> auth.uid() and not ilab_interno.pode('estoque.devolucao_aprovar', 'alterar') then
    raise exception 'Só quem registrou ou quem aprova cancela a devolução.';
  end if;
  perform ilab_interno.passar_devolucao(p_id, array['registrada', 'aprovada'], 'cancelada');
  update ilab.devolucoes set motivo_decisao = v_motivo where id = p_id;
end $$;
revoke execute on function ilab.cancelar_devolucao(uuid, integer, text) from public, anon;
grant execute on function ilab.cancelar_devolucao(uuid, integer, text) to authenticated;

-- p_destinos: [{ "item": uuid, "endereco": uuid }], usado só no retorno direto da sobra
create function ilab.concluir_devolucao(p_id uuid, p_versao integer, p_destinos jsonb default '[]'::jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); d ilab.devolucoes; v_ass bigint; li record; v_linhas jsonb := '[]'::jsonb; v_mov uuid;
  v_dest uuid; v_imp text; v_motivo uuid; v_ent uuid; v_itens jsonb := '[]'::jsonb; v_motivo_ent uuid; v_cod text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.devolucao', 'alterar') then
    raise exception 'Você não tem permissão para concluir devoluções.';
  end if;
  d := ilab_interno.carregar_devolucao(p_id, p_versao);
  if d.situacao <> 'aprovada' then
    raise exception 'Esta devolução não pode passar de % para concluida.', d.situacao;
  end if;
  v_ass := ilab_interno.assinatura_livre('devolucoes', p_id::text, 'autor');
  if v_ass is null then raise exception 'Assine antes (autor, sobre a devolução): a conclusão exige assinatura.'; end if;

  if d.tipo = 'fornecedor' then
    select m.id into v_motivo from ilab.motivos_movimentacao m where m.empresa_id = v_emp and m.codigo = 'DEV-FORN' and m.situacao = 'ativo';
    for li in select * from ilab.devolucao_itens where devolucao_id = p_id order by id loop
      perform ilab_interno.exigir_acesso_endereco(li.endereco_id);
      v_linhas := v_linhas || jsonb_build_array(jsonb_build_object('lote', li.lote_id, 'endereco', li.endereco_id, 'sentido', 'saida', 'quantidade', li.quantidade));
    end loop;
    v_mov := ilab_interno.gravar_movimento(v_emp, 'saida', v_motivo, 'Devolução ao fornecedor ' || d.codigo || ' (nota ' || d.nota_devolucao || ')',
                                           'devolucoes', p_id::text, null, v_ass, v_linhas);
    update ilab.devolucoes set movimento_id = v_mov where id = p_id;
  elsif ilab_interno.valor_do_parametro(v_emp, 'devolucao_sobra_direta') = 'true' then
    for li in select * from ilab.devolucao_itens where devolucao_id = p_id order by id loop
      select nullif(x ->> 'endereco', '')::uuid into v_dest from jsonb_array_elements(coalesce(p_destinos, '[]'::jsonb)) x where x ->> 'item' = li.id::text;
      if v_dest is null then raise exception 'Escolha o endereço de destino de cada lote devolvido.'; end if;
      v_imp := ilab_interno.lote_impedimento(li.lote_id);
      if v_imp is not null then
        raise exception 'O lote não pode voltar direto ao estoque: %. Use a entrada de devolução.', v_imp;
      end if;
      perform ilab_interno.exigir_acesso_endereco(v_dest);
      if not exists (select 1 from ilab.enderecos_almoxarifado e where e.id = v_dest and e.empresa_id = v_emp and e.situacao = 'ativo')
         or ilab_interno.zona_do_endereco(v_dest) <> 'comum' then
        raise exception 'A sobra só volta direto para endereço comum e ativo.';
      end if;
      update ilab.devolucao_itens set endereco_id = v_dest where id = li.id;
      v_linhas := v_linhas || jsonb_build_array(jsonb_build_object('lote', li.lote_id, 'endereco', v_dest, 'sentido', 'entrada', 'quantidade', li.quantidade));
    end loop;
    v_mov := ilab_interno.gravar_movimento(v_emp, 'entrada', null, 'Retorno da sobra ' || d.codigo, 'devolucoes', p_id::text, null, v_ass, v_linhas);
    update ilab.devolucoes set movimento_id = v_mov where id = p_id;
  else
    select m.id into v_motivo_ent from ilab.motivos_entrada m
     where m.empresa_id = v_emp and m.ativo and m.tipo_aplicavel in ('todos', 'devolucao') order by m.codigo limit 1;
    if v_motivo_ent is null then raise exception 'Cadastre um motivo de entrada ativo para devolução antes de concluir.'; end if;
    for li in select di.*, l.material_id from ilab.devolucao_itens di join ilab.lotes l on l.id = di.lote_id and l.empresa_id = di.empresa_id
               where di.devolucao_id = p_id order by di.id loop
      v_itens := v_itens || jsonb_build_array(jsonb_build_object('material_id', li.material_id, 'lote_origem_id', li.lote_id, 'quantidade', li.quantidade));
    end loop;
    v_ent := ilab.registrar_entrada('devolucao', v_motivo_ent, null, 'Sobra da produção ' || d.codigo || ': ' || d.justificativa, v_itens);
    update ilab.devolucoes set entrada_id = v_ent where id = p_id;
  end if;
  update ilab.devolucoes set concluido_por = auth.uid(), concluido_em = now(), assinatura_id = v_ass where id = p_id;
  perform ilab_interno.passar_devolucao(p_id, array['aprovada'], 'concluida');
  select coalesce((select m.codigo from ilab.movimentacoes m where m.id = v_mov), (select e.numero from ilab.entradas e where e.id = v_ent)) into v_cod;
  return v_cod;
end $$;
revoke execute on function ilab.concluir_devolucao(uuid, integer, jsonb) from public, anon;
grant execute on function ilab.concluir_devolucao(uuid, integer, jsonb) to authenticated;

create function ilab.sobras_da_solicitacao(p_solicitacao uuid)
returns table (lote_id uuid, numero_interno text, material text, unidade text, entregue numeric, devolvido numeric, pode_devolver numeric)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.devolucao', 'consultar') then
    raise exception 'Você não tem permissão para consultar devoluções.';
  end if;
  return query
    select l.id, l.numero_interno, m.codigo || ' - ' || m.descricao, u.sigla, x.entregue, x.devolvido, x.entregue - x.devolvido
      from (select distinct si.lote_id from ilab.separacao_itens si join ilab.separacoes sp on sp.id = si.separacao_id
             where sp.solicitacao_id = p_solicitacao and sp.empresa_id = v_emp and si.situacao = 'entregue') e
      join ilab.lotes l on l.id = e.lote_id and l.empresa_id = v_emp
      join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
      left join ilab.unidades_medida u on u.id = l.unidade_id and u.empresa_id = l.empresa_id
      cross join lateral ilab_interno.sobra_do_lote(p_solicitacao, l.id) x
     order by l.numero_interno;
end $$;
revoke execute on function ilab.sobras_da_solicitacao(uuid) from public, anon;
grant execute on function ilab.sobras_da_solicitacao(uuid) to authenticated;

create function ilab.listar_devolucoes(p_tipo text default null, p_situacao text default null, p_limite integer default 100)
returns table (id uuid, codigo text, tipo text, situacao text, versao integer, solicitacao text, fornecedor text, nota_devolucao text,
               itens bigint, registrado_por text, registrado_por_id uuid, registrado_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.devolucao', 'consultar') then
    raise exception 'Você não tem permissão para consultar devoluções.';
  end if;
  return query
    select d.id, d.codigo, d.tipo, d.situacao, d.versao, s.codigo, p.razao_social, d.nota_devolucao,
           (select count(*) from ilab.devolucao_itens i where i.devolucao_id = d.id), coalesce(u.nome, 'Sistema'), d.registrado_por, d.registrado_em
      from ilab.devolucoes d
      left join ilab.solicitacoes_material s on s.id = d.solicitacao_id and s.empresa_id = d.empresa_id
      left join ilab.pessoas_juridicas p on p.id = d.fornecedor_id and p.empresa_id = d.empresa_id
      left join ilab.usuarios u on u.id = d.registrado_por
     where d.empresa_id = v_emp and (p_tipo is null or d.tipo = p_tipo) and (p_situacao is null or d.situacao = p_situacao)
     order by d.registrado_em desc
     limit least(greatest(coalesce(p_limite, 100), 1), 300);
end $$;
revoke execute on function ilab.listar_devolucoes(text, text, integer) from public, anon;
grant execute on function ilab.listar_devolucoes(text, text, integer) to authenticated;

create function ilab.ficha_da_devolucao(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); d ilab.devolucoes;
begin
  if v_emp is null or not ilab_interno.pode('estoque.devolucao', 'consultar') then
    raise exception 'Você não tem permissão para consultar devoluções.';
  end if;
  select * into d from ilab.devolucoes where id = p_id and empresa_id = v_emp;
  if not found then raise exception 'Devolução não encontrada.'; end if;
  return jsonb_build_object(
    'devolucao', jsonb_build_object('id', d.id, 'codigo', d.codigo, 'tipo', d.tipo, 'situacao', d.situacao, 'versao', d.versao,
        'justificativa', d.justificativa, 'nota_devolucao', d.nota_devolucao, 'motivo_decisao', d.motivo_decisao,
        'solicitacao', (select s.codigo from ilab.solicitacoes_material s where s.id = d.solicitacao_id),
        'fornecedor', (select p.razao_social from ilab.pessoas_juridicas p where p.id = d.fornecedor_id),
        'registrado_por_id', d.registrado_por,
        'movimento', (select m.codigo from ilab.movimentacoes m where m.id = d.movimento_id),
        'entrada', (select e.numero from ilab.entradas e where e.id = d.entrada_id)),
    'itens', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'lote', l.numero_interno, 'material', m.codigo || ' - ' || m.descricao,
                'endereco', e.codigo_completo, 'quantidade', i.quantidade) order by l.numero_interno)
          from ilab.devolucao_itens i join ilab.lotes l on l.id = i.lote_id and l.empresa_id = i.empresa_id
          join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
          left join ilab.enderecos_almoxarifado e on e.id = i.endereco_id and e.empresa_id = i.empresa_id
         where i.devolucao_id = d.id), '[]'::jsonb),
    'linha_do_tempo', (select jsonb_agg(p order by (p ->> 'em')) from (
        select jsonb_build_object('em', d.registrado_em, 'passo', 'Registro', 'quem', (select nome from ilab.usuarios where id = d.registrado_por)) p
        union all
        select jsonb_build_object('em', d.aprovado_em, 'passo', case when d.situacao = 'recusada' then 'Recusa' else 'Aprovação' end,
                 'quem', (select nome from ilab.usuarios where id = d.aprovado_por), 'motivo', d.motivo_decisao) where d.aprovado_em is not null
        union all
        select jsonb_build_object('em', d.concluido_em, 'passo', 'Conclusão', 'quem', (select nome from ilab.usuarios where id = d.concluido_por))
         where d.concluido_em is not null
        union all
        select jsonb_build_object('em', d.atualizado_em, 'passo', 'Cancelamento', 'motivo', d.motivo_decisao) where d.situacao = 'cancelada') t));
end $$;
revoke execute on function ilab.ficha_da_devolucao(uuid) from public, anon;
grant execute on function ilab.ficha_da_devolucao(uuid) to authenticated;

create function ilab.exportar_devolucoes(p_situacao text default null)
returns table (codigo text, tipo text, situacao text, solicitacao text, fornecedor text, nota_devolucao text, itens text, registrado_por text, registrado_em text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.devolucao', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar as devoluções.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.codigo), '[]'::jsonb) into v_n, v_dados
    from (select l.codigo, case l.tipo when 'sobra' then 'Sobra da produção' else 'Ao fornecedor' end as tipo, l.situacao,
                 coalesce(l.solicitacao, '') as solicitacao, coalesce(l.fornecedor, '') as fornecedor, coalesce(l.nota_devolucao, '') as nota_devolucao,
                 l.itens::text as itens, l.registrado_por, to_char(l.registrado_em, 'DD/MM/YYYY HH24:MI') as registrado_em
            from ilab.listar_devolucoes(null, p_situacao, 300) l) x;
  perform ilab_interno.registrar_emissao('devolucoes', 'exportacao', jsonb_strip_nulls(jsonb_build_object('situacao', p_situacao)), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(codigo text, tipo text, situacao text, solicitacao text, fornecedor text,
    nota_devolucao text, itens text, registrado_por text, registrado_em text);
end $$;
revoke execute on function ilab.exportar_devolucoes(text) from public, anon;
grant execute on function ilab.exportar_devolucoes(text) to authenticated;

notify pgrst, 'reload schema';
