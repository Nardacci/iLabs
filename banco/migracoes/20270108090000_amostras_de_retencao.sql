-- Migração 39: Amostras de retenção e referência (fatia 6 da Onda 2a). Análise AR-AMO-01, decisões D-AMO-01 a 07 aprovadas em 31/12/2026.
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
--
--  1. almoxarifados ganha o tipo "amostra".
--  2. amostras, amostra_movimentos (imutável), amostra_pedidos (saída antes do prazo), motivos_saida_amostra, amostra_sequencias.
--  3. O banco calcula a data limite de guarda (validade do lote + dias de guarda por empresa, com mínimo da norma).
--  4. Saída depois do prazo: assinatura própria. Saída antes do prazo: pedido com justificativa e autorização assinada de outra pessoa.
--  5. Funções de acesso, parâmetros de dias de guarda e aviso de prazo terminando.

do $$
declare c record;
begin
  for c in select conname from pg_constraint where conrelid = 'ilab.almoxarifados'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%tipo%' loop
    execute format('alter table ilab.almoxarifados drop constraint %I', c.conname);
  end loop;
  alter table ilab.almoxarifados add constraint almoxarifados_tipo_check
    check (tipo in ('quarentena', 'aprovado', 'reprovado', 'producao', 'expedicao', 'geral', 'amostra'));
end $$;

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.amostra_sequencias (
  empresa_id uuid not null references ilab.empresas (id),
  ano        integer not null,
  ultimo     integer not null default 0,
  primary key (empresa_id, ano)
);

create table ilab.motivos_saida_amostra (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  codigo         text not null check (btrim(codigo) <> ''),
  nome           text not null check (btrim(nome) <> ''),
  ativo          boolean not null default true,
  criado_em      timestamptz not null default now(),
  criado_por     uuid default auth.uid(),
  atualizado_em  timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id),
  unique (empresa_id, codigo)
);
create trigger motivos_saida_amostra_carimbo before update on ilab.motivos_saida_amostra
  for each row execute function ilab_interno.carimbar();
create trigger motivos_saida_amostra_auditoria after insert or update on ilab.motivos_saida_amostra
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.amostras (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  numero           text not null,
  lote_id          uuid not null,
  tipo             text not null check (tipo in ('retencao', 'referencia')),
  categoria        text not null check (categoria in ('produto_acabado', 'grande_volume', 'materia_prima')),
  quantidade_inicial numeric(18, 4) not null check (quantidade_inicial > 0),
  saldo            numeric(18, 4) not null check (saldo >= 0),
  unidade_id       uuid not null,
  endereco_id      uuid not null,
  data_limite      date not null,
  situacao         text not null default 'guardada' check (situacao in ('guardada', 'encerrada')),
  versao           integer not null default 1,
  observacao       text,
  guardado_por     uuid not null default auth.uid(),
  guardado_em      timestamptz not null default now(),
  criado_em        timestamptz not null default now(),
  criado_por       uuid default auth.uid(),
  atualizado_em    timestamptz,
  atualizado_por   uuid,
  unique (id, empresa_id),
  unique (empresa_id, numero),
  check ((situacao = 'encerrada') = (saldo = 0)),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (unidade_id, empresa_id) references ilab.unidades_medida (id, empresa_id),
  foreign key (endereco_id, empresa_id) references ilab.enderecos_almoxarifado (id, empresa_id)
);
create index amostras_lote on ilab.amostras (empresa_id, lote_id);
create index amostras_prazo on ilab.amostras (empresa_id, situacao, data_limite);
create trigger amostras_carimbo before update on ilab.amostras
  for each row execute function ilab_interno.carimbar();
create trigger amostras_auditoria after insert or update on ilab.amostras
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.amostra_pedidos (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references ilab.empresas (id),
  amostra_id    uuid not null,
  quantidade    numeric(18, 4) not null check (quantidade > 0),
  motivo_id     uuid not null,
  justificativa text not null check (length(btrim(justificativa)) >= 5),
  situacao      text not null default 'pendente' check (situacao in ('pendente', 'autorizado', 'recusado')),
  pedido_por    uuid not null default auth.uid(),
  pedido_em     timestamptz not null default now(),
  decidido_por  uuid,
  decidido_em   timestamptz,
  motivo_recusa text,
  criado_em     timestamptz not null default now(),
  criado_por    uuid default auth.uid(),
  atualizado_em timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id),
  foreign key (amostra_id, empresa_id) references ilab.amostras (id, empresa_id),
  foreign key (motivo_id, empresa_id) references ilab.motivos_saida_amostra (id, empresa_id)
);
create trigger amostra_pedidos_carimbo before update on ilab.amostra_pedidos
  for each row execute function ilab_interno.carimbar();
create trigger amostra_pedidos_auditoria after insert or update on ilab.amostra_pedidos
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.amostra_movimentos (
  id             bigint generated always as identity primary key,
  empresa_id     uuid not null references ilab.empresas (id),
  amostra_id     uuid not null,
  tipo           text not null check (tipo in ('entrada', 'saida')),
  quantidade     numeric(18, 4) not null check (quantidade > 0),
  motivo_id      uuid,
  justificativa  text,
  antecipada     boolean not null default false,
  pedido_id      uuid,
  assinatura_id  bigint unique,
  usuario_id     uuid default auth.uid(),
  autorizado_por uuid,
  em             timestamptz not null default now(),
  foreign key (amostra_id, empresa_id) references ilab.amostras (id, empresa_id),
  foreign key (motivo_id, empresa_id) references ilab.motivos_saida_amostra (id, empresa_id),
  foreign key (pedido_id, empresa_id) references ilab.amostra_pedidos (id, empresa_id)
);
create index amostra_movimentos_a on ilab.amostra_movimentos (empresa_id, amostra_id, em);

create function ilab_interno.bloquear_registro_da_amostra() returns trigger
language plpgsql as $$
begin
  raise exception 'Este registro não pode ser alterado nem apagado.';
end $$;
revoke execute on function ilab_interno.bloquear_registro_da_amostra() from public, anon, authenticated;
create trigger amostra_movimentos_imutavel before update or delete on ilab.amostra_movimentos
  for each row execute function ilab_interno.bloquear_registro_da_amostra();
create trigger amostra_movimentos_sem_truncate before truncate on ilab.amostra_movimentos
  for each statement execute function ilab_interno.bloquear_registro_da_amostra();

alter table ilab.amostra_sequencias enable row level security;
alter table ilab.motivos_saida_amostra enable row level security;
alter table ilab.amostras enable row level security;
alter table ilab.amostra_pedidos enable row level security;
alter table ilab.amostra_movimentos enable row level security;
create policy motivos_saida_amostra_sel on ilab.motivos_saida_amostra for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.motivos_saida_amostra', 'consultar'));
create policy amostras_sel on ilab.amostras for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.amostras', 'consultar'));
create policy amostra_pedidos_sel on ilab.amostra_pedidos for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.amostras', 'consultar'));
create policy amostra_movimentos_sel on ilab.amostra_movimentos for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.amostras', 'historico'));
grant select on ilab.motivos_saida_amostra, ilab.amostras, ilab.amostra_pedidos, ilab.amostra_movimentos to authenticated;
revoke all on ilab.amostra_sequencias, ilab.motivos_saida_amostra, ilab.amostras, ilab.amostra_pedidos, ilab.amostra_movimentos from anon;
revoke all on ilab.amostra_sequencias from authenticated;
revoke insert, update, delete, truncate on ilab.motivos_saida_amostra, ilab.amostras, ilab.amostra_pedidos, ilab.amostra_movimentos from authenticated;
grant all on ilab.amostra_sequencias, ilab.motivos_saida_amostra, ilab.amostras, ilab.amostra_pedidos, ilab.amostra_movimentos to service_role;

-- ---------------------------------------------------------------------------
-- 2. Funções de acesso, parâmetros e aviso
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('estoque.amostras', 'Estoque', 'Amostras de retenção e referência'),
  ('estoque.amostras_autorizar', 'Estoque', 'Autorização de saída antecipada de amostra'),
  ('estoque.motivos_saida_amostra', 'Estoque', 'Motivos de saída de amostra');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('estoque.amostras'), ('estoque.amostras_autorizar'), ('estoque.motivos_saida_amostra')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('dias_guarda_amostra_produto_acabado', 'estoque', 'Amostras', 'Guarda da amostra de produto acabado (dias depois da validade)',
   'A norma pede no mínimo um ano depois da validade do lote. O sistema não aceita menos.',
   'inteiro', 365, 3650, null, false, '365', null, false, 'Amostras de retenção', 270),
  ('dias_guarda_amostra_grande_volume', 'estoque', 'Amostras', 'Guarda da amostra de solução de grande volume ou hemodiálise (dias depois da validade)',
   'A norma pede no mínimo 30 dias depois da validade para soluções parenterais de grande volume e concentrados para hemodiálise.',
   'inteiro', 30, 3650, null, false, '30', null, false, 'Amostras de retenção', 280),
  ('dias_aviso_prazo_amostra', 'estoque', 'Avisos', 'Avisar prazo de guarda da amostra terminando em (dias)',
   'Quantos dias antes do fim da guarda a amostra aparece na Central de Notificações.',
   'inteiro', 1, 365, null, false, '30', null, false, 'Central de Notificações', 290);

create function ilab_interno.avisos_amostra_prazo(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language plpgsql stable security definer set search_path = '' as $$
declare v_dias integer := greatest(ilab_interno.valor_do_parametro(p_empresa, 'dias_aviso_prazo_amostra')::integer, 1);
begin
  return query
    select a.id::text, a.versao::text,
           'A amostra ' || a.numero || ' deve ser guardada até ' || to_char(a.data_limite, 'DD/MM/YYYY') || '.',
           'estoque/amostras',
           case when a.data_limite <= current_date + 7 then 'critico' else 'atencao' end,
           a.data_limite
      from ilab.amostras a
     where a.empresa_id = p_empresa and a.situacao = 'guardada' and a.data_limite <= current_date + v_dias;
end $$;
revoke execute on function ilab_interno.avisos_amostra_prazo(uuid) from public, anon, authenticated;
insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('amostra_prazo', 'Estoque', 'Prazo de guarda da amostra terminando',
   'Amostra de retenção ou referência cujo prazo de guarda está acabando (prazo definido em Configuração).',
   'estoque.amostras', 'consultar', 'avisos_amostra_prazo', 80);

-- ---------------------------------------------------------------------------
-- 3. Apoio interno
-- ---------------------------------------------------------------------------
create function ilab_interno.numero_da_amostra(p_empresa uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_ano integer := extract(year from (now() at time zone 'America/Sao_Paulo'))::integer; v_n integer;
begin
  insert into ilab.amostra_sequencias as s (empresa_id, ano, ultimo) values (p_empresa, v_ano, 1)
    on conflict (empresa_id, ano) do update set ultimo = s.ultimo + 1
    returning s.ultimo into v_n;
  return 'AMO-' || v_ano || '-' || lpad(v_n::text, 6, '0');
end $$;
revoke execute on function ilab_interno.numero_da_amostra(uuid) from public, anon, authenticated;

create function ilab_interno.assinatura_da_amostra(p_tabela text, p_registro uuid, p_significado text, p_depois_de timestamptz) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = p_tabela
     and s.registro_id = p_registro::text and s.significado = p_significado
     and s.assinado_em >= now() - interval '10 minutes' and s.assinado_em >= p_depois_de
     and not exists (select 1 from ilab.amostra_movimentos m where m.assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;
revoke execute on function ilab_interno.assinatura_da_amostra(text, uuid, text, timestamptz) from public, anon, authenticated;

-- baixa o saldo e grava o movimento (usado pelas duas formas de saída)
create function ilab_interno.baixar_amostra(p_amostra uuid, p_quantidade numeric, p_motivo uuid, p_justificativa text,
                                            p_antecipada boolean, p_pedido uuid, p_assinatura bigint, p_autorizado_por uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); a ilab.amostras;
begin
  select * into a from ilab.amostras where id = p_amostra and empresa_id = v_emp for update;
  if not found then raise exception 'Amostra não encontrada.'; end if;
  if a.situacao = 'encerrada' then raise exception 'Esta amostra já foi totalmente retirada.'; end if;
  if p_quantidade is null or p_quantidade <= 0 or p_quantidade > a.saldo then
    raise exception 'A quantidade deve ser maior que zero e não passar do saldo guardado.';
  end if;
  update ilab.amostras set saldo = saldo - p_quantidade, versao = versao + 1,
         situacao = case when saldo - p_quantidade = 0 then 'encerrada' else situacao end
   where id = p_amostra and empresa_id = v_emp;
  insert into ilab.amostra_movimentos (empresa_id, amostra_id, tipo, quantidade, motivo_id, justificativa, antecipada, pedido_id, assinatura_id, autorizado_por)
    values (v_emp, p_amostra, 'saida', p_quantidade, p_motivo, p_justificativa, p_antecipada, p_pedido, p_assinatura, p_autorizado_por);
end $$;
revoke execute on function ilab_interno.baixar_amostra(uuid, numeric, uuid, text, boolean, uuid, bigint, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Motivos de saída
-- ---------------------------------------------------------------------------
create function ilab.salvar_motivo_saida_amostra(p_id uuid, p_codigo text, p_nome text, p_ativo boolean, p_motivo text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_id uuid;
begin
  if v_emp is null or not ilab_interno.pode('estoque.motivos_saida_amostra', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para cadastrar motivos de saída de amostra.';
  end if;
  if nullif(btrim(coalesce(p_codigo, '')), '') is null or nullif(btrim(coalesce(p_nome, '')), '') is null then
    raise exception 'Informe o código e o nome do motivo.';
  end if;
  if p_id is null then
    insert into ilab.motivos_saida_amostra (empresa_id, codigo, nome, ativo) values (v_emp, btrim(p_codigo), btrim(p_nome), coalesce(p_ativo, true)) returning id into v_id;
  else
    perform ilab_interno.definir_motivo(ilab_interno.exigir_motivo(p_motivo));
    update ilab.motivos_saida_amostra set codigo = btrim(p_codigo), nome = btrim(p_nome), ativo = coalesce(p_ativo, ativo)
     where id = p_id and empresa_id = v_emp returning id into v_id;
    if v_id is null then raise exception 'Motivo não encontrado.'; end if;
  end if;
  return v_id;
exception when unique_violation then
  raise exception 'Já existe um motivo de saída com este código.';
end $$;
revoke execute on function ilab.salvar_motivo_saida_amostra(uuid, text, text, boolean, text) from public, anon;
grant execute on function ilab.salvar_motivo_saida_amostra(uuid, text, text, boolean, text) to authenticated;

create function ilab.listar_motivos_saida_amostra(p_somente_ativos boolean default false)
returns table (id uuid, codigo text, nome text, ativo boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if ilab_interno.empresa_atual() is null
     or not (ilab_interno.pode('estoque.motivos_saida_amostra', 'consultar') or ilab_interno.pode('estoque.amostras', 'alterar')) then
    raise exception 'Você não tem permissão para consultar motivos de saída de amostra.';
  end if;
  return query select m.id, m.codigo, m.nome, m.ativo from ilab.motivos_saida_amostra m
    where m.empresa_id = ilab_interno.empresa_atual() and (not p_somente_ativos or m.ativo) order by m.codigo;
end $$;
revoke execute on function ilab.listar_motivos_saida_amostra(boolean) from public, anon;
grant execute on function ilab.listar_motivos_saida_amostra(boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Guardar a amostra
-- ---------------------------------------------------------------------------
create function ilab.guardar_amostra(p_lote uuid, p_tipo text, p_categoria text, p_quantidade numeric, p_endereco uuid, p_observacao text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); l ilab.lotes; m ilab.materiais; d record; v_dias integer; v_id uuid; v_lim date;
begin
  if v_emp is null or not ilab_interno.pode('estoque.amostras', 'incluir') then
    raise exception 'Você não tem permissão para guardar amostras.';
  end if;
  if p_tipo is null or p_tipo not in ('retencao', 'referencia') then raise exception 'Tipo de amostra inválido.'; end if;
  if p_categoria is null or p_categoria not in ('produto_acabado', 'grande_volume', 'materia_prima') then
    raise exception 'Categoria de guarda inválida.';
  end if;
  select * into l from ilab.lotes where id = p_lote and empresa_id = v_emp for update;
  if not found then raise exception 'Lote não encontrado.'; end if;
  if l.situacao <> 'aprovado' then
    raise exception 'Só lote aprovado pode gerar amostra (situação atual: %).', l.situacao;
  end if;
  select * into m from ilab.materiais where id = l.material_id and empresa_id = v_emp;
  if (p_tipo = 'retencao' and not m.exige_amostra_retencao) or (p_tipo = 'referencia' and not m.exige_amostra_referencia) then
    raise exception 'O material «%» não está marcado para guardar amostra de %.', m.codigo, case p_tipo when 'retencao' then 'retenção' else 'referência' end;
  end if;
  if p_quantidade is null or p_quantidade <= 0 then raise exception 'A quantidade deve ser maior que zero e não passar do saldo guardado.'; end if;
  if l.validade is null then raise exception 'O lote não tem validade: não é possível calcular o prazo de guarda.'; end if;
  select a.tipo, a.ativo as almox_ativo, x.ativo as end_ativo into d
    from ilab.enderecos_almoxarifado x join ilab.almoxarifados a on a.id = x.almoxarifado_id and a.empresa_id = x.empresa_id
   where x.id = p_endereco and x.empresa_id = v_emp;
  if not found or not d.end_ativo or not d.almox_ativo or d.tipo not in ('amostra', 'geral') then
    raise exception 'Endereço não encontrado, inativo ou de almoxarifado que não guarda amostras.';
  end if;
  v_dias := case p_categoria
    when 'produto_acabado' then greatest(ilab_interno.valor_do_parametro(v_emp, 'dias_guarda_amostra_produto_acabado')::integer, 365)
    when 'grande_volume' then greatest(ilab_interno.valor_do_parametro(v_emp, 'dias_guarda_amostra_grande_volume')::integer, 30)
    else 0 end;
  v_lim := l.validade + v_dias;
  insert into ilab.amostras (empresa_id, numero, lote_id, tipo, categoria, quantidade_inicial, saldo, unidade_id, endereco_id, data_limite, observacao)
    values (v_emp, ilab_interno.numero_da_amostra(v_emp), p_lote, p_tipo, p_categoria, p_quantidade, p_quantidade, l.unidade_id, p_endereco, v_lim,
            nullif(btrim(coalesce(p_observacao, '')), ''))
    returning id into v_id;
  insert into ilab.amostra_movimentos (empresa_id, amostra_id, tipo, quantidade) values (v_emp, v_id, 'entrada', p_quantidade);
  return v_id;
end $$;
revoke execute on function ilab.guardar_amostra(uuid, text, text, numeric, uuid, text) from public, anon;
grant execute on function ilab.guardar_amostra(uuid, text, text, numeric, uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Saída depois do prazo (assinatura própria) e saída antes do prazo (pedido + autorização)
-- ---------------------------------------------------------------------------
create function ilab.dar_saida_amostra(p_amostra uuid, p_versao integer, p_quantidade numeric, p_motivo uuid, p_justificativa text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); a ilab.amostras; v_ass bigint;
begin
  if v_emp is null or not ilab_interno.pode('estoque.amostras', 'alterar') then
    raise exception 'Você não tem permissão para dar saída em amostras.';
  end if;
  select * into a from ilab.amostras where id = p_amostra and empresa_id = v_emp for update;
  if not found then raise exception 'Amostra não encontrada.'; end if;
  if a.versao is distinct from p_versao then raise exception 'A amostra mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if not exists (select 1 from ilab.motivos_saida_amostra where id = p_motivo and empresa_id = v_emp and ativo) then
    raise exception 'Motivo de saída não encontrado ou inativo.';
  end if;
  if a.data_limite >= current_date then
    raise exception 'A amostra ainda está dentro do prazo de guarda (até %). Para retirá-la antes, informe a justificativa e peça a assinatura de outra pessoa da Qualidade.', to_char(a.data_limite, 'DD/MM/YYYY');
  end if;
  v_ass := ilab_interno.assinatura_da_amostra('amostras', p_amostra, 'autor', a.guardado_em);
  if v_ass is null then raise exception 'Assine com a sua senha antes de confirmar.'; end if;
  perform ilab_interno.baixar_amostra(p_amostra, p_quantidade, p_motivo, nullif(btrim(coalesce(p_justificativa, '')), ''), false, null, v_ass, null);
end $$;
revoke execute on function ilab.dar_saida_amostra(uuid, integer, numeric, uuid, text) from public, anon;
grant execute on function ilab.dar_saida_amostra(uuid, integer, numeric, uuid, text) to authenticated;

create function ilab.pedir_saida_antecipada(p_amostra uuid, p_versao integer, p_quantidade numeric, p_motivo uuid, p_justificativa text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); a ilab.amostras; v_id uuid;
begin
  if v_emp is null or not ilab_interno.pode('estoque.amostras', 'alterar') then
    raise exception 'Você não tem permissão para pedir saída de amostras.';
  end if;
  select * into a from ilab.amostras where id = p_amostra and empresa_id = v_emp for update;
  if not found then raise exception 'Amostra não encontrada.'; end if;
  if a.versao is distinct from p_versao then raise exception 'A amostra mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if a.situacao = 'encerrada' then raise exception 'Esta amostra já foi totalmente retirada.'; end if;
  if a.data_limite < current_date then
    raise exception 'O prazo de guarda já terminou: dê a saída normal, com a sua assinatura.';
  end if;
  if p_quantidade is null or p_quantidade <= 0 or p_quantidade > a.saldo then
    raise exception 'A quantidade deve ser maior que zero e não passar do saldo guardado.';
  end if;
  if not exists (select 1 from ilab.motivos_saida_amostra where id = p_motivo and empresa_id = v_emp and ativo) then
    raise exception 'Motivo de saída não encontrado ou inativo.';
  end if;
  if p_justificativa is null or length(btrim(p_justificativa)) < 5 then
    raise exception 'Informe a justificativa da saída antecipada (pelo menos 5 caracteres).';
  end if;
  insert into ilab.amostra_pedidos (empresa_id, amostra_id, quantidade, motivo_id, justificativa)
    values (v_emp, p_amostra, p_quantidade, p_motivo, btrim(p_justificativa)) returning id into v_id;
  return v_id;
end $$;
revoke execute on function ilab.pedir_saida_antecipada(uuid, integer, numeric, uuid, text) from public, anon;
grant execute on function ilab.pedir_saida_antecipada(uuid, integer, numeric, uuid, text) to authenticated;

create function ilab.autorizar_saida_antecipada(p_pedido uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); p ilab.amostra_pedidos; v_ass bigint;
begin
  if v_emp is null or not ilab_interno.pode('estoque.amostras_autorizar', 'alterar') then
    raise exception 'Você não tem permissão para autorizar saídas antecipadas.';
  end if;
  select * into p from ilab.amostra_pedidos where id = p_pedido and empresa_id = v_emp for update;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  if p.situacao <> 'pendente' then raise exception 'Este pedido já foi decidido (situação: %).', p.situacao; end if;
  if p.pedido_por = auth.uid() then raise exception 'Quem pediu a saída antecipada não pode autorizá-la.'; end if;
  v_ass := ilab_interno.assinatura_da_amostra('amostra_pedidos', p_pedido, 'aprovador', p.pedido_em);
  if v_ass is null then raise exception 'Assine com a sua senha antes de confirmar.'; end if;
  perform ilab_interno.baixar_amostra(p.amostra_id, p.quantidade, p.motivo_id, p.justificativa, true, p_pedido, v_ass, auth.uid());
  update ilab.amostra_pedidos set situacao = 'autorizado', decidido_por = auth.uid(), decidido_em = now() where id = p_pedido and empresa_id = v_emp;
end $$;
revoke execute on function ilab.autorizar_saida_antecipada(uuid) from public, anon;
grant execute on function ilab.autorizar_saida_antecipada(uuid) to authenticated;

create function ilab.recusar_saida_antecipada(p_pedido uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); p ilab.amostra_pedidos; v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.amostras_autorizar', 'alterar') then
    raise exception 'Você não tem permissão para recusar saídas antecipadas.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  select * into p from ilab.amostra_pedidos where id = p_pedido and empresa_id = v_emp for update;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  if p.situacao <> 'pendente' then raise exception 'Este pedido já foi decidido (situação: %).', p.situacao; end if;
  update ilab.amostra_pedidos set situacao = 'recusado', decidido_por = auth.uid(), decidido_em = now(), motivo_recusa = v_mot where id = p_pedido and empresa_id = v_emp;
end $$;
revoke execute on function ilab.recusar_saida_antecipada(uuid, text) from public, anon;
grant execute on function ilab.recusar_saida_antecipada(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Consultas e exportação
-- ---------------------------------------------------------------------------
create function ilab.listar_amostras(p_situacao text default null, p_tipo text default null, p_busca text default null,
                                     p_limite integer default 50, p_deslocamento integer default 0)
returns table (id uuid, numero text, lote_numero text, material text, tipo text, categoria text, saldo numeric, unidade text, endereco text,
               data_limite date, dias_restantes integer, situacao text, versao integer, pedidos_pendentes integer, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.amostras', 'consultar') then
    raise exception 'Você não tem permissão para consultar amostras.';
  end if;
  if p_situacao is not null and p_situacao not in ('guardada', 'encerrada') then raise exception 'Situação inválida.'; end if;
  if p_tipo is not null and p_tipo not in ('retencao', 'referencia') then raise exception 'Tipo de amostra inválido.'; end if;
  return query
    with b as (
      select a.id, a.numero, l.numero_interno as lote_numero, m.codigo || ' · ' || m.descricao as material, a.tipo, a.categoria, a.saldo,
             u.sigla as unidade, ad.codigo || ' / ' || e.codigo as endereco, a.data_limite, (a.data_limite - current_date) as dias_restantes,
             a.situacao, a.versao,
             (select count(*)::integer from ilab.amostra_pedidos p where p.amostra_id = a.id and p.empresa_id = a.empresa_id and p.situacao = 'pendente') as pend
        from ilab.amostras a
        join ilab.lotes l on l.id = a.lote_id and l.empresa_id = a.empresa_id
        join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
        join ilab.unidades_medida u on u.id = a.unidade_id and u.empresa_id = a.empresa_id
        join ilab.enderecos_almoxarifado e on e.id = a.endereco_id and e.empresa_id = a.empresa_id
        join ilab.almoxarifados ad on ad.id = e.almoxarifado_id and ad.empresa_id = e.empresa_id
       where a.empresa_id = v_emp)
    select b.id, b.numero, b.lote_numero, b.material, b.tipo, b.categoria, b.saldo, b.unidade, b.endereco, b.data_limite, b.dias_restantes,
           b.situacao, b.versao, b.pend, count(*) over ()
      from b
     where (p_situacao is null or b.situacao = p_situacao) and (p_tipo is null or b.tipo = p_tipo)
       and (p_busca is null or btrim(p_busca) = '' or b.numero ilike '%' || btrim(p_busca) || '%'
            or b.lote_numero ilike '%' || btrim(p_busca) || '%' or b.material ilike '%' || btrim(p_busca) || '%')
     order by b.data_limite, b.numero
     limit greatest(least(coalesce(p_limite, 50), 200), 1) offset greatest(coalesce(p_deslocamento, 0), 0);
end $$;
revoke execute on function ilab.listar_amostras(text, text, text, integer, integer) from public, anon;
grant execute on function ilab.listar_amostras(text, text, text, integer, integer) to authenticated;

create function ilab.pedidos_da_amostra(p_amostra uuid)
returns table (id uuid, quantidade numeric, motivo text, justificativa text, situacao text, pedido_por text, pedido_em timestamptz, decidido_por text, motivo_recusa text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.amostras', 'consultar') then
    raise exception 'Você não tem permissão para consultar amostras.';
  end if;
  return query
    select p.id, p.quantidade, mo.nome, p.justificativa, p.situacao, up.nome, p.pedido_em, ud.nome, p.motivo_recusa
      from ilab.amostra_pedidos p
      join ilab.motivos_saida_amostra mo on mo.id = p.motivo_id and mo.empresa_id = p.empresa_id
      left join ilab.usuarios up on up.id = p.pedido_por
      left join ilab.usuarios ud on ud.id = p.decidido_por
     where p.empresa_id = v_emp and p.amostra_id = p_amostra order by p.pedido_em desc;
end $$;
revoke execute on function ilab.pedidos_da_amostra(uuid) from public, anon;
grant execute on function ilab.pedidos_da_amostra(uuid) to authenticated;

create function ilab.historico_da_amostra(p_amostra uuid)
returns table (em timestamptz, tipo text, quantidade numeric, motivo text, justificativa text, antecipada boolean, assinada boolean, quem text, autorizado_por text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.amostras', 'historico') then
    raise exception 'Você não tem permissão para ver o histórico de amostras.';
  end if;
  return query
    select h.em, h.tipo, h.quantidade, mo.nome, h.justificativa, h.antecipada, h.assinatura_id is not null, coalesce(u.nome, 'Sistema'), ua.nome
      from ilab.amostra_movimentos h
      left join ilab.motivos_saida_amostra mo on mo.id = h.motivo_id and mo.empresa_id = h.empresa_id
      left join ilab.usuarios u on u.id = h.usuario_id
      left join ilab.usuarios ua on ua.id = h.autorizado_por
     where h.empresa_id = v_emp and h.amostra_id = p_amostra order by h.id;
end $$;
revoke execute on function ilab.historico_da_amostra(uuid) from public, anon;
grant execute on function ilab.historico_da_amostra(uuid) to authenticated;

create function ilab.exportar_amostras(p_situacao text default null)
returns table (numero text, lote text, material text, tipo text, saldo text, endereco text, data_limite text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.amostras', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir ou exportar amostras.';
  end if;
  if p_situacao is not null and p_situacao not in ('guardada', 'encerrada') then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.ordem_em), '[]'::jsonb) into v_n, v_dados
    from (select a.data_limite as ordem_em, a.numero, l.numero_interno as lote, m.codigo || ' · ' || m.descricao as material,
                 case a.tipo when 'retencao' then 'Retenção' else 'Referência' end as tipo, a.saldo::text || ' ' || u.sigla as saldo,
                 ad.codigo || ' / ' || e.codigo as endereco, to_char(a.data_limite, 'DD/MM/YYYY') as data_limite,
                 case a.situacao when 'guardada' then 'Guardada' else 'Encerrada' end as situacao
            from ilab.amostras a
            join ilab.lotes l on l.id = a.lote_id and l.empresa_id = a.empresa_id
            join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
            join ilab.unidades_medida u on u.id = a.unidade_id and u.empresa_id = a.empresa_id
            join ilab.enderecos_almoxarifado e on e.id = a.endereco_id and e.empresa_id = a.empresa_id
            join ilab.almoxarifados ad on ad.id = e.almoxarifado_id and ad.empresa_id = e.empresa_id
           where a.empresa_id = v_emp and (p_situacao is null or a.situacao = p_situacao)) x;
  perform ilab_interno.registrar_emissao('amostras', 'exportacao', jsonb_build_object('situacao', p_situacao), v_n);
  return query select t.numero, t.lote, t.material, t.tipo, t.saldo, t.endereco, t.data_limite, t.situacao
    from jsonb_to_recordset(v_dados) as t(numero text, lote text, material text, tipo text, saldo text, endereco text, data_limite text, situacao text);
end $$;
revoke execute on function ilab.exportar_amostras(text) from public, anon;
grant execute on function ilab.exportar_amostras(text) to authenticated;

notify pgrst, 'reload schema';
