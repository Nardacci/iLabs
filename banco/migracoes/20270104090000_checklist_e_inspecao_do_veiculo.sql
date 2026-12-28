-- Migração 35: Checklist e inspeção do veículo (fatia 3a da Onda 2a). Análise AR-REC-01, decisões D-REC-01 a 07 aprovadas em 30/12/2026.
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
--
--  1. ilab.checklist_modelos e ilab.checklist_modelo_perguntas (perguntas não se apagam: inativam-se).
--  2. ilab.inspecoes_veiculo e ilab.inspecao_respostas (imutáveis; a inspeção guarda o texto das perguntas da época).
--  3. ilab.salvar_checklist_modelo, listar_checklist_modelos, registrar_inspecao_veiculo, listar_inspecoes_veiculo,
--     respostas_da_inspecao, exportar_inspecoes_veiculo; ilab_interno.inspecao_impedimento (usada pelo recebimento, fatia 3b).
--  4. Funções de acesso estoque.checklist_veiculo e estoque.inspecao_veiculo; parâmetro validade_inspecao_veiculo_horas.

-- ---------------------------------------------------------------------------
-- 1. Modelo de checklist
-- ---------------------------------------------------------------------------
create table ilab.checklist_modelos (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  codigo         text not null,
  nome           text not null,
  ativo          boolean not null default true,
  criado_em      timestamptz not null default now(),
  criado_por     uuid default auth.uid(),
  atualizado_em  timestamptz,
  atualizado_por uuid,
  unique (empresa_id, codigo),
  unique (id, empresa_id)
);
create trigger checklist_modelos_carimbo before update on ilab.checklist_modelos
  for each row execute function ilab_interno.carimbar();
create trigger checklist_modelos_auditoria after insert or update on ilab.checklist_modelos
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.checklist_modelo_perguntas (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  modelo_id      uuid not null,
  ordem          integer not null check (ordem > 0),
  texto          text not null check (btrim(texto) <> '' and char_length(texto) <= 300),
  obrigatoria    boolean not null default true,
  ativo          boolean not null default true,
  criado_em      timestamptz not null default now(),
  criado_por     uuid default auth.uid(),
  atualizado_em  timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id),
  foreign key (modelo_id, empresa_id) references ilab.checklist_modelos (id, empresa_id)
);
create index checklist_perguntas_modelo on ilab.checklist_modelo_perguntas (empresa_id, modelo_id, ordem);
create trigger checklist_perguntas_carimbo before update on ilab.checklist_modelo_perguntas
  for each row execute function ilab_interno.carimbar();
create trigger checklist_perguntas_auditoria after insert or update on ilab.checklist_modelo_perguntas
  for each row execute function ilab_interno.registrar_auditoria();

-- ---------------------------------------------------------------------------
-- 2. Inspeção do veículo (imutável)
-- ---------------------------------------------------------------------------
create table ilab.inspecoes_veiculo (
  id                 uuid primary key default gen_random_uuid(),
  empresa_id         uuid not null references ilab.empresas (id),
  modelo_id          uuid not null,
  placa              text not null,
  condutor           text not null,
  documento_condutor text,
  transportadora_id  uuid,
  parecer            text not null check (parecer in ('aprovado', 'reprovado')),
  observacao         text,
  inspecionado_por   uuid not null default auth.uid(),
  inspecionado_em    timestamptz not null default now(),
  recebimento_id     uuid unique,
  unique (id, empresa_id),
  foreign key (modelo_id, empresa_id) references ilab.checklist_modelos (id, empresa_id),
  foreign key (transportadora_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id)
);
create index inspecoes_veiculo_empresa on ilab.inspecoes_veiculo (empresa_id, inspecionado_em desc);
create trigger inspecoes_veiculo_auditoria after insert or update on ilab.inspecoes_veiculo
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.inspecao_respostas (
  id           bigint generated always as identity primary key,
  empresa_id   uuid not null references ilab.empresas (id),
  inspecao_id  uuid not null,
  ordem        integer not null,
  pergunta     text not null,
  obrigatoria  boolean not null,
  resposta     text not null check (resposta in ('conforme', 'nao_conforme', 'nao_se_aplica')),
  observacao   text,
  foreign key (inspecao_id, empresa_id) references ilab.inspecoes_veiculo (id, empresa_id)
);
create index inspecao_respostas_insp on ilab.inspecao_respostas (empresa_id, inspecao_id, ordem);

-- A inspeção e as respostas não se alteram; só o vínculo com o recebimento (feito por função, na fatia 3b).
create function ilab_interno.proteger_inspecao() returns trigger
language plpgsql as $$
begin
  if tg_table_name = 'inspecoes_veiculo' and tg_op = 'UPDATE' then
    if (to_jsonb(new) - 'recebimento_id') is distinct from (to_jsonb(old) - 'recebimento_id') then
      raise exception 'A inspeção do veículo não pode ser alterada. Faça uma nova inspeção.';
    end if;
    if old.recebimento_id is not null and new.recebimento_id is distinct from old.recebimento_id then
      raise exception 'Esta inspeção já está ligada a um recebimento.';
    end if;
    return new;
  end if;
  raise exception 'A inspeção do veículo não pode ser alterada nem apagada.';
end $$;
revoke execute on function ilab_interno.proteger_inspecao() from public, anon, authenticated;
create trigger inspecoes_veiculo_protegida before update or delete on ilab.inspecoes_veiculo
  for each row execute function ilab_interno.proteger_inspecao();
create trigger inspecoes_veiculo_sem_truncate before truncate on ilab.inspecoes_veiculo
  for each statement execute function ilab_interno.proteger_inspecao();
create trigger inspecao_respostas_protegida before update or delete on ilab.inspecao_respostas
  for each row execute function ilab_interno.proteger_inspecao();
create trigger inspecao_respostas_sem_truncate before truncate on ilab.inspecao_respostas
  for each statement execute function ilab_interno.proteger_inspecao();

alter table ilab.checklist_modelos enable row level security;
alter table ilab.checklist_modelo_perguntas enable row level security;
alter table ilab.inspecoes_veiculo enable row level security;
alter table ilab.inspecao_respostas enable row level security;
create policy checklist_modelos_sel on ilab.checklist_modelos for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.checklist_veiculo', 'consultar'));
create policy checklist_perguntas_sel on ilab.checklist_modelo_perguntas for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.checklist_veiculo', 'consultar'));
create policy inspecoes_veiculo_sel on ilab.inspecoes_veiculo for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.inspecao_veiculo', 'consultar'));
create policy inspecao_respostas_sel on ilab.inspecao_respostas for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.inspecao_veiculo', 'consultar'));

grant select on ilab.checklist_modelos, ilab.checklist_modelo_perguntas, ilab.inspecoes_veiculo, ilab.inspecao_respostas to authenticated;
revoke all on ilab.checklist_modelos, ilab.checklist_modelo_perguntas, ilab.inspecoes_veiculo, ilab.inspecao_respostas from anon;
revoke insert, update, delete, truncate on ilab.checklist_modelos, ilab.checklist_modelo_perguntas, ilab.inspecoes_veiculo, ilab.inspecao_respostas from authenticated;
grant all on ilab.checklist_modelos, ilab.checklist_modelo_perguntas, ilab.inspecoes_veiculo, ilab.inspecao_respostas to service_role;

-- ---------------------------------------------------------------------------
-- 3. Funções de acesso e parâmetro
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('estoque.checklist_veiculo', 'Estoque', 'Modelos de checklist do veículo'),
  ('estoque.inspecao_veiculo', 'Estoque', 'Inspeção do veículo');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('estoque.checklist_veiculo'), ('estoque.inspecao_veiculo')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('validade_inspecao_veiculo_horas', 'estoque', 'Recebimento', 'Validade da inspeção do veículo (horas)',
   'Por quantas horas a inspeção aprovada pode ser ligada a um recebimento.',
   'inteiro', 1, 168, null, false, '24', null, false, 'Estoque (recebimento)', 250);

-- ---------------------------------------------------------------------------
-- 4. Modelos de checklist
-- ---------------------------------------------------------------------------
-- p_perguntas: lista de {id (opcional), texto, obrigatoria}. A ordem da lista é a ordem das perguntas.
-- Pergunta que sai da lista fica inativa (a inspeção já feita guarda o texto da época).
create function ilab.salvar_checklist_modelo(p_id uuid, p_codigo text, p_nome text, p_ativo boolean,
                                             p_perguntas jsonb, p_motivo text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_id uuid; v_item jsonb; v_ord integer := 0; v_pid uuid;
  v_ids uuid[] := '{}'; v_cod text := btrim(coalesce(p_codigo, '')); v_nome text := btrim(coalesce(p_nome, ''));
begin
  if v_emp is null or not ilab_interno.pode('estoque.checklist_veiculo', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para %.', case when p_id is null then 'incluir modelos de checklist' else 'alterar modelos de checklist' end;
  end if;
  if v_cod = '' or v_nome = '' then raise exception 'Informe o código e o nome do modelo.'; end if;
  if p_perguntas is null or jsonb_typeof(p_perguntas) <> 'array' or jsonb_array_length(p_perguntas) = 0 then
    raise exception 'O modelo precisa de pelo menos uma pergunta.';
  end if;
  if p_id is not null then
    perform ilab_interno.exigir_motivo(p_motivo);
    perform ilab_interno.definir_motivo(p_motivo);
    if not exists (select 1 from ilab.checklist_modelos where id = p_id and empresa_id = v_emp) then
      raise exception 'Modelo não encontrado.';
    end if;
    if exists (select 1 from ilab.checklist_modelos where empresa_id = v_emp and codigo = v_cod and id <> p_id) then
      raise exception 'Já existe um modelo com o código «%».', v_cod;
    end if;
    update ilab.checklist_modelos set codigo = v_cod, nome = v_nome, ativo = coalesce(p_ativo, true) where id = p_id;
    v_id := p_id;
  else
    if exists (select 1 from ilab.checklist_modelos where empresa_id = v_emp and codigo = v_cod) then
      raise exception 'Já existe um modelo com o código «%».', v_cod;
    end if;
    insert into ilab.checklist_modelos (empresa_id, codigo, nome, ativo) values (v_emp, v_cod, v_nome, coalesce(p_ativo, true))
      returning id into v_id;
  end if;
  for v_item in select * from jsonb_array_elements(p_perguntas) loop
    v_ord := v_ord + 1;
    if nullif(btrim(coalesce(v_item ->> 'texto', '')), '') is null then
      raise exception 'A pergunta % está em branco.', v_ord;
    end if;
    if char_length(v_item ->> 'texto') > 300 then raise exception 'A pergunta % passa de 300 caracteres.', v_ord; end if;
    v_pid := nullif(v_item ->> 'id', '')::uuid;
    if v_pid is not null then
      if not exists (select 1 from ilab.checklist_modelo_perguntas where id = v_pid and modelo_id = v_id and empresa_id = v_emp) then
        raise exception 'A pergunta % não pertence a este modelo.', v_ord;
      end if;
      update ilab.checklist_modelo_perguntas set ordem = v_ord, texto = btrim(v_item ->> 'texto'),
             obrigatoria = coalesce((v_item ->> 'obrigatoria')::boolean, true), ativo = true where id = v_pid;
    else
      insert into ilab.checklist_modelo_perguntas (empresa_id, modelo_id, ordem, texto, obrigatoria)
        values (v_emp, v_id, v_ord, btrim(v_item ->> 'texto'), coalesce((v_item ->> 'obrigatoria')::boolean, true))
        returning id into v_pid;
    end if;
    v_ids := v_ids || v_pid;
  end loop;
  update ilab.checklist_modelo_perguntas set ativo = false
   where modelo_id = v_id and empresa_id = v_emp and ativo and id <> all (v_ids);
  perform ilab_interno.definir_motivo('');
  return v_id;
end $$;
revoke execute on function ilab.salvar_checklist_modelo(uuid, text, text, boolean, jsonb, text) from public, anon;
grant execute on function ilab.salvar_checklist_modelo(uuid, text, text, boolean, jsonb, text) to authenticated;

create function ilab.listar_checklist_modelos(p_somente_ativos boolean default false)
returns table (id uuid, codigo text, nome text, ativo boolean, perguntas jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not (ilab_interno.pode('estoque.checklist_veiculo', 'consultar') or ilab_interno.pode('estoque.inspecao_veiculo', 'incluir')) then
    raise exception 'Você não tem permissão para consultar modelos de checklist.';
  end if;
  return query
    select m.id, m.codigo, m.nome, m.ativo,
           coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'ordem', p.ordem, 'texto', p.texto, 'obrigatoria', p.obrigatoria) order by p.ordem)
                       from ilab.checklist_modelo_perguntas p where p.modelo_id = m.id and p.empresa_id = m.empresa_id and p.ativo), '[]'::jsonb)
      from ilab.checklist_modelos m
     where m.empresa_id = v_emp and (not coalesce(p_somente_ativos, false) or m.ativo)
     order by m.nome;
end $$;
revoke execute on function ilab.listar_checklist_modelos(boolean) from public, anon;
grant execute on function ilab.listar_checklist_modelos(boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Inspeção do veículo
-- ---------------------------------------------------------------------------
-- p_respostas: lista de {pergunta_id, resposta ('conforme'|'nao_conforme'|'nao_se_aplica'), observacao}.
-- O parecer é calculado aqui: reprovado se alguma pergunta obrigatória não estiver "conforme".
create function ilab.registrar_inspecao_veiculo(p_modelo uuid, p_placa text, p_condutor text, p_documento text,
                                                p_transportadora uuid, p_respostas jsonb, p_observacao text default null)
returns table (id uuid, parecer text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_placa text := upper(regexp_replace(coalesce(p_placa, ''), '[\s-]', '', 'g'));
  v_id uuid; v_par text := 'aprovado'; r record; v_resp jsonb; v_valor text; v_obs text; v_n integer := 0;
begin
  if v_emp is null or not ilab_interno.pode('estoque.inspecao_veiculo', 'incluir') then
    raise exception 'Você não tem permissão para registrar inspeções do veículo.';
  end if;
  if not exists (select 1 from ilab.checklist_modelos where id = p_modelo and empresa_id = v_emp and ativo) then
    raise exception 'Modelo de checklist não encontrado ou inativo.';
  end if;
  if v_placa !~ '^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$' then raise exception 'Placa inválida. Use o formato ABC1D23 ou ABC1234.'; end if;
  if nullif(btrim(coalesce(p_condutor, '')), '') is null then raise exception 'Informe o condutor.'; end if;
  if p_transportadora is not null and not exists (
       select 1 from ilab.pessoas_juridicas where id = p_transportadora and empresa_id = v_emp and situacao = 'ativo' and 'transportadora' = any (tipos)) then
    raise exception 'A transportadora informada não está cadastrada ou não está ativa.';
  end if;
  if p_respostas is null or jsonb_typeof(p_respostas) <> 'array' then
    raise exception 'Responda todas as perguntas obrigatórias antes de aprovar a inspeção.';
  end if;
  for r in select p.id, p.ordem, p.texto, p.obrigatoria from ilab.checklist_modelo_perguntas p
            where p.modelo_id = p_modelo and p.empresa_id = v_emp and p.ativo order by p.ordem loop
    select e.value into v_resp from jsonb_array_elements(p_respostas) e where e.value ->> 'pergunta_id' = r.id::text limit 1;
    if v_resp is null or coalesce(v_resp ->> 'resposta', '') not in ('conforme', 'nao_conforme', 'nao_se_aplica') then
      raise exception 'Responda todas as perguntas obrigatórias antes de aprovar a inspeção. Falta: «%».', r.texto;
    end if;
    if v_resp ->> 'resposta' = 'nao_conforme' and nullif(btrim(coalesce(v_resp ->> 'observacao', '')), '') is null then
      raise exception 'Explique a não conformidade da pergunta «%».', r.texto;
    end if;
    v_n := v_n + 1;
  end loop;
  if v_n = 0 then raise exception 'O modelo não tem perguntas ativas.'; end if;
  if jsonb_array_length(p_respostas) <> v_n then raise exception 'As respostas não correspondem às perguntas do modelo.'; end if;
  if exists (select 1 from ilab.checklist_modelo_perguntas p
              where p.modelo_id = p_modelo and p.empresa_id = v_emp and p.ativo and p.obrigatoria
                and coalesce((select e.value ->> 'resposta' from jsonb_array_elements(p_respostas) e where e.value ->> 'pergunta_id' = p.id::text limit 1), '') <> 'conforme') then
    v_par := 'reprovado';
  end if;
  insert into ilab.inspecoes_veiculo (empresa_id, modelo_id, placa, condutor, documento_condutor, transportadora_id, parecer, observacao)
    values (v_emp, p_modelo, v_placa, btrim(p_condutor), nullif(btrim(coalesce(p_documento, '')), ''), p_transportadora, v_par,
            nullif(btrim(coalesce(p_observacao, '')), ''))
    returning inspecoes_veiculo.id into v_id;
  for r in select p.id, p.ordem, p.texto, p.obrigatoria from ilab.checklist_modelo_perguntas p
            where p.modelo_id = p_modelo and p.empresa_id = v_emp and p.ativo order by p.ordem loop
    select e.value into v_resp from jsonb_array_elements(p_respostas) e where e.value ->> 'pergunta_id' = r.id::text limit 1;
    v_valor := v_resp ->> 'resposta'; v_obs := nullif(btrim(coalesce(v_resp ->> 'observacao', '')), '');
    insert into ilab.inspecao_respostas (empresa_id, inspecao_id, ordem, pergunta, obrigatoria, resposta, observacao)
      values (v_emp, v_id, r.ordem, r.texto, r.obrigatoria, v_valor, v_obs);
  end loop;
  return query select v_id, v_par;
end $$;
revoke execute on function ilab.registrar_inspecao_veiculo(uuid, text, text, text, uuid, jsonb, text) from public, anon;
grant execute on function ilab.registrar_inspecao_veiculo(uuid, text, text, text, uuid, jsonb, text) to authenticated;

create function ilab.listar_inspecoes_veiculo(p_parecer text default null, p_busca text default null,
                                              p_limite integer default 50, p_deslocamento integer default 0)
returns table (id uuid, inspecionado_em timestamptz, placa text, condutor text, transportadora text, modelo text,
               parecer text, vinculada boolean, utilizavel boolean, motivo text, inspecionado_por text, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not (ilab_interno.pode('estoque.inspecao_veiculo', 'consultar')) then
    raise exception 'Você não tem permissão para consultar inspeções do veículo.';
  end if;
  if p_parecer is not null and p_parecer not in ('aprovado', 'reprovado') then raise exception 'Parecer inválido.'; end if;
  return query
    with b as (
      select i.id, i.inspecionado_em, i.placa, i.condutor, coalesce(nullif(t.nome_fantasia, ''), t.razao_social) as transportadora,
             m.nome as modelo, i.parecer, i.recebimento_id is not null as vinculada,
             ilab_interno.inspecao_impedimento(i.id) as impedimento, u.nome as inspecionado_por
        from ilab.inspecoes_veiculo i
        join ilab.checklist_modelos m on m.id = i.modelo_id and m.empresa_id = i.empresa_id
        left join ilab.pessoas_juridicas t on t.id = i.transportadora_id and t.empresa_id = i.empresa_id
        left join ilab.usuarios u on u.id = i.inspecionado_por
       where i.empresa_id = v_emp)
    select b.id, b.inspecionado_em, b.placa, b.condutor, b.transportadora, b.modelo, b.parecer, b.vinculada,
           b.impedimento is null, b.impedimento, b.inspecionado_por, count(*) over ()
      from b
     where (p_parecer is null or b.parecer = p_parecer)
       and (p_busca is null or btrim(p_busca) = '' or b.placa ilike '%' || upper(regexp_replace(btrim(p_busca), '[\s-]', '', 'g')) || '%'
            or b.condutor ilike '%' || btrim(p_busca) || '%' or coalesce(b.transportadora, '') ilike '%' || btrim(p_busca) || '%')
     order by b.inspecionado_em desc
     limit greatest(least(coalesce(p_limite, 50), 200), 1) offset greatest(coalesce(p_deslocamento, 0), 0);
end $$;
revoke execute on function ilab.listar_inspecoes_veiculo(text, text, integer, integer) from public, anon;
grant execute on function ilab.listar_inspecoes_veiculo(text, text, integer, integer) to authenticated;

create function ilab.respostas_da_inspecao(p_inspecao uuid)
returns table (ordem integer, pergunta text, obrigatoria boolean, resposta text, observacao text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.inspecao_veiculo', 'consultar') then
    raise exception 'Você não tem permissão para consultar inspeções do veículo.';
  end if;
  return query select r.ordem, r.pergunta, r.obrigatoria, r.resposta, r.observacao
    from ilab.inspecao_respostas r where r.empresa_id = v_emp and r.inspecao_id = p_inspecao order by r.ordem;
end $$;
revoke execute on function ilab.respostas_da_inspecao(uuid) from public, anon;
grant execute on function ilab.respostas_da_inspecao(uuid) to authenticated;

-- Devolve null se a inspeção pode ser ligada a um recebimento, ou o motivo da recusa. Usada pelo recebimento (fatia 3b).
create function ilab_interno.inspecao_impedimento(p_inspecao uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); i ilab.inspecoes_veiculo;
  v_horas integer := coalesce(nullif(ilab_interno.valor_do_parametro(v_emp, 'validade_inspecao_veiculo_horas'), '')::integer, 24);
begin
  select * into i from ilab.inspecoes_veiculo where id = p_inspecao and empresa_id = v_emp;
  if not found then return 'Inspeção do veículo reprovada ou não encontrada: o material não pode ser recebido.'; end if;
  if i.parecer <> 'aprovado' then return 'Inspeção do veículo reprovada ou não encontrada: o material não pode ser recebido.'; end if;
  if i.recebimento_id is not null then return 'Esta inspeção do veículo já foi usada em outro recebimento.'; end if;
  if i.inspecionado_em < now() - make_interval(hours => v_horas) then
    return 'A inspeção do veículo passou do prazo de ' || v_horas || ' hora(s): faça uma nova inspeção.';
  end if;
  return null;
end $$;
revoke execute on function ilab_interno.inspecao_impedimento(uuid) from public, anon, authenticated;

create function ilab.exportar_inspecoes_veiculo(p_parecer text default null)
returns table (data_hora text, placa text, condutor text, transportadora text, modelo text, parecer text, ligada_a_recebimento text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.inspecao_veiculo', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir ou exportar inspeções do veículo.';
  end if;
  if p_parecer is not null and p_parecer not in ('aprovado', 'reprovado') then raise exception 'Parecer inválido.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.ordem_em desc), '[]'::jsonb) into v_n, v_dados
    from (select i.inspecionado_em as ordem_em, to_char(i.inspecionado_em at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') as data_hora,
                 i.placa, i.condutor, coalesce(nullif(t.nome_fantasia, ''), t.razao_social, '') as transportadora, m.nome as modelo,
                 case i.parecer when 'aprovado' then 'Aprovado' else 'Reprovado' end as parecer,
                 case when i.recebimento_id is null then 'Não' else 'Sim' end as ligada_a_recebimento
            from ilab.inspecoes_veiculo i
            join ilab.checklist_modelos m on m.id = i.modelo_id and m.empresa_id = i.empresa_id
            left join ilab.pessoas_juridicas t on t.id = i.transportadora_id and t.empresa_id = i.empresa_id
           where i.empresa_id = v_emp and (p_parecer is null or i.parecer = p_parecer)) x;
  perform ilab_interno.registrar_emissao('inspecoes_veiculo', 'exportacao', jsonb_build_object('parecer', p_parecer), v_n);
  return query select t.data_hora, t.placa, t.condutor, t.transportadora, t.modelo, t.parecer, t.ligada_a_recebimento
    from jsonb_to_recordset(v_dados) as t(data_hora text, placa text, condutor text, transportadora text, modelo text,
      parecer text, ligada_a_recebimento text);
end $$;
revoke execute on function ilab.exportar_inspecoes_veiculo(text) from public, anon;
grant execute on function ilab.exportar_inspecoes_veiculo(text) to authenticated;

notify pgrst, 'reload schema';
