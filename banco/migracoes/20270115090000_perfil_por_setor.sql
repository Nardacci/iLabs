-- Migração 46: Perfil por setor, Principal fatia P5.
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
-- Análise AR-PRF-01, decisões D-PRF-01 a 08 aprovadas em 31/12/2026.
--
--  1. ilab.perfis ganha a abrangência: 'todos' (padrão, como os perfis de hoje) ou 'setores' (só os escolhidos).
--  2. ilab.perfil_locais: os nós da estrutura organizacional liberados a cada perfil, com histórico (liga, desliga, religa).
--     Só se grava pelas funções abaixo; a tabela não aceita escrita direta pela API.
--  3. ilab.definir_abrangencia_perfil, ilab.definir_setores_perfil e ilab.setores_do_perfil (tela de Perfis).
--  4. ilab.setor_permitido(local): a resposta que os módulos usam em toda gravação e consulta por setor.

alter table ilab.perfis
  add column abrangencia text not null default 'todos' check (abrangencia in ('todos', 'setores'));

create table ilab.perfil_locais (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  perfil_id      uuid not null references ilab.perfis (id),
  local_id       uuid not null,
  situacao       text not null default 'ativo' check (situacao in ('ativo', 'inativo')),
  ativo          boolean generated always as (situacao = 'ativo') stored,
  criado_em      timestamptz not null default now(),
  criado_por     uuid default auth.uid(),
  atualizado_em  timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id),
  unique (perfil_id, local_id),
  foreign key (local_id, empresa_id) references ilab.estrutura_organizacional (id, empresa_id)
);
create index perfil_locais_local on ilab.perfil_locais (local_id);

create trigger perfil_locais_empresa before insert on ilab.perfil_locais
  for each row execute function ilab_interno.preencher_empresa();
create trigger perfil_locais_carimbo before update on ilab.perfil_locais
  for each row execute function ilab_interno.carimbar();
create trigger perfil_locais_auditoria after insert or update or delete on ilab.perfil_locais
  for each row execute function ilab_interno.registrar_auditoria();

create function ilab_interno.travar_perfil_local() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and (new.perfil_id is distinct from old.perfil_id or new.local_id is distinct from old.local_id) then
    raise exception 'A ligação não muda de perfil nem de setor. Desligue esta e crie outra.';
  end if;
  if not exists (select 1 from ilab.perfis p where p.id = new.perfil_id and p.empresa_id = new.empresa_id) then
    raise exception 'Perfil não encontrado.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.travar_perfil_local() from public, anon, authenticated;
create trigger perfil_locais_trava before insert or update on ilab.perfil_locais
  for each row execute function ilab_interno.travar_perfil_local();

call ilab_interno.proteger_tabela('perfil_locais', 'acesso.perfis');
revoke all on ilab.perfil_locais from authenticated, anon;
grant select on ilab.perfil_locais to authenticated;
grant all on ilab.perfil_locais to service_role;

-- ---------------------------------------------------------------------------
-- Funções da tela de Perfis
-- ---------------------------------------------------------------------------
create function ilab.definir_abrangencia_perfil(p_perfil_id uuid, p_abrangencia text, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('acesso.perfis', 'alterar') then
    raise exception 'Sem permissão para alterar os setores do perfil.';
  end if;
  if p_abrangencia is null or p_abrangencia not in ('todos', 'setores') then
    raise exception 'A abrangência deve ser ''todos'' ou ''setores''.';
  end if;
  if not exists (select 1 from ilab.perfis p where p.id = p_perfil_id and p.empresa_id = v_emp) then
    raise exception 'Perfil não encontrado.';
  end if;
  perform ilab_interno.definir_motivo(ilab_interno.exigir_motivo(p_motivo));
  update ilab.perfis set abrangencia = p_abrangencia where id = p_perfil_id and empresa_id = v_emp and abrangencia <> p_abrangencia;
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab.definir_abrangencia_perfil(uuid, text, text) from public, anon;
grant execute on function ilab.definir_abrangencia_perfil(uuid, text, text) to authenticated;

-- A lista completa dos setores liberados: o que não está na lista é desligado; o que está e foi desligado é religado.
create function ilab.definir_setores_perfil(p_perfil_id uuid, p_locais uuid[], p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_lista uuid[] := coalesce(p_locais, array[]::uuid[]);
  v_local uuid;
  v_sit   text;
begin
  if v_emp is null or not ilab_interno.pode('acesso.perfis', 'alterar') then
    raise exception 'Sem permissão para alterar os setores do perfil.';
  end if;
  if not exists (select 1 from ilab.perfis p where p.id = p_perfil_id and p.empresa_id = v_emp) then
    raise exception 'Perfil não encontrado.';
  end if;
  perform ilab_interno.definir_motivo(ilab_interno.exigir_motivo(p_motivo));
  -- desliga o que saiu da lista
  update ilab.perfil_locais set situacao = 'inativo'
   where perfil_id = p_perfil_id and empresa_id = v_emp and situacao = 'ativo' and not (local_id = any (v_lista));
  -- liga ou religa o que entrou
  foreach v_local in array (select coalesce(array_agg(distinct x), array[]::uuid[]) from unnest(v_lista) x) loop
    select e.situacao into v_sit from ilab.estrutura_organizacional e where e.id = v_local and e.empresa_id = v_emp;
    if exists (select 1 from ilab.perfil_locais l where l.perfil_id = p_perfil_id and l.local_id = v_local and l.situacao = 'ativo') then
      continue;
    end if;
    if v_sit is distinct from 'ativo' then raise exception 'O setor deve existir e estar ativo.'; end if;
    insert into ilab.perfil_locais (empresa_id, perfil_id, local_id) values (v_emp, p_perfil_id, v_local)
    on conflict (perfil_id, local_id) do update set situacao = 'ativo';
  end loop;
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab.definir_setores_perfil(uuid, uuid[], text) from public, anon;
grant execute on function ilab.definir_setores_perfil(uuid, uuid[], text) to authenticated;

create function ilab.setores_do_perfil(p_perfil_id uuid) returns table (abrangencia text, locais uuid[])
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('acesso.perfis', 'consultar') then
    raise exception 'Sem permissão para consultar perfis.';
  end if;
  return query
    select p.abrangencia,
           coalesce((select array_agg(l.local_id order by l.local_id) from ilab.perfil_locais l
                      where l.perfil_id = p.id and l.situacao = 'ativo'), array[]::uuid[])
      from ilab.perfis p where p.id = p_perfil_id and p.empresa_id = v_emp;
end $$;
revoke execute on function ilab.setores_do_perfil(uuid) from public, anon;
grant execute on function ilab.setores_do_perfil(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- A resposta que os módulos usam: o usuário logado pode agir neste setor?
-- ---------------------------------------------------------------------------
create function ilab.setor_permitido(p_local uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or auth.uid() is null then return false; end if;
  -- algum perfil ativo do usuário sem restrição: vale tudo
  if exists (select 1 from ilab.usuario_perfis up
               join ilab.usuarios u on u.id = up.usuario_id and u.ativo
               join ilab.perfis p on p.id = up.perfil_id and p.ativo and p.empresa_id = v_emp
              where up.usuario_id = auth.uid() and p.abrangencia = 'todos') then
    return true;
  end if;
  if p_local is null then return false; end if;
  -- perfis restritos: o setor tem de ser um nó liberado ativo ou estar dentro de um
  return exists (
    with recursive subindo as (
      select e.id, e.pai_id from ilab.estrutura_organizacional e where e.id = p_local and e.empresa_id = v_emp
      union
      select e.id, e.pai_id from ilab.estrutura_organizacional e join subindo s on e.id = s.pai_id where e.empresa_id = v_emp
    )
    select 1 from ilab.usuario_perfis up
      join ilab.usuarios u on u.id = up.usuario_id and u.ativo
      join ilab.perfis p on p.id = up.perfil_id and p.ativo and p.empresa_id = v_emp and p.abrangencia = 'setores'
      join ilab.perfil_locais l on l.perfil_id = p.id and l.situacao = 'ativo'
      join ilab.estrutura_organizacional liberado on liberado.id = l.local_id and liberado.situacao = 'ativo'
      join subindo s on s.id = l.local_id
     where up.usuario_id = auth.uid());
end $$;
revoke execute on function ilab.setor_permitido(uuid) from public, anon;
grant execute on function ilab.setor_permitido(uuid) to authenticated;

notify pgrst, 'reload schema';
