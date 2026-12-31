-- Migração 55: Composição do Material, com versão aprovada (AR-MAT-02). Decisões D-COM-01 a 10 aprovadas em 31/12/2026.
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
--
--  1. material_composicoes (versões), material_composicao_itens e material_composicao_historico (imutável).
--  2. Só produto acabado e produto intermediário têm composição; item de qualquer tipo, menos produto acabado; sem ciclo.
--  3. Rascunho, em aprovação, vigente, substituída, descartada; aprova quem não elaborou nem enviou, com assinatura.
--  4. Nova versão a partir da vigente; versão fora do rascunho não se altera.
--  5. Tipo e unidade do material não mudam enquanto ele tem composição ou é item de composição vigente.
--  6. Consultas: composição vigente, necessidade para uma quantidade, onde é usado; exportação; aviso de item inativo.

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.material_composicoes (
  id                 uuid primary key default gen_random_uuid(),
  empresa_id         uuid not null references ilab.empresas (id),
  numero             text not null,
  versao_composicao  integer not null default 1 check (versao_composicao > 0),
  material_id        uuid not null,
  quantidade_base    numeric(18, 6) not null check (quantidade_base > 0),
  rendimento_min_pct numeric(7, 3) not null check (rendimento_min_pct between 0 and 200),
  rendimento_max_pct numeric(7, 3) not null check (rendimento_max_pct between 0 and 200),
  situacao           text not null default 'rascunho' check (situacao in ('rascunho', 'em_aprovacao', 'vigente', 'substituida', 'descartada')),
  versao_origem      integer,
  motivo_versao      text,
  referencia_mudanca text,
  versao             integer not null default 1,
  elaborado_por      uuid not null default auth.uid(),
  elaborado_em       timestamptz not null default now(),
  enviado_por        uuid,
  enviado_em         timestamptz,
  aprovado_por       uuid,
  aprovado_em        timestamptz,
  criado_em          timestamptz not null default now(),
  criado_por         uuid default auth.uid(),
  atualizado_em      timestamptz,
  atualizado_por     uuid,
  unique (id, empresa_id),
  unique (empresa_id, numero, versao_composicao),
  check (rendimento_min_pct <= rendimento_max_pct),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id)
);
create unique index material_composicoes_vigente on ilab.material_composicoes (empresa_id, material_id) where situacao = 'vigente';
create unique index material_composicoes_aberta on ilab.material_composicoes (empresa_id, material_id) where situacao in ('rascunho', 'em_aprovacao');
create trigger material_composicoes_carimbo before update on ilab.material_composicoes
  for each row execute function ilab_interno.carimbar();
create trigger material_composicoes_auditoria after insert or update on ilab.material_composicoes
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.material_composicao_itens (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  composicao_id    uuid not null,
  ordem            integer not null check (ordem > 0),
  item_material_id uuid not null,
  quantidade       numeric(18, 6) not null check (quantidade > 0),
  perda_pct        numeric(5, 2) not null default 0 check (perda_pct between 0 and 50),
  observacao       text,
  unique (id, empresa_id),
  unique (composicao_id, item_material_id),
  foreign key (composicao_id, empresa_id) references ilab.material_composicoes (id, empresa_id),
  foreign key (item_material_id, empresa_id) references ilab.materiais (id, empresa_id)
);
create index material_composicao_itens_item on ilab.material_composicao_itens (empresa_id, item_material_id);
create trigger material_composicao_itens_auditoria after insert or update or delete on ilab.material_composicao_itens
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.material_composicao_historico (
  id             bigint generated always as identity primary key,
  empresa_id     uuid not null references ilab.empresas (id),
  composicao_id  uuid not null,
  de             text,
  para           text not null,
  motivo         text,
  assinatura_id  bigint unique,
  usuario_id     uuid default auth.uid(),
  em             timestamptz not null default now()
);
create index material_composicao_historico_c on ilab.material_composicao_historico (empresa_id, composicao_id, em);

create function ilab_interno.bloquear_historico_da_composicao() returns trigger
language plpgsql as $$
begin
  raise exception 'O histórico da composição não pode ser alterado nem apagado.';
end $$;
revoke execute on function ilab_interno.bloquear_historico_da_composicao() from public, anon, authenticated;
create trigger material_composicao_historico_imutavel before update or delete on ilab.material_composicao_historico
  for each row execute function ilab_interno.bloquear_historico_da_composicao();
create trigger material_composicao_historico_sem_truncate before truncate on ilab.material_composicao_historico
  for each statement execute function ilab_interno.bloquear_historico_da_composicao();

-- itens só mudam enquanto a versão está em rascunho
create function ilab_interno.itens_da_composicao_so_no_rascunho() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_sit text; v_id uuid := coalesce(new.composicao_id, old.composicao_id);
begin
  select c.situacao into v_sit from ilab.material_composicoes c where c.id = v_id;
  if v_sit is distinct from 'rascunho' then
    raise exception 'Esta versão já foi enviada ou aprovada e não pode ser alterada. Crie uma nova versão.';
  end if;
  return coalesce(new, old);
end $$;
revoke execute on function ilab_interno.itens_da_composicao_so_no_rascunho() from public, anon, authenticated;
create trigger material_composicao_itens_so_rascunho before insert or update or delete on ilab.material_composicao_itens
  for each row execute function ilab_interno.itens_da_composicao_so_no_rascunho();

-- ---------------------------------------------------------------------------
-- 2. Funções de acesso, parâmetro e aviso
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('principal.composicao', 'Principal', 'Composição do material: elaborar e consultar'),
  ('principal.composicao_aprovar', 'Principal', 'Composição do material: aprovar e devolver');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('principal.composicao'), ('principal.composicao_aprovar')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('composicao_exige_mudanca', 'estoque', 'Composição', 'Exigir referência de mudança aprovada ao aprovar uma nova versão da composição',
   'Desligado até existir o Controle de Mudanças. Ligado, a nova versão só é aprovada com a referência da mudança informada.',
   'simnao', null, null, null, false, 'false', 'true', false, 'Produção (composição)', 420);

create function ilab_interno.avisos_composicao_item_inativo(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language plpgsql stable security definer set search_path = '' as $$
begin
  return query
    select c.id::text, i.id::text,
           'A composição ' || c.numero || ' (versão ' || c.versao_composicao || ') usa o item ' || m.codigo || ' - ' || m.descricao || ', que não está ativo.',
           'principal/materiais', 'atencao', current_date
      from ilab.material_composicoes c
      join ilab.material_composicao_itens i on i.composicao_id = c.id and i.empresa_id = c.empresa_id
      join ilab.materiais m on m.id = i.item_material_id and m.empresa_id = i.empresa_id
     where c.empresa_id = p_empresa and c.situacao = 'vigente' and m.situacao <> 'ativo';
end $$;
revoke execute on function ilab_interno.avisos_composicao_item_inativo(uuid) from public, anon, authenticated;

insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('composicao_item_inativo', 'Principal', 'Composição com item inativo',
   'Composição vigente que usa um produto inativado: a Produção precisa rever a composição.',
   'principal.composicao', 'consultar', 'avisos_composicao_item_inativo', 110);

-- ---------------------------------------------------------------------------
-- 3. RLS
-- ---------------------------------------------------------------------------
alter table ilab.material_composicoes enable row level security;
alter table ilab.material_composicao_itens enable row level security;
alter table ilab.material_composicao_historico enable row level security;
create policy material_composicoes_sel on ilab.material_composicoes for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('principal.composicao', 'consultar'));
create policy material_composicao_itens_sel on ilab.material_composicao_itens for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('principal.composicao', 'consultar'));
create policy material_composicao_historico_sel on ilab.material_composicao_historico for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('principal.composicao', 'historico'));
grant select on ilab.material_composicoes, ilab.material_composicao_itens, ilab.material_composicao_historico to authenticated;
revoke all on ilab.material_composicoes, ilab.material_composicao_itens, ilab.material_composicao_historico from anon;
revoke insert, update, delete, truncate on ilab.material_composicoes, ilab.material_composicao_itens, ilab.material_composicao_historico from authenticated;
grant all on ilab.material_composicoes, ilab.material_composicao_itens, ilab.material_composicao_historico to service_role;

-- ---------------------------------------------------------------------------
-- 4. Apoio interno
-- ---------------------------------------------------------------------------
-- o material p_produto passaria a conter a si mesmo, direta ou indiretamente, ao usar os itens p_itens?
create function ilab_interno.composicao_forma_ciclo(p_empresa uuid, p_produto uuid, p_itens uuid[]) returns boolean
language sql stable security definer set search_path = '' as $$
  with recursive alcance (material_id, nivel) as (
    select x, 1 from unnest(p_itens) x
    union
    select i.item_material_id, a.nivel + 1
      from alcance a
      join ilab.material_composicoes c on c.material_id = a.material_id and c.empresa_id = p_empresa and c.situacao = 'vigente'
      join ilab.material_composicao_itens i on i.composicao_id = c.id and i.empresa_id = c.empresa_id
     where a.nivel < 20)
  select exists (select 1 from alcance where material_id = p_produto)
$$;
revoke execute on function ilab_interno.composicao_forma_ciclo(uuid, uuid, uuid[]) from public, anon, authenticated;

create function ilab_interno.carregar_composicao(p_id uuid, p_versao integer) returns ilab.material_composicoes
language plpgsql security definer set search_path = '' as $$
declare v ilab.material_composicoes;
begin
  select * into v from ilab.material_composicoes where id = p_id and empresa_id = ilab_interno.empresa_atual() for update;
  if not found then raise exception 'Composição não encontrada.'; end if;
  if p_versao is not null and p_versao <> v.versao then
    raise exception 'A composição mudou desde que você abriu a tela. Atualize e confira.';
  end if;
  return v;
end $$;
revoke execute on function ilab_interno.carregar_composicao(uuid, integer) from public, anon, authenticated;

create function ilab_interno.mudar_situacao_composicao(p_id uuid, p_de text, p_para text, p_motivo text, p_assinatura bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer;
begin
  if not ((p_de = 'rascunho' and p_para in ('em_aprovacao', 'descartada')) or (p_de = 'em_aprovacao' and p_para in ('vigente', 'rascunho'))
          or (p_de = 'vigente' and p_para = 'substituida')) then
    raise exception 'Mudança de situação da composição não permitida: % para %.', p_de, p_para;
  end if;
  update ilab.material_composicoes set situacao = p_para, versao = versao + 1,
         enviado_por = case when p_para = 'em_aprovacao' then auth.uid() else enviado_por end,
         enviado_em = case when p_para = 'em_aprovacao' then now() else enviado_em end,
         aprovado_por = case when p_para = 'vigente' then auth.uid() else aprovado_por end,
         aprovado_em = case when p_para = 'vigente' then now() else aprovado_em end
   where id = p_id and empresa_id = v_emp and situacao = p_de;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'A composição mudou desde que você abriu a tela. Atualize e confira.'; end if;
  insert into ilab.material_composicao_historico (empresa_id, composicao_id, de, para, motivo, assinatura_id)
    values (v_emp, p_id, p_de, p_para, p_motivo, p_assinatura);
end $$;
revoke execute on function ilab_interno.mudar_situacao_composicao(uuid, text, text, text, bigint) from public, anon, authenticated;

create function ilab_interno.assinatura_da_composicao(p_id uuid, p_depois_de timestamptz) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = 'material_composicoes'
     and s.registro_id = p_id::text and s.significado = 'aprovador'
     and s.assinado_em >= now() - interval '10 minutes' and s.assinado_em >= p_depois_de
     and not exists (select 1 from ilab.material_composicao_historico h where h.assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;
revoke execute on function ilab_interno.assinatura_da_composicao(uuid, timestamptz) from public, anon, authenticated;

-- confere os itens de uma versão (ativos, sem ciclo); usada ao enviar e ao aprovar
create function ilab_interno.conferir_itens_da_composicao(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c ilab.material_composicoes; v_n integer;
begin
  select * into c from ilab.material_composicoes where id = p_id and empresa_id = ilab_interno.empresa_atual();
  select count(*) into v_n from ilab.material_composicao_itens i where i.composicao_id = p_id;
  if v_n = 0 then raise exception 'A composição não tem itens.'; end if;
  if exists (select 1 from ilab.material_composicao_itens i join ilab.materiais m on m.id = i.item_material_id and m.empresa_id = i.empresa_id
              where i.composicao_id = p_id and (m.situacao <> 'ativo' or m.tipo = 'produto_acabado' or m.id = c.material_id)) then
    raise exception 'O item não pode ser repetido, inativo, o próprio produto, nem formar ciclo com outra composição.';
  end if;
  if ilab_interno.composicao_forma_ciclo(c.empresa_id, c.material_id,
       array(select i.item_material_id from ilab.material_composicao_itens i where i.composicao_id = p_id)) then
    raise exception 'O item não pode ser repetido, inativo, o próprio produto, nem formar ciclo com outra composição.';
  end if;
end $$;
revoke execute on function ilab_interno.conferir_itens_da_composicao(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Material: tipo e unidade não mudam com composição
-- ---------------------------------------------------------------------------
create function ilab_interno.proteger_material_com_composicao() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.tipo is distinct from old.tipo or new.unidade_id is distinct from old.unidade_id then
    if exists (select 1 from ilab.material_composicoes c where c.material_id = old.id and c.empresa_id = old.empresa_id and c.situacao <> 'descartada')
       and (new.unidade_id is distinct from old.unidade_id or new.tipo not in ('produto_acabado', 'produto_intermediario')) then
      raise exception 'O material tem composição ou é usado em composição vigente: o tipo e a unidade não mudam.';
    end if;
    if exists (select 1 from ilab.material_composicao_itens i join ilab.material_composicoes c on c.id = i.composicao_id and c.empresa_id = i.empresa_id
                where i.item_material_id = old.id and i.empresa_id = old.empresa_id and c.situacao = 'vigente') then
      raise exception 'O material tem composição ou é usado em composição vigente: o tipo e a unidade não mudam.';
    end if;
    if exists (select 1 from ilab.material_composicao_itens i join ilab.material_composicoes c on c.id = i.composicao_id and c.empresa_id = i.empresa_id
                where i.item_material_id = old.id and i.empresa_id = old.empresa_id and c.situacao in ('rascunho', 'em_aprovacao')) and new.tipo = 'produto_acabado' then
      raise exception 'O material tem composição ou é usado em composição vigente: o tipo e a unidade não mudam.';
    end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.proteger_material_com_composicao() from public, anon, authenticated;
create trigger materiais_protege_composicao before update on ilab.materiais
  for each row execute function ilab_interno.proteger_material_com_composicao();

-- ---------------------------------------------------------------------------
-- 6. Salvar, enviar, aprovar, devolver, descartar, nova versão
-- ---------------------------------------------------------------------------
-- p_itens: [{"item": uuid, "quantidade": n, "perda": n, "observacao": "..."}]
create function ilab.salvar_composicao(p_id uuid, p_versao integer, p_material uuid, p_quantidade_base numeric,
  p_rendimento_min numeric, p_rendimento_max numeric, p_referencia text, p_itens jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); c ilab.material_composicoes; m ilab.materiais; v_id uuid; v_num text; v_ver integer;
  it jsonb; v_ordem integer := 0; v_item uuid; v_q numeric; v_p numeric; v_ids uuid[] := '{}'; mi ilab.materiais;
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
    exception when others then
      raise exception 'Confira os números: quantidade-base e quantidades maiores que zero, perda de 0 a 50 %%.';
    end;
    if v_q is null or v_q <= 0 or v_p < 0 or v_p > 50 then
      raise exception 'Confira os números: quantidade-base e quantidades maiores que zero, perda de 0 a 50 %%.';
    end if;
    select * into mi from ilab.materiais where id = v_item and empresa_id = v_emp;
    if not found or mi.situacao <> 'ativo' or v_item = p_material or v_item = any (v_ids) then
      raise exception 'O item não pode ser repetido, inativo, o próprio produto, nem formar ciclo com outra composição.';
    end if;
    if mi.tipo = 'produto_acabado' then raise exception 'Um produto acabado não pode ser item de composição.'; end if;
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
           referencia_mudanca = nullif(btrim(coalesce(p_referencia, '')), ''), versao = versao + 1
     where id = p_id and empresa_id = v_emp;
    delete from ilab.material_composicao_itens where composicao_id = p_id and empresa_id = v_emp;
  end if;
  for it in select * from jsonb_array_elements(p_itens) loop
    v_ordem := v_ordem + 1;
    insert into ilab.material_composicao_itens (empresa_id, composicao_id, ordem, item_material_id, quantidade, perda_pct, observacao)
      values (v_emp, v_id, v_ordem, (it ->> 'item')::uuid, (it ->> 'quantidade')::numeric, coalesce(nullif(it ->> 'perda', '')::numeric, 0),
              nullif(btrim(coalesce(it ->> 'observacao', '')), ''));
  end loop;
  return v_id;
end $$;
revoke execute on function ilab.salvar_composicao(uuid, integer, uuid, numeric, numeric, numeric, text, jsonb) from public, anon;
grant execute on function ilab.salvar_composicao(uuid, integer, uuid, numeric, numeric, numeric, text, jsonb) to authenticated;

create function ilab.enviar_composicao(p_id uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare c ilab.material_composicoes;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('principal.composicao', 'alterar') then
    raise exception 'Você não tem permissão para enviar composições para aprovação.';
  end if;
  c := ilab_interno.carregar_composicao(p_id, p_versao);
  if c.situacao <> 'rascunho' then
    raise exception 'Esta versão já foi enviada ou aprovada e não pode ser alterada. Crie uma nova versão.';
  end if;
  perform ilab_interno.conferir_itens_da_composicao(p_id);
  perform ilab_interno.mudar_situacao_composicao(p_id, 'rascunho', 'em_aprovacao', 'Enviada para aprovação', null);
end $$;
revoke execute on function ilab.enviar_composicao(uuid, integer) from public, anon;
grant execute on function ilab.enviar_composicao(uuid, integer) to authenticated;

create function ilab.aprovar_composicao(p_id uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); c ilab.material_composicoes; v_ass bigint; v_ant uuid;
begin
  if v_emp is null or not ilab_interno.pode('principal.composicao_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para aprovar composições.';
  end if;
  c := ilab_interno.carregar_composicao(p_id, p_versao);
  if c.situacao <> 'em_aprovacao' then
    raise exception 'Só se aprova uma composição enviada para aprovação (situação atual: %).', c.situacao;
  end if;
  if auth.uid() in (c.elaborado_por, c.enviado_por) then
    raise exception 'Quem elaborou ou enviou a composição não pode aprová-la.';
  end if;
  v_ass := ilab_interno.assinatura_da_composicao(p_id, c.enviado_em);
  if v_ass is null then raise exception 'Assine com a sua senha antes de aprovar.'; end if;
  if ilab_interno.valor_do_parametro(v_emp, 'composicao_exige_mudanca') = 'true' and c.versao_composicao > 1
     and nullif(btrim(coalesce(c.referencia_mudanca, '')), '') is null then
    raise exception 'Informe a referência da mudança aprovada.';
  end if;
  perform ilab_interno.conferir_itens_da_composicao(p_id);
  select x.id into v_ant from ilab.material_composicoes x where x.empresa_id = v_emp and x.material_id = c.material_id and x.situacao = 'vigente';
  if v_ant is not null then
    perform ilab_interno.mudar_situacao_composicao(v_ant, 'vigente', 'substituida', 'Substituída pela versão ' || c.versao_composicao, null);
  end if;
  perform ilab_interno.mudar_situacao_composicao(p_id, 'em_aprovacao', 'vigente', 'Aprovada com assinatura', v_ass);
end $$;
revoke execute on function ilab.aprovar_composicao(uuid, integer) from public, anon;
grant execute on function ilab.aprovar_composicao(uuid, integer) to authenticated;

create function ilab.devolver_composicao(p_id uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare c ilab.material_composicoes; v_mot text;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('principal.composicao_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para devolver composições.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  c := ilab_interno.carregar_composicao(p_id, p_versao);
  if c.situacao <> 'em_aprovacao' then
    raise exception 'Só se devolve uma composição enviada para aprovação (situação atual: %).', c.situacao;
  end if;
  perform ilab_interno.mudar_situacao_composicao(p_id, 'em_aprovacao', 'rascunho', v_mot, null);
end $$;
revoke execute on function ilab.devolver_composicao(uuid, integer, text) from public, anon;
grant execute on function ilab.devolver_composicao(uuid, integer, text) to authenticated;

create function ilab.descartar_composicao(p_id uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare c ilab.material_composicoes; v_mot text;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('principal.composicao', 'alterar') then
    raise exception 'Você não tem permissão para descartar composições.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  c := ilab_interno.carregar_composicao(p_id, p_versao);
  if c.situacao <> 'rascunho' then
    raise exception 'Esta versão já foi enviada ou aprovada e não pode ser alterada. Crie uma nova versão.';
  end if;
  perform ilab_interno.mudar_situacao_composicao(p_id, 'rascunho', 'descartada', v_mot, null);
end $$;
revoke execute on function ilab.descartar_composicao(uuid, integer, text) from public, anon;
grant execute on function ilab.descartar_composicao(uuid, integer, text) to authenticated;

create function ilab.nova_versao_composicao(p_id uuid, p_motivo text, p_referencia text default null) returns uuid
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
  insert into ilab.material_composicao_itens (empresa_id, composicao_id, ordem, item_material_id, quantidade, perda_pct, observacao)
    select empresa_id, v_id, ordem, item_material_id, quantidade, perda_pct, observacao
      from ilab.material_composicao_itens where composicao_id = p_id and empresa_id = v_emp;
  insert into ilab.material_composicao_historico (empresa_id, composicao_id, de, para, motivo)
    values (v_emp, v_id, null, 'rascunho', 'Nova versão criada a partir da versão ' || c.versao_composicao || ': ' || v_mot);
  return v_id;
end $$;
revoke execute on function ilab.nova_versao_composicao(uuid, text, text) from public, anon;
grant execute on function ilab.nova_versao_composicao(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Consultas
-- ---------------------------------------------------------------------------
create function ilab.listar_composicoes(p_situacao text default null, p_busca text default null, p_limite integer default 50, p_deslocamento integer default 0)
returns table (id uuid, numero text, versao_composicao integer, material_id uuid, produto text, tipo text, situacao text, versao integer,
               itens bigint, elaborado_por text, atualizado_em timestamptz, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('principal.composicao', 'consultar') then
    raise exception 'Você não tem permissão para consultar composições.';
  end if;
  if p_situacao is not null and p_situacao not in ('rascunho', 'em_aprovacao', 'vigente', 'substituida', 'descartada') then raise exception 'Situação inválida.'; end if;
  return query
    select c.id, c.numero, c.versao_composicao, c.material_id, m.codigo || ' - ' || m.descricao, m.tipo, c.situacao, c.versao,
           (select count(*) from ilab.material_composicao_itens i where i.composicao_id = c.id),
           coalesce(u.nome, ''), coalesce(c.atualizado_em, c.criado_em), count(*) over ()
      from ilab.material_composicoes c
      join ilab.materiais m on m.id = c.material_id and m.empresa_id = c.empresa_id
      left join ilab.usuarios u on u.id = c.elaborado_por
     where c.empresa_id = v_emp and (p_situacao is null or c.situacao = p_situacao)
       and (p_busca is null or btrim(p_busca) = '' or m.codigo ilike '%' || btrim(p_busca) || '%' or m.descricao ilike '%' || btrim(p_busca) || '%' or c.numero ilike '%' || btrim(p_busca) || '%')
     order by m.codigo, c.versao_composicao desc
     limit least(greatest(coalesce(p_limite, 50), 1), 200) offset greatest(coalesce(p_deslocamento, 0), 0);
end $$;
revoke execute on function ilab.listar_composicoes(text, text, integer, integer) from public, anon;
grant execute on function ilab.listar_composicoes(text, text, integer, integer) to authenticated;

create function ilab.detalhe_da_composicao(p_id uuid) returns jsonb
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
    'unidade', (select u.sigla from ilab.materiais m join ilab.unidades_medida u on u.id = m.unidade_id where m.id = c.material_id),
    'elaborado_por_nome', (select u.nome from ilab.usuarios u where u.id = c.elaborado_por),
    'aprovado_por_nome', (select u.nome from ilab.usuarios u where u.id = c.aprovado_por),
    'itens', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'ordem', i.ordem, 'item_id', i.item_material_id,
                'item', m.codigo || ' - ' || m.descricao, 'tipo', m.tipo, 'situacao_item', m.situacao, 'unidade', u.sigla,
                'quantidade', i.quantidade, 'perda_pct', i.perda_pct, 'observacao', i.observacao) order by i.ordem)
              from ilab.material_composicao_itens i
              join ilab.materiais m on m.id = i.item_material_id and m.empresa_id = i.empresa_id
              join ilab.unidades_medida u on u.id = m.unidade_id and u.empresa_id = m.empresa_id
             where i.composicao_id = c.id), '[]'::jsonb));
end $$;
revoke execute on function ilab.detalhe_da_composicao(uuid) from public, anon;
grant execute on function ilab.detalhe_da_composicao(uuid) to authenticated;

create function ilab.historico_da_composicao(p_id uuid)
returns table (de text, para text, motivo text, usuario text, em timestamptz, assinada boolean)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('principal.composicao', 'historico') then
    raise exception 'Você não tem permissão para consultar o histórico das composições.';
  end if;
  return query
    select h.de, h.para, h.motivo, coalesce(u.nome, 'Sistema'), h.em, h.assinatura_id is not null
      from ilab.material_composicao_historico h left join ilab.usuarios u on u.id = h.usuario_id
     where h.empresa_id = v_emp and h.composicao_id = p_id order by h.em, h.id;
end $$;
revoke execute on function ilab.historico_da_composicao(uuid) from public, anon;
grant execute on function ilab.historico_da_composicao(uuid) to authenticated;

create function ilab.composicao_vigente(p_material uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_id uuid;
begin
  if v_emp is null or not ilab_interno.pode('principal.composicao', 'consultar') then
    raise exception 'Você não tem permissão para consultar composições.';
  end if;
  select c.id into v_id from ilab.material_composicoes c where c.empresa_id = v_emp and c.material_id = p_material and c.situacao = 'vigente';
  if v_id is null then raise exception 'Este material não tem composição vigente.'; end if;
  return ilab.detalhe_da_composicao(v_id);
end $$;
revoke execute on function ilab.composicao_vigente(uuid) from public, anon;
grant execute on function ilab.composicao_vigente(uuid) to authenticated;

-- insumos necessários para uma quantidade do produto, com a perda e os níveis expandidos
create function ilab.necessidade_da_composicao(p_material uuid, p_quantidade numeric)
returns table (material_id uuid, material text, tipo text, unidade text, quantidade numeric)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_id uuid;
begin
  if v_emp is null or not ilab_interno.pode('principal.composicao', 'consultar') then
    raise exception 'Você não tem permissão para consultar composições.';
  end if;
  if p_quantidade is null or p_quantidade <= 0 then raise exception 'Informe uma quantidade maior que zero.'; end if;
  select c.id into v_id from ilab.material_composicoes c where c.empresa_id = v_emp and c.material_id = p_material and c.situacao = 'vigente';
  if v_id is null then raise exception 'Este material não tem composição vigente.'; end if;
  return query
    with recursive exp (item_id, qtd, nivel) as (
      select i.item_material_id, p_quantidade / c.quantidade_base * i.quantidade * (1 + i.perda_pct / 100), 1
        from ilab.material_composicao_itens i join ilab.material_composicoes c on c.id = i.composicao_id
       where c.id = v_id
      union all
      select i2.item_material_id, e.qtd / c2.quantidade_base * i2.quantidade * (1 + i2.perda_pct / 100), e.nivel + 1
        from exp e
        join ilab.material_composicoes c2 on c2.material_id = e.item_id and c2.empresa_id = v_emp and c2.situacao = 'vigente'
        join ilab.material_composicao_itens i2 on i2.composicao_id = c2.id
       where e.nivel < 10)
    select m.id, m.codigo || ' - ' || m.descricao, m.tipo, u.sigla, round(sum(e.qtd), 6)
      from exp e
      join ilab.materiais m on m.id = e.item_id and m.empresa_id = v_emp
      join ilab.unidades_medida u on u.id = m.unidade_id and u.empresa_id = m.empresa_id
     where not exists (select 1 from ilab.material_composicoes cx where cx.material_id = e.item_id and cx.empresa_id = v_emp and cx.situacao = 'vigente')
     group by m.id, m.codigo, m.descricao, m.tipo, u.sigla
     order by m.codigo;
end $$;
revoke execute on function ilab.necessidade_da_composicao(uuid, numeric) from public, anon;
grant execute on function ilab.necessidade_da_composicao(uuid, numeric) to authenticated;

create function ilab.onde_e_usado(p_material uuid)
returns table (composicao_id uuid, numero text, versao_composicao integer, situacao text, produto text, quantidade numeric, unidade text, perda_pct numeric)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('principal.composicao', 'consultar') then
    raise exception 'Você não tem permissão para consultar composições.';
  end if;
  return query
    select c.id, c.numero, c.versao_composicao, c.situacao, m.codigo || ' - ' || m.descricao, i.quantidade, u.sigla, i.perda_pct
      from ilab.material_composicao_itens i
      join ilab.material_composicoes c on c.id = i.composicao_id and c.empresa_id = i.empresa_id
      join ilab.materiais m on m.id = c.material_id and m.empresa_id = c.empresa_id
      join ilab.materiais mi on mi.id = i.item_material_id and mi.empresa_id = i.empresa_id
      join ilab.unidades_medida u on u.id = mi.unidade_id and u.empresa_id = mi.empresa_id
     where i.empresa_id = v_emp and i.item_material_id = p_material and c.situacao in ('vigente', 'substituida')
     order by (c.situacao = 'vigente') desc, m.codigo, c.versao_composicao desc;
end $$;
revoke execute on function ilab.onde_e_usado(uuid) from public, anon;
grant execute on function ilab.onde_e_usado(uuid) to authenticated;

create function ilab.exportar_composicoes(p_situacao text default null)
returns table (numero text, versao text, situacao text, produto text, quantidade_base text, rendimento text, ordem text, item text, quantidade text, perda_pct text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('principal.composicao', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar composições.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.numero, x.versao, x.ordem::integer), '[]'::jsonb) into v_n, v_dados
    from (select c.numero, c.versao_composicao::text as versao, c.situacao, m.codigo || ' - ' || m.descricao as produto,
                 trim_scale(c.quantidade_base)::text as quantidade_base,
                 trim_scale(c.rendimento_min_pct)::text || ' a ' || trim_scale(c.rendimento_max_pct)::text as rendimento,
                 i.ordem::text as ordem, mi.codigo || ' - ' || mi.descricao as item, trim_scale(i.quantidade)::text as quantidade, trim_scale(i.perda_pct)::text as perda_pct
            from ilab.material_composicao_itens i
            join ilab.material_composicoes c on c.id = i.composicao_id and c.empresa_id = i.empresa_id
            join ilab.materiais m on m.id = c.material_id and m.empresa_id = c.empresa_id
            join ilab.materiais mi on mi.id = i.item_material_id and mi.empresa_id = i.empresa_id
           where c.empresa_id = v_emp and (p_situacao is null or c.situacao = p_situacao)) x;
  perform ilab_interno.registrar_emissao('material_composicoes', 'exportacao', jsonb_build_object('situacao', p_situacao), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(numero text, versao text, situacao text, produto text, quantidade_base text,
    rendimento text, ordem text, item text, quantidade text, perda_pct text);
end $$;
revoke execute on function ilab.exportar_composicoes(text) from public, anon;
grant execute on function ilab.exportar_composicoes(text) to authenticated;

notify pgrst, 'reload schema';
