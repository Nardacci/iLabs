-- Migração 48: Saldo e movimentação de estoque (Estoque, fatia E1; AR-EST-01 v0.2).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
-- Saldo por lote e endereço mantido só por movimentos imutáveis (entrada, transferência, saída e estorno); motivos de
-- movimentação; almoxarifado ligado à estrutura organizacional (perfil por setor); consultas de disponibilidade e histórico.
-- O endereçamento do recebimento e da entrada avulsa passa a gerar o movimento de entrada (gatilho; as funções existentes não mudam).

-- ---------------------------------------------------------------------------
-- 1. Almoxarifado ligado à estrutura organizacional (D-MOV-09)
-- ---------------------------------------------------------------------------
alter table ilab.almoxarifados add column local_id uuid;
alter table ilab.almoxarifados
  add constraint almoxarifados_local_fk foreign key (local_id, empresa_id) references ilab.estrutura_organizacional (id, empresa_id);

create function ilab_interno.validar_local_almoxarifado() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.local_id is not null and (tg_op = 'INSERT' or new.local_id is distinct from old.local_id) then
    if not exists (select 1 from ilab.estrutura_organizacional e where e.id = new.local_id and e.empresa_id = new.empresa_id and e.situacao = 'ativo') then
      raise exception 'O nível da estrutura organizacional deve existir e estar ativo.';
    end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_local_almoxarifado() from public, anon, authenticated;
create trigger almoxarifados_valida_local before insert or update on ilab.almoxarifados
  for each row execute function ilab_interno.validar_local_almoxarifado();

-- ---------------------------------------------------------------------------
-- 2. Motivos de movimentação (cadastro simples, com natureza)
-- ---------------------------------------------------------------------------
create table ilab.motivos_movimentacao (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  codigo         text not null,
  nome           text not null check (char_length(btrim(nome)) between 1 and 80),
  natureza       text not null check (natureza in ('consumo', 'descarte', 'devolucao_fornecedor', 'transferencia', 'outra')),
  situacao       text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo          boolean generated always as (situacao = 'ativo') stored,
  criado_em      timestamptz not null default now(),
  criado_por     uuid default auth.uid(),
  atualizado_em  timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id)
);
create unique index motivos_movimentacao_codigo_vivo on ilab.motivos_movimentacao (empresa_id, upper(codigo)) where situacao <> 'excluido';

-- ---------------------------------------------------------------------------
-- 3. Movimentos (imutáveis), suas linhas (imutáveis) e o saldo (só o movimento mexe)
-- ---------------------------------------------------------------------------
create table ilab.movimentacoes (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  codigo         text not null,
  tipo           text not null check (tipo in ('entrada', 'transferencia', 'saida', 'estorno')),
  motivo_id      uuid,
  observacao     text check (observacao is null or char_length(observacao) <= 500),
  origem_tabela  text,
  origem_id      text,
  estorno_de_id  uuid,
  assinatura_id  bigint,
  usuario_id     uuid default auth.uid(),
  em             timestamptz not null default now(),
  unique (id, empresa_id),
  unique (empresa_id, codigo),
  foreign key (motivo_id, empresa_id) references ilab.motivos_movimentacao (id, empresa_id),
  foreign key (estorno_de_id, empresa_id) references ilab.movimentacoes (id, empresa_id),
  check ((tipo = 'estorno') = (estorno_de_id is not null))
);
create unique index movimentacoes_um_estorno on ilab.movimentacoes (estorno_de_id) where estorno_de_id is not null;
create unique index movimentacoes_entrada_unica on ilab.movimentacoes (empresa_id, origem_tabela, origem_id) where tipo = 'entrada' and origem_id is not null;
create index movimentacoes_em on ilab.movimentacoes (empresa_id, em desc);

create table ilab.movimentacao_itens (
  id             bigint generated always as identity primary key,
  empresa_id     uuid not null references ilab.empresas (id),
  movimentacao_id uuid not null,
  lote_id        uuid not null,
  endereco_id    uuid not null,
  sentido        text not null check (sentido in ('entrada', 'saida')),
  quantidade     numeric(18, 4) not null check (quantidade > 0),
  foreign key (movimentacao_id, empresa_id) references ilab.movimentacoes (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (endereco_id, empresa_id) references ilab.enderecos_almoxarifado (id, empresa_id)
);
create index movimentacao_itens_mov on ilab.movimentacao_itens (movimentacao_id);
create index movimentacao_itens_lote on ilab.movimentacao_itens (empresa_id, lote_id);

create table ilab.saldos_estoque (
  empresa_id     uuid not null references ilab.empresas (id),
  lote_id        uuid not null,
  endereco_id    uuid not null,
  quantidade     numeric(18, 4) not null check (quantidade >= 0),
  atualizado_em  timestamptz not null default now(),
  primary key (lote_id, endereco_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (endereco_id, empresa_id) references ilab.enderecos_almoxarifado (id, empresa_id)
);
create index saldos_estoque_endereco on ilab.saldos_estoque (empresa_id, endereco_id);

create function ilab_interno.bloquear_registro_do_estoque() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'O registro de movimentação não pode ser alterado nem apagado; corrija com um estorno.';
end $$;
revoke execute on function ilab_interno.bloquear_registro_do_estoque() from public, anon, authenticated;
create trigger movimentacoes_imutavel before update or delete on ilab.movimentacoes
  for each row execute function ilab_interno.bloquear_registro_do_estoque();
create trigger movimentacoes_sem_truncate before truncate on ilab.movimentacoes
  for each statement execute function ilab_interno.bloquear_registro_do_estoque();
create trigger movimentacao_itens_imutavel before update or delete on ilab.movimentacao_itens
  for each row execute function ilab_interno.bloquear_registro_do_estoque();
create trigger movimentacao_itens_sem_truncate before truncate on ilab.movimentacao_itens
  for each statement execute function ilab_interno.bloquear_registro_do_estoque();
create trigger movimentacoes_auditoria after insert on ilab.movimentacoes
  for each row execute function ilab_interno.registrar_auditoria();

-- cada linha do movimento muda o saldo; a linha de saída trava a linha do saldo e não deixa passar de zero
create function ilab_interno.aplicar_item_no_saldo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_atual numeric;
begin
  if new.sentido = 'entrada' then
    insert into ilab.saldos_estoque (empresa_id, lote_id, endereco_id, quantidade)
      values (new.empresa_id, new.lote_id, new.endereco_id, new.quantidade)
    on conflict (lote_id, endereco_id) do update
      set quantidade = ilab.saldos_estoque.quantidade + excluded.quantidade, atualizado_em = now();
  else
    select s.quantidade into v_atual from ilab.saldos_estoque s
     where s.lote_id = new.lote_id and s.endereco_id = new.endereco_id for update;
    if coalesce(v_atual, 0) < new.quantidade then
      raise exception 'Saldo insuficiente: há % no endereço escolhido.', trim_scale(coalesce(v_atual, 0))::text;
    end if;
    update ilab.saldos_estoque set quantidade = quantidade - new.quantidade, atualizado_em = now()
     where lote_id = new.lote_id and endereco_id = new.endereco_id;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.aplicar_item_no_saldo() from public, anon, authenticated;
create trigger movimentacao_itens_saldo after insert on ilab.movimentacao_itens
  for each row execute function ilab_interno.aplicar_item_no_saldo();

-- ---------------------------------------------------------------------------
-- 4. Regras de motivo e de acesso
-- ---------------------------------------------------------------------------
create function ilab_interno.validar_motivo_movimentacao() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.codigo := upper(btrim(coalesce(new.codigo, '')));
  if new.codigo !~ '^[A-Z0-9._-]{1,20}$' then
    raise exception 'O código do motivo aceita letras, números, ponto, hífen e sublinhado (até 20).';
  end if;
  new.nome := btrim(coalesce(new.nome, ''));
  if new.nome = '' then raise exception 'Informe o nome do motivo.'; end if;
  if tg_op = 'UPDATE' and new.natureza is distinct from old.natureza
     and exists (select 1 from ilab.movimentacoes m where m.motivo_id = old.id) then
    raise exception 'A natureza não muda depois que o motivo foi usado em movimentos. Inative este e crie outro.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_motivo_movimentacao() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['motivos_movimentacao'] loop
    execute format('create trigger %I before insert on ilab.%I for each row execute function ilab_interno.preencher_empresa()', t || '_empresa', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.carimbar()', t || '_carimbo', t);
    execute format('create trigger %I after insert or update or delete on ilab.%I for each row execute function ilab_interno.registrar_auditoria()', t || '_auditoria', t);
    execute format('create trigger %I before insert or update on ilab.%I for each row execute function ilab_interno.guardar_situacao()', t || '_guarda_situacao', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.exigir_motivo_na_alteracao()', t || '_motivo_na_alteracao', t);
  end loop;
end $$;
create trigger motivos_movimentacao_valida before insert or update on ilab.motivos_movimentacao
  for each row execute function ilab_interno.validar_motivo_movimentacao();

-- a "zona" do endereço decide que lote pode ficar nele
create function ilab_interno.zona_do_endereco(p_endereco uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case when a.tipo = 'amostra' then 'amostra'
              when e.quarentena or a.tipo = 'quarentena' then 'quarentena'
              when e.refugo or a.tipo = 'reprovado' then 'reprovado'
              else 'comum' end
    from ilab.enderecos_almoxarifado e join ilab.almoxarifados a on a.id = e.almoxarifado_id and a.empresa_id = e.empresa_id
   where e.id = p_endereco and e.empresa_id = ilab_interno.empresa_atual()
$$;
revoke execute on function ilab_interno.zona_do_endereco(uuid) from public, anon, authenticated;

-- quem enxerga e move um almoxarifado: o perfil por setor decide (sem nível ligado, vale para todos com permissão)
create function ilab_interno.exigir_acesso_endereco(p_endereco uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare v_local uuid; v_ok boolean; v_ativo boolean;
begin
  select a.local_id, (e.situacao = 'ativo' and a.situacao = 'ativo'), true into v_local, v_ativo, v_ok
    from ilab.enderecos_almoxarifado e join ilab.almoxarifados a on a.id = e.almoxarifado_id and a.empresa_id = e.empresa_id
   where e.id = p_endereco and e.empresa_id = ilab_interno.empresa_atual();
  if v_ok is null then raise exception 'Endereço não encontrado.'; end if;
  if not v_ativo then raise exception 'O endereço escolhido está inativo.'; end if;
  if v_local is not null and not ilab.setor_permitido(v_local) then
    raise exception 'Você não tem acesso a este almoxarifado.';
  end if;
end $$;
revoke execute on function ilab_interno.exigir_acesso_endereco(uuid) from public, anon, authenticated;

-- lote e material combinam com o endereço? (RN-MOV-002 e 003)
create function ilab_interno.conferir_lote_no_endereco(p_lote uuid, p_endereco uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual();
  v_sit text; v_mat ilab.materiais; v_zona text; v_e ilab.enderecos_almoxarifado; v_umid numeric;
begin
  select l.situacao into v_sit from ilab.lotes l where l.id = p_lote and l.empresa_id = v_emp;
  if v_sit is null then raise exception 'Lote não encontrado.'; end if;
  select m.* into v_mat from ilab.lotes l join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id where l.id = p_lote;
  select * into v_e from ilab.enderecos_almoxarifado where id = p_endereco and empresa_id = v_emp;
  v_zona := ilab_interno.zona_do_endereco(p_endereco);
  if v_zona = 'amostra' then raise exception 'Almoxarifado de amostras não recebe estoque comum; use o fluxo de amostras.'; end if;
  if v_sit in ('quarentena', 'em_analise', 'retido') and v_zona <> 'quarentena' then
    raise exception 'Um lote % só pode ficar em endereço de quarentena.', replace(v_sit, '_', ' ');
  elsif v_sit = 'aprovado' and v_zona <> 'comum' then
    raise exception 'Um lote aprovado só pode ficar em endereço comum (não de quarentena nem de refugo).';
  elsif v_sit = 'reprovado' and v_zona not in ('reprovado', 'quarentena') then
    raise exception 'Um lote reprovado só pode ficar em endereço de refugo ou de quarentena.';
  end if;
  if v_mat.refrigerado and not v_e.refrigerado then raise exception 'Este material exige endereço refrigerado.'; end if;
  if v_mat.substancia_controlada and not v_e.controlado then raise exception 'Este material controlado exige endereço controlado.'; end if;
  if v_mat.condicao_armazenagem_id is not null then
    select c.umidade_max into v_umid from ilab.condicoes_armazenagem c where c.id = v_mat.condicao_armazenagem_id and c.empresa_id = v_emp;
    if v_umid is not null and not v_e.umidade_controlada then
      raise exception 'Este material tem limite de umidade e exige endereço de umidade controlada.';
    end if;
  end if;
end $$;
revoke execute on function ilab_interno.conferir_lote_no_endereco(uuid, uuid) from public, anon, authenticated;

create function ilab_interno.assinatura_do_movimento(p_tabela text, p_registro text, p_significado text) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = p_tabela
     and s.registro_id = p_registro and s.significado = p_significado
     and s.assinado_em >= now() - interval '10 minutes'
     and not exists (select 1 from ilab.movimentacoes m where m.assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;
revoke execute on function ilab_interno.assinatura_do_movimento(text, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Gravar o movimento (único caminho que mexe no saldo)
-- ---------------------------------------------------------------------------
create function ilab_interno.gravar_movimento(p_empresa uuid, p_tipo text, p_motivo uuid, p_obs text, p_origem_tabela text,
                                               p_origem_id text, p_estorno_de uuid, p_assinatura bigint, p_linhas jsonb)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_cod text; l jsonb;
begin
  v_cod := 'MOV-' || lpad(ilab_interno.proximo_numero(p_empresa, 'movimentacoes')::text, 6, '0');
  insert into ilab.movimentacoes (empresa_id, codigo, tipo, motivo_id, observacao, origem_tabela, origem_id, estorno_de_id, assinatura_id)
    values (p_empresa, v_cod, p_tipo, p_motivo, nullif(btrim(coalesce(p_obs, '')), ''), p_origem_tabela, p_origem_id, p_estorno_de, p_assinatura)
    returning id into v_id;
  for l in select * from jsonb_array_elements(p_linhas) loop
    insert into ilab.movimentacao_itens (empresa_id, movimentacao_id, lote_id, endereco_id, sentido, quantidade)
      values (p_empresa, v_id, (l ->> 'lote')::uuid, (l ->> 'endereco')::uuid, l ->> 'sentido', (l ->> 'quantidade')::numeric);
  end loop;
  return v_id;
end $$;
revoke execute on function ilab_interno.gravar_movimento(uuid, text, uuid, text, text, text, uuid, bigint, jsonb) from public, anon, authenticated;

-- o endereçamento do recebimento e da entrada avulsa vira movimento de entrada (D-MOV-02)
create function ilab_interno.entrada_pelo_enderecamento() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform ilab_interno.gravar_movimento(new.empresa_id, 'entrada', null,
    case tg_table_name when 'recebimento_enderecamentos' then 'Endereçamento do recebimento' else 'Endereçamento da entrada avulsa' end,
    tg_table_name, new.item_id::text, null, null,
    jsonb_build_array(jsonb_build_object('lote', new.lote_id, 'endereco', new.endereco_id, 'sentido', 'entrada', 'quantidade', new.quantidade)));
  return new;
end $$;
revoke execute on function ilab_interno.entrada_pelo_enderecamento() from public, anon, authenticated;
create trigger recebimento_enderecamentos_movimento after insert on ilab.recebimento_enderecamentos
  for each row execute function ilab_interno.entrada_pelo_enderecamento();
create trigger entrada_enderecamentos_movimento after insert on ilab.entrada_enderecamentos
  for each row execute function ilab_interno.entrada_pelo_enderecamento();

-- carga única: o que já foi endereçado vira movimento de entrada
do $$
declare r record; v_cod text; v_id uuid;
begin
  for r in
    select 'recebimento_enderecamentos' as tabela, x.empresa_id, x.item_id, x.lote_id, x.endereco_id, x.quantidade, x.usuario_id, x.em from ilab.recebimento_enderecamentos x
    union all
    select 'entrada_enderecamentos', y.empresa_id, y.item_id, y.lote_id, y.endereco_id, y.quantidade, y.usuario_id, y.em from ilab.entrada_enderecamentos y
    order by 8
  loop
    v_cod := 'MOV-' || lpad(ilab_interno.proximo_numero(r.empresa_id, 'movimentacoes')::text, 6, '0');
    insert into ilab.movimentacoes (empresa_id, codigo, tipo, observacao, origem_tabela, origem_id, usuario_id, em)
      values (r.empresa_id, v_cod, 'entrada', 'Carga inicial do saldo (endereçamento já feito)', r.tabela, r.item_id::text, r.usuario_id, r.em)
      returning id into v_id;
    insert into ilab.movimentacao_itens (empresa_id, movimentacao_id, lote_id, endereco_id, sentido, quantidade)
      values (r.empresa_id, v_id, r.lote_id, r.endereco_id, 'entrada', r.quantidade);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 6. Funções de acesso, RLS e permissões
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('estoque.disponibilidade', 'Estoque', 'Disponibilidade de estoque'),
  ('estoque.movimentacao', 'Estoque', 'Movimentação de material'),
  ('estoque.movimentacao_estornar', 'Estoque', 'Estorno de movimentação'),
  ('cadastros.motivos_movimentacao', 'Cadastros', 'Motivos de movimentação');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('estoque.disponibilidade'), ('estoque.movimentacao'), ('estoque.movimentacao_estornar'), ('cadastros.motivos_movimentacao')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

call ilab_interno.proteger_tabela('motivos_movimentacao', 'cadastros.motivos_movimentacao');
grant select, insert, update on ilab.motivos_movimentacao to authenticated;
revoke delete, truncate on ilab.motivos_movimentacao from authenticated, anon;
grant all on ilab.motivos_movimentacao to service_role;

alter table ilab.movimentacoes enable row level security;
alter table ilab.movimentacao_itens enable row level security;
alter table ilab.saldos_estoque enable row level security;
create policy movimentacoes_sel on ilab.movimentacoes for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.movimentacao', 'historico'));
create policy movimentacao_itens_sel on ilab.movimentacao_itens for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.movimentacao', 'historico'));
create policy saldos_estoque_sel on ilab.saldos_estoque for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.disponibilidade', 'consultar'));
grant select on ilab.movimentacoes, ilab.movimentacao_itens, ilab.saldos_estoque to authenticated;
revoke all on ilab.movimentacoes, ilab.movimentacao_itens, ilab.saldos_estoque from anon;
revoke insert, update, delete, truncate on ilab.movimentacoes, ilab.movimentacao_itens, ilab.saldos_estoque from authenticated;
grant all on ilab.movimentacoes, ilab.movimentacao_itens, ilab.saldos_estoque to service_role;

-- ---------------------------------------------------------------------------
-- 7. Transferência, saída e estorno
-- ---------------------------------------------------------------------------
create function ilab.transferir_estoque(p_lote uuid, p_origem uuid, p_destino uuid, p_quantidade numeric, p_motivo uuid, p_observacao text default null)
returns text
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_nat text; v_id uuid;
begin
  if v_emp is null or not ilab_interno.pode('estoque.movimentacao', 'incluir') then
    raise exception 'Você não tem permissão para movimentar estoque.';
  end if;
  if p_quantidade is null or p_quantidade <= 0 then raise exception 'Informe uma quantidade maior que zero.'; end if;
  if p_origem = p_destino then raise exception 'Escolha um destino diferente da origem.'; end if;
  select m.natureza into v_nat from ilab.motivos_movimentacao m where m.id = p_motivo and m.empresa_id = v_emp and m.situacao = 'ativo';
  if v_nat is distinct from 'transferencia' then raise exception 'Escolha um motivo de transferência ativo.'; end if;
  perform ilab_interno.exigir_acesso_endereco(p_origem);
  perform ilab_interno.exigir_acesso_endereco(p_destino);
  perform ilab_interno.conferir_lote_no_endereco(p_lote, p_destino);
  v_id := ilab_interno.gravar_movimento(v_emp, 'transferencia', p_motivo, p_observacao, null, null, null, null,
    jsonb_build_array(jsonb_build_object('lote', p_lote, 'endereco', p_origem, 'sentido', 'saida', 'quantidade', p_quantidade),
                      jsonb_build_object('lote', p_lote, 'endereco', p_destino, 'sentido', 'entrada', 'quantidade', p_quantidade)));
  return (select codigo from ilab.movimentacoes where id = v_id);
end $$;
revoke execute on function ilab.transferir_estoque(uuid, uuid, uuid, numeric, uuid, text) from public, anon;
grant execute on function ilab.transferir_estoque(uuid, uuid, uuid, numeric, uuid, text) to authenticated;

create function ilab.registrar_saida_estoque(p_lote uuid, p_endereco uuid, p_quantidade numeric, p_motivo uuid, p_observacao text default null)
returns text
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_nat text; v_imp text; v_ass bigint; v_id uuid;
begin
  if v_emp is null or not ilab_interno.pode('estoque.movimentacao', 'incluir') then
    raise exception 'Você não tem permissão para movimentar estoque.';
  end if;
  if p_quantidade is null or p_quantidade <= 0 then raise exception 'Informe uma quantidade maior que zero.'; end if;
  select m.natureza into v_nat from ilab.motivos_movimentacao m where m.id = p_motivo and m.empresa_id = v_emp and m.situacao = 'ativo';
  if v_nat is null or v_nat = 'transferencia' then raise exception 'Escolha um motivo de saída ativo.'; end if;
  perform ilab_interno.exigir_acesso_endereco(p_endereco);
  if v_nat = 'consumo' then
    v_imp := ilab_interno.lote_impedimento(p_lote);
    if v_imp is not null then raise exception 'Lote vencido ou não aprovado não pode ser consumido: %', v_imp; end if;
    if ilab_interno.zona_do_endereco(p_endereco) <> 'comum' then
      raise exception 'O consumo só sai de endereço comum; transfira antes o lote.';
    end if;
  else
    if v_nat = 'outra' and char_length(btrim(coalesce(p_observacao, ''))) < 5 then
      raise exception 'Informe a observação (pelo menos 5 caracteres).';
    end if;
    v_ass := ilab_interno.assinatura_do_movimento('lotes', p_lote::text, 'aprovador');
    if v_ass is null then raise exception 'Assine antes (aprovador, sobre o lote): descarte, devolução e outras saídas exigem assinatura.'; end if;
  end if;
  v_id := ilab_interno.gravar_movimento(v_emp, 'saida', p_motivo, p_observacao, null, null, null, v_ass,
    jsonb_build_array(jsonb_build_object('lote', p_lote, 'endereco', p_endereco, 'sentido', 'saida', 'quantidade', p_quantidade)));
  return (select codigo from ilab.movimentacoes where id = v_id);
end $$;
revoke execute on function ilab.registrar_saida_estoque(uuid, uuid, numeric, uuid, text) from public, anon;
grant execute on function ilab.registrar_saida_estoque(uuid, uuid, numeric, uuid, text) to authenticated;

create function ilab.estornar_movimento(p_movimento uuid, p_motivo text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_motivo text; mv ilab.movimentacoes; v_ass bigint; v_linhas jsonb := '[]'::jsonb; i record; v_id uuid;
begin
  if v_emp is null or not ilab_interno.pode('estoque.movimentacao_estornar', 'alterar') then
    raise exception 'Você não tem permissão para estornar movimentações.';
  end if;
  v_motivo := ilab_interno.exigir_motivo(p_motivo);
  select * into mv from ilab.movimentacoes where id = p_movimento and empresa_id = v_emp;
  if not found then raise exception 'Movimento não encontrado.'; end if;
  if mv.tipo not in ('transferencia', 'saida') then raise exception 'Só se estorna transferência ou saída.'; end if;
  if exists (select 1 from ilab.movimentacoes x where x.estorno_de_id = mv.id) then raise exception 'Este movimento já foi estornado.'; end if;
  v_ass := ilab_interno.assinatura_do_movimento('movimentacoes', mv.id::text, 'anulador');
  if v_ass is null then raise exception 'Assine antes o estorno (anulador, sobre o movimento).'; end if;
  for i in select * from ilab.movimentacao_itens where movimentacao_id = mv.id order by sentido, id loop
    perform ilab_interno.exigir_acesso_endereco(i.endereco_id);
    if i.sentido = 'saida' then perform ilab_interno.conferir_lote_no_endereco(i.lote_id, i.endereco_id); end if;
    v_linhas := v_linhas || jsonb_build_array(jsonb_build_object('lote', i.lote_id, 'endereco', i.endereco_id,
      'sentido', case i.sentido when 'entrada' then 'saida' else 'entrada' end, 'quantidade', i.quantidade));
  end loop;
  v_id := ilab_interno.gravar_movimento(v_emp, 'estorno', mv.motivo_id, v_motivo, null, null, mv.id, v_ass, v_linhas);
  return (select codigo from ilab.movimentacoes where id = v_id);
end $$;
revoke execute on function ilab.estornar_movimento(uuid, text) from public, anon;
grant execute on function ilab.estornar_movimento(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Consultas: disponibilidade, histórico, conferência e exportação
-- ---------------------------------------------------------------------------
create function ilab.listar_saldos(p_material uuid default null, p_lote uuid default null, p_almoxarifado uuid default null,
                                   p_endereco uuid default null, p_busca text default null, p_limite integer default 500)
returns table (lote_id uuid, numero_interno text, lote_fabricante text, material_id uuid, material_codigo text, material_descricao text,
               situacao text, validade date, almoxarifado_id uuid, almoxarifado_codigo text, endereco_id uuid, endereco text,
               quantidade numeric, unidade text, pode_usar boolean)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
begin
  if v_emp is null or not ilab_interno.pode('estoque.disponibilidade', 'consultar') then
    raise exception 'Você não tem permissão para consultar a disponibilidade de estoque.';
  end if;
  return query
    select l.id, l.numero_interno, l.lote_fabricante, m.id, m.codigo, m.descricao, l.situacao, l.validade,
           a.id, a.codigo, e.id, e.codigo_completo, s.quantidade, u.sigla, (ilab_interno.lote_impedimento(l.id) is null)
      from ilab.saldos_estoque s
      join ilab.lotes l on l.id = s.lote_id and l.empresa_id = s.empresa_id
      join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
      join ilab.enderecos_almoxarifado e on e.id = s.endereco_id and e.empresa_id = s.empresa_id
      join ilab.almoxarifados a on a.id = e.almoxarifado_id and a.empresa_id = e.empresa_id
      left join ilab.unidades_medida u on u.id = l.unidade_id and u.empresa_id = l.empresa_id
     where s.empresa_id = v_emp and s.quantidade > 0
       and (p_material is null or m.id = p_material) and (p_lote is null or l.id = p_lote)
       and (p_almoxarifado is null or a.id = p_almoxarifado) and (p_endereco is null or e.id = p_endereco)
       and (v_busca is null or m.codigo ilike '%' || v_busca || '%' or m.descricao ilike '%' || v_busca || '%'
            or l.numero_interno ilike '%' || v_busca || '%' or l.lote_fabricante ilike '%' || v_busca || '%')
       and (a.local_id is null or ilab.setor_permitido(a.local_id))
     order by m.codigo, l.numero_interno, e.codigo_completo
     limit least(greatest(coalesce(p_limite, 500), 1), 2000);
end $$;
revoke execute on function ilab.listar_saldos(uuid, uuid, uuid, uuid, text, integer) from public, anon;
grant execute on function ilab.listar_saldos(uuid, uuid, uuid, uuid, text, integer) to authenticated;

create function ilab.historico_de_movimentos(p_lote uuid default null, p_material uuid default null, p_limite integer default 200)
returns table (movimento_id uuid, codigo text, em timestamptz, tipo text, motivo text, lote_id uuid, numero_interno text, endereco text, sentido text,
               quantidade numeric, quem text, observacao text, estornado boolean, estorno_de text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.movimentacao', 'historico') then
    raise exception 'Você não tem permissão para ver o histórico de movimentações.';
  end if;
  return query
    select mv.id, mv.codigo, mv.em, mv.tipo, mo.nome, l.id, l.numero_interno, e.codigo_completo, i.sentido, i.quantidade,
           coalesce(u.nome, 'Sistema'), mv.observacao,
           exists (select 1 from ilab.movimentacoes x where x.estorno_de_id = mv.id),
           (select o.codigo from ilab.movimentacoes o where o.id = mv.estorno_de_id)
      from ilab.movimentacao_itens i
      join ilab.movimentacoes mv on mv.id = i.movimentacao_id and mv.empresa_id = i.empresa_id
      join ilab.lotes l on l.id = i.lote_id and l.empresa_id = i.empresa_id
      join ilab.enderecos_almoxarifado e on e.id = i.endereco_id and e.empresa_id = i.empresa_id
      join ilab.almoxarifados a on a.id = e.almoxarifado_id and a.empresa_id = e.empresa_id
      left join ilab.motivos_movimentacao mo on mo.id = mv.motivo_id and mo.empresa_id = mv.empresa_id
      left join ilab.usuarios u on u.id = mv.usuario_id
     where i.empresa_id = v_emp and (p_lote is null or l.id = p_lote) and (p_material is null or l.material_id = p_material)
       and (a.local_id is null or ilab.setor_permitido(a.local_id))
     order by mv.em desc, mv.codigo desc, i.id
     limit least(greatest(coalesce(p_limite, 200), 1), 1000);
end $$;
revoke execute on function ilab.historico_de_movimentos(uuid, uuid, integer) from public, anon;
grant execute on function ilab.historico_de_movimentos(uuid, uuid, integer) to authenticated;

-- RN-MOV-009: o saldo guardado sempre bate com a soma dos movimentos (devolve só o que NÃO bate)
create function ilab.conferir_saldos() returns table (lote_id uuid, endereco_id uuid, guardado numeric, soma numeric)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.movimentacao', 'historico') then
    raise exception 'Você não tem permissão para conferir o saldo.';
  end if;
  return query
    with soma as (
      select i.lote_id, i.endereco_id, sum(case i.sentido when 'entrada' then i.quantidade else -i.quantidade end) as q
        from ilab.movimentacao_itens i where i.empresa_id = v_emp group by 1, 2)
    select coalesce(s.lote_id, z.lote_id), coalesce(s.endereco_id, z.endereco_id), coalesce(s.quantidade, 0), coalesce(z.q, 0)
      from ilab.saldos_estoque s full join soma z on z.lote_id = s.lote_id and z.endereco_id = s.endereco_id
     where (s.empresa_id = v_emp or s.empresa_id is null) and coalesce(s.quantidade, 0) <> coalesce(z.q, 0);
end $$;
revoke execute on function ilab.conferir_saldos() from public, anon;
grant execute on function ilab.conferir_saldos() to authenticated;

create function ilab.exportar_disponibilidade(p_busca text default null, p_almoxarifado uuid default null)
returns table (material text, lote_interno text, lote_fabricante text, situacao text, validade text, almoxarifado text, endereco text, quantidade text, unidade text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.disponibilidade', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar a disponibilidade de estoque.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v_n, v_dados
    from (select s.material_codigo || ' - ' || s.material_descricao as material, s.numero_interno as lote_interno, s.lote_fabricante,
                 s.situacao, coalesce(to_char(s.validade, 'DD/MM/YYYY'), '') as validade, s.almoxarifado_codigo as almoxarifado,
                 s.endereco, trim_scale(s.quantidade)::text as quantidade, coalesce(s.unidade, '') as unidade
            from ilab.listar_saldos(null, null, p_almoxarifado, null, p_busca, 2000) s) x;
  perform ilab_interno.registrar_emissao('saldos_estoque', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', nullif(btrim(coalesce(p_busca, '')), ''), 'almoxarifado', p_almoxarifado)), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(material text, lote_interno text, lote_fabricante text, situacao text,
    validade text, almoxarifado text, endereco text, quantidade text, unidade text);
end $$;
revoke execute on function ilab.exportar_disponibilidade(text, uuid) from public, anon;
grant execute on function ilab.exportar_disponibilidade(text, uuid) to authenticated;

create function ilab.exportar_motivos_movimentacao(p_busca text default null, p_situacoes text[] default null)
returns table (codigo text, nome text, natureza text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
  v_sit text[] := coalesce(p_situacoes, array['ativo', 'inativo']); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.motivos_movimentacao', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar os motivos de movimentação.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.codigo), '[]'::jsonb) into v_n, v_dados
    from (select m.codigo, m.nome,
                 case m.natureza when 'consumo' then 'Consumo' when 'descarte' then 'Descarte' when 'devolucao_fornecedor' then 'Devolução ao fornecedor'
                                 when 'transferencia' then 'Transferência' else 'Outra' end as natureza, m.situacao
            from ilab.motivos_movimentacao m
           where m.empresa_id = v_emp and m.situacao = any (v_sit)
             and (v_busca is null or m.codigo ilike '%' || v_busca || '%' or m.nome ilike '%' || v_busca || '%')) x;
  perform ilab_interno.registrar_emissao('motivos_movimentacao', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit))), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(codigo text, nome text, natureza text, situacao text);
end $$;
revoke execute on function ilab.exportar_motivos_movimentacao(text, text[]) from public, anon;
grant execute on function ilab.exportar_motivos_movimentacao(text, text[]) to authenticated;

-- motivos padrão: toda empresa nova nasce com eles, e as que já existem recebem agora
create function ilab_interno.semear_motivos_movimentacao(p_empresa uuid) returns void
language sql security definer set search_path = '' as $$
  insert into ilab.motivos_movimentacao (empresa_id, codigo, nome, natureza)
    select p_empresa, v.codigo, v.nome, v.natureza
      from (values
        ('CONSUMO-PRD', 'Consumo em produção', 'consumo'),
        ('CONSUMO-ANL', 'Consumo em análise', 'consumo'),
        ('DESC-VENC', 'Descarte por vencimento', 'descarte'),
        ('DESC-REPR', 'Descarte por reprovação', 'descarte'),
        ('DEV-FORN', 'Devolução ao fornecedor', 'devolucao_fornecedor'),
        ('TRANSF-ORG', 'Reorganização do estoque', 'transferencia')) v(codigo, nome, natureza)
  on conflict do nothing
$$;
revoke execute on function ilab_interno.semear_motivos_movimentacao(uuid) from public, anon, authenticated;
create function ilab_interno.semear_motivos_da_empresa_nova() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform ilab_interno.semear_motivos_movimentacao(new.id);
  return new;
end $$;
revoke execute on function ilab_interno.semear_motivos_da_empresa_nova() from public, anon, authenticated;
create trigger empresas_motivos_movimentacao after insert on ilab.empresas
  for each row execute function ilab_interno.semear_motivos_da_empresa_nova();
select ilab_interno.semear_motivos_movimentacao(e.id) from ilab.empresas e;

-- ---------------------------------------------------------------------------
-- 9. As funções genéricas (reescritas por inteiro; texto vigente mais as linhas novas)
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.funcao_do_cadastro(p_tabela text) returns text
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'         then 'cadastros.unidades_medida'
    when 'pessoas_juridicas'       then 'cadastros.pessoas_juridicas'
    when 'pessoa_juridica_enderecos' then 'cadastros.pessoas_juridicas'
    when 'pessoa_juridica_contatos'  then 'cadastros.pessoas_juridicas'
    when 'almoxarifados'           then 'cadastros.almoxarifados'
    when 'enderecos_almoxarifado'  then 'cadastros.almoxarifados'
    when 'materiais'               then 'cadastros.materiais'
    when 'funcoes_profissionais'   then 'acesso.funcoes_profissionais'
    when 'grupos_usuarios'         then 'acesso.grupos_usuarios'
    when 'profissionais'           then 'acesso.profissionais'
    when 'estrutura_organizacional' then 'organizacao.estrutura'
    when 'centros_custo'           then 'organizacao.centros_custo'
    when 'classificacoes_material' then 'cadastros.classificacoes_material'
    when 'materiais_insumo'        then 'cadastros.materiais'
    when 'materiais_medicamento'   then 'cadastros.materiais'
    when 'materiais_embalagem'     then 'cadastros.materiais'
    when 'materiais_fornecedores'  then 'cadastros.materiais'
    when 'condicoes_armazenagem'   then 'cadastros.condicoes_armazenagem'
    when 'conversoes_unidade'      then 'cadastros.conversoes_unidade'
    when 'ambientes'               then 'cadastros.ambientes'
    when 'pontos_agua'             then 'cadastros.pontos_agua'
    when 'bens'                    then 'cadastros.bens'
    when 'bem_ambientes'           then 'cadastros.bens'
    when 'categorias_bem'          then 'cadastros.categorias_bem'
    when 'categorias_bem_manutencao' then 'cadastros.categorias_bem'
    when 'plano_contas'            then 'cadastros.plano_contas'
    when 'locais_fisicos'          then 'cadastros.locais_fisicos'
    when 'motivos_movimentacao'    then 'cadastros.motivos_movimentacao'
    when 'kb_documentos'           then 'kb.documentos'
  end
$$;

create or replace function ilab_interno.colunas_editaveis(p_tabela text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'        then array['sigla', 'nome', 'grandeza']
    when 'pessoas_juridicas'      then array['cnpj', 'razao_social', 'nome_fantasia', 'tipos', 'inscricao_estadual', 'inscricao_municipal', 'site', 'matriz_id']
    when 'almoxarifados'          then array['nome', 'tipo', 'local_id']
    when 'enderecos_almoxarifado' then array['descricao', 'sigla', 'quarentena', 'refrigerado', 'controlado', 'umidade_controlada', 'refugo', 'condicao_armazenagem_id']
    when 'materiais'              then array['codigo', 'descricao', 'tipo', 'unidade_id', 'controla_lote', 'exige_analise', 'prazo_reteste_dias',
      'classificacao_id', 'ncm', 'controla_validade', 'controla_destruicao', 'exige_teor', 'exige_umidade',
      'exige_amostra_retencao', 'exige_amostra_referencia', 'exige_estudo_estabilidade',
      'controle_anvisa', 'controle_policia_federal', 'controle_exercito', 'substancia_controlada',
      'condicao_armazenagem_id', 'refrigerado', 'estoque_minimo', 'estoque_maximo', 'almoxarifado_padrao_id',
      'exige_fornecedor_aprovado', 'exige_fabricante']
    when 'funcoes_profissionais'  then array['codigo', 'descricao', 'pode_assinar']
    when 'grupos_usuarios'        then array['codigo', 'nome']
    when 'profissionais'          then array['codigo', 'nome', 'cpf', 'grupo_id', 'setor_id', 'usuario_id',
      'data_nascimento', 'sexo', 'mae', 'pai', 'naturalidade_uf', 'naturalidade_municipio_id',
      'identidade', 'orgao_emissor_id', 'data_emissao', 'identidade_profissional', 'orgao_classe_id',
      'tel1_ddi', 'tel1_ddd', 'tel1_numero', 'tel2_ddi', 'tel2_ddd', 'tel2_numero',
      'cel1_ddi', 'cel1_ddd', 'cel1_numero', 'cel1_operadora_id', 'cel2_ddi', 'cel2_ddd', 'cel2_numero', 'cel2_operadora_id',
      'email', 'pais_id', 'cep', 'logradouro', 'endereco_numero', 'complemento', 'uf', 'municipio_id', 'bairro',
      'codigo_postal', 'cidade', 'cargo', 'matricula', 'especializacao',
      'estado_civil', 'escolaridade_id', 'tipo_funcionario_id']
    when 'estrutura_organizacional' then array['codigo', 'nome', 'tipo', 'pai_id', 'responsavel_id']
    when 'centros_custo'          then array['codigo', 'descricao']
    when 'classificacoes_material' then array['codigo', 'nome', 'pai_id']
    when 'materiais_insumo'       then array['dcb', 'importado']
    when 'materiais_medicamento'  then array['notificacao_simplificada', 'registro_anvisa', 'registro_validade', 'validade_produto_meses',
      'classe_terapeutica', 'forma_farmaceutica', 'via_administracao', 'restricao_uso', 'destinacao', 'conservacao', 'composicao', 'gtin']
    when 'materiais_embalagem'    then array['acondicionamento', 'apresentacao']
    when 'materiais_fornecedores' then array['codigo_no_fornecedor']
    when 'condicoes_armazenagem'  then array['nome', 'temperatura_min', 'temperatura_max', 'umidade_max', 'proteger_luz', 'observacoes']
    when 'conversoes_unidade'     then array['fator', 'observacoes']
    -- mantido do banco real (migrações da base de conhecimento, feitas em outra linha de trabalho)
    when 'ambientes'              then array['codigo', 'nome', 'local_id', 'grau_microbiologico_id', 'grau_ar_id']
    when 'pontos_agua'            then array['codigo', 'nome', 'ambiente_id', 'tipo_agua_id']
    when 'bens'                   then array['descricao', 'patrimonio', 'modelo', 'numero_serie', 'categoria_id', 'fabricante_id', 'fabricante_outro',
      'fornecedor_id', 'local_id', 'mobilidade', 'capacidade_producao', 'data_fabricacao', 'data_inicio_operacao', 'data_fim_operacao']
    when 'categorias_bem'         then array['nome']
    when 'categorias_bem_manutencao' then array['categoria_id', 'tipo_manutencao_id']
    when 'bem_ambientes'          then array['bem_id', 'ambiente_id']
    when 'plano_contas'           then array['nome', 'operacao', 'taxa']
    when 'locais_fisicos'         then array['nome', 'unidade_id', 'centro_custo_id', 'responsavel_id']
    when 'motivos_movimentacao'   then array['codigo', 'nome', 'natureza']
    when 'kb_documentos'          then array['titulo', 'legenda', 'tipo', 'origem', 'confidencialidade', 'data_fonte', 'identificacao_oficial', 'consultado_em', 'situacao_lida']
  end
$$;

notify pgrst, 'reload schema';
