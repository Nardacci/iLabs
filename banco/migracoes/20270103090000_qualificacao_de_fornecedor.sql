-- Migração 34: Qualificação de fornecedor, versão mínima. Análise AR-QUA-01, decisões D-QUA-01 a 06 aprovadas em 29/12/2026.
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
--
--  1. ilab.qualificacoes_fornecedor (uma por vínculo material + fornecedor/fabricante) e ilab.qualificacao_historico (imutável).
--  2. ilab.avaliar_fornecedor e ilab.decidir_qualificacao (decisão assinada, quem avaliou não decide).
--  3. ilab_interno.fornecedor_impedimento / ilab.fornecedor_pode_fornecer: a pergunta única do recebimento (fatia 3).
--  4. ilab.listar_qualificacoes, historico_da_qualificacao, exportar_qualificacoes.
--  5. Função de acesso qualidade.qualificacao_fornecedor, três parâmetros e o aviso de validade na Central.

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.qualificacoes_fornecedor (
  id                    uuid primary key default gen_random_uuid(),
  empresa_id            uuid not null references ilab.empresas (id),
  vinculo_id            uuid not null,
  situacao              text not null default 'em_avaliacao' check (situacao in ('em_avaliacao', 'qualificado', 'condicional', 'desqualificado')),
  validade              date,
  restricoes            text,
  avaliacao_numero      integer not null default 1,
  avaliacao_pendente    boolean not null default true,
  avaliacao_resumo      text not null,
  avaliacao_documentos  text,
  avaliado_por          uuid not null,
  avaliado_em           timestamptz not null default now(),
  decidido_por          uuid,
  decidido_em           timestamptz,
  justificativa         text,
  criado_em             timestamptz not null default now(),
  criado_por            uuid default auth.uid(),
  atualizado_em         timestamptz,
  atualizado_por        uuid,
  unique (id, empresa_id),
  unique (empresa_id, vinculo_id),
  foreign key (vinculo_id, empresa_id) references ilab.materiais_fornecedores (id, empresa_id),
  check (situacao not in ('qualificado', 'condicional') or validade is not null),
  check (situacao <> 'condicional' or nullif(btrim(restricoes), '') is not null)
);
create trigger qualificacoes_carimbo before update on ilab.qualificacoes_fornecedor
  for each row execute function ilab_interno.carimbar();
create trigger qualificacoes_auditoria after insert or update on ilab.qualificacoes_fornecedor
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.qualificacao_historico (
  id               bigint generated always as identity primary key,
  empresa_id       uuid not null references ilab.empresas (id),
  qualificacao_id  uuid not null,
  tipo             text not null check (tipo in ('avaliacao', 'decisao')),
  situacao         text not null,
  validade         date,
  restricoes       text,
  texto            text,
  assinatura_id    bigint unique,
  usuario_id       uuid default auth.uid(),
  em               timestamptz not null default now(),
  foreign key (qualificacao_id, empresa_id) references ilab.qualificacoes_fornecedor (id, empresa_id)
);
create index qualificacao_historico_q on ilab.qualificacao_historico (empresa_id, qualificacao_id, em);
create function ilab_interno.bloquear_historico_da_qualificacao() returns trigger
language plpgsql as $$
begin
  raise exception 'O histórico da qualificação não pode ser alterado nem apagado.';
end $$;
revoke execute on function ilab_interno.bloquear_historico_da_qualificacao() from public, anon, authenticated;
create trigger qualificacao_historico_imutavel before update or delete on ilab.qualificacao_historico
  for each row execute function ilab_interno.bloquear_historico_da_qualificacao();
create trigger qualificacao_historico_sem_truncate before truncate on ilab.qualificacao_historico
  for each statement execute function ilab_interno.bloquear_historico_da_qualificacao();

alter table ilab.qualificacoes_fornecedor enable row level security;
alter table ilab.qualificacao_historico enable row level security;
create policy qualificacoes_sel on ilab.qualificacoes_fornecedor for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.qualificacao_fornecedor', 'consultar'));
create policy qualificacao_historico_sel on ilab.qualificacao_historico for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.qualificacao_fornecedor', 'historico'));

grant select on ilab.qualificacoes_fornecedor, ilab.qualificacao_historico to authenticated;
revoke all on ilab.qualificacoes_fornecedor, ilab.qualificacao_historico from anon;
revoke insert, update, delete, truncate on ilab.qualificacoes_fornecedor, ilab.qualificacao_historico from authenticated;
grant all on ilab.qualificacoes_fornecedor, ilab.qualificacao_historico to service_role;

-- ---------------------------------------------------------------------------
-- 2. Função de acesso e parâmetros
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('qualidade.qualificacao_fornecedor', 'Qualidade', 'Qualificação de fornecedor');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, 'qualidade.qualificacao_fornecedor', true, true, true, false, true, true
    from ilab.perfis p where p.nome = 'Administrador'
  on conflict do nothing;

insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('aceita_fornecedor_condicional', 'estoque', 'Qualificação de fornecedor', 'Aceitar fornecedor condicional no recebimento',
   'Ligado, o fornecedor qualificado com restrições pode fornecer, e as restrições aparecem no recebimento. Desligado, só o qualificado sem restrições.',
   'simnao', null, null, null, false, 'true', 'false', false, 'Estoque (recebimento)', 220),
  ('validade_padrao_qualificacao_meses', 'estoque', 'Qualificação de fornecedor', 'Validade padrão da qualificação de fornecedor (meses)',
   'Só sugere a validade ao decidir; a pessoa pode trocar.',
   'inteiro', 1, 120, null, false, '24', null, false, 'Qualificação de fornecedor', 230),
  ('dias_aviso_qualificacao', 'estoque', 'Avisos', 'Avisar qualificação de fornecedor a vencer com antecedência de (dias)',
   'Quantos dias antes da validade a qualificação aparece na Central de Notificações.',
   'inteiro', 1, 365, null, false, '60', null, false, 'Central de Notificações', 240);

-- ---------------------------------------------------------------------------
-- 3. A pergunta única: este fornecedor pode fornecer este material?
-- ---------------------------------------------------------------------------
-- Devolve null se pode, ou o motivo da recusa. Só material que exige análise exige qualificação (D-QUA-04).
create function ilab_interno.fornecedor_impedimento(p_material uuid, p_pessoa uuid, p_papel text default 'fornecedor')
returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual();
  m ilab.materiais; pj ilab.pessoas_juridicas; v ilab.materiais_fornecedores; q ilab.qualificacoes_fornecedor;
  v_cond boolean; v_nome text;
begin
  select * into m from ilab.materiais where id = p_material and empresa_id = v_emp;
  if not found then return 'Material não encontrado.'; end if;
  if not m.exige_analise then return null; end if;
  select * into pj from ilab.pessoas_juridicas where id = p_pessoa and empresa_id = v_emp;
  if not found then return 'Fornecedor não encontrado.'; end if;
  v_nome := coalesce(nullif(pj.nome_fantasia, ''), pj.razao_social);
  if pj.situacao <> 'ativo' then return 'Fornecedor «' || v_nome || '» inativo: não pode fornecer.'; end if;
  select * into v from ilab.materiais_fornecedores
   where empresa_id = v_emp and material_id = p_material and pessoa_juridica_id = p_pessoa and papel = p_papel and situacao = 'ativo';
  if not found then
    return '«' || v_nome || '» não está cadastrado como ' || p_papel || ' de «' || m.descricao || '».';
  end if;
  select * into q from ilab.qualificacoes_fornecedor where empresa_id = v_emp and vinculo_id = v.id;
  if not found or q.situacao = 'em_avaliacao' or q.situacao = 'desqualificado' then
    return '«' || v_nome || '» não está qualificado para «' || m.descricao || '».';
  end if;
  if q.validade < current_date then
    return 'A qualificação de «' || v_nome || '» para «' || m.descricao || '» venceu em ' || to_char(q.validade, 'DD/MM/YYYY') || '.';
  end if;
  if q.situacao = 'condicional' then
    v_cond := ilab_interno.valor_do_parametro(v_emp, 'aceita_fornecedor_condicional') = 'true';
    if not v_cond then
      return '«' || v_nome || '» tem qualificação condicional para «' || m.descricao || '», e a empresa não aceita fornecedor condicional.';
    end if;
  end if;
  return null;
end $$;
revoke execute on function ilab_interno.fornecedor_impedimento(uuid, uuid, text) from public, anon, authenticated;

create function ilab.fornecedor_pode_fornecer(p_material uuid, p_pessoa uuid, p_papel text default 'fornecedor')
returns table (pode boolean, motivo text, restricoes text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v text; v_rest text;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.qualificacao_fornecedor', 'consultar') then
    raise exception 'Sem permissão.';
  end if;
  v := ilab_interno.fornecedor_impedimento(p_material, p_pessoa, p_papel);
  if v is null then
    select q.restricoes into v_rest from ilab.qualificacoes_fornecedor q
      join ilab.materiais_fornecedores mf on mf.id = q.vinculo_id and mf.empresa_id = q.empresa_id
     where q.empresa_id = v_emp and mf.material_id = p_material and mf.pessoa_juridica_id = p_pessoa and mf.papel = p_papel
       and q.situacao = 'condicional';
  end if;
  return query select v is null, v, v_rest;
end $$;
revoke execute on function ilab.fornecedor_pode_fornecer(uuid, uuid, text) from public, anon;
grant execute on function ilab.fornecedor_pode_fornecer(uuid, uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Avaliar e decidir
-- ---------------------------------------------------------------------------
create function ilab.avaliar_fornecedor(p_vinculo uuid, p_resumo text, p_documentos text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_uid uuid := auth.uid();
  v ilab.materiais_fornecedores; pj ilab.pessoas_juridicas; q ilab.qualificacoes_fornecedor; v_id uuid;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.qualificacao_fornecedor', 'incluir') then
    raise exception 'Você não tem permissão para avaliar fornecedores.';
  end if;
  if p_resumo is null or btrim(p_resumo) = '' then raise exception 'Informe o resumo da avaliação.'; end if;
  select * into v from ilab.materiais_fornecedores where id = p_vinculo and empresa_id = v_emp;
  if not found then raise exception 'Vínculo não encontrado.'; end if;
  select * into pj from ilab.pessoas_juridicas where id = v.pessoa_juridica_id and empresa_id = v_emp;
  if v.situacao <> 'ativo' or pj.situacao <> 'ativo' then
    raise exception 'Fornecedor ou vínculo inativo: não pode ser qualificado.';
  end if;
  select * into q from ilab.qualificacoes_fornecedor where empresa_id = v_emp and vinculo_id = p_vinculo for update;
  if not found then
    insert into ilab.qualificacoes_fornecedor (empresa_id, vinculo_id, avaliacao_resumo, avaliacao_documentos, avaliado_por)
      values (v_emp, p_vinculo, btrim(p_resumo), nullif(btrim(coalesce(p_documentos, '')), ''), v_uid)
      returning id into v_id;
    insert into ilab.qualificacao_historico (empresa_id, qualificacao_id, tipo, situacao, texto)
      values (v_emp, v_id, 'avaliacao', 'em_avaliacao', btrim(p_resumo));
  else
    v_id := q.id;
    update ilab.qualificacoes_fornecedor set avaliacao_resumo = btrim(p_resumo),
           avaliacao_documentos = nullif(btrim(coalesce(p_documentos, '')), ''),
           avaliado_por = v_uid, avaliado_em = now(), avaliacao_pendente = true,
           avaliacao_numero = avaliacao_numero + 1
     where id = q.id;
    insert into ilab.qualificacao_historico (empresa_id, qualificacao_id, tipo, situacao, texto)
      values (v_emp, v_id, 'avaliacao', q.situacao, btrim(p_resumo));
  end if;
  return v_id;
end $$;
revoke execute on function ilab.avaliar_fornecedor(uuid, text, text) from public, anon;
grant execute on function ilab.avaliar_fornecedor(uuid, text, text) to authenticated;

create function ilab.decidir_qualificacao(p_qualificacao uuid, p_decisao text, p_validade date default null,
                                          p_restricoes text default null, p_justificativa text default null,
                                          p_avaliacao_esperada integer default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_uid uuid := auth.uid();
  q ilab.qualificacoes_fornecedor; v ilab.materiais_fornecedores; pj ilab.pessoas_juridicas;
  v_signif text; v_ass bigint; v_just text := nullif(btrim(coalesce(p_justificativa, '')), '');
  v_rest text := nullif(btrim(coalesce(p_restricoes, '')), '');
begin
  if v_emp is null or not ilab_interno.pode('qualidade.qualificacao_fornecedor', 'alterar') then
    raise exception 'Você não tem permissão para decidir a qualificação de fornecedores.';
  end if;
  if p_decisao not in ('qualificado', 'condicional', 'desqualificado') then raise exception 'Decisão inválida.'; end if;
  select * into q from ilab.qualificacoes_fornecedor where id = p_qualificacao and empresa_id = v_emp for update;
  if not found then raise exception 'Qualificação não encontrada.'; end if;
  if not q.avaliacao_pendente then raise exception 'Registre a avaliação antes de decidir.'; end if;
  if p_avaliacao_esperada is distinct from q.avaliacao_numero then
    raise exception 'A qualificação mudou desde que você abriu a tela. Atualize e confira.';
  end if;
  if q.avaliado_por = v_uid then raise exception 'Quem fez a avaliação não pode decidir a qualificação.'; end if;
  select * into v from ilab.materiais_fornecedores where id = q.vinculo_id and empresa_id = v_emp;
  select * into pj from ilab.pessoas_juridicas where id = v.pessoa_juridica_id and empresa_id = v_emp;
  if v.situacao <> 'ativo' or pj.situacao <> 'ativo' then
    raise exception 'Fornecedor ou vínculo inativo: não pode ser qualificado.';
  end if;
  if v_just is null then raise exception 'Informe a justificativa.'; end if;
  if p_decisao in ('qualificado', 'condicional') then
    if p_validade is null or p_validade <= current_date then raise exception 'Informe a validade da qualificação.'; end if;
    if p_decisao = 'condicional' and v_rest is null then raise exception 'Informe as restrições da qualificação condicional.'; end if;
  end if;
  v_signif := case when p_decisao = 'desqualificado' then 'reprovador' else 'aprovador' end;
  select s.id into v_ass from ilab.assinaturas s
   where s.empresa_id = v_emp and s.usuario_id = v_uid and s.tabela = 'qualificacoes_fornecedor'
     and s.registro_id = q.id::text and s.significado = v_signif
     and s.assinado_em >= now() - interval '10 minutes' and s.assinado_em >= q.avaliado_em
     and not exists (select 1 from ilab.qualificacao_historico h where h.assinatura_id = s.id)
   order by s.assinado_em desc limit 1;
  if v_ass is null then raise exception 'Assine a decisão com a sua senha antes de confirmar.'; end if;
  perform ilab_interno.definir_motivo(v_just);
  update ilab.qualificacoes_fornecedor set situacao = p_decisao,
         validade = case when p_decisao = 'desqualificado' then null else p_validade end,
         restricoes = case when p_decisao = 'condicional' then v_rest end,
         avaliacao_pendente = false, decidido_por = v_uid, decidido_em = now(), justificativa = v_just
   where id = q.id;
  insert into ilab.qualificacao_historico (empresa_id, qualificacao_id, tipo, situacao, validade, restricoes, texto, assinatura_id)
    values (v_emp, q.id, 'decisao', p_decisao, case when p_decisao = 'desqualificado' then null else p_validade end,
            case when p_decisao = 'condicional' then v_rest end, v_just, v_ass);
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab.decidir_qualificacao(uuid, text, date, text, text, integer) from public, anon;
grant execute on function ilab.decidir_qualificacao(uuid, text, date, text, text, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Consulta, histórico e exportação
-- ---------------------------------------------------------------------------
create function ilab_interno.qualificacoes_da_empresa(p_empresa uuid)
returns table (vinculo_id uuid, qualificacao_id uuid, material_id uuid, material_codigo text, material_descricao text,
               exige_qualificacao boolean, pessoa_id uuid, pessoa_nome text, papel text, situacao text, validade date,
               restricoes text, avaliacao_pendente boolean, avaliacao_numero integer, avaliado_por text)
language sql stable security definer set search_path = '' as $$
  select mf.id, q.id, m.id, m.codigo, m.descricao, m.exige_analise, pj.id,
         coalesce(nullif(pj.nome_fantasia, ''), pj.razao_social), mf.papel,
         case when q.id is null then 'sem_qualificacao'
              when q.situacao in ('qualificado', 'condicional') and q.validade < current_date then 'vencida'
              else q.situacao end,
         q.validade, q.restricoes, coalesce(q.avaliacao_pendente, false), coalesce(q.avaliacao_numero, 0), u.nome
    from ilab.materiais_fornecedores mf
    join ilab.materiais m on m.id = mf.material_id and m.empresa_id = mf.empresa_id
    join ilab.pessoas_juridicas pj on pj.id = mf.pessoa_juridica_id and pj.empresa_id = mf.empresa_id
    left join ilab.qualificacoes_fornecedor q on q.vinculo_id = mf.id and q.empresa_id = mf.empresa_id
    left join ilab.usuarios u on u.id = q.avaliado_por
   where mf.empresa_id = p_empresa and mf.situacao = 'ativo' and m.situacao = 'ativo' and pj.situacao = 'ativo'
$$;
revoke execute on function ilab_interno.qualificacoes_da_empresa(uuid) from public, anon, authenticated;

create function ilab.listar_qualificacoes(p_material uuid default null, p_pessoa uuid default null, p_situacao text default null,
                                          p_busca text default null, p_limite integer default 50, p_deslocamento integer default 0)
returns table (vinculo_id uuid, qualificacao_id uuid, material_id uuid, material_codigo text, material_descricao text,
               exige_qualificacao boolean, pessoa_id uuid, pessoa_nome text, papel text, situacao text, validade date,
               restricoes text, avaliacao_pendente boolean, avaliacao_numero integer, avaliado_por text, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.qualificacao_fornecedor', 'consultar') then
    raise exception 'Você não tem permissão para consultar qualificações de fornecedor.';
  end if;
  if p_situacao is not null and p_situacao not in ('sem_qualificacao', 'em_avaliacao', 'qualificado', 'condicional', 'desqualificado', 'vencida') then
    raise exception 'Situação inválida.';
  end if;
  return query
    with b as (select * from ilab_interno.qualificacoes_da_empresa(v_emp))
    select b.*, count(*) over () from b
     where (p_material is null or b.material_id = p_material) and (p_pessoa is null or b.pessoa_id = p_pessoa)
       and (p_situacao is null or b.situacao = p_situacao)
       and (p_busca is null or btrim(p_busca) = '' or b.material_descricao ilike '%' || btrim(p_busca) || '%'
            or b.material_codigo ilike '%' || btrim(p_busca) || '%' or b.pessoa_nome ilike '%' || btrim(p_busca) || '%')
     order by b.material_descricao, b.pessoa_nome, b.papel
     limit greatest(least(coalesce(p_limite, 50), 200), 1) offset greatest(coalesce(p_deslocamento, 0), 0);
end $$;
revoke execute on function ilab.listar_qualificacoes(uuid, uuid, text, text, integer, integer) from public, anon;
grant execute on function ilab.listar_qualificacoes(uuid, uuid, text, text, integer, integer) to authenticated;

create function ilab.historico_da_qualificacao(p_qualificacao uuid)
returns table (em timestamptz, tipo text, situacao text, validade date, restricoes text, texto text, assinada boolean, quem text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.qualificacao_fornecedor', 'historico') then
    raise exception 'Você não tem permissão para ver o histórico de qualificações.';
  end if;
  return query
    select h.em, h.tipo, h.situacao, h.validade, h.restricoes, h.texto, h.assinatura_id is not null, coalesce(u.nome, 'Sistema')
      from ilab.qualificacao_historico h left join ilab.usuarios u on u.id = h.usuario_id
     where h.empresa_id = v_emp and h.qualificacao_id = p_qualificacao order by h.id;
end $$;
revoke execute on function ilab.historico_da_qualificacao(uuid) from public, anon;
grant execute on function ilab.historico_da_qualificacao(uuid) to authenticated;

create function ilab.exportar_qualificacoes(p_situacao text default null)
returns table (material_codigo text, material_descricao text, fornecedor text, papel text, situacao text, validade text, restricoes text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.qualificacao_fornecedor', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir ou exportar qualificações.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.material_descricao, x.fornecedor), '[]'::jsonb) into v_n, v_dados
    from (select l.material_codigo, l.material_descricao, l.pessoa_nome as fornecedor,
                 case l.papel when 'fabricante' then 'Fabricante' else 'Fornecedor' end as papel,
                 case l.situacao when 'sem_qualificacao' then 'Sem qualificação' when 'em_avaliacao' then 'Em avaliação'
                   when 'qualificado' then 'Qualificado' when 'condicional' then 'Condicional'
                   when 'desqualificado' then 'Desqualificado' else 'Vencida' end as situacao,
                 coalesce(to_char(l.validade, 'DD/MM/YYYY'), '') as validade, coalesce(l.restricoes, '') as restricoes
            from ilab_interno.qualificacoes_da_empresa(v_emp) l
           where p_situacao is null or l.situacao = p_situacao) x;
  perform ilab_interno.registrar_emissao('qualificacoes_fornecedor', 'exportacao', jsonb_build_object('situacao', p_situacao), v_n);
  return query select t.material_codigo, t.material_descricao, t.fornecedor, t.papel, t.situacao, t.validade, t.restricoes
    from jsonb_to_recordset(v_dados) as t(material_codigo text, material_descricao text, fornecedor text, papel text,
      situacao text, validade text, restricoes text);
end $$;
revoke execute on function ilab.exportar_qualificacoes(text) from public, anon;
grant execute on function ilab.exportar_qualificacoes(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Aviso de validade na Central de Notificações
-- ---------------------------------------------------------------------------
create function ilab_interno.avisos_qualificacao_fornecedor(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language plpgsql stable security definer set search_path = '' as $$
declare v_dias integer := ilab_interno.valor_do_parametro(p_empresa, 'dias_aviso_qualificacao')::integer;
begin
  return query
    select q.id::text, q.validade::text,
           case when q.validade < current_date
                then 'A qualificação de «' || coalesce(nullif(pj.nome_fantasia, ''), pj.razao_social) || '» para «' || m.descricao || '» venceu em ' || to_char(q.validade, 'DD/MM/YYYY') || '.'
                else 'A qualificação de «' || coalesce(nullif(pj.nome_fantasia, ''), pj.razao_social) || '» para «' || m.descricao || '» vence em '
                     || (q.validade - current_date) || ' dia(s) (' || to_char(q.validade, 'DD/MM/YYYY') || ').' end,
           'qualidade/qualificacao-fornecedor',
           case when q.validade < current_date then 'critico' else 'atencao' end,
           q.validade
      from ilab.qualificacoes_fornecedor q
      join ilab.materiais_fornecedores mf on mf.id = q.vinculo_id and mf.empresa_id = q.empresa_id
      join ilab.materiais m on m.id = mf.material_id and m.empresa_id = mf.empresa_id
      join ilab.pessoas_juridicas pj on pj.id = mf.pessoa_juridica_id and pj.empresa_id = mf.empresa_id
     where q.empresa_id = p_empresa and q.situacao in ('qualificado', 'condicional') and q.validade is not null
       and mf.situacao = 'ativo' and m.situacao = 'ativo' and pj.situacao = 'ativo'
       and q.validade <= current_date + greatest(v_dias, 0);
end $$;
revoke execute on function ilab_interno.avisos_qualificacao_fornecedor(uuid) from public, anon, authenticated;

insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('qualificacao_de_fornecedor', 'Qualidade', 'Qualificação de fornecedor vencida ou a vencer',
   'Qualificação vencida ou dentro do prazo de aviso definido em Configuração.',
   'qualidade.qualificacao_fornecedor', 'consultar', 'avisos_qualificacao_fornecedor', 50);

notify pgrst, 'reload schema';
