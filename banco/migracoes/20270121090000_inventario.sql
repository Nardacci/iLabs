-- Migração 52: Inventário do estoque (Estoque, fatia E5; AR-EST-05 v0.2, D-INV-01 a 10 aprovadas).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
-- Três tabelas (inventarios, inventario_itens, inventario_contagens), 4 funções de acesso, motivo de movimentação AJ-INV.
-- Abrir tira a fotografia do saldo e trava os endereços com saldo (trava única na gravação de movimentos e de reservas).
-- Contagem cega até 3 vezes, sempre por outra pessoa; justificativa; apuração por quem não contou nem justificou, num só
-- movimento de ajuste assinado; divergência acima do limite da empresa exige a aprovação da Qualidade.

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.inventarios (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references ilab.empresas (id),
  codigo              text not null,
  almoxarifado_id     uuid not null,
  motivo              text not null check (char_length(btrim(motivo)) >= 5),
  data                date not null default current_date,
  situacao            text not null default 'aberto' check (situacao in ('aberto', 'processado', 'cancelado')),
  versao              integer not null default 1,
  aberto_por          uuid not null default auth.uid(),
  aberto_em           timestamptz not null default now(),
  aprovado_qualidade_por uuid,
  aprovado_qualidade_em  timestamptz,
  assinatura_qualidade_id bigint,
  processado_por      uuid,
  processado_em       timestamptz,
  assinatura_id       bigint,
  movimento_id        uuid,
  motivo_decisao      text,
  atualizado_em       timestamptz,
  unique (id, empresa_id),
  unique (empresa_id, codigo),
  foreign key (almoxarifado_id, empresa_id) references ilab.almoxarifados (id, empresa_id),
  foreign key (movimento_id, empresa_id) references ilab.movimentacoes (id, empresa_id)
);
create index inventarios_situacao on ilab.inventarios (empresa_id, situacao, aberto_em desc);

create table ilab.inventario_itens (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references ilab.empresas (id),
  inventario_id       uuid not null,
  lote_id             uuid not null,
  endereco_id         uuid not null,
  saldo_sistema       numeric(18, 4) not null check (saldo_sistema > 0),
  situacao            text not null default 'pendente' check (situacao in ('pendente', 'divergente', 'a_justificar', 'fechado', 'justificado')),
  rodada              integer not null default 1,
  contagens_na_rodada integer not null default 0 check (contagens_na_rodada between 0 and 3),
  quantidade_final    numeric(18, 4) check (quantidade_final >= 0),
  justificativa       text check (justificativa is null or char_length(btrim(justificativa)) >= 5),
  justificado_por     uuid,
  justificado_em      timestamptz,
  unique (id, empresa_id),
  unique (inventario_id, lote_id, endereco_id),
  foreign key (inventario_id, empresa_id) references ilab.inventarios (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (endereco_id, empresa_id) references ilab.enderecos_almoxarifado (id, empresa_id)
);
create index inventario_itens_endereco on ilab.inventario_itens (empresa_id, endereco_id);

create table ilab.inventario_contagens (
  id          bigint generated always as identity primary key,
  empresa_id  uuid not null references ilab.empresas (id),
  item_id     uuid not null,
  rodada      integer not null,
  numero      integer not null check (numero between 1 and 3),
  quantidade  numeric(18, 4) not null check (quantidade >= 0),
  contado_por uuid not null default auth.uid(),
  contado_em  timestamptz not null default now(),
  unique (item_id, rodada, numero),
  foreign key (item_id, empresa_id) references ilab.inventario_itens (id, empresa_id)
);

create trigger inventarios_auditoria after insert or update on ilab.inventarios
  for each row execute function ilab_interno.registrar_auditoria();
create trigger inventario_itens_auditoria after insert or update on ilab.inventario_itens
  for each row execute function ilab_interno.registrar_auditoria();
create trigger inventario_contagens_auditoria after insert on ilab.inventario_contagens
  for each row execute function ilab_interno.registrar_auditoria();
create trigger inventario_contagens_imutavel before update or delete on ilab.inventario_contagens
  for each row execute function ilab_interno.bloquear_registro_do_estoque();
create trigger inventario_contagens_sem_truncate before truncate on ilab.inventario_contagens
  for each statement execute function ilab_interno.bloquear_registro_do_estoque();

-- ---------------------------------------------------------------------------
-- 2. Funções de acesso, RLS e motivo AJ-INV
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('estoque.inventario', 'Estoque', 'Inventário: abrir, contar e consultar'),
  ('estoque.inventario_justificar', 'Estoque', 'Inventário: justificar divergência'),
  ('estoque.inventario_apurar', 'Estoque', 'Inventário: apurar, reabrir e cancelar'),
  ('estoque.inventario_aprovar', 'Estoque', 'Inventário: aprovação da Qualidade para divergência grande');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('estoque.inventario'), ('estoque.inventario_justificar'), ('estoque.inventario_apurar'),
                                          ('estoque.inventario_aprovar')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

alter table ilab.inventarios enable row level security;
alter table ilab.inventario_itens enable row level security;
alter table ilab.inventario_contagens enable row level security;
create policy inventarios_sel on ilab.inventarios for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.inventario', 'consultar'));
-- itens e contagens mostram o saldo do sistema: a contagem é cega, então o contador não os lê direto
create policy inventario_itens_sel on ilab.inventario_itens for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual()
         and (ilab_interno.pode('estoque.inventario_justificar', 'consultar') or ilab_interno.pode('estoque.inventario_apurar', 'consultar')));
create policy inventario_contagens_sel on ilab.inventario_contagens for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual()
         and (ilab_interno.pode('estoque.inventario_justificar', 'consultar') or ilab_interno.pode('estoque.inventario_apurar', 'consultar')));
grant select on ilab.inventarios, ilab.inventario_itens, ilab.inventario_contagens to authenticated;
revoke all on ilab.inventarios, ilab.inventario_itens, ilab.inventario_contagens from anon;
revoke insert, update, delete, truncate on ilab.inventarios, ilab.inventario_itens, ilab.inventario_contagens from authenticated;
grant all on ilab.inventarios, ilab.inventario_itens, ilab.inventario_contagens to service_role;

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
        ('AJ-INV', 'Ajuste de inventário', 'outra')) v(codigo, nome, natureza)
  on conflict do nothing
$$;
select ilab_interno.semear_motivos_movimentacao(e.id) from ilab.empresas e;

-- ---------------------------------------------------------------------------
-- 3. A trava: endereço com inventário aberto não recebe movimento nem reserva
-- ---------------------------------------------------------------------------
create function ilab_interno.endereco_em_inventario(p_endereco uuid) returns text
language sql stable security definer set search_path = '' as $$
  select i.codigo from ilab.inventario_itens ii join ilab.inventarios i on i.id = ii.inventario_id and i.empresa_id = ii.empresa_id
   where ii.endereco_id = p_endereco and i.situacao = 'aberto' limit 1
$$;
revoke execute on function ilab_interno.endereco_em_inventario(uuid) from public, anon, authenticated;

create function ilab_interno.travar_movimento_em_inventario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_inv text; v_origem text;
begin
  v_inv := ilab_interno.endereco_em_inventario(new.endereco_id);
  if v_inv is not null then
    select m.origem_tabela into v_origem from ilab.movimentacoes m where m.id = new.movimentacao_id;
    if v_origem is distinct from 'inventarios' then
      raise exception 'O endereço está em inventário (%): movimentação recusada até o fim do inventário.', v_inv;
    end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.travar_movimento_em_inventario() from public, anon, authenticated;
create trigger movimentacao_itens_trava_inventario before insert on ilab.movimentacao_itens
  for each row execute function ilab_interno.travar_movimento_em_inventario();

create function ilab_interno.travar_reserva_em_inventario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_inv text;
begin
  v_inv := ilab_interno.endereco_em_inventario(new.endereco_id);
  if v_inv is not null then
    raise exception 'O endereço está em inventário (%): separação recusada até o fim do inventário.', v_inv;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.travar_reserva_em_inventario() from public, anon, authenticated;
create trigger separacao_itens_trava_inventario before insert on ilab.separacao_itens
  for each row execute function ilab_interno.travar_reserva_em_inventario();

-- a assinatura de inventário também é de uso único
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
   order by s.assinado_em desc limit 1
$$;

-- ---------------------------------------------------------------------------
-- 4. Apoio interno
-- ---------------------------------------------------------------------------
create function ilab_interno.carregar_inventario(p_id uuid, p_versao integer) returns ilab.inventarios
language plpgsql security definer set search_path = '' as $$
declare v ilab.inventarios;
begin
  select * into v from ilab.inventarios where id = p_id and empresa_id = ilab_interno.empresa_atual() for update;
  if not found then raise exception 'Inventário não encontrado.'; end if;
  if p_versao is not null and p_versao <> v.versao then
    raise exception 'O inventário mudou desde que você abriu. Atualize e tente de novo.';
  end if;
  return v;
end $$;
revoke execute on function ilab_interno.carregar_inventario(uuid, integer) from public, anon, authenticated;

-- quem já contou ou justificou algo neste inventário
create function ilab_interno.participou_do_inventario(p_inventario uuid, p_usuario uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from ilab.inventario_contagens c join ilab.inventario_itens i on i.id = c.item_id
                  where i.inventario_id = p_inventario and c.contado_por = p_usuario)
      or exists (select 1 from ilab.inventario_itens i where i.inventario_id = p_inventario and i.justificado_por = p_usuario)
$$;
revoke execute on function ilab_interno.participou_do_inventario(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. API
-- ---------------------------------------------------------------------------
create function ilab.abrir_inventario(p_almoxarifado uuid, p_enderecos uuid[], p_motivo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_id uuid; v_mot text := btrim(coalesce(p_motivo, '')); r record; v_n integer := 0; v_ocupado text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.inventario', 'incluir') then
    raise exception 'Você não tem permissão para abrir inventários.';
  end if;
  if char_length(v_mot) < 5 then raise exception 'Informe o motivo (pelo menos 5 caracteres).'; end if;
  perform ilab_interno.exigir_acesso_almoxarifado(p_almoxarifado);
  insert into ilab.inventarios (empresa_id, codigo, almoxarifado_id, motivo)
    values (v_emp, 'INV-' || lpad(ilab_interno.proximo_numero(v_emp, 'inventarios')::text, 6, '0'), p_almoxarifado, v_mot)
    returning id into v_id;
  for r in
    select q.lote_id, q.endereco_id, q.quantidade, e.codigo_completo
      from ilab.saldos_estoque q join ilab.enderecos_almoxarifado e on e.id = q.endereco_id and e.empresa_id = q.empresa_id
     where q.empresa_id = v_emp and e.almoxarifado_id = p_almoxarifado and q.quantidade > 0
       and (p_enderecos is null or q.endereco_id = any (p_enderecos))
     order by e.codigo_completo, q.lote_id
     for update of q
  loop
    v_ocupado := ilab_interno.endereco_em_inventario(r.endereco_id);
    if v_ocupado is not null and v_ocupado <> (select codigo from ilab.inventarios where id = v_id) then
      raise exception 'O endereço % já está em outro inventário (%).', r.codigo_completo, v_ocupado;
    end if;
    if ilab_interno.reservado(r.lote_id, r.endereco_id) > 0 then
      raise exception 'O endereço % tem saldo reservado: conclua ou cancele a separação antes.', r.codigo_completo;
    end if;
    perform ilab_interno.exigir_acesso_endereco(r.endereco_id);
    insert into ilab.inventario_itens (empresa_id, inventario_id, lote_id, endereco_id, saldo_sistema)
      values (v_emp, v_id, r.lote_id, r.endereco_id, r.quantidade);
    v_n := v_n + 1;
  end loop;
  if v_n = 0 then raise exception 'Não há saldo a contar nos endereços escolhidos.'; end if;
  return v_id;
end $$;
revoke execute on function ilab.abrir_inventario(uuid, uuid[], text) from public, anon;
grant execute on function ilab.abrir_inventario(uuid, uuid[], text) to authenticated;

-- a lista do contador: sem o saldo do sistema (contagem cega)
create function ilab.itens_para_contar(p_inventario uuid)
returns table (item_id uuid, lote text, material text, unidade text, endereco text, contagem_numero integer, estado text, pode_contar boolean)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_aberto boolean;
begin
  if v_emp is null or not ilab_interno.pode('estoque.inventario', 'consultar') then
    raise exception 'Você não tem permissão para consultar inventários.';
  end if;
  select (situacao = 'aberto') into v_aberto from ilab.inventarios where id = p_inventario and empresa_id = v_emp;
  if v_aberto is null then raise exception 'Inventário não encontrado.'; end if;
  return query
    select i.id, l.numero_interno, m.codigo || ' - ' || m.descricao, u.sigla, e.codigo_completo, i.contagens_na_rodada + 1,
           case i.situacao when 'pendente' then 'a_contar' when 'divergente' then 'a_recontar' else 'concluido' end,
           v_aberto and i.situacao in ('pendente', 'divergente')
             and not exists (select 1 from ilab.inventario_contagens c where c.item_id = i.id and c.rodada = i.rodada
                                and c.numero = i.contagens_na_rodada and c.contado_por = auth.uid())
      from ilab.inventario_itens i
      join ilab.lotes l on l.id = i.lote_id and l.empresa_id = i.empresa_id
      join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
      left join ilab.unidades_medida u on u.id = l.unidade_id and u.empresa_id = l.empresa_id
      join ilab.enderecos_almoxarifado e on e.id = i.endereco_id and e.empresa_id = i.empresa_id
     where i.inventario_id = p_inventario and i.empresa_id = v_emp
     order by e.codigo_completo, l.numero_interno;
end $$;
revoke execute on function ilab.itens_para_contar(uuid) from public, anon;
grant execute on function ilab.itens_para_contar(uuid) to authenticated;

-- devolve só se o item fechou, precisa de nova contagem ou precisa de justificativa (o contador não vê o saldo)
create function ilab.contar_item(p_item uuid, p_quantidade numeric) returns text
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); it ilab.inventario_itens; v_inv ilab.inventarios; v_n integer; v_ultimo uuid; v_novo text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.inventario', 'incluir') then
    raise exception 'Você não tem permissão para contar.';
  end if;
  if p_quantidade is null or p_quantidade < 0 then raise exception 'Informe a quantidade contada (zero ou mais).'; end if;
  select * into it from ilab.inventario_itens where id = p_item and empresa_id = v_emp for update;
  if not found then raise exception 'Este lote não está na lista do inventário.'; end if;
  select * into v_inv from ilab.inventarios where id = it.inventario_id;
  if v_inv.situacao <> 'aberto' then raise exception 'O inventário não está aberto.'; end if;
  perform ilab_interno.exigir_acesso_endereco(it.endereco_id);
  if it.situacao not in ('pendente', 'divergente') then
    if it.contagens_na_rodada >= 3 then raise exception 'Já houve 3 contagens deste item.'; end if;
    raise exception 'Este item já está concluído.';
  end if;
  v_n := it.contagens_na_rodada + 1;
  if v_n > 3 then raise exception 'Já houve 3 contagens deste item.'; end if;
  if v_n > 1 then
    select c.contado_por into v_ultimo from ilab.inventario_contagens c where c.item_id = it.id and c.rodada = it.rodada and c.numero = v_n - 1;
    if v_ultimo = auth.uid() then raise exception 'A nova contagem precisa ser de outra pessoa.'; end if;
  end if;
  insert into ilab.inventario_contagens (empresa_id, item_id, rodada, numero, quantidade) values (v_emp, it.id, it.rodada, v_n, p_quantidade);
  v_novo := case when p_quantidade = it.saldo_sistema then 'fechado' when v_n < 3 then 'divergente' else 'a_justificar' end;
  update ilab.inventario_itens set situacao = v_novo, contagens_na_rodada = v_n,
         quantidade_final = case when v_novo in ('fechado', 'a_justificar') then p_quantidade end
   where id = it.id;
  return case v_novo when 'fechado' then 'concluido' when 'divergente' then 'recontar' else 'justificar' end;
end $$;
revoke execute on function ilab.contar_item(uuid, numeric) from public, anon;
grant execute on function ilab.contar_item(uuid, numeric) to authenticated;

create function ilab.justificar_item(p_item uuid, p_justificativa text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); it ilab.inventario_itens; v_just text := btrim(coalesce(p_justificativa, ''));
begin
  if v_emp is null or not ilab_interno.pode('estoque.inventario_justificar', 'incluir') then
    raise exception 'Você não tem permissão para justificar divergências.';
  end if;
  if char_length(v_just) < 5 then raise exception 'Justifique a divergência (pelo menos 5 caracteres).'; end if;
  select * into it from ilab.inventario_itens where id = p_item and empresa_id = v_emp for update;
  if not found then raise exception 'Item não encontrado.'; end if;
  if not exists (select 1 from ilab.inventarios where id = it.inventario_id and situacao = 'aberto') then
    raise exception 'O inventário não está aberto.';
  end if;
  if it.situacao <> 'a_justificar' then raise exception 'Este item não precisa de justificativa agora.'; end if;
  if exists (select 1 from ilab.inventario_contagens c where c.item_id = it.id and c.contado_por = auth.uid()) then
    raise exception 'Quem contou o item não pode justificá-lo.';
  end if;
  update ilab.inventario_itens set situacao = 'justificado', justificativa = v_just, justificado_por = auth.uid(), justificado_em = now()
   where id = it.id;
end $$;
revoke execute on function ilab.justificar_item(uuid, text) from public, anon;
grant execute on function ilab.justificar_item(uuid, text) to authenticated;

create function ilab.reabrir_item_inventario(p_item uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); it ilab.inventario_itens; v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.inventario_apurar', 'alterar') then
    raise exception 'Você não tem permissão para reabrir contagens.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  select * into it from ilab.inventario_itens where id = p_item and empresa_id = v_emp for update;
  if not found then raise exception 'Item não encontrado.'; end if;
  perform ilab_interno.carregar_inventario(it.inventario_id, null);
  if not exists (select 1 from ilab.inventarios where id = it.inventario_id and situacao = 'aberto') then
    raise exception 'O inventário não está aberto.';
  end if;
  if it.situacao = 'pendente' then raise exception 'Este item ainda não foi contado.'; end if;
  perform ilab_interno.definir_motivo(v_mot);
  update ilab.inventario_itens set situacao = 'pendente', rodada = rodada + 1, contagens_na_rodada = 0, quantidade_final = null,
         justificativa = null, justificado_por = null, justificado_em = null where id = it.id;
  update ilab.inventarios set aprovado_qualidade_por = null, aprovado_qualidade_em = null, assinatura_qualidade_id = null,
         versao = versao + 1, atualizado_em = now() where id = it.inventario_id;
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab.reabrir_item_inventario(uuid, text) from public, anon;
grant execute on function ilab.reabrir_item_inventario(uuid, text) to authenticated;

create function ilab.cancelar_inventario(p_id uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v ilab.inventarios; v_mot text;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('estoque.inventario_apurar', 'alterar') then
    raise exception 'Você não tem permissão para cancelar inventários.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  v := ilab_interno.carregar_inventario(p_id, p_versao);
  if v.situacao <> 'aberto' then raise exception 'Este inventário não pode passar de % para cancelado.', v.situacao; end if;
  update ilab.inventarios set situacao = 'cancelado', motivo_decisao = v_mot, versao = versao + 1, atualizado_em = now() where id = p_id;
end $$;
revoke execute on function ilab.cancelar_inventario(uuid, integer, text) from public, anon;
grant execute on function ilab.cancelar_inventario(uuid, integer, text) to authenticated;

-- números da divergência: soma das diferenças em módulo, em percentual do saldo total
create function ilab_interno.divergencia_do_inventario(p_inventario uuid) returns table (diferenca numeric, total numeric, pct numeric, pendentes bigint)
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(abs(coalesce(i.quantidade_final, i.saldo_sistema) - i.saldo_sistema)), 0),
         coalesce(sum(i.saldo_sistema), 0),
         case when coalesce(sum(i.saldo_sistema), 0) = 0 then 0
              else round(coalesce(sum(abs(coalesce(i.quantidade_final, i.saldo_sistema) - i.saldo_sistema)), 0) / sum(i.saldo_sistema) * 100, 4) end,
         count(*) filter (where i.situacao not in ('fechado', 'justificado'))
    from ilab.inventario_itens i where i.inventario_id = p_inventario
$$;
revoke execute on function ilab_interno.divergencia_do_inventario(uuid) from public, anon, authenticated;

create function ilab.aprovar_divergencia_inventario(p_id uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v ilab.inventarios; d record; v_ass bigint;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('estoque.inventario_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para aprovar a divergência do inventário.';
  end if;
  v := ilab_interno.carregar_inventario(p_id, p_versao);
  if v.situacao <> 'aberto' then raise exception 'Este inventário não pode passar de % para aprovado.', v.situacao; end if;
  select * into d from ilab_interno.divergencia_do_inventario(p_id);
  if d.pendentes > 0 then raise exception 'Faltam itens a contar ou justificar.'; end if;
  if ilab_interno.participou_do_inventario(p_id, auth.uid()) then
    raise exception 'Quem contou ou justificou não pode aprovar a divergência.';
  end if;
  v_ass := ilab_interno.assinatura_livre('inventarios', p_id::text, 'aprovador');
  if v_ass is null then raise exception 'Assine antes (aprovador, sobre o inventário): a aprovação exige assinatura.'; end if;
  update ilab.inventarios set aprovado_qualidade_por = auth.uid(), aprovado_qualidade_em = now(), assinatura_qualidade_id = v_ass,
         atualizado_em = now() where id = p_id;
end $$;
revoke execute on function ilab.aprovar_divergencia_inventario(uuid, integer) from public, anon;
grant execute on function ilab.aprovar_divergencia_inventario(uuid, integer) to authenticated;

create function ilab.apurar_inventario(p_id uuid, p_versao integer) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v ilab.inventarios; d record; v_ass bigint; v_limite numeric; r record;
  v_linhas jsonb := '[]'::jsonb; v_mov uuid; v_motivo uuid; v_cod text; v_atual numeric; v_dif numeric;
begin
  if v_emp is null or not ilab_interno.pode('estoque.inventario_apurar', 'alterar') then
    raise exception 'Você não tem permissão para apurar inventários.';
  end if;
  v := ilab_interno.carregar_inventario(p_id, p_versao);
  if v.situacao <> 'aberto' then raise exception 'Este inventário não pode passar de % para processado.', v.situacao; end if;
  select * into d from ilab_interno.divergencia_do_inventario(p_id);
  if d.pendentes > 0 then raise exception 'Faltam itens a contar ou justificar.'; end if;
  if ilab_interno.participou_do_inventario(p_id, auth.uid()) then
    raise exception 'Quem contou ou justificou não pode apurar o inventário.';
  end if;
  if d.diferenca > 0 then
    v_limite := ilab_interno.valor_do_parametro(v_emp, 'limite_divergencia_inventario_pct')::numeric;
    if d.pct > v_limite and (v.aprovado_qualidade_por is null or v.aprovado_qualidade_por = auth.uid()) then
      raise exception 'A divergência (% %%) passou do limite (% %%): falta a aprovação da Qualidade, de outra pessoa.',
        trim_scale(d.pct)::text, trim_scale(v_limite)::text;
    end if;
  end if;
  v_ass := ilab_interno.assinatura_livre('inventarios', p_id::text, 'autor');
  if v_ass is null then raise exception 'Assine antes (autor, sobre o inventário): a apuração exige assinatura.'; end if;

  for r in select * from ilab.inventario_itens where inventario_id = p_id order by id loop
    select coalesce(q.quantidade, 0) into v_atual from ilab.saldos_estoque q where q.lote_id = r.lote_id and q.endereco_id = r.endereco_id;
    v_dif := coalesce(r.quantidade_final, r.saldo_sistema) - coalesce(v_atual, 0);
    if v_dif <> 0 then
      v_linhas := v_linhas || jsonb_build_array(jsonb_build_object('lote', r.lote_id, 'endereco', r.endereco_id,
                    'sentido', case when v_dif > 0 then 'entrada' else 'saida' end, 'quantidade', abs(v_dif)));
    end if;
  end loop;
  if jsonb_array_length(v_linhas) > 0 then
    select m.id into v_motivo from ilab.motivos_movimentacao m where m.empresa_id = v_emp and m.codigo = 'AJ-INV' and m.situacao = 'ativo';
    v_mov := ilab_interno.gravar_movimento(v_emp, 'transferencia', v_motivo, 'Ajuste do inventário ' || v.codigo, 'inventarios', p_id::text, null, v_ass, v_linhas);
  end if;
  update ilab.inventarios set situacao = 'processado', processado_por = auth.uid(), processado_em = now(), assinatura_id = v_ass,
         movimento_id = v_mov, versao = versao + 1, atualizado_em = now() where id = p_id;
  select m.codigo into v_cod from ilab.movimentacoes m where m.id = v_mov;
  return coalesce(v_cod, 'sem ajuste');
end $$;
revoke execute on function ilab.apurar_inventario(uuid, integer) from public, anon;
grant execute on function ilab.apurar_inventario(uuid, integer) to authenticated;

create function ilab.listar_inventarios(p_situacao text default null, p_limite integer default 100)
returns table (id uuid, codigo text, situacao text, versao integer, almoxarifado text, motivo text, data date, itens bigint, pendentes bigint,
               aberto_por text, aberto_por_id uuid, aberto_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.inventario', 'consultar') then
    raise exception 'Você não tem permissão para consultar inventários.';
  end if;
  return query
    select v.id, v.codigo, v.situacao, v.versao, a.nome, v.motivo, v.data,
           (select count(*) from ilab.inventario_itens i where i.inventario_id = v.id),
           (select count(*) from ilab.inventario_itens i where i.inventario_id = v.id and i.situacao not in ('fechado', 'justificado')),
           coalesce(u.nome, 'Sistema'), v.aberto_por, v.aberto_em
      from ilab.inventarios v
      join ilab.almoxarifados a on a.id = v.almoxarifado_id and a.empresa_id = v.empresa_id
      left join ilab.usuarios u on u.id = v.aberto_por
     where v.empresa_id = v_emp and (p_situacao is null or v.situacao = p_situacao)
     order by v.aberto_em desc
     limit least(greatest(coalesce(p_limite, 100), 1), 300);
end $$;
revoke execute on function ilab.listar_inventarios(text, integer) from public, anon;
grant execute on function ilab.listar_inventarios(text, integer) to authenticated;

-- a ficha: quem não justifica nem apura não vê o saldo do sistema nem as contagens (contagem cega)
create function ilab.ficha_do_inventario(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v ilab.inventarios; v_ve boolean; d record;
begin
  if v_emp is null or not ilab_interno.pode('estoque.inventario', 'consultar') then
    raise exception 'Você não tem permissão para consultar inventários.';
  end if;
  select * into v from ilab.inventarios where id = p_id and empresa_id = v_emp;
  if not found then raise exception 'Inventário não encontrado.'; end if;
  v_ve := ilab_interno.pode('estoque.inventario_justificar', 'consultar') or ilab_interno.pode('estoque.inventario_apurar', 'consultar');
  select * into d from ilab_interno.divergencia_do_inventario(p_id);
  return jsonb_build_object(
    'inventario', jsonb_build_object('id', v.id, 'codigo', v.codigo, 'situacao', v.situacao, 'versao', v.versao, 'motivo', v.motivo,
        'data', v.data, 'almoxarifado', (select a.nome from ilab.almoxarifados a where a.id = v.almoxarifado_id),
        'motivo_decisao', v.motivo_decisao, 'pendentes', d.pendentes, 'aprovado_qualidade', v.aprovado_qualidade_por is not null,
        'movimento', (select m.codigo from ilab.movimentacoes m where m.id = v.movimento_id),
        'divergencia_pct', case when v_ve then d.pct end),
    'itens', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'lote', l.numero_interno, 'material', m.codigo || ' - ' || m.descricao,
                'endereco', e.codigo_completo, 'situacao', i.situacao,
                'saldo_sistema', case when v_ve then i.saldo_sistema end, 'quantidade_final', case when v_ve then i.quantidade_final end,
                'justificativa', case when v_ve then i.justificativa end) order by e.codigo_completo, l.numero_interno)
          from ilab.inventario_itens i join ilab.lotes l on l.id = i.lote_id and l.empresa_id = i.empresa_id
          join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
          join ilab.enderecos_almoxarifado e on e.id = i.endereco_id and e.empresa_id = i.empresa_id
         where i.inventario_id = v.id), '[]'::jsonb));
end $$;
revoke execute on function ilab.ficha_do_inventario(uuid) from public, anon;
grant execute on function ilab.ficha_do_inventario(uuid) to authenticated;

create function ilab.exportar_inventario(p_id uuid)
returns table (lote text, material text, endereco text, saldo_sistema text, quantidade_contada text, diferenca text, situacao text, justificativa text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.inventario_apurar', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar o inventário.';
  end if;
  if not exists (select 1 from ilab.inventarios where id = p_id and empresa_id = v_emp) then raise exception 'Inventário não encontrado.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.endereco, x.lote), '[]'::jsonb) into v_n, v_dados
    from (select l.numero_interno as lote, m.codigo || ' - ' || m.descricao as material, e.codigo_completo as endereco,
                 trim_scale(i.saldo_sistema)::text as saldo_sistema, coalesce(trim_scale(i.quantidade_final)::text, '') as quantidade_contada,
                 coalesce(trim_scale(i.quantidade_final - i.saldo_sistema)::text, '') as diferenca,
                 case i.situacao when 'pendente' then 'Pendente' when 'divergente' then 'A recontar' when 'a_justificar' then 'A justificar'
                      when 'fechado' then 'Sem divergência' else 'Justificado' end as situacao, coalesce(i.justificativa, '') as justificativa
            from ilab.inventario_itens i join ilab.lotes l on l.id = i.lote_id and l.empresa_id = i.empresa_id
            join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
            join ilab.enderecos_almoxarifado e on e.id = i.endereco_id and e.empresa_id = i.empresa_id
           where i.inventario_id = p_id) x;
  perform ilab_interno.registrar_emissao('inventarios', 'exportacao', jsonb_build_object('inventario', p_id), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(lote text, material text, endereco text, saldo_sistema text,
    quantidade_contada text, diferenca text, situacao text, justificativa text);
end $$;
revoke execute on function ilab.exportar_inventario(uuid) from public, anon;
grant execute on function ilab.exportar_inventario(uuid) to authenticated;

notify pgrst, 'reload schema';
