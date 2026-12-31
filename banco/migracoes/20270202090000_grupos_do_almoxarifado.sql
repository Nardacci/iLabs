-- iLabs, nova versão. Migração 58: grupos de usuários enxergam os almoxarifados (AR-ALM-02, decisões D-ALM-01 a 06).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
--
-- O grupo da pessoa passa a decidir quais almoxarifados ela enxerga e movimenta (no lugar do setor do perfil).
-- Almoxarifado sem grupo ligado é visível a todos; com grupo, só aos desses grupos. A pessoa tem um grupo principal
-- (profissionais.grupo_id) e pode ter grupos adicionais (profissional_grupos). O grupo nunca libera função: só restringe.
-- Nenhum perfil escapa da regra no estoque (a abrangência "todos" do perfil continua valendo nas demais telas).

-- 1. Ligação almoxarifado x grupo
create table ilab.almoxarifado_grupos (
  id              uuid primary key default gen_random_uuid(),
  empresa_id      uuid not null references ilab.empresas (id),
  almoxarifado_id uuid not null,
  grupo_id        uuid not null,
  situacao        text not null default 'ativo' check (situacao in ('ativo', 'inativo')),
  ativo           boolean generated always as (situacao = 'ativo') stored,
  criado_em       timestamptz not null default now(),
  criado_por      uuid default auth.uid(),
  atualizado_em   timestamptz,
  atualizado_por  uuid,
  unique (id, empresa_id),
  unique (almoxarifado_id, grupo_id),
  foreign key (almoxarifado_id, empresa_id) references ilab.almoxarifados (id, empresa_id),
  foreign key (grupo_id, empresa_id) references ilab.grupos_usuarios (id, empresa_id)
);
create index almoxarifado_grupos_grupo on ilab.almoxarifado_grupos (empresa_id, grupo_id);
create trigger almoxarifado_grupos_empresa before insert on ilab.almoxarifado_grupos
  for each row execute function ilab_interno.preencher_empresa();
create trigger almoxarifado_grupos_carimbo before update on ilab.almoxarifado_grupos
  for each row execute function ilab_interno.carimbar();
create trigger almoxarifado_grupos_auditoria after insert or update or delete on ilab.almoxarifado_grupos
  for each row execute function ilab_interno.registrar_auditoria();

-- 2. Grupos adicionais da pessoa (o principal continua em profissionais.grupo_id)
create table ilab.profissional_grupos (
  id              uuid primary key default gen_random_uuid(),
  empresa_id      uuid not null references ilab.empresas (id),
  profissional_id uuid not null,
  grupo_id        uuid not null,
  situacao        text not null default 'ativo' check (situacao in ('ativo', 'inativo')),
  ativo           boolean generated always as (situacao = 'ativo') stored,
  criado_em       timestamptz not null default now(),
  criado_por      uuid default auth.uid(),
  atualizado_em   timestamptz,
  atualizado_por  uuid,
  unique (id, empresa_id),
  unique (profissional_id, grupo_id),
  foreign key (profissional_id, empresa_id) references ilab.profissionais (id, empresa_id),
  foreign key (grupo_id, empresa_id) references ilab.grupos_usuarios (id, empresa_id)
);
create index profissional_grupos_grupo on ilab.profissional_grupos (empresa_id, grupo_id);
create trigger profissional_grupos_empresa before insert on ilab.profissional_grupos
  for each row execute function ilab_interno.preencher_empresa();
create trigger profissional_grupos_carimbo before update on ilab.profissional_grupos
  for each row execute function ilab_interno.carimbar();
create trigger profissional_grupos_auditoria after insert or update or delete on ilab.profissional_grupos
  for each row execute function ilab_interno.registrar_auditoria();

-- a ligação não muda de lado: desliga-se uma e cria-se outra
create function ilab_interno.travar_ligacao_de_grupo() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and (new.grupo_id is distinct from old.grupo_id or new.empresa_id is distinct from old.empresa_id) then
    raise exception 'A ligação não muda de grupo. Desligue esta e crie outra.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.travar_ligacao_de_grupo() from public, anon, authenticated;
create trigger almoxarifado_grupos_trava before update on ilab.almoxarifado_grupos
  for each row execute function ilab_interno.travar_ligacao_de_grupo();
create trigger profissional_grupos_trava before update on ilab.profissional_grupos
  for each row execute function ilab_interno.travar_ligacao_de_grupo();

call ilab_interno.proteger_tabela('almoxarifado_grupos', 'cadastros.almoxarifados');
call ilab_interno.proteger_tabela('profissional_grupos', 'acesso.profissionais');
revoke all on ilab.almoxarifado_grupos, ilab.profissional_grupos from authenticated, anon;
grant select on ilab.almoxarifado_grupos, ilab.profissional_grupos to authenticated;
grant all on ilab.almoxarifado_grupos, ilab.profissional_grupos to service_role;

-- 3. A resposta que o estoque usa: o usuário logado enxerga este almoxarifado?
create function ilab_interno.almoxarifado_visivel(p_almoxarifado uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or auth.uid() is null then return false; end if;
  -- sem nenhum grupo ligado: visível a todos (RN-ALM-01)
  if not exists (select 1 from ilab.almoxarifado_grupos x join ilab.grupos_usuarios g on g.id = x.grupo_id and g.empresa_id = x.empresa_id
                  where x.almoxarifado_id = p_almoxarifado and x.empresa_id = v_emp and x.situacao = 'ativo' and g.situacao = 'ativo') then
    return true;
  end if;
  return exists (
    select 1 from ilab.almoxarifado_grupos x
      join ilab.grupos_usuarios g on g.id = x.grupo_id and g.empresa_id = x.empresa_id and g.situacao = 'ativo'
      join ilab.profissionais p on p.usuario_id = auth.uid() and p.empresa_id = v_emp and p.situacao = 'ativo'
     where x.almoxarifado_id = p_almoxarifado and x.empresa_id = v_emp and x.situacao = 'ativo'
       and (p.grupo_id = x.grupo_id
            or exists (select 1 from ilab.profissional_grupos pg where pg.profissional_id = p.id and pg.grupo_id = x.grupo_id and pg.situacao = 'ativo')));
end $$;
revoke execute on function ilab_interno.almoxarifado_visivel(uuid) from public, anon, authenticated;

create or replace function ilab_interno.exigir_acesso_almoxarifado(p_almoxarifado uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare v_sit text;
begin
  select a.situacao into v_sit from ilab.almoxarifados a
   where a.id = p_almoxarifado and a.empresa_id = ilab_interno.empresa_atual();
  if v_sit is null then raise exception 'Almoxarifado não encontrado.'; end if;
  if v_sit <> 'ativo' then raise exception 'O almoxarifado escolhido está inativo.'; end if;
  if not ilab_interno.almoxarifado_visivel(p_almoxarifado) then
    raise exception 'Você não tem acesso a este almoxarifado.';
  end if;
end $$;

create or replace function ilab_interno.exigir_acesso_endereco(p_endereco uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare v_alm uuid; v_ok boolean; v_ativo boolean;
begin
  select a.id, (e.situacao = 'ativo' and a.situacao = 'ativo'), true into v_alm, v_ativo, v_ok
    from ilab.enderecos_almoxarifado e join ilab.almoxarifados a on a.id = e.almoxarifado_id and a.empresa_id = e.empresa_id
   where e.id = p_endereco and e.empresa_id = ilab_interno.empresa_atual();
  if v_ok is null then raise exception 'Endereço não encontrado.'; end if;
  if not v_ativo then raise exception 'O endereço escolhido está inativo.'; end if;
  if not ilab_interno.almoxarifado_visivel(v_alm) then
    raise exception 'Você não tem acesso a este almoxarifado.';
  end if;
end $$;

-- 4. Ligar e desligar grupos do almoxarifado
create function ilab.ligar_grupo_almoxarifado(p_almoxarifado uuid, p_grupo uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.almoxarifados', 'alterar') then
    raise exception 'Você não tem permissão para alterar almoxarifados.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  if not exists (select 1 from ilab.almoxarifados a where a.id = p_almoxarifado and a.empresa_id = v_emp and a.situacao = 'ativo') then
    raise exception 'O almoxarifado deve existir e estar ativo.';
  end if;
  if not exists (select 1 from ilab.grupos_usuarios g where g.id = p_grupo and g.empresa_id = v_emp and g.situacao = 'ativo') then
    raise exception 'O grupo deve existir e estar ativo.';
  end if;
  perform ilab_interno.definir_motivo(v_mot);
  insert into ilab.almoxarifado_grupos (empresa_id, almoxarifado_id, grupo_id) values (v_emp, p_almoxarifado, p_grupo)
  on conflict (almoxarifado_id, grupo_id) do update set situacao = 'ativo' where ilab.almoxarifado_grupos.situacao <> 'ativo';
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab.ligar_grupo_almoxarifado(uuid, uuid, text) from public, anon;
grant execute on function ilab.ligar_grupo_almoxarifado(uuid, uuid, text) to authenticated;

create function ilab.desligar_grupo_almoxarifado(p_almoxarifado uuid, p_grupo uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_mot text; v_outros integer;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.almoxarifados', 'alterar') then
    raise exception 'Você não tem permissão para alterar almoxarifados.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  if not exists (select 1 from ilab.almoxarifado_grupos x where x.almoxarifado_id = p_almoxarifado and x.grupo_id = p_grupo
                    and x.empresa_id = v_emp and x.situacao = 'ativo') then
    raise exception 'Este grupo não está ligado ao almoxarifado.';
  end if;
  select count(*) into v_outros from ilab.almoxarifado_grupos x
    join ilab.grupos_usuarios g on g.id = x.grupo_id and g.empresa_id = x.empresa_id and g.situacao = 'ativo'
   where x.almoxarifado_id = p_almoxarifado and x.empresa_id = v_emp and x.situacao = 'ativo' and x.grupo_id <> p_grupo;
  if v_outros = 0 and exists (
       select 1 from ilab.saldos_estoque s join ilab.enderecos_almoxarifado e on e.id = s.endereco_id and e.empresa_id = s.empresa_id
        where e.almoxarifado_id = p_almoxarifado and s.empresa_id = v_emp and s.quantidade > 0) then
    raise exception 'Este é o último grupo e o almoxarifado tem saldo: desligar o deixaria aberto a todos. Ligue outro grupo antes.';
  end if;
  perform ilab_interno.definir_motivo(v_mot);
  update ilab.almoxarifado_grupos set situacao = 'inativo'
   where almoxarifado_id = p_almoxarifado and grupo_id = p_grupo and empresa_id = v_emp;
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab.desligar_grupo_almoxarifado(uuid, uuid, text) from public, anon;
grant execute on function ilab.desligar_grupo_almoxarifado(uuid, uuid, text) to authenticated;

-- 5. Grupos adicionais da pessoa
create function ilab.adicionar_grupo_profissional(p_profissional uuid, p_grupo uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('acesso.profissionais', 'alterar') then
    raise exception 'Você não tem permissão para alterar profissionais.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  if not exists (select 1 from ilab.profissionais p where p.id = p_profissional and p.empresa_id = v_emp and p.situacao = 'ativo') then
    raise exception 'O profissional deve existir e estar ativo.';
  end if;
  if not exists (select 1 from ilab.grupos_usuarios g where g.id = p_grupo and g.empresa_id = v_emp and g.situacao = 'ativo') then
    raise exception 'O grupo deve existir e estar ativo.';
  end if;
  perform ilab_interno.definir_motivo(v_mot);
  insert into ilab.profissional_grupos (empresa_id, profissional_id, grupo_id) values (v_emp, p_profissional, p_grupo)
  on conflict (profissional_id, grupo_id) do update set situacao = 'ativo' where ilab.profissional_grupos.situacao <> 'ativo';
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab.adicionar_grupo_profissional(uuid, uuid, text) from public, anon;
grant execute on function ilab.adicionar_grupo_profissional(uuid, uuid, text) to authenticated;

create function ilab.retirar_grupo_profissional(p_profissional uuid, p_grupo uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('acesso.profissionais', 'alterar') then
    raise exception 'Você não tem permissão para alterar profissionais.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  if not exists (select 1 from ilab.profissional_grupos x where x.profissional_id = p_profissional and x.grupo_id = p_grupo
                    and x.empresa_id = v_emp and x.situacao = 'ativo') then
    raise exception 'Este grupo não é um grupo adicional deste profissional.';
  end if;
  perform ilab_interno.definir_motivo(v_mot);
  update ilab.profissional_grupos set situacao = 'inativo'
   where profissional_id = p_profissional and grupo_id = p_grupo and empresa_id = v_emp;
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab.retirar_grupo_profissional(uuid, uuid, text) from public, anon;
grant execute on function ilab.retirar_grupo_profissional(uuid, uuid, text) to authenticated;

-- 6. Consultas da aba "Grupos que enxergam"
create function ilab.grupos_do_almoxarifado(p_almoxarifado uuid)
returns table (grupo_id uuid, codigo text, nome text, situacao text, membros bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('cadastros.almoxarifados', 'consultar') then
    raise exception 'Você não tem permissão para consultar almoxarifados.';
  end if;
  return query
    select g.id, g.codigo, g.nome, x.situacao,
           (select count(distinct p.id) from ilab.profissionais p
             where p.empresa_id = v_emp and p.situacao = 'ativo'
               and (p.grupo_id = g.id or exists (select 1 from ilab.profissional_grupos pg
                                                  where pg.profissional_id = p.id and pg.grupo_id = g.id and pg.situacao = 'ativo')))
      from ilab.almoxarifado_grupos x
      join ilab.grupos_usuarios g on g.id = x.grupo_id and g.empresa_id = x.empresa_id
     where x.almoxarifado_id = p_almoxarifado and x.empresa_id = v_emp
     order by x.situacao, g.nome;
end $$;
revoke execute on function ilab.grupos_do_almoxarifado(uuid) from public, anon;
grant execute on function ilab.grupos_do_almoxarifado(uuid) to authenticated;

create function ilab.grupos_para_ligar()
returns table (id uuid, codigo text, nome text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('cadastros.almoxarifados', 'consultar') then
    raise exception 'Você não tem permissão para consultar almoxarifados.';
  end if;
  return query select g.id, g.codigo, g.nome from ilab.grupos_usuarios g where g.empresa_id = v_emp and g.situacao = 'ativo' order by g.nome;
end $$;
revoke execute on function ilab.grupos_para_ligar() from public, anon;
grant execute on function ilab.grupos_para_ligar() to authenticated;

-- 7. As consultas do estoque que filtravam pelo setor passam a filtrar pelo grupo (mesmas assinaturas)
create or replace function ilab.listar_saldos(p_material uuid default null, p_lote uuid default null, p_almoxarifado uuid default null,
                                   p_endereco uuid default null, p_busca text default null, p_limite integer default 500)
returns table (lote_id uuid, numero_interno text, lote_fabricante text, material_id uuid, material_codigo text, material_descricao text,
               situacao text, validade date, almoxarifado_id uuid, almoxarifado_codigo text, endereco_id uuid, endereco text,
               quantidade numeric, unidade text, pode_usar boolean, reservado numeric, livre numeric)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
begin
  if v_emp is null or not ilab_interno.pode('estoque.disponibilidade', 'consultar') then
    raise exception 'Você não tem permissão para consultar a disponibilidade de estoque.';
  end if;
  return query
    select l.id, l.numero_interno, l.lote_fabricante, m.id, m.codigo, m.descricao, l.situacao, l.validade,
           a.id, a.codigo, e.id, e.codigo_completo, s.quantidade, u.sigla, (ilab_interno.lote_impedimento(l.id) is null),
           ilab_interno.reservado(l.id, e.id), s.quantidade - ilab_interno.reservado(l.id, e.id)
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
       and ilab_interno.almoxarifado_visivel(a.id)
     order by m.codigo, l.numero_interno, e.codigo_completo
     limit least(greatest(coalesce(p_limite, 500), 1), 2000);
end $$;

create or replace function ilab.historico_de_movimentos(p_lote uuid default null, p_material uuid default null, p_limite integer default 200)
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
       and ilab_interno.almoxarifado_visivel(a.id)
     order by mv.em desc, mv.codigo desc, i.id
     limit least(greatest(coalesce(p_limite, 200), 1), 1000);
end $$;

create or replace function ilab.listar_solicitacoes(p_situacao text default null, p_tipo text default null, p_busca text default null,
                                         p_limite integer default 50, p_deslocamento integer default 0)
returns table (id uuid, codigo text, tipo text, prioridade text, situacao text, versao integer, almoxarifado text, centro_custo text,
               necessario_em date, referencia text, solicitante text, solicitante_id uuid, criado_em timestamptz, itens bigint, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
begin
  if v_emp is null or not ilab_interno.pode('estoque.solicitacao', 'consultar') then
    raise exception 'Você não tem permissão para consultar solicitações.';
  end if;
  return query
    select s.id, s.codigo, s.tipo, s.prioridade, s.situacao, s.versao, a.codigo, c.codigo || ' - ' || c.descricao, s.necessario_em,
           s.referencia, coalesce(u.nome, 'Sistema'), s.solicitante_id, s.criado_em,
           (select count(*) from ilab.solicitacao_itens i where i.solicitacao_id = s.id), count(*) over ()
      from ilab.solicitacoes_material s
      join ilab.almoxarifados a on a.id = s.almoxarifado_id and a.empresa_id = s.empresa_id
      join ilab.centros_custo c on c.id = s.centro_custo_id and c.empresa_id = s.empresa_id
      left join ilab.usuarios u on u.id = s.solicitante_id
     where s.empresa_id = v_emp and (p_situacao is null or s.situacao = p_situacao) and (p_tipo is null or s.tipo = p_tipo)
       and (v_busca is null or s.codigo ilike '%' || v_busca || '%' or s.referencia ilike '%' || v_busca || '%'
            or exists (select 1 from ilab.solicitacao_itens i join ilab.materiais m on m.id = i.material_id and m.empresa_id = i.empresa_id
                        where i.solicitacao_id = s.id and (m.codigo ilike '%' || v_busca || '%' or m.descricao ilike '%' || v_busca || '%')))
       and ilab_interno.almoxarifado_visivel(a.id)
     order by case s.prioridade when 'urgente' then 1 when 'alta' then 2 when 'normal' then 3 else 4 end, s.criado_em desc
     limit least(greatest(coalesce(p_limite, 50), 1), 200) offset greatest(coalesce(p_deslocamento, 0), 0);
end $$;

notify pgrst, 'reload schema';
