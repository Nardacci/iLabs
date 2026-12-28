-- Migração 32: Central de Notificações. Análise AR-NOT-01, decisões D-NOT-01 a 06 aprovadas em 29/12/2026.
-- APLICADA no Supabase em 29/12/2026, com autorização do responsável.
--
--  1. ilab.notificacao_tipos: catálogo dos tipos de aviso (fonte, destino, gravidade), definido só por migração.
--  2. ilab.notificacao_leituras: "lido" por pessoa (aviso + versão do prazo). Lido não é resolvido.
--  3. Fontes (ilab_interno.avisos_*): calculam o aviso do dado, na hora; sem rotina agendada.
--  4. ilab.minhas_notificacoes / contar_notificacoes / marcar_notificacao_lida / marcar_notificacoes_lidas.
--
-- Refinamento da análise: o aviso de conta bloqueada lê o estado real da conta (bloqueada até quando), e não a
-- marca de leitura única de avisos_admin: some sozinho quando o bloqueio termina ou a conta é desbloqueada.

-- ---------------------------------------------------------------------------
-- 1. Catálogo e leituras
-- ---------------------------------------------------------------------------
create table ilab.notificacao_tipos (
  chave          text primary key check (chave ~ '^[a-z][a-z0-9_]{2,60}$'),
  modulo         text not null,
  rotulo         text not null,
  descricao      text not null,
  funcao_destino text not null references ilab.funcoes (chave),   -- quem tem esta permissão vê o aviso (RN-NOT-002)
  acao_destino   text not null default 'consultar' check (acao_destino in ('consultar', 'alterar')),
  fonte          text not null check (fonte ~ '^avisos_[a-z0-9_]+$'),  -- função de ilab_interno que calcula o aviso
  ordem          integer not null,
  ativo          boolean not null default true
);
alter table ilab.notificacao_tipos enable row level security;
create policy notificacao_tipos_sel on ilab.notificacao_tipos for select to authenticated using (true);

create table ilab.notificacao_leituras (
  usuario_id uuid not null,
  empresa_id uuid not null references ilab.empresas (id),
  tipo       text not null references ilab.notificacao_tipos (chave),
  referencia text not null,
  versao     text not null,      -- o prazo de origem: mudou o prazo, é aviso novo (RN-NOT-005)
  lida_em    timestamptz not null default now(),
  primary key (usuario_id, tipo, referencia, versao)
);
alter table ilab.notificacao_leituras enable row level security;
create policy notificacao_leituras_sel on ilab.notificacao_leituras for select to authenticated
  using (usuario_id = (select auth.uid()) and empresa_id = ilab_interno.empresa_atual());

grant select on ilab.notificacao_tipos, ilab.notificacao_leituras to authenticated;
revoke all on ilab.notificacao_tipos, ilab.notificacao_leituras from anon;
revoke insert, update, delete, truncate on ilab.notificacao_tipos, ilab.notificacao_leituras from authenticated;
grant all on ilab.notificacao_tipos, ilab.notificacao_leituras to service_role;

-- ---------------------------------------------------------------------------
-- 2. Fontes: cada uma devolve (referencia, versao, mensagem, link, gravidade, quando)
-- ---------------------------------------------------------------------------
create function ilab_interno.avisos_registro_anvisa(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language plpgsql stable security definer set search_path = '' as $$
declare v_dias integer := ilab_interno.valor_do_parametro(p_empresa, 'dias_aviso_registro_anvisa')::integer;
begin
  return query
    select m.id::text, e.registro_validade::text,
           case when e.registro_validade < current_date
                then 'Registro ANVISA de «' || m.descricao || '» venceu em ' || to_char(e.registro_validade, 'DD/MM/YYYY') || '.'
                else 'Registro ANVISA de «' || m.descricao || '» vence em ' || (e.registro_validade - current_date)
                     || ' dia(s) (' || to_char(e.registro_validade, 'DD/MM/YYYY') || ').' end,
           'cadastros/materiais',
           case when e.registro_validade < current_date then 'critico' else 'atencao' end,
           e.registro_validade
      from ilab.materiais_medicamento e
      join ilab.materiais m on m.id = e.material_id and m.empresa_id = e.empresa_id
     where e.empresa_id = p_empresa and e.situacao = 'ativo' and m.situacao = 'ativo' and not e.notificacao_simplificada
       and e.registro_validade is not null and e.registro_validade <= current_date + greatest(v_dias, 0);
end $$;

create function ilab_interno.avisos_parametro_nao_definido(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language sql stable security definer set search_path = '' as $$
  select c.chave, '0', 'Defina «' || c.rotulo || '» em Configuração.', 'configuracao', 'atencao', null::date
    from ilab.parametros_catalogo c
    left join ilab.parametros_empresa pe on pe.chave = c.chave and pe.empresa_id = p_empresa
   where c.obrigatorio and not c.descontinuado and coalesce(pe.valor, c.padrao) is null
$$;

create function ilab_interno.avisos_conta_bloqueada(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language sql stable security definer set search_path = '' as $$
  select u.id::text, u.bloqueado_ate::text,
         'A conta de ' || u.nome || ' está bloqueada por tentativas de senha até '
           || to_char(u.bloqueado_ate at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') || '.',
         'usuarios', 'critico', (u.bloqueado_ate at time zone 'America/Sao_Paulo')::date
    from ilab.usuarios u
   where u.empresa_id = p_empresa and u.bloqueado_ate is not null and u.bloqueado_ate > now()
$$;

revoke execute on function ilab_interno.avisos_registro_anvisa(uuid), ilab_interno.avisos_parametro_nao_definido(uuid),
  ilab_interno.avisos_conta_bloqueada(uuid) from public, anon, authenticated;

insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('registro_anvisa_a_vencer', 'Material', 'Registro na ANVISA vencido ou a vencer',
   'Medicamento com registro vencido ou dentro do prazo de aviso definido em Configuração.',
   'cadastros.materiais', 'consultar', 'avisos_registro_anvisa', 10),
  ('parametro_nao_definido', 'Configuração', 'Parâmetro obrigatório sem valor',
   'Parâmetro que a empresa precisa definir e ainda não definiu.',
   'cadastros.parametros', 'alterar', 'avisos_parametro_nao_definido', 20),
  ('bloqueio_por_tentativas', 'Acesso', 'Conta bloqueada por tentativas de senha',
   'Conta que está bloqueada neste momento por tentativas erradas de senha.',
   'acesso.usuarios', 'alterar', 'avisos_conta_bloqueada', 30);

-- ---------------------------------------------------------------------------
-- 3. Os avisos de uma pessoa (uso interno): só os tipos que ela tem permissão de ver
-- ---------------------------------------------------------------------------
create function ilab_interno.avisos_da_pessoa()
returns table (tipo text, tipo_rotulo text, modulo text, referencia text, versao text, mensagem text, link text,
               gravidade text, quando date, lida boolean)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_emp  uuid := ilab_interno.empresa_atual();
  v_uid  uuid := auth.uid();
  t      ilab.notificacao_tipos;
  v_json jsonb;
  v_tudo jsonb := '[]'::jsonb;
begin
  if v_emp is null or v_uid is null then return; end if;
  for t in select * from ilab.notificacao_tipos where ativo order by ordem loop
    continue when not ilab_interno.pode(t.funcao_destino, t.acao_destino);
    begin
      execute format('select coalesce(jsonb_agg(to_jsonb(f) || jsonb_build_object(''tipo'', %L, ''tipo_rotulo'', %L, ''modulo'', %L)), ''[]''::jsonb) from ilab_interno.%I($1) f',
                     t.chave, t.rotulo, t.modulo, t.fonte)
        into v_json using v_emp;
    exception when others then
      v_json := '[]'::jsonb;    -- a falha de uma fonte não derruba a Central (E8)
    end;
    v_tudo := v_tudo || v_json;
  end loop;
  return query
    select a.tipo, a.tipo_rotulo, a.modulo, a.referencia, a.versao, a.mensagem, a.link, a.gravidade, a.quando,
           exists (select 1 from ilab.notificacao_leituras l
                    where l.usuario_id = v_uid and l.tipo = a.tipo and l.referencia = a.referencia and l.versao = a.versao)
      from jsonb_to_recordset(v_tudo) as a(tipo text, tipo_rotulo text, modulo text, referencia text, versao text,
                                           mensagem text, link text, gravidade text, quando date);
end $$;
revoke execute on function ilab_interno.avisos_da_pessoa() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. API da Central
-- ---------------------------------------------------------------------------
create function ilab.minhas_notificacoes(p_modo text default 'nao_lidas', p_tipo text default null,
                                         p_gravidade text default null, p_modulo text default null,
                                         p_limite integer default 50, p_deslocamento integer default 0)
returns table (tipo text, tipo_rotulo text, modulo text, referencia text, versao text, mensagem text, link text,
               gravidade text, quando date, lida boolean, total bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if ilab_interno.empresa_atual() is null then raise exception 'Sem permissão.'; end if;
  if p_modo not in ('nao_lidas', 'pendencias') then raise exception 'Modo inválido.'; end if;
  if p_gravidade is not null and p_gravidade not in ('informativo', 'atencao', 'critico') then
    raise exception 'Gravidade inválida.';
  end if;
  return query
    with a as (
      select * from ilab_interno.avisos_da_pessoa() x
       where (p_modo = 'pendencias' or not x.lida)
         and (p_tipo is null or x.tipo = p_tipo) and (p_gravidade is null or x.gravidade = p_gravidade)
         and (p_modulo is null or x.modulo = p_modulo))
    select a.tipo, a.tipo_rotulo, a.modulo, a.referencia, a.versao, a.mensagem, a.link, a.gravidade, a.quando, a.lida,
           count(*) over ()
      from a
     order by case a.gravidade when 'critico' then 0 when 'atencao' then 1 else 2 end, a.quando nulls last, a.mensagem
     limit greatest(least(coalesce(p_limite, 50), 200), 1) offset greatest(coalesce(p_deslocamento, 0), 0);
end $$;
revoke execute on function ilab.minhas_notificacoes(text, text, text, text, integer, integer) from public, anon;
grant execute on function ilab.minhas_notificacoes(text, text, text, text, integer, integer) to authenticated;

create function ilab.contar_notificacoes()
returns table (nao_lidas integer, pendencias integer, criticas integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if ilab_interno.empresa_atual() is null then raise exception 'Sem permissão.'; end if;
  return query
    select count(*) filter (where not a.lida)::integer, count(*)::integer, count(*) filter (where a.gravidade = 'critico')::integer
      from ilab_interno.avisos_da_pessoa() a;
end $$;
revoke execute on function ilab.contar_notificacoes() from public, anon;
grant execute on function ilab.contar_notificacoes() to authenticated;

create function ilab.marcar_notificacao_lida(p_tipo text, p_referencia text, p_versao text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if ilab_interno.empresa_atual() is null then raise exception 'Sem permissão.'; end if;
  if not exists (select 1 from ilab_interno.avisos_da_pessoa() a
                  where a.tipo = p_tipo and a.referencia = p_referencia and a.versao = p_versao) then
    raise exception 'Aviso não encontrado ou sem permissão.';
  end if;
  insert into ilab.notificacao_leituras (usuario_id, empresa_id, tipo, referencia, versao)
  values (auth.uid(), ilab_interno.empresa_atual(), p_tipo, p_referencia, p_versao)
  on conflict do nothing;
end $$;
revoke execute on function ilab.marcar_notificacao_lida(text, text, text) from public, anon;
grant execute on function ilab.marcar_notificacao_lida(text, text, text) to authenticated;

create function ilab.marcar_notificacoes_lidas(p_tipo text default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_n integer;
begin
  if ilab_interno.empresa_atual() is null then raise exception 'Sem permissão.'; end if;
  insert into ilab.notificacao_leituras (usuario_id, empresa_id, tipo, referencia, versao)
    select auth.uid(), ilab_interno.empresa_atual(), a.tipo, a.referencia, a.versao
      from ilab_interno.avisos_da_pessoa() a
     where not a.lida and (p_tipo is null or a.tipo = p_tipo)
  on conflict do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke execute on function ilab.marcar_notificacoes_lidas(text) from public, anon;
grant execute on function ilab.marcar_notificacoes_lidas(text) to authenticated;

notify pgrst, 'reload schema';
