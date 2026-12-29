-- Migração 33: Lote e situação única do lote. Análise AR-LOT-01, decisões D-LOT-01 a 06 aprovadas em 29/12/2026.
-- APLICADA no Supabase em 29/12/2026, com autorização do responsável.
--
--  1. ilab.lotes (uma situação por lote), ilab.lote_historico (imutável), ilab.lote_sequencias (número interno).
--  2. ilab_interno.criar_lote (usada pelo recebimento, fatia 3) e mudar_situacao_lote (matriz de transições).
--  3. ilab.reter_lote, liberar_retencao_lote, listar_lotes, historico_do_lote, exportar_lotes, lote_pode_ser_usado.
--  4. Função de acesso estoque.lotes, parâmetro dias_aviso_validade_lote e aviso de validade na Central.

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.lotes (
  id                   uuid primary key default gen_random_uuid(),
  empresa_id           uuid not null references ilab.empresas (id),
  material_id          uuid not null,
  numero_interno       text not null,
  lote_fabricante      text not null check (btrim(lote_fabricante) <> ''),
  validade             date,
  quantidade_inicial   numeric(18, 4) not null check (quantidade_inicial > 0),
  unidade_id           uuid not null,
  situacao             text not null check (situacao in ('quarentena', 'em_analise', 'aprovado', 'reprovado', 'retido')),
  situacao_antes_retencao text check (situacao_antes_retencao in ('quarentena', 'em_analise', 'aprovado')),
  criado_em            timestamptz not null default now(),
  criado_por           uuid default auth.uid(),
  atualizado_em        timestamptz,
  atualizado_por       uuid,
  unique (id, empresa_id),
  unique (empresa_id, numero_interno),
  unique (empresa_id, material_id, lote_fabricante),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id),
  foreign key (unidade_id, empresa_id) references ilab.unidades_medida (id, empresa_id),
  check ((situacao = 'retido') = (situacao_antes_retencao is not null))
);
create index lotes_material on ilab.lotes (empresa_id, material_id);
create index lotes_situacao on ilab.lotes (empresa_id, situacao);
create index lotes_validade on ilab.lotes (empresa_id, validade) where validade is not null;
create trigger lotes_carimbo before update on ilab.lotes for each row execute function ilab_interno.carimbar();
create trigger lotes_auditoria after insert or update on ilab.lotes
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.lote_historico (
  id          bigint generated always as identity primary key,
  empresa_id  uuid not null references ilab.empresas (id),
  lote_id     uuid not null,
  de          text,
  para        text not null,
  motivo      text,
  origem      text not null check (origem in ('criacao', 'analise', 'laudo', 'retencao', 'liberacao', 'reanalise')),
  usuario_id  uuid default auth.uid(),
  em          timestamptz not null default now(),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id)
);
create index lote_historico_lote on ilab.lote_historico (empresa_id, lote_id, em);
create function ilab_interno.bloquear_historico_do_lote() returns trigger
language plpgsql as $$
begin
  raise exception 'O histórico do lote não pode ser alterado nem apagado.';
end $$;
revoke execute on function ilab_interno.bloquear_historico_do_lote() from public, anon, authenticated;
create trigger lote_historico_imutavel before update or delete on ilab.lote_historico
  for each row execute function ilab_interno.bloquear_historico_do_lote();
create trigger lote_historico_sem_truncate before truncate on ilab.lote_historico
  for each statement execute function ilab_interno.bloquear_historico_do_lote();

create table ilab.lote_sequencias (
  empresa_id uuid not null references ilab.empresas (id),
  ano        integer not null,
  ultimo     integer not null default 0,
  primary key (empresa_id, ano)
);

alter table ilab.lotes enable row level security;
alter table ilab.lote_historico enable row level security;
alter table ilab.lote_sequencias enable row level security;
create policy lotes_sel on ilab.lotes for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.lotes', 'consultar'));
create policy lote_historico_sel on ilab.lote_historico for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.lotes', 'historico'));

grant select on ilab.lotes, ilab.lote_historico to authenticated;
revoke all on ilab.lotes, ilab.lote_historico, ilab.lote_sequencias from anon;
revoke all on ilab.lote_sequencias from authenticated;
revoke insert, update, delete, truncate on ilab.lotes, ilab.lote_historico from authenticated;
grant all on ilab.lotes, ilab.lote_historico, ilab.lote_sequencias to service_role;

-- ---------------------------------------------------------------------------
-- 2. Função de acesso e parâmetro
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values ('estoque.lotes', 'Estoque', 'Lotes');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, 'estoque.lotes', true, false, true, false, true, true from ilab.perfis p where p.nome = 'Administrador'
  on conflict do nothing;

insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('dias_aviso_validade_lote', 'estoque', 'Avisos', 'Avisar validade de lote a vencer com antecedência de (dias)',
   'Quantos dias antes da validade o lote aparece na Central de Notificações.',
   'inteiro', 1, 730, null, false, '30', null, false, 'Central de Notificações', 210);

-- ---------------------------------------------------------------------------
-- 3. Núcleo (uso interno): criar o lote e mudar a situação
-- ---------------------------------------------------------------------------
create function ilab_interno.numero_do_lote(p_empresa uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_ano integer := extract(year from (now() at time zone 'America/Sao_Paulo'))::integer; v_n integer;
begin
  insert into ilab.lote_sequencias as s (empresa_id, ano, ultimo) values (p_empresa, v_ano, 1)
    on conflict (empresa_id, ano) do update set ultimo = s.ultimo + 1
    returning s.ultimo into v_n;
  return v_ano || '-' || lpad(v_n::text, 6, '0');
end $$;
revoke execute on function ilab_interno.numero_do_lote(uuid) from public, anon, authenticated;

create function ilab_interno.criar_lote(p_material uuid, p_lote_fabricante text, p_validade date,
                                        p_quantidade numeric, p_unidade uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); m ilab.materiais; v_id uuid; v_sit text;
begin
  if v_emp is null then raise exception 'Sem permissão.'; end if;
  select * into m from ilab.materiais where id = p_material and empresa_id = v_emp;
  if not found or m.situacao <> 'ativo' then raise exception 'Material não encontrado ou inativo.'; end if;
  if p_lote_fabricante is null or btrim(p_lote_fabricante) = '' then raise exception 'Informe o lote do fabricante.'; end if;
  if m.controla_validade and p_validade is null then raise exception 'Este material controla validade: informe a validade do lote.'; end if;
  if p_validade is not null and p_validade < current_date then
    raise exception 'Lote «%» vencido em %: não pode ser recebido.', p_lote_fabricante, to_char(p_validade, 'DD/MM/YYYY');
  end if;
  if p_quantidade is null or p_quantidade <= 0 then raise exception 'A quantidade deve ser maior que zero.'; end if;
  v_sit := case when m.exige_analise then 'quarentena' else 'aprovado' end;
  insert into ilab.lotes (empresa_id, material_id, numero_interno, lote_fabricante, validade, quantidade_inicial, unidade_id, situacao)
    values (v_emp, p_material, ilab_interno.numero_do_lote(v_emp), btrim(p_lote_fabricante),
            case when m.controla_validade then p_validade end, p_quantidade, p_unidade, v_sit)
    returning id into v_id;
  insert into ilab.lote_historico (empresa_id, lote_id, de, para, motivo, origem)
    values (v_emp, v_id, null, v_sit, 'Lote criado', 'criacao');
  return v_id;
end $$;
revoke execute on function ilab_interno.criar_lote(uuid, text, date, numeric, uuid) from public, anon, authenticated;

-- A matriz de transições: (de, para, origem). Qualquer outra combinação é recusada.
create function ilab_interno.mudar_situacao_lote(p_lote uuid, p_para text, p_origem text, p_motivo text,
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
  if p_origem <> 'laudo' and p_para in ('aprovado', 'reprovado') and p_origem <> 'liberacao' then
    raise exception 'Aprovar ou reprovar um lote só é possível pelo laudo do CQ.';
  end if;
  v_ok := (l.situacao, p_para, p_origem) in (
    ('quarentena', 'em_analise', 'analise'),
    ('em_analise', 'aprovado', 'laudo'),
    ('em_analise', 'reprovado', 'laudo'),
    ('quarentena', 'retido', 'retencao'),
    ('em_analise', 'retido', 'retencao'),
    ('aprovado', 'retido', 'retencao'),
    ('aprovado', 'em_analise', 'reanalise'))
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
revoke execute on function ilab_interno.mudar_situacao_lote(uuid, text, text, text, text) from public, anon, authenticated;

-- Pergunta única das outras fatias e módulos: devolve null se o lote pode ser usado, ou o motivo da recusa.
create function ilab_interno.lote_impedimento(p_lote uuid) returns text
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
  return null;
end $$;
revoke execute on function ilab_interno.lote_impedimento(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. API
-- ---------------------------------------------------------------------------
create function ilab.reter_lote(p_lote uuid, p_motivo text, p_situacao_esperada text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('estoque.lotes', 'alterar') then
    raise exception 'Você não tem permissão para mudar a situação de lotes.';
  end if;
  if p_motivo is null or btrim(p_motivo) = '' then raise exception 'Informe o motivo.'; end if;
  if p_situacao_esperada is null then raise exception 'Informe a situação que a tela mostrava.'; end if;
  perform ilab_interno.definir_motivo(btrim(p_motivo));
  perform ilab_interno.mudar_situacao_lote(p_lote, 'retido', 'retencao', btrim(p_motivo), p_situacao_esperada);
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab.reter_lote(uuid, text, text) from public, anon;
grant execute on function ilab.reter_lote(uuid, text, text) to authenticated;

create function ilab.liberar_retencao_lote(p_lote uuid, p_motivo text, p_situacao_esperada text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_antes text;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('estoque.lotes', 'alterar') then
    raise exception 'Você não tem permissão para mudar a situação de lotes.';
  end if;
  if p_motivo is null or btrim(p_motivo) = '' then raise exception 'Informe o motivo.'; end if;
  if p_situacao_esperada is null then raise exception 'Informe a situação que a tela mostrava.'; end if;
  select situacao_antes_retencao into v_antes from ilab.lotes
   where id = p_lote and empresa_id = ilab_interno.empresa_atual();
  perform ilab_interno.definir_motivo(btrim(p_motivo));
  perform ilab_interno.mudar_situacao_lote(p_lote, v_antes, 'liberacao', btrim(p_motivo), p_situacao_esperada);
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab.liberar_retencao_lote(uuid, text, text) from public, anon;
grant execute on function ilab.liberar_retencao_lote(uuid, text, text) to authenticated;

create function ilab.lote_pode_ser_usado(p_lote uuid) returns table (pode boolean, motivo text)
language plpgsql stable security definer set search_path = '' as $$
declare v text;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('estoque.lotes', 'consultar') then
    raise exception 'Sem permissão.';
  end if;
  v := ilab_interno.lote_impedimento(p_lote);
  return query select v is null, v;
end $$;
revoke execute on function ilab.lote_pode_ser_usado(uuid) from public, anon;
grant execute on function ilab.lote_pode_ser_usado(uuid) to authenticated;

create function ilab.listar_lotes(p_material uuid default null, p_situacao text default null, p_validade_ate date default null,
                                  p_busca text default null, p_somente_vencidos boolean default false,
                                  p_limite integer default 50, p_deslocamento integer default 0)
returns table (id uuid, numero_interno text, lote_fabricante text, material_id uuid, material_codigo text,
               material_descricao text, validade date, vencido boolean, quantidade_inicial numeric, unidade text,
               situacao text, situacao_antes_retencao text, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.lotes', 'consultar') then
    raise exception 'Você não tem permissão para consultar lotes.';
  end if;
  if p_situacao is not null and p_situacao not in ('quarentena', 'em_analise', 'aprovado', 'reprovado', 'retido') then
    raise exception 'Situação inválida.';
  end if;
  return query
    select l.id, l.numero_interno, l.lote_fabricante, l.material_id, m.codigo, m.descricao, l.validade,
           coalesce(l.validade < current_date, false), l.quantidade_inicial, u.sigla, l.situacao, l.situacao_antes_retencao,
           count(*) over ()
      from ilab.lotes l
      join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
      join ilab.unidades_medida u on u.id = l.unidade_id and u.empresa_id = l.empresa_id
     where l.empresa_id = v_emp
       and (p_material is null or l.material_id = p_material)
       and (p_situacao is null or l.situacao = p_situacao)
       and (p_validade_ate is null or l.validade <= p_validade_ate)
       and (not p_somente_vencidos or l.validade < current_date)
       and (p_busca is null or btrim(p_busca) = '' or l.numero_interno ilike '%' || btrim(p_busca) || '%'
            or l.lote_fabricante ilike '%' || btrim(p_busca) || '%' or m.descricao ilike '%' || btrim(p_busca) || '%'
            or m.codigo ilike '%' || btrim(p_busca) || '%')
     order by l.validade nulls last, l.numero_interno
     limit greatest(least(coalesce(p_limite, 50), 200), 1) offset greatest(coalesce(p_deslocamento, 0), 0);
end $$;
revoke execute on function ilab.listar_lotes(uuid, text, date, text, boolean, integer, integer) from public, anon;
grant execute on function ilab.listar_lotes(uuid, text, date, text, boolean, integer, integer) to authenticated;

create function ilab.historico_do_lote(p_lote uuid)
returns table (em timestamptz, de text, para text, motivo text, origem text, quem text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.lotes', 'historico') then
    raise exception 'Você não tem permissão para ver o histórico de lotes.';
  end if;
  return query
    select h.em, h.de, h.para, h.motivo, h.origem, coalesce(u.nome, 'Sistema')
      from ilab.lote_historico h left join ilab.usuarios u on u.id = h.usuario_id
     where h.empresa_id = v_emp and h.lote_id = p_lote order by h.id;
end $$;
revoke execute on function ilab.historico_do_lote(uuid) from public, anon;
grant execute on function ilab.historico_do_lote(uuid) to authenticated;

create function ilab.exportar_lotes(p_material uuid default null, p_situacao text default null)
returns table (numero_interno text, lote_fabricante text, material_codigo text, material_descricao text,
               validade text, quantidade text, situacao text, vencido text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.lotes', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir ou exportar lotes.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(b) order by b.numero_interno), '[]'::jsonb) into v_n, v_dados
    from (select l.numero_interno, l.lote_fabricante, m.codigo as material_codigo, m.descricao as material_descricao,
                 coalesce(to_char(l.validade, 'DD/MM/YYYY'), '') as validade,
                 l.quantidade_inicial::text || ' ' || u.sigla as quantidade,
                 case l.situacao when 'quarentena' then 'Quarentena' when 'em_analise' then 'Em análise'
                   when 'aprovado' then 'Aprovado' when 'reprovado' then 'Reprovado' else 'Retido' end as situacao,
                 case when l.validade < current_date then 'Sim' else 'Não' end as vencido
            from ilab.lotes l
            join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
            join ilab.unidades_medida u on u.id = l.unidade_id and u.empresa_id = l.empresa_id
           where l.empresa_id = v_emp and (p_material is null or l.material_id = p_material)
             and (p_situacao is null or l.situacao = p_situacao)) b;
  perform ilab_interno.registrar_emissao('lotes', 'exportacao',
    jsonb_build_object('material', p_material, 'situacao', p_situacao), v_n);
  return query select t.numero_interno, t.lote_fabricante, t.material_codigo, t.material_descricao, t.validade,
                      t.quantidade, t.situacao, t.vencido
    from jsonb_to_recordset(v_dados) as t(numero_interno text, lote_fabricante text, material_codigo text,
      material_descricao text, validade text, quantidade text, situacao text, vencido text);
end $$;
revoke execute on function ilab.exportar_lotes(uuid, text) from public, anon;
grant execute on function ilab.exportar_lotes(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Aviso de validade na Central de Notificações
-- ---------------------------------------------------------------------------
create function ilab_interno.avisos_validade_lote(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language plpgsql stable security definer set search_path = '' as $$
declare v_dias integer := ilab_interno.valor_do_parametro(p_empresa, 'dias_aviso_validade_lote')::integer;
begin
  return query
    select l.id::text, l.validade::text,
           case when l.validade < current_date
                then 'Lote «' || l.lote_fabricante || '» de «' || m.descricao || '» venceu em ' || to_char(l.validade, 'DD/MM/YYYY') || '.'
                else 'Lote «' || l.lote_fabricante || '» de «' || m.descricao || '» vence em ' || (l.validade - current_date)
                     || ' dia(s) (' || to_char(l.validade, 'DD/MM/YYYY') || ').' end,
           'estoque/lotes',
           case when l.validade < current_date then 'critico' else 'atencao' end,
           l.validade
      from ilab.lotes l join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
     where l.empresa_id = p_empresa and l.situacao <> 'reprovado' and l.validade is not null
       and l.validade <= current_date + greatest(v_dias, 0);
end $$;
revoke execute on function ilab_interno.avisos_validade_lote(uuid) from public, anon, authenticated;

insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('validade_de_lote', 'Estoque', 'Validade de lote vencida ou a vencer',
   'Lote vencido ou dentro do prazo de aviso definido em Configuração.',
   'estoque.lotes', 'consultar', 'avisos_validade_lote', 40);

notify pgrst, 'reload schema';
