-- Migração 51: Reprovado, reanálise e revalidação do lote (Estoque, fatia E4; AR-EST-04 v0.2, D-REP-01 a 09 aprovadas).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
-- Uma tabela (pedidos_reanalise), uma coluna (lotes.proxima_reanalise), 1 função de acesso (estoque.reanalise), 2 parâmetros
-- (bloqueia_reanalise_vencida, dias_alerta_pedido_reanalise), 2 avisos na Central. O intervalo de reanálise é o campo que já existe
-- no material (prazo_reteste_dias). Reanálise vencida passa a impedir o uso do lote (pergunta única lote_impedimento).
-- O Estoque só PEDE reanálise e revalidação; quem conclui é o CQ, pela função interna concluir_pedido_reanalise (sem tela).
-- Destruição do reprovado: novo tipo das devoluções (devolucoes.tipo = 'destruicao'), com termo, aprovação e assinatura.

-- ---------------------------------------------------------------------------
-- 1. Parâmetros
-- ---------------------------------------------------------------------------
insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('bloqueia_reanalise_vencida', 'estoque', 'Qualidade', 'Lote com a data de reanálise vencida não pode ser usado',
   'Ligado (recomendado), o lote aprovado cuja data de reanálise passou fica impedido de uso até a reanálise ser concluída. O legado tinha desligado esta regra.',
   'simnao', null, null, null, false, 'true', 'true', false, 'Estoque e Controle da Qualidade', 340),
  ('dias_alerta_pedido_reanalise', 'estoque', 'Avisos', 'Avisar pedido de reanálise ou revalidação parado há mais de (dias)',
   'Depois de quantos dias sem laudo o pedido aberto aparece na Central de Notificações.',
   'inteiro', 1, 365, null, false, '7', null, false, 'Central de Notificações', 350);

-- ---------------------------------------------------------------------------
-- 2. Data da próxima reanálise no lote (calculada quando o lote é aprovado)
-- ---------------------------------------------------------------------------
alter table ilab.lotes add column proxima_reanalise date;
create index lotes_proxima_reanalise on ilab.lotes (empresa_id, proxima_reanalise) where proxima_reanalise is not null;

create function ilab_interno.calcular_proxima_reanalise() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_prazo integer;
begin
  if new.situacao = 'aprovado' and (tg_op = 'INSERT' or old.situacao = 'em_analise') then
    select m.prazo_reteste_dias into v_prazo from ilab.materiais m where m.id = new.material_id and m.empresa_id = new.empresa_id;
    new.proxima_reanalise := case when v_prazo is not null then current_date + v_prazo end;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.calcular_proxima_reanalise() from public, anon, authenticated;
create trigger lotes_proxima_reanalise before insert or update of situacao on ilab.lotes
  for each row execute function ilab_interno.calcular_proxima_reanalise();

alter table ilab.lote_historico drop constraint if exists lote_historico_origem_check;
alter table ilab.lote_historico add constraint lote_historico_origem_check
  check (origem in ('criacao', 'analise', 'laudo', 'retencao', 'liberacao', 'reanalise', 'revalidacao'));

-- ---------------------------------------------------------------------------
-- 3. Transições de situação (acrescenta revalidação e cancelamento do pedido)
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.mudar_situacao_lote(p_lote uuid, p_para text, p_origem text, p_motivo text,
                                                 p_situacao_esperada text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); l ilab.lotes; v_ok boolean;
begin
  if v_emp is null then raise exception 'Sem permissão.'; end if;
  select * into l from ilab.lotes where id = p_lote and empresa_id = v_emp for update;
  if not found then raise exception 'Lote não encontrado.'; end if;
  if p_situacao_esperada is not null and l.situacao <> p_situacao_esperada then
    raise exception 'A situação deste lote mudou. Atualize a tela e confira.';
  end if;
  if p_origem <> 'laudo' and p_para in ('aprovado', 'reprovado') and p_origem not in ('liberacao', 'reanalise', 'revalidacao') then
    raise exception 'Aprovar ou reprovar um lote só é possível pelo laudo do CQ.';
  end if;
  v_ok := (l.situacao, p_para, p_origem) in (
    ('quarentena', 'em_analise', 'analise'),
    ('em_analise', 'aprovado', 'laudo'),
    ('em_analise', 'reprovado', 'laudo'),
    ('quarentena', 'retido', 'retencao'),
    ('em_analise', 'retido', 'retencao'),
    ('aprovado', 'retido', 'retencao'),
    ('aprovado', 'em_analise', 'reanalise'),
    ('aprovado', 'em_analise', 'revalidacao'),
    ('em_analise', 'aprovado', 'reanalise'),
    ('em_analise', 'aprovado', 'revalidacao'))
    or (l.situacao = 'retido' and p_origem = 'liberacao' and p_para = l.situacao_antes_retencao);
  if not v_ok then
    if l.situacao = 'reprovado' then raise exception 'Lote reprovado não pode ser retido nem liberado por aqui.'; end if;
    raise exception 'Mudança de situação não permitida: de % para %.', l.situacao, p_para;
  end if;
  update ilab.lotes set situacao = p_para,
         situacao_antes_retencao = case when p_para = 'retido' then l.situacao end
   where id = l.id;
  insert into ilab.lote_historico (empresa_id, lote_id, de, para, motivo, origem)
    values (v_emp, l.id, l.situacao, p_para, p_motivo, p_origem);
end $$;

-- Pergunta única: devolve null se o lote pode ser usado, ou o motivo da recusa (agora também a reanálise vencida).
create or replace function ilab_interno.lote_impedimento(p_lote uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare l ilab.lotes;
begin
  select * into l from ilab.lotes where id = p_lote and empresa_id = ilab_interno.empresa_atual();
  if not found then return 'Lote não encontrado.'; end if;
  if l.validade is not null and l.validade < current_date then
    return 'Lote «' || l.lote_fabricante || '» vencido em ' || to_char(l.validade, 'DD/MM/YYYY') || ': não pode ser usado.';
  end if;
  if l.situacao <> 'aprovado' then
    return 'Lote «' || l.lote_fabricante || '» está em ' || replace(l.situacao, '_', ' ') || ': não pode ser usado.';
  end if;
  if l.proxima_reanalise is not null and l.proxima_reanalise < current_date
     and ilab_interno.valor_do_parametro(l.empresa_id, 'bloqueia_reanalise_vencida') = 'true' then
    return 'Lote «' || l.lote_fabricante || '»: reanálise vencida em ' || to_char(l.proxima_reanalise, 'DD/MM/YYYY') || '; não pode ser usado.';
  end if;
  return null;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Pedidos de reanálise e de revalidação
-- ---------------------------------------------------------------------------
create table ilab.pedidos_reanalise (
  id                    uuid primary key default gen_random_uuid(),
  empresa_id            uuid not null references ilab.empresas (id),
  codigo                text not null,
  tipo                  text not null check (tipo in ('reanalise', 'revalidacao')),
  lote_id               uuid not null,
  justificativa         text not null check (char_length(btrim(justificativa)) >= 5),
  nova_validade_desejada date,
  situacao              text not null default 'aberto' check (situacao in ('aberto', 'concluido', 'cancelado')),
  resultado             text check (resultado in ('aprovado', 'reprovado')),
  nova_validade         date,
  motivo_conclusao      text,
  versao                integer not null default 1,
  pedido_por            uuid not null default auth.uid(),
  pedido_em             timestamptz not null default now(),
  concluido_por         uuid,
  concluido_em          timestamptz,
  unique (id, empresa_id),
  unique (empresa_id, codigo),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  check ((situacao = 'concluido') = (resultado is not null))
);
create unique index pedidos_reanalise_um_aberto on ilab.pedidos_reanalise (lote_id) where situacao = 'aberto';
create index pedidos_reanalise_situacao on ilab.pedidos_reanalise (empresa_id, situacao, pedido_em desc);
create trigger pedidos_reanalise_auditoria after insert or update on ilab.pedidos_reanalise
  for each row execute function ilab_interno.registrar_auditoria();

insert into ilab.funcoes (chave, modulo, nome) values ('estoque.reanalise', 'Estoque', 'Reanálise e revalidação de lote');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, 'estoque.reanalise', true, true, true, true, true, true from ilab.perfis p where p.nome = 'Administrador'
  on conflict do nothing;

alter table ilab.pedidos_reanalise enable row level security;
create policy pedidos_reanalise_sel on ilab.pedidos_reanalise for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.reanalise', 'consultar'));
grant select on ilab.pedidos_reanalise to authenticated;
revoke all on ilab.pedidos_reanalise from anon;
revoke insert, update, delete, truncate on ilab.pedidos_reanalise from authenticated;
grant all on ilab.pedidos_reanalise to service_role;

-- pedir (reanálise ou revalidação): abre o pedido e tira o lote do disponível até o laudo
create function ilab.pedir_reanalise(p_lote uuid, p_tipo text, p_justificativa text, p_nova_validade date default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); l ilab.lotes; v_id uuid; v_just text := btrim(coalesce(p_justificativa, ''));
  v_dias integer;
begin
  if v_emp is null or not ilab_interno.pode('estoque.reanalise', 'incluir') then
    raise exception 'Você não tem permissão para pedir reanálise ou revalidação.';
  end if;
  if p_tipo is null or p_tipo not in ('reanalise', 'revalidacao') then raise exception 'Escolha reanálise ou revalidação.'; end if;
  if char_length(v_just) < 5 then raise exception 'Informe a justificativa (pelo menos 5 caracteres).'; end if;
  select * into l from ilab.lotes where id = p_lote and empresa_id = v_emp for update;
  if not found then raise exception 'Lote não encontrado.'; end if;
  if l.situacao <> 'aprovado' then raise exception 'Só se pede reanálise ou revalidação de lote aprovado.'; end if;
  if exists (select 1 from ilab.pedidos_reanalise where lote_id = p_lote and situacao = 'aberto') then
    raise exception 'O lote já tem um pedido aberto.';
  end if;
  if exists (select 1 from ilab.separacao_itens i where i.lote_id = p_lote and i.situacao = 'reservada') then
    raise exception 'O lote tem saldo reservado: conclua ou cancele a separação antes.';
  end if;
  if p_tipo = 'revalidacao' then
    v_dias := coalesce(ilab_interno.valor_do_parametro(v_emp, 'dias_aviso_validade_lote')::integer, 30);
    if l.validade is null or l.validade > current_date + v_dias then
      raise exception 'A validade deste lote ainda não está perto de vencer (aviso de % dias).', v_dias;
    end if;
    if p_nova_validade is not null and p_nova_validade <= current_date then
      raise exception 'A nova validade precisa ser posterior a hoje.';
    end if;
  end if;
  insert into ilab.pedidos_reanalise (empresa_id, codigo, tipo, lote_id, justificativa, nova_validade_desejada)
    values (v_emp, 'PRE-' || lpad(ilab_interno.proximo_numero(v_emp, 'pedidos_reanalise')::text, 6, '0'), p_tipo, p_lote, v_just,
            case when p_tipo = 'revalidacao' then p_nova_validade end)
    returning id into v_id;
  perform ilab_interno.definir_motivo(v_just);
  perform ilab_interno.mudar_situacao_lote(p_lote, 'em_analise', p_tipo, v_just, 'aprovado');
  perform ilab_interno.definir_motivo('');
  return v_id;
end $$;
revoke execute on function ilab.pedir_reanalise(uuid, text, text, date) from public, anon;
grant execute on function ilab.pedir_reanalise(uuid, text, text, date) to authenticated;

-- cancelar o pedido: o lote volta a aprovado (quem pediu, ou quem tem a ação "excluir" nesta função)
create function ilab.cancelar_pedido_reanalise(p_id uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); p ilab.pedidos_reanalise; v_motivo text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.reanalise', 'alterar') then
    raise exception 'Você não tem permissão para cancelar pedidos.';
  end if;
  v_motivo := ilab_interno.exigir_motivo(p_motivo);
  select * into p from ilab.pedidos_reanalise where id = p_id and empresa_id = v_emp for update;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  if p_versao is distinct from p.versao then raise exception 'O pedido mudou desde que você abriu. Atualize e tente de novo.'; end if;
  if p.situacao <> 'aberto' then raise exception 'Este pedido não pode passar de % para cancelado.', p.situacao; end if;
  if p.pedido_por <> auth.uid() and not ilab_interno.pode('estoque.reanalise', 'excluir') then
    raise exception 'Só quem pediu, ou quem tem a ação de cancelar, cancela o pedido.';
  end if;
  update ilab.pedidos_reanalise set situacao = 'cancelado', versao = versao + 1, motivo_conclusao = v_motivo,
         concluido_por = auth.uid(), concluido_em = now() where id = p_id;
  perform ilab_interno.definir_motivo(v_motivo);
  perform ilab_interno.mudar_situacao_lote(p.lote_id, 'aprovado', p.tipo, v_motivo, 'em_analise');
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab.cancelar_pedido_reanalise(uuid, integer, text) from public, anon;
grant execute on function ilab.cancelar_pedido_reanalise(uuid, integer, text) to authenticated;

-- concluir o pedido: função INTERNA, sem tela. É o laudo do CQ que chama (módulo ainda não construído).
create function ilab_interno.concluir_pedido_reanalise(p_pedido uuid, p_resultado text, p_nova_validade date default null,
                                                       p_motivo text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); p ilab.pedidos_reanalise; v_mot text;
begin
  if v_emp is null then raise exception 'Sem permissão.'; end if;
  if p_resultado is null or p_resultado not in ('aprovado', 'reprovado') then raise exception 'Informe o resultado do laudo.'; end if;
  select * into p from ilab.pedidos_reanalise where id = p_pedido and empresa_id = v_emp for update;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  if p.situacao <> 'aberto' then raise exception 'Este pedido não pode passar de % para concluido.', p.situacao; end if;
  if p.pedido_por = auth.uid() then raise exception 'Quem pediu não pode concluir o próprio pedido.'; end if;
  if p.tipo = 'revalidacao' and p_resultado = 'aprovado' and (p_nova_validade is null or p_nova_validade <= current_date) then
    raise exception 'A nova validade precisa ser posterior a hoje.';
  end if;
  v_mot := coalesce(nullif(btrim(coalesce(p_motivo, '')), ''), 'Laudo do pedido ' || p.codigo);
  update ilab.pedidos_reanalise set situacao = 'concluido', resultado = p_resultado, versao = versao + 1, motivo_conclusao = v_mot,
         nova_validade = case when p.tipo = 'revalidacao' and p_resultado = 'aprovado' then p_nova_validade end,
         concluido_por = auth.uid(), concluido_em = now() where id = p_pedido;
  perform ilab_interno.definir_motivo(v_mot);
  if p.tipo = 'revalidacao' and p_resultado = 'aprovado' then
    update ilab.lotes set validade = p_nova_validade where id = p.lote_id and empresa_id = v_emp;
  end if;
  perform ilab_interno.mudar_situacao_lote(p.lote_id, p_resultado, 'laudo', v_mot, 'em_analise');
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab_interno.concluir_pedido_reanalise(uuid, text, date, text) from public, anon, authenticated;

-- agenda: lotes aprovados com a reanálise (ou a validade) chegando
create function ilab.agenda_de_reanalise(p_tipo text, p_dias integer default null)
returns table (lote_id uuid, numero_interno text, lote_fabricante text, material text, validade date, proxima_reanalise date,
               dias integer, bloqueado boolean)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_dias integer; v_bloq boolean;
begin
  if v_emp is null or not ilab_interno.pode('estoque.reanalise', 'consultar') then
    raise exception 'Você não tem permissão para consultar reanálise e revalidação.';
  end if;
  if p_tipo is null or p_tipo not in ('reanalise', 'revalidacao') then raise exception 'Escolha reanálise ou revalidação.'; end if;
  v_bloq := ilab_interno.valor_do_parametro(v_emp, 'bloqueia_reanalise_vencida') = 'true';
  v_dias := coalesce(p_dias, case when p_tipo = 'reanalise'
                                  then coalesce(ilab_interno.valor_do_parametro(v_emp, 'dias_aviso_reteste')::integer, 30)
                                  else coalesce(ilab_interno.valor_do_parametro(v_emp, 'dias_aviso_validade_lote')::integer, 30) end);
  return query
    select l.id, l.numero_interno, l.lote_fabricante, m.codigo || ' - ' || m.descricao, l.validade, l.proxima_reanalise,
           (case when p_tipo = 'reanalise' then l.proxima_reanalise else l.validade end) - current_date,
           case when p_tipo = 'reanalise' then (l.proxima_reanalise < current_date and v_bloq) else (l.validade < current_date) end
      from ilab.lotes l join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
     where l.empresa_id = v_emp and l.situacao = 'aprovado'
       and (case when p_tipo = 'reanalise' then l.proxima_reanalise else l.validade end) is not null
       and (case when p_tipo = 'reanalise' then l.proxima_reanalise else l.validade end) <= current_date + greatest(v_dias, 0)
       and not exists (select 1 from ilab.pedidos_reanalise p where p.lote_id = l.id and p.situacao = 'aberto')
     order by (case when p_tipo = 'reanalise' then l.proxima_reanalise else l.validade end), l.numero_interno;
end $$;
revoke execute on function ilab.agenda_de_reanalise(text, integer) from public, anon;
grant execute on function ilab.agenda_de_reanalise(text, integer) to authenticated;

create function ilab.listar_pedidos_reanalise(p_tipo text default null, p_situacao text default null, p_limite integer default 100)
returns table (id uuid, codigo text, tipo text, situacao text, versao integer, lote_id uuid, numero_interno text, lote_fabricante text,
               material text, justificativa text, nova_validade_desejada date, resultado text, nova_validade date,
               motivo_conclusao text, pedido_por text, pedido_por_id uuid, pedido_em timestamptz, concluido_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.reanalise', 'consultar') then
    raise exception 'Você não tem permissão para consultar reanálise e revalidação.';
  end if;
  return query
    select p.id, p.codigo, p.tipo, p.situacao, p.versao, p.lote_id, l.numero_interno, l.lote_fabricante, m.codigo || ' - ' || m.descricao,
           p.justificativa, p.nova_validade_desejada, p.resultado, p.nova_validade, p.motivo_conclusao,
           coalesce(u.nome, 'Sistema'), p.pedido_por, p.pedido_em, p.concluido_em
      from ilab.pedidos_reanalise p
      join ilab.lotes l on l.id = p.lote_id and l.empresa_id = p.empresa_id
      join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
      left join ilab.usuarios u on u.id = p.pedido_por
     where p.empresa_id = v_emp and (p_tipo is null or p.tipo = p_tipo) and (p_situacao is null or p.situacao = p_situacao)
     order by p.pedido_em desc
     limit least(greatest(coalesce(p_limite, 100), 1), 300);
end $$;
revoke execute on function ilab.listar_pedidos_reanalise(text, text, integer) from public, anon;
grant execute on function ilab.listar_pedidos_reanalise(text, text, integer) to authenticated;

create function ilab.exportar_pedidos_reanalise(p_tipo text default null, p_situacao text default null)
returns table (codigo text, tipo text, situacao text, lote text, material text, justificativa text, resultado text, pedido_por text, pedido_em text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.reanalise', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar os pedidos.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.codigo), '[]'::jsonb) into v_n, v_dados
    from (select l.codigo, case l.tipo when 'reanalise' then 'Reanálise' else 'Revalidação' end as tipo, l.situacao,
                 l.lote_fabricante as lote, l.material, l.justificativa, coalesce(l.resultado, '') as resultado, l.pedido_por,
                 to_char(l.pedido_em, 'DD/MM/YYYY HH24:MI') as pedido_em
            from ilab.listar_pedidos_reanalise(p_tipo, p_situacao, 300) l) x;
  perform ilab_interno.registrar_emissao('pedidos_reanalise', 'exportacao',
            jsonb_strip_nulls(jsonb_build_object('tipo', p_tipo, 'situacao', p_situacao)), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(codigo text, tipo text, situacao text, lote text, material text,
    justificativa text, resultado text, pedido_por text, pedido_em text);
end $$;
revoke execute on function ilab.exportar_pedidos_reanalise(text, text) from public, anon;
grant execute on function ilab.exportar_pedidos_reanalise(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Avisos na Central de Notificações
-- ---------------------------------------------------------------------------
create function ilab_interno.avisos_reanalise_lote(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language plpgsql stable security definer set search_path = '' as $$
declare v_dias integer := coalesce(ilab_interno.valor_do_parametro(p_empresa, 'dias_aviso_reteste')::integer, 30);
begin
  return query
    select l.id::text, l.proxima_reanalise::text,
           case when l.proxima_reanalise < current_date
                then 'Lote «' || l.lote_fabricante || '» de «' || m.descricao || '» está com a reanálise vencida desde ' || to_char(l.proxima_reanalise, 'DD/MM/YYYY') || '.'
                else 'Lote «' || l.lote_fabricante || '» de «' || m.descricao || '» tem reanálise em ' || (l.proxima_reanalise - current_date)
                     || ' dia(s) (' || to_char(l.proxima_reanalise, 'DD/MM/YYYY') || ').' end,
           'estoque/agenda-reanalise',
           case when l.proxima_reanalise < current_date then 'critico' else 'atencao' end,
           l.proxima_reanalise
      from ilab.lotes l join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
     where l.empresa_id = p_empresa and l.situacao = 'aprovado' and l.proxima_reanalise is not null
       and l.proxima_reanalise <= current_date + greatest(v_dias, 0)
       and not exists (select 1 from ilab.pedidos_reanalise p where p.lote_id = l.id and p.situacao = 'aberto');
end $$;
revoke execute on function ilab_interno.avisos_reanalise_lote(uuid) from public, anon, authenticated;

create function ilab_interno.avisos_pedido_reanalise_parado(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language plpgsql stable security definer set search_path = '' as $$
declare v_dias integer := coalesce(ilab_interno.valor_do_parametro(p_empresa, 'dias_alerta_pedido_reanalise')::integer, 7);
begin
  return query
    select p.id::text, p.versao::text,
           'Pedido ' || p.codigo || ' (' || case p.tipo when 'reanalise' then 'reanálise' else 'revalidação' end || ') do lote «'
             || l.lote_fabricante || '» está aberto há ' || (current_date - p.pedido_em::date) || ' dia(s), sem laudo.',
           case p.tipo when 'reanalise' then 'estoque/agenda-reanalise' else 'estoque/revalidacao-lote' end,
           'atencao', p.pedido_em::date
      from ilab.pedidos_reanalise p join ilab.lotes l on l.id = p.lote_id and l.empresa_id = p.empresa_id
     where p.empresa_id = p_empresa and p.situacao = 'aberto' and p.pedido_em < now() - make_interval(days => greatest(v_dias, 1));
end $$;
revoke execute on function ilab_interno.avisos_pedido_reanalise_parado(uuid) from public, anon, authenticated;

insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('reanalise_de_lote', 'Estoque', 'Reanálise de lote vencida ou a vencer',
   'Lote aprovado com a data de reanálise chegando ou vencida, sem pedido aberto.',
   'estoque.reanalise', 'consultar', 'avisos_reanalise_lote', 41),
  ('pedido_reanalise_parado', 'Estoque', 'Pedido de reanálise ou revalidação parado',
   'Pedido aberto há mais dias do que o definido em Configuração, sem laudo.',
   'estoque.reanalise', 'consultar', 'avisos_pedido_reanalise_parado', 42);

-- ---------------------------------------------------------------------------
-- 6. Destruição do reprovado: novo tipo das devoluções (a mesma aprovação por outra pessoa e assinatura)
-- ---------------------------------------------------------------------------
alter table ilab.devolucoes drop constraint if exists devolucoes_tipo_check;
alter table ilab.devolucoes add constraint devolucoes_tipo_check check (tipo in ('sobra', 'fornecedor', 'destruicao'));
alter table ilab.devolucoes drop constraint if exists devolucoes_check;
alter table ilab.devolucoes add constraint devolucoes_check check (
     (tipo = 'sobra' and solicitacao_id is not null and fornecedor_id is null)
  or (tipo = 'fornecedor' and fornecedor_id is not null and solicitacao_id is null and nota_devolucao is not null)
  or (tipo = 'destruicao' and fornecedor_id is null and solicitacao_id is null and nota_devolucao is not null));

create or replace function ilab.registrar_devolucao(p_tipo text, p_solicitacao uuid, p_fornecedor uuid, p_nota text, p_justificativa text, p_itens jsonb)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_id uuid; it jsonb; v_lote uuid; v_end uuid; v_qtd numeric; r record; s ilab.solicitacoes_material;
  v_livre numeric; v_nota text := nullif(btrim(coalesce(p_nota, '')), '');
begin
  if v_emp is null or not ilab_interno.pode('estoque.devolucao', 'incluir') then
    raise exception 'Você não tem permissão para registrar devoluções.';
  end if;
  if p_tipo is null or p_tipo not in ('sobra', 'fornecedor', 'destruicao') then raise exception 'Escolha o tipo da devolução.'; end if;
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
  elsif p_tipo = 'fornecedor' then
    if p_fornecedor is null or not exists (select 1 from ilab.pessoas_juridicas where id = p_fornecedor and empresa_id = v_emp
                                            and situacao = 'ativo' and 'fornecedor' = any (tipos)) then
      raise exception 'Escolha um fornecedor ativo.';
    end if;
    if v_nota is null then raise exception 'Informe o número da nota de devolução.'; end if;
  else
    if v_nota is null then raise exception 'Informe o número do termo de destruição.'; end if;
  end if;
  insert into ilab.devolucoes (empresa_id, codigo, tipo, justificativa, solicitacao_id, fornecedor_id, nota_devolucao)
    values (v_emp, 'DEV-' || lpad(ilab_interno.proximo_numero(v_emp, 'devolucoes')::text, 6, '0'), p_tipo, btrim(p_justificativa),
            case when p_tipo = 'sobra' then p_solicitacao end, case when p_tipo = 'fornecedor' then p_fornecedor end,
            case when p_tipo in ('fornecedor', 'destruicao') then v_nota end)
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
      if p_tipo = 'destruicao' and (not exists (select 1 from ilab.lotes where id = v_lote and empresa_id = v_emp and situacao = 'reprovado')
                                    or ilab_interno.zona_do_endereco(v_end) <> 'reprovado') then
        raise exception 'Só se destrói lote reprovado em endereço de refugo.';
      end if;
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

create or replace function ilab.concluir_devolucao(p_id uuid, p_versao integer, p_destinos jsonb default '[]'::jsonb) returns text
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

  if d.tipo in ('fornecedor', 'destruicao') then
    select m.id into v_motivo from ilab.motivos_movimentacao m where m.empresa_id = v_emp and m.codigo = case when d.tipo = 'destruicao' then 'DESC-REPR' else 'DEV-FORN' end and m.situacao = 'ativo';
    for li in select * from ilab.devolucao_itens where devolucao_id = p_id order by id loop
      perform ilab_interno.exigir_acesso_endereco(li.endereco_id);
      v_linhas := v_linhas || jsonb_build_array(jsonb_build_object('lote', li.lote_id, 'endereco', li.endereco_id, 'sentido', 'saida', 'quantidade', li.quantidade));
    end loop;
    v_mov := ilab_interno.gravar_movimento(v_emp, 'saida', v_motivo, case when d.tipo = 'destruicao' then 'Destruição ' else 'Devolução ao fornecedor ' end || d.codigo || case when d.tipo = 'destruicao' then ' (termo ' else ' (nota ' end || d.nota_devolucao || ')',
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

create or replace function ilab.exportar_devolucoes(p_situacao text default null)
returns table (codigo text, tipo text, situacao text, solicitacao text, fornecedor text, nota_devolucao text, itens text, registrado_por text, registrado_em text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.devolucao', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar as devoluções.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.codigo), '[]'::jsonb) into v_n, v_dados
    from (select l.codigo, case l.tipo when 'sobra' then 'Sobra da produção' when 'destruicao' then 'Destruição' else 'Ao fornecedor' end as tipo, l.situacao,
                 coalesce(l.solicitacao, '') as solicitacao, coalesce(l.fornecedor, '') as fornecedor, coalesce(l.nota_devolucao, '') as nota_devolucao,
                 l.itens::text as itens, l.registrado_por, to_char(l.registrado_em, 'DD/MM/YYYY HH24:MI') as registrado_em
            from ilab.listar_devolucoes(null, p_situacao, 300) l) x;
  perform ilab_interno.registrar_emissao('devolucoes', 'exportacao', jsonb_strip_nulls(jsonb_build_object('situacao', p_situacao)), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(codigo text, tipo text, situacao text, solicitacao text, fornecedor text,
    nota_devolucao text, itens text, registrado_por text, registrado_em text);
end $$;

notify pgrst, 'reload schema';
