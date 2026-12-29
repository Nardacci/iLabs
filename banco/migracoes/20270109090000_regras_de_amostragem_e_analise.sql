-- Migração 40: Regras de amostragem e de análise, com versão aprovada (fatia 1 da Onda 2b). Análise AR-REG-01, decisões D-REG-01 a 06 aprovadas em 31/12/2026.
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
--
--  1. regras_amostragem e regras_analise: rascunho, em aprovação, vigente, substituída, descartada; número de versão por regra.
--  2. Só uma regra vigente (e uma aberta) por chave; aprovação por assinatura de pessoa diferente de quem cadastrou; nova versão substitui na mesma transação.
--  3. regra_historico (imutável) e padroes_referencia (lote e validade).
--  4. Funções de acesso, parâmetros e avisos (regra parada em aprovação, padrão de referência a vencer).

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.regra_sequencias (
  empresa_id uuid not null references ilab.empresas (id),
  prefixo    text not null,
  ultimo     integer not null default 0,
  primary key (empresa_id, prefixo)
);

create table ilab.regras_amostragem (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  numero           text not null,
  versao_regra     integer not null default 1 check (versao_regra > 0),
  material_id      uuid not null,
  tipo_analise     text not null check (tipo_analise in ('fisico_quimica', 'microbiologica')),
  criterio         text not null default 'raiz_n_mais_1' check (criterio in ('raiz_n_mais_1', 'quantidade_fixa', 'todos_volumes')),
  quantidade       numeric(18, 4) not null check (quantidade > 0),
  unidade_id       uuid not null,
  tolerancia       numeric(18, 4) not null default 0 check (tolerancia >= 0),
  tipo_tolerancia  text not null default 'percentual' check (tipo_tolerancia in ('percentual', 'absoluto')),
  checklist_id     uuid,
  utensilios       text,
  metodo           text,
  recipiente       text,
  identificacao    text,
  precaucoes       text,
  armazenamento    text,
  limpeza          text,
  situacao         text not null default 'rascunho' check (situacao in ('rascunho', 'em_aprovacao', 'vigente', 'substituida', 'descartada')),
  versao           integer not null default 1,
  cadastrado_por   uuid not null default auth.uid(),
  cadastrado_em    timestamptz not null default now(),
  enviado_em       timestamptz,
  aprovado_por     uuid,
  aprovado_em      timestamptz,
  criado_em        timestamptz not null default now(),
  criado_por       uuid default auth.uid(),
  atualizado_em    timestamptz,
  atualizado_por   uuid,
  unique (id, empresa_id),
  unique (empresa_id, numero, versao_regra),
  check (tipo_tolerancia <> 'percentual' or tolerancia <= 100),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id),
  foreign key (unidade_id, empresa_id) references ilab.unidades_medida (id, empresa_id),
  foreign key (checklist_id, empresa_id) references ilab.checklist_modelos (id, empresa_id)
);
create unique index regras_amostragem_vigente on ilab.regras_amostragem (empresa_id, material_id, tipo_analise) where situacao = 'vigente';
create unique index regras_amostragem_aberta on ilab.regras_amostragem (empresa_id, material_id, tipo_analise) where situacao in ('rascunho', 'em_aprovacao');
create trigger regras_amostragem_carimbo before update on ilab.regras_amostragem
  for each row execute function ilab_interno.carimbar();
create trigger regras_amostragem_auditoria after insert or update on ilab.regras_amostragem
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.regras_analise (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  numero           text not null,
  versao_regra     integer not null default 1 check (versao_regra > 0),
  material_id      uuid not null,
  tipo_analise     text not null check (tipo_analise in ('fisico_quimica', 'microbiologica')),
  ensaio           text not null check (btrim(ensaio) <> '' and char_length(ensaio) <= 120),
  metodo           text,
  tipo_resultado   text not null default 'faixa' check (tipo_resultado in ('faixa', 'conforme')),
  minimo           numeric(18, 6),
  maximo           numeric(18, 6),
  unidade_id       uuid,
  exige_teor       boolean not null default false,
  situacao         text not null default 'rascunho' check (situacao in ('rascunho', 'em_aprovacao', 'vigente', 'substituida', 'descartada')),
  versao           integer not null default 1,
  cadastrado_por   uuid not null default auth.uid(),
  cadastrado_em    timestamptz not null default now(),
  enviado_em       timestamptz,
  aprovado_por     uuid,
  aprovado_em      timestamptz,
  criado_em        timestamptz not null default now(),
  criado_por       uuid default auth.uid(),
  atualizado_em    timestamptz,
  atualizado_por   uuid,
  unique (id, empresa_id),
  unique (empresa_id, numero, versao_regra),
  check (minimo is null or maximo is null or minimo <= maximo),
  check (tipo_resultado <> 'faixa' or (minimo is not null or maximo is not null)),
  check (tipo_resultado <> 'faixa' or unidade_id is not null),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id),
  foreign key (unidade_id, empresa_id) references ilab.unidades_medida (id, empresa_id)
);
create unique index regras_analise_vigente on ilab.regras_analise (empresa_id, material_id, tipo_analise, lower(btrim(ensaio))) where situacao = 'vigente';
create unique index regras_analise_aberta on ilab.regras_analise (empresa_id, material_id, tipo_analise, lower(btrim(ensaio))) where situacao in ('rascunho', 'em_aprovacao');
create trigger regras_analise_carimbo before update on ilab.regras_analise
  for each row execute function ilab_interno.carimbar();
create trigger regras_analise_auditoria after insert or update on ilab.regras_analise
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.regra_historico (
  id             bigint generated always as identity primary key,
  empresa_id     uuid not null references ilab.empresas (id),
  tabela         text not null check (tabela in ('regras_amostragem', 'regras_analise')),
  regra_id       uuid not null,
  de             text,
  para           text not null,
  motivo         text,
  assinatura_id  bigint unique,
  usuario_id     uuid default auth.uid(),
  em             timestamptz not null default now()
);
create index regra_historico_r on ilab.regra_historico (empresa_id, regra_id, em);

create table ilab.padroes_referencia (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  codigo         text not null check (btrim(codigo) <> ''),
  nome           text not null check (btrim(nome) <> ''),
  lote           text not null check (btrim(lote) <> ''),
  validade       date not null,
  fornecedor_id  uuid,
  material_id    uuid,
  ativo          boolean not null default true,
  criado_em      timestamptz not null default now(),
  criado_por     uuid default auth.uid(),
  atualizado_em  timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id),
  unique (empresa_id, codigo, lote),
  foreign key (fornecedor_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id)
);
create trigger padroes_referencia_carimbo before update on ilab.padroes_referencia
  for each row execute function ilab_interno.carimbar();
create trigger padroes_referencia_auditoria after insert or update on ilab.padroes_referencia
  for each row execute function ilab_interno.registrar_auditoria();

create function ilab_interno.bloquear_registro_da_regra() returns trigger
language plpgsql as $$
begin
  raise exception 'Este registro não pode ser alterado nem apagado.';
end $$;
revoke execute on function ilab_interno.bloquear_registro_da_regra() from public, anon, authenticated;
create trigger regra_historico_imutavel before update or delete on ilab.regra_historico
  for each row execute function ilab_interno.bloquear_registro_da_regra();
create trigger regra_historico_sem_truncate before truncate on ilab.regra_historico
  for each statement execute function ilab_interno.bloquear_registro_da_regra();

alter table ilab.regra_sequencias enable row level security;
alter table ilab.regras_amostragem enable row level security;
alter table ilab.regras_analise enable row level security;
alter table ilab.regra_historico enable row level security;
alter table ilab.padroes_referencia enable row level security;
create policy regras_amostragem_sel on ilab.regras_amostragem for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.regras', 'consultar'));
create policy regras_analise_sel on ilab.regras_analise for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.regras', 'consultar'));
create policy regra_historico_sel on ilab.regra_historico for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.regras', 'historico'));
create policy padroes_referencia_sel on ilab.padroes_referencia for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.padroes_referencia', 'consultar'));
grant select on ilab.regras_amostragem, ilab.regras_analise, ilab.regra_historico, ilab.padroes_referencia to authenticated;
revoke all on ilab.regra_sequencias, ilab.regras_amostragem, ilab.regras_analise, ilab.regra_historico, ilab.padroes_referencia from anon;
revoke all on ilab.regra_sequencias from authenticated;
revoke insert, update, delete, truncate on ilab.regras_amostragem, ilab.regras_analise, ilab.regra_historico, ilab.padroes_referencia from authenticated;
grant all on ilab.regra_sequencias, ilab.regras_amostragem, ilab.regras_analise, ilab.regra_historico, ilab.padroes_referencia to service_role;

-- ---------------------------------------------------------------------------
-- 2. Funções de acesso, parâmetros e avisos
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('qualidade.regras', 'Qualidade', 'Regras de amostragem e de análise'),
  ('qualidade.regras_aprovar', 'Qualidade', 'Aprovação das regras de amostragem e de análise'),
  ('qualidade.padroes_referencia', 'Qualidade', 'Padrões de referência');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('qualidade.regras'), ('qualidade.regras_aprovar'), ('qualidade.padroes_referencia')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('horas_aviso_regra_em_aprovacao', 'estoque', 'Qualidade', 'Avisar regra parada em aprovação depois de (horas)',
   'Depois de quantas horas sem decisão a regra enviada para aprovação aparece na Central de Notificações.',
   'inteiro', 1, 720, null, false, '48', null, false, 'Central de Notificações', 300),
  ('dias_aviso_padrao_referencia', 'estoque', 'Qualidade', 'Avisar padrão de referência a vencer em (dias)',
   'Quantos dias antes do vencimento o padrão de referência aparece na Central de Notificações.',
   'inteiro', 1, 365, null, false, '30', null, false, 'Central de Notificações', 310);

create function ilab_interno.avisos_regra_em_aprovacao(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language plpgsql stable security definer set search_path = '' as $$
declare v_horas integer := greatest(ilab_interno.valor_do_parametro(p_empresa, 'horas_aviso_regra_em_aprovacao')::integer, 1);
begin
  return query
    select r.id::text, r.versao::text,
           'A regra ' || r.numero || ' (versão ' || r.versao_regra || ') espera aprovação há ' || (extract(epoch from now() - r.enviado_em) / 3600)::integer || ' hora(s).',
           'qualidade/regras', 'atencao', (r.enviado_em at time zone 'America/Sao_Paulo')::date
      from ilab.regras_amostragem r
     where r.empresa_id = p_empresa and r.situacao = 'em_aprovacao' and r.enviado_em < now() - make_interval(hours => v_horas)
    union all
    select r.id::text, r.versao::text,
           'A regra ' || r.numero || ' (versão ' || r.versao_regra || ') espera aprovação há ' || (extract(epoch from now() - r.enviado_em) / 3600)::integer || ' hora(s).',
           'qualidade/regras', 'atencao', (r.enviado_em at time zone 'America/Sao_Paulo')::date
      from ilab.regras_analise r
     where r.empresa_id = p_empresa and r.situacao = 'em_aprovacao' and r.enviado_em < now() - make_interval(hours => v_horas);
end $$;
revoke execute on function ilab_interno.avisos_regra_em_aprovacao(uuid) from public, anon, authenticated;

create function ilab_interno.avisos_padrao_referencia(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language plpgsql stable security definer set search_path = '' as $$
declare v_dias integer := greatest(ilab_interno.valor_do_parametro(p_empresa, 'dias_aviso_padrao_referencia')::integer, 1);
begin
  return query
    select p.id::text, to_char(p.validade, 'YYYYMMDD'),
           'O padrão ' || p.codigo || ' (lote ' || p.lote || ') ' ||
             case when p.validade < current_date then 'venceu em ' else 'vence em ' end || to_char(p.validade, 'DD/MM/YYYY') || '.',
           'qualidade/padroes-de-referencia',
           case when p.validade < current_date + 7 then 'critico' else 'atencao' end, p.validade
      from ilab.padroes_referencia p
     where p.empresa_id = p_empresa and p.ativo and p.validade <= current_date + v_dias;
end $$;
revoke execute on function ilab_interno.avisos_padrao_referencia(uuid) from public, anon, authenticated;

insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('regra_em_aprovacao', 'Qualidade', 'Regra parada em aprovação',
   'Regra de amostragem ou de análise enviada para aprovação que não foi decidida no prazo definido em Configuração.',
   'qualidade.regras_aprovar', 'consultar', 'avisos_regra_em_aprovacao', 90),
  ('padrao_referencia', 'Qualidade', 'Padrão de referência a vencer',
   'Padrão de referência ativo que vence ou já venceu (prazo de antecedência definido em Configuração).',
   'qualidade.padroes_referencia', 'consultar', 'avisos_padrao_referencia', 100);

-- ---------------------------------------------------------------------------
-- 3. Apoio interno
-- ---------------------------------------------------------------------------
create function ilab_interno.numero_da_regra(p_empresa uuid, p_prefixo text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_n integer;
begin
  insert into ilab.regra_sequencias as s (empresa_id, prefixo, ultimo) values (p_empresa, p_prefixo, 1)
    on conflict (empresa_id, prefixo) do update set ultimo = s.ultimo + 1
    returning s.ultimo into v_n;
  return p_prefixo || '-' || lpad(v_n::text, 6, '0');
end $$;
revoke execute on function ilab_interno.numero_da_regra(uuid, text) from public, anon, authenticated;

create function ilab_interno.validar_tabela_regra(p_tabela text) returns void
language plpgsql immutable as $$
begin
  if p_tabela is null or p_tabela not in ('regras_amostragem', 'regras_analise') then raise exception 'Tipo de regra inválido.'; end if;
end $$;
revoke execute on function ilab_interno.validar_tabela_regra(text) from public, anon, authenticated;

create function ilab_interno.carregar_regra(p_tabela text, p_regra uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r jsonb;
begin
  perform ilab_interno.validar_tabela_regra(p_tabela);
  execute format('select to_jsonb(r) from ilab.%I r where r.id = $1 and r.empresa_id = $2 for update', p_tabela)
    into v_r using p_regra, ilab_interno.empresa_atual();
  if v_r is null then raise exception 'Regra não encontrada.'; end if;
  return v_r;
end $$;
revoke execute on function ilab_interno.carregar_regra(text, uuid) from public, anon, authenticated;

create function ilab_interno.mudar_situacao_regra(p_tabela text, p_regra uuid, p_de text, p_para text, p_motivo text, p_assinatura bigint)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer;
begin
  perform ilab_interno.validar_tabela_regra(p_tabela);
  if not ((p_de = 'rascunho' and p_para in ('em_aprovacao', 'descartada')) or (p_de = 'em_aprovacao' and p_para in ('vigente', 'rascunho'))
          or (p_de = 'vigente' and p_para = 'substituida')) then
    raise exception 'Mudança de situação da regra não permitida: % para %.', p_de, p_para;
  end if;
  execute format('update ilab.%I set situacao = $1, versao = versao + 1,
                    enviado_em = case when $1 = ''em_aprovacao'' then now() else enviado_em end,
                    aprovado_por = case when $1 = ''vigente'' then auth.uid() else aprovado_por end,
                    aprovado_em = case when $1 = ''vigente'' then now() else aprovado_em end
                  where id = $2 and empresa_id = $3 and situacao = $4', p_tabela)
    using p_para, p_regra, v_emp, p_de;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'A regra mudou desde que você abriu a tela. Atualize e confira.'; end if;
  insert into ilab.regra_historico (empresa_id, tabela, regra_id, de, para, motivo, assinatura_id)
    values (v_emp, p_tabela, p_regra, p_de, p_para, p_motivo, p_assinatura);
end $$;
revoke execute on function ilab_interno.mudar_situacao_regra(text, uuid, text, text, text, bigint) from public, anon, authenticated;

create function ilab_interno.assinatura_da_regra(p_tabela text, p_regra uuid, p_depois_de timestamptz) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = p_tabela
     and s.registro_id = p_regra::text and s.significado = 'aprovador'
     and s.assinado_em >= now() - interval '10 minutes' and s.assinado_em >= p_depois_de
     and not exists (select 1 from ilab.regra_historico h where h.assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;
revoke execute on function ilab_interno.assinatura_da_regra(text, uuid, timestamptz) from public, anon, authenticated;

create function ilab_interno.checklist_ativo(p_checklist uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from ilab.checklist_modelos c where c.id = p_checklist and c.empresa_id = ilab_interno.empresa_atual() and c.ativo)
$$;
revoke execute on function ilab_interno.checklist_ativo(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Regra de amostragem
-- ---------------------------------------------------------------------------
create function ilab.salvar_regra_amostragem(p_id uuid, p_versao integer, p_material uuid, p_tipo_analise text, p_criterio text,
  p_quantidade numeric, p_unidade uuid, p_tolerancia numeric, p_tipo_tolerancia text, p_checklist uuid,
  p_utensilios text default null, p_metodo text default null, p_recipiente text default null, p_identificacao text default null,
  p_precaucoes text default null, p_armazenamento text default null, p_limpeza text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_id uuid; r ilab.regras_amostragem; v_sit text;
  n text := null;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.regras', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para cadastrar regras.';
  end if;
  if not exists (select 1 from ilab.materiais m where m.id = p_material and m.empresa_id = v_emp and m.situacao = 'ativo') then
    raise exception 'Material não encontrado ou inativo.';
  end if;
  if p_tipo_analise is null or p_tipo_analise not in ('fisico_quimica', 'microbiologica') then raise exception 'Tipo de análise inválido.'; end if;
  if p_criterio is null or p_criterio not in ('raiz_n_mais_1', 'quantidade_fixa', 'todos_volumes') then raise exception 'Critério de amostragem inválido.'; end if;
  if p_quantidade is null or p_quantidade <= 0 or p_unidade is null or p_tolerancia is null or p_tolerancia < 0
     or p_tipo_tolerancia is null or p_tipo_tolerancia not in ('percentual', 'absoluto')
     or (p_tipo_tolerancia = 'percentual' and p_tolerancia > 100)
     or not exists (select 1 from ilab.unidades_medida u where u.id = p_unidade and u.empresa_id = v_emp) then
    raise exception 'Informe quantidade maior que zero, tolerância válida e a unidade.';
  end if;
  if p_checklist is not null and not ilab_interno.checklist_ativo(p_checklist) then
    raise exception 'O modelo de checklist está inativo ou não existe.';
  end if;
  select r2.situacao into v_sit from ilab.regras_amostragem r2
   where r2.empresa_id = v_emp and r2.material_id = p_material and r2.tipo_analise = p_tipo_analise
     and r2.situacao in ('vigente', 'rascunho', 'em_aprovacao')
     and (p_id is null or (r2.id <> p_id and r2.numero <> (select r3.numero from ilab.regras_amostragem r3 where r3.id = p_id and r3.empresa_id = v_emp))) limit 1;
  if v_sit is not null then
    raise exception 'Já existe uma regra igual (situação: %). Crie uma nova versão em vez de uma nova regra.', v_sit;
  end if;
  if p_id is null then
    insert into ilab.regras_amostragem (empresa_id, numero, material_id, tipo_analise, criterio, quantidade, unidade_id, tolerancia, tipo_tolerancia,
        checklist_id, utensilios, metodo, recipiente, identificacao, precaucoes, armazenamento, limpeza)
      values (v_emp, ilab_interno.numero_da_regra(v_emp, 'RAM'), p_material, p_tipo_analise, p_criterio, p_quantidade, p_unidade, p_tolerancia, p_tipo_tolerancia,
        p_checklist, nullif(btrim(coalesce(p_utensilios, '')), ''), nullif(btrim(coalesce(p_metodo, '')), ''), nullif(btrim(coalesce(p_recipiente, '')), ''),
        nullif(btrim(coalesce(p_identificacao, '')), ''), nullif(btrim(coalesce(p_precaucoes, '')), ''), nullif(btrim(coalesce(p_armazenamento, '')), ''),
        nullif(btrim(coalesce(p_limpeza, '')), ''))
      returning id into v_id;
    insert into ilab.regra_historico (empresa_id, tabela, regra_id, de, para, motivo) values (v_emp, 'regras_amostragem', v_id, null, 'rascunho', 'Regra cadastrada');
  else
    select * into r from ilab.regras_amostragem where id = p_id and empresa_id = v_emp for update;
    if not found then raise exception 'Regra não encontrada.'; end if;
    if r.versao is distinct from p_versao then raise exception 'A regra mudou desde que você abriu a tela. Atualize e confira.'; end if;
    if r.situacao <> 'rascunho' then raise exception 'Só uma regra em rascunho pode ser editada ou descartada.'; end if;
    update ilab.regras_amostragem set material_id = p_material, tipo_analise = p_tipo_analise, criterio = p_criterio, quantidade = p_quantidade,
           unidade_id = p_unidade, tolerancia = p_tolerancia, tipo_tolerancia = p_tipo_tolerancia, checklist_id = p_checklist,
           utensilios = nullif(btrim(coalesce(p_utensilios, '')), ''), metodo = nullif(btrim(coalesce(p_metodo, '')), ''),
           recipiente = nullif(btrim(coalesce(p_recipiente, '')), ''), identificacao = nullif(btrim(coalesce(p_identificacao, '')), ''),
           precaucoes = nullif(btrim(coalesce(p_precaucoes, '')), ''), armazenamento = nullif(btrim(coalesce(p_armazenamento, '')), ''),
           limpeza = nullif(btrim(coalesce(p_limpeza, '')), ''), versao = versao + 1
     where id = p_id and empresa_id = v_emp;
    v_id := p_id;
  end if;
  return v_id;
end $$;
revoke execute on function ilab.salvar_regra_amostragem(uuid, integer, uuid, text, text, numeric, uuid, numeric, text, uuid, text, text, text, text, text, text, text) from public, anon;
grant execute on function ilab.salvar_regra_amostragem(uuid, integer, uuid, text, text, numeric, uuid, numeric, text, uuid, text, text, text, text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Regra de análise
-- ---------------------------------------------------------------------------
create function ilab.salvar_regra_analise(p_id uuid, p_versao integer, p_material uuid, p_tipo_analise text, p_ensaio text,
  p_tipo_resultado text, p_minimo numeric, p_maximo numeric, p_unidade uuid, p_exige_teor boolean, p_metodo text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_id uuid; r ilab.regras_analise; v_sit text;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.regras', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para cadastrar regras.';
  end if;
  if not exists (select 1 from ilab.materiais m where m.id = p_material and m.empresa_id = v_emp and m.situacao = 'ativo') then
    raise exception 'Material não encontrado ou inativo.';
  end if;
  if p_tipo_analise is null or p_tipo_analise not in ('fisico_quimica', 'microbiologica') then raise exception 'Tipo de análise inválido.'; end if;
  if nullif(btrim(coalesce(p_ensaio, '')), '') is null then raise exception 'Informe o nome do ensaio.'; end if;
  if p_tipo_resultado is null or p_tipo_resultado not in ('faixa', 'conforme') then raise exception 'Tipo de resultado inválido.'; end if;
  if p_tipo_resultado = 'faixa' then
    if p_minimo is null and p_maximo is null or (p_minimo is not null and p_maximo is not null and p_minimo > p_maximo) then
      raise exception 'O limite mínimo não pode ser maior que o máximo, e uma faixa precisa de pelo menos um limite.';
    end if;
    if p_unidade is null or not exists (select 1 from ilab.unidades_medida u where u.id = p_unidade and u.empresa_id = v_emp) then
      raise exception 'Informe quantidade maior que zero, tolerância válida e a unidade.';
    end if;
  else
    p_minimo := null; p_maximo := null;
    if p_unidade is not null and not exists (select 1 from ilab.unidades_medida u where u.id = p_unidade and u.empresa_id = v_emp) then
      raise exception 'Informe quantidade maior que zero, tolerância válida e a unidade.';
    end if;
  end if;
  select r2.situacao into v_sit from ilab.regras_analise r2
   where r2.empresa_id = v_emp and r2.material_id = p_material and r2.tipo_analise = p_tipo_analise
     and lower(btrim(r2.ensaio)) = lower(btrim(p_ensaio))
     and r2.situacao in ('vigente', 'rascunho', 'em_aprovacao')
     and (p_id is null or (r2.id <> p_id and r2.numero <> (select r3.numero from ilab.regras_analise r3 where r3.id = p_id and r3.empresa_id = v_emp))) limit 1;
  if v_sit is not null then
    raise exception 'Já existe uma regra igual (situação: %). Crie uma nova versão em vez de uma nova regra.', v_sit;
  end if;
  if p_id is null then
    insert into ilab.regras_analise (empresa_id, numero, material_id, tipo_analise, ensaio, metodo, tipo_resultado, minimo, maximo, unidade_id, exige_teor)
      values (v_emp, ilab_interno.numero_da_regra(v_emp, 'RAN'), p_material, p_tipo_analise, btrim(p_ensaio), nullif(btrim(coalesce(p_metodo, '')), ''),
              p_tipo_resultado, p_minimo, p_maximo, p_unidade, coalesce(p_exige_teor, false))
      returning id into v_id;
    insert into ilab.regra_historico (empresa_id, tabela, regra_id, de, para, motivo) values (v_emp, 'regras_analise', v_id, null, 'rascunho', 'Regra cadastrada');
  else
    select * into r from ilab.regras_analise where id = p_id and empresa_id = v_emp for update;
    if not found then raise exception 'Regra não encontrada.'; end if;
    if r.versao is distinct from p_versao then raise exception 'A regra mudou desde que você abriu a tela. Atualize e confira.'; end if;
    if r.situacao <> 'rascunho' then raise exception 'Só uma regra em rascunho pode ser editada ou descartada.'; end if;
    update ilab.regras_analise set material_id = p_material, tipo_analise = p_tipo_analise, ensaio = btrim(p_ensaio),
           metodo = nullif(btrim(coalesce(p_metodo, '')), ''), tipo_resultado = p_tipo_resultado, minimo = p_minimo, maximo = p_maximo,
           unidade_id = p_unidade, exige_teor = coalesce(p_exige_teor, false), versao = versao + 1
     where id = p_id and empresa_id = v_emp;
    v_id := p_id;
  end if;
  return v_id;
end $$;
revoke execute on function ilab.salvar_regra_analise(uuid, integer, uuid, text, text, text, numeric, numeric, uuid, boolean, text) from public, anon;
grant execute on function ilab.salvar_regra_analise(uuid, integer, uuid, text, text, text, numeric, numeric, uuid, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Caminho da regra: enviar, aprovar, devolver, descartar, nova versão
-- ---------------------------------------------------------------------------
create function ilab.enviar_regra(p_tabela text, p_regra uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); r jsonb;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.regras', 'alterar') then
    raise exception 'Você não tem permissão para enviar regras para aprovação.';
  end if;
  r := ilab_interno.carregar_regra(p_tabela, p_regra);
  if (r ->> 'versao')::integer is distinct from p_versao then raise exception 'A regra mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if r ->> 'situacao' <> 'rascunho' then raise exception 'Só uma regra em rascunho pode ser editada ou descartada.'; end if;
  if p_tabela = 'regras_amostragem' and (r ->> 'checklist_id') is not null and not ilab_interno.checklist_ativo((r ->> 'checklist_id')::uuid) then
    raise exception 'O modelo de checklist está inativo ou não existe.';
  end if;
  perform ilab_interno.mudar_situacao_regra(p_tabela, p_regra, 'rascunho', 'em_aprovacao', 'Enviada para aprovação', null);
end $$;
revoke execute on function ilab.enviar_regra(text, uuid, integer) from public, anon;
grant execute on function ilab.enviar_regra(text, uuid, integer) to authenticated;

create function ilab.aprovar_regra(p_tabela text, p_regra uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); r jsonb; v_ass bigint; v_ant uuid;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.regras_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para aprovar regras.';
  end if;
  r := ilab_interno.carregar_regra(p_tabela, p_regra);
  if (r ->> 'versao')::integer is distinct from p_versao then raise exception 'A regra mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if r ->> 'situacao' <> 'em_aprovacao' then raise exception 'Só se aprova uma regra enviada para aprovação (situação atual: %).', r ->> 'situacao'; end if;
  if (r ->> 'cadastrado_por')::uuid = auth.uid() then raise exception 'Quem cadastrou a regra não pode aprová-la.'; end if;
  v_ass := ilab_interno.assinatura_da_regra(p_tabela, p_regra, (r ->> 'enviado_em')::timestamptz);
  if v_ass is null then raise exception 'Assine com a sua senha antes de aprovar.'; end if;
  -- a versão vigente anterior da mesma chave vira substituída, na mesma transação
  if p_tabela = 'regras_amostragem' then
    select x.id into v_ant from ilab.regras_amostragem x
     where x.empresa_id = v_emp and x.material_id = (r ->> 'material_id')::uuid and x.tipo_analise = r ->> 'tipo_analise' and x.situacao = 'vigente';
  else
    select x.id into v_ant from ilab.regras_analise x
     where x.empresa_id = v_emp and x.material_id = (r ->> 'material_id')::uuid and x.tipo_analise = r ->> 'tipo_analise'
       and lower(btrim(x.ensaio)) = lower(btrim(r ->> 'ensaio')) and x.situacao = 'vigente';
  end if;
  if v_ant is not null then
    perform ilab_interno.mudar_situacao_regra(p_tabela, v_ant, 'vigente', 'substituida', 'Substituída pela versão ' || (r ->> 'versao_regra'), null);
  end if;
  perform ilab_interno.mudar_situacao_regra(p_tabela, p_regra, 'em_aprovacao', 'vigente', 'Aprovada com assinatura', v_ass);
end $$;
revoke execute on function ilab.aprovar_regra(text, uuid, integer) from public, anon;
grant execute on function ilab.aprovar_regra(text, uuid, integer) to authenticated;

create function ilab.devolver_regra(p_tabela text, p_regra uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); r jsonb; v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.regras_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para devolver regras.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  r := ilab_interno.carregar_regra(p_tabela, p_regra);
  if (r ->> 'versao')::integer is distinct from p_versao then raise exception 'A regra mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if r ->> 'situacao' <> 'em_aprovacao' then raise exception 'Só se devolve uma regra enviada para aprovação (situação atual: %).', r ->> 'situacao'; end if;
  perform ilab_interno.mudar_situacao_regra(p_tabela, p_regra, 'em_aprovacao', 'rascunho', v_mot, null);
end $$;
revoke execute on function ilab.devolver_regra(text, uuid, integer, text) from public, anon;
grant execute on function ilab.devolver_regra(text, uuid, integer, text) to authenticated;

create function ilab.descartar_regra(p_tabela text, p_regra uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); r jsonb; v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.regras', 'alterar') then
    raise exception 'Você não tem permissão para descartar regras.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  r := ilab_interno.carregar_regra(p_tabela, p_regra);
  if (r ->> 'versao')::integer is distinct from p_versao then raise exception 'A regra mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if r ->> 'situacao' <> 'rascunho' then raise exception 'Só uma regra em rascunho pode ser editada ou descartada.'; end if;
  perform ilab_interno.mudar_situacao_regra(p_tabela, p_regra, 'rascunho', 'descartada', v_mot, null);
end $$;
revoke execute on function ilab.descartar_regra(text, uuid, integer, text) from public, anon;
grant execute on function ilab.descartar_regra(text, uuid, integer, text) to authenticated;

create function ilab.nova_versao_regra(p_tabela text, p_regra uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); r jsonb; v_id uuid; v_max integer;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.regras', 'incluir') then
    raise exception 'Você não tem permissão para criar versões de regras.';
  end if;
  r := ilab_interno.carregar_regra(p_tabela, p_regra);
  if r ->> 'situacao' <> 'vigente' then raise exception 'Só se cria nova versão a partir da regra vigente (situação atual: %).', r ->> 'situacao'; end if;
  if p_tabela = 'regras_amostragem' then
    if exists (select 1 from ilab.regras_amostragem x where x.empresa_id = v_emp and x.material_id = (r ->> 'material_id')::uuid
                 and x.tipo_analise = r ->> 'tipo_analise' and x.situacao in ('rascunho', 'em_aprovacao')) then
      raise exception 'Já existe uma regra igual (situação: em andamento). Crie uma nova versão em vez de uma nova regra.';
    end if;
    select max(x.versao_regra) into v_max from ilab.regras_amostragem x where x.empresa_id = v_emp and x.numero = r ->> 'numero';
    insert into ilab.regras_amostragem (empresa_id, numero, versao_regra, material_id, tipo_analise, criterio, quantidade, unidade_id, tolerancia, tipo_tolerancia,
        checklist_id, utensilios, metodo, recipiente, identificacao, precaucoes, armazenamento, limpeza)
      select empresa_id, numero, v_max + 1, material_id, tipo_analise, criterio, quantidade, unidade_id, tolerancia, tipo_tolerancia,
             checklist_id, utensilios, metodo, recipiente, identificacao, precaucoes, armazenamento, limpeza
        from ilab.regras_amostragem where id = p_regra and empresa_id = v_emp returning id into v_id;
  else
    if exists (select 1 from ilab.regras_analise x where x.empresa_id = v_emp and x.material_id = (r ->> 'material_id')::uuid
                 and x.tipo_analise = r ->> 'tipo_analise' and lower(btrim(x.ensaio)) = lower(btrim(r ->> 'ensaio'))
                 and x.situacao in ('rascunho', 'em_aprovacao')) then
      raise exception 'Já existe uma regra igual (situação: em andamento). Crie uma nova versão em vez de uma nova regra.';
    end if;
    select max(x.versao_regra) into v_max from ilab.regras_analise x where x.empresa_id = v_emp and x.numero = r ->> 'numero';
    insert into ilab.regras_analise (empresa_id, numero, versao_regra, material_id, tipo_analise, ensaio, metodo, tipo_resultado, minimo, maximo, unidade_id, exige_teor)
      select empresa_id, numero, v_max + 1, material_id, tipo_analise, ensaio, metodo, tipo_resultado, minimo, maximo, unidade_id, exige_teor
        from ilab.regras_analise where id = p_regra and empresa_id = v_emp returning id into v_id;
  end if;
  insert into ilab.regra_historico (empresa_id, tabela, regra_id, de, para, motivo)
    values (v_emp, p_tabela, v_id, null, 'rascunho', 'Nova versão criada a partir da versão ' || (r ->> 'versao_regra'));
  return v_id;
end $$;
revoke execute on function ilab.nova_versao_regra(text, uuid) from public, anon;
grant execute on function ilab.nova_versao_regra(text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Consultas
-- ---------------------------------------------------------------------------
create function ilab.listar_regras(p_tabela text, p_situacao text default null, p_material uuid default null, p_busca text default null,
                                   p_limite integer default 50, p_deslocamento integer default 0)
returns table (id uuid, numero text, versao_regra integer, material text, tipo_analise text, resumo text, situacao text, versao integer,
               cadastrado_por text, parado_horas integer, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.regras', 'consultar') then
    raise exception 'Você não tem permissão para consultar regras.';
  end if;
  perform ilab_interno.validar_tabela_regra(p_tabela);
  if p_situacao is not null and p_situacao not in ('rascunho', 'em_aprovacao', 'vigente', 'substituida', 'descartada') then raise exception 'Situação inválida.'; end if;
  if p_tabela = 'regras_amostragem' then
    return query
      with b as (
        select r.id, r.numero, r.versao_regra, m.codigo || ' · ' || m.descricao as material, r.tipo_analise,
               case r.criterio when 'raiz_n_mais_1' then 'Raiz de N + 1' when 'todos_volumes' then 'Todos os volumes' else 'Quantidade fixa' end
                 || ' · ' || r.quantidade::text || ' ' || u.sigla as resumo,
               r.situacao, r.versao, us.nome as cadastrado_por,
               case when r.situacao = 'em_aprovacao' then (extract(epoch from now() - r.enviado_em) / 3600)::integer else 0 end as parado
          from ilab.regras_amostragem r
          join ilab.materiais m on m.id = r.material_id and m.empresa_id = r.empresa_id
          join ilab.unidades_medida u on u.id = r.unidade_id and u.empresa_id = r.empresa_id
          left join ilab.usuarios us on us.id = r.cadastrado_por
         where r.empresa_id = v_emp and (p_material is null or r.material_id = p_material))
      select b.id, b.numero, b.versao_regra, b.material, b.tipo_analise, b.resumo, b.situacao, b.versao, b.cadastrado_por, b.parado, count(*) over ()
        from b
       where (p_situacao is null or b.situacao = p_situacao)
         and (p_busca is null or btrim(p_busca) = '' or b.numero ilike '%' || btrim(p_busca) || '%' or b.material ilike '%' || btrim(p_busca) || '%')
       order by b.material, b.numero, b.versao_regra desc
       limit greatest(least(coalesce(p_limite, 50), 200), 1) offset greatest(coalesce(p_deslocamento, 0), 0);
  else
    return query
      with b as (
        select r.id, r.numero, r.versao_regra, m.codigo || ' · ' || m.descricao as material, r.tipo_analise,
               r.ensaio || ': ' || case r.tipo_resultado when 'conforme' then 'conforme / não conforme'
                 else coalesce(r.minimo::text, '—') || ' a ' || coalesce(r.maximo::text, '—') || ' ' || coalesce(u.sigla, '') end as resumo,
               r.situacao, r.versao, us.nome as cadastrado_por,
               case when r.situacao = 'em_aprovacao' then (extract(epoch from now() - r.enviado_em) / 3600)::integer else 0 end as parado
          from ilab.regras_analise r
          join ilab.materiais m on m.id = r.material_id and m.empresa_id = r.empresa_id
          left join ilab.unidades_medida u on u.id = r.unidade_id and u.empresa_id = r.empresa_id
          left join ilab.usuarios us on us.id = r.cadastrado_por
         where r.empresa_id = v_emp and (p_material is null or r.material_id = p_material))
      select b.id, b.numero, b.versao_regra, b.material, b.tipo_analise, b.resumo, b.situacao, b.versao, b.cadastrado_por, b.parado, count(*) over ()
        from b
       where (p_situacao is null or b.situacao = p_situacao)
         and (p_busca is null or btrim(p_busca) = '' or b.numero ilike '%' || btrim(p_busca) || '%' or b.material ilike '%' || btrim(p_busca) || '%'
              or b.resumo ilike '%' || btrim(p_busca) || '%')
       order by b.material, b.numero, b.versao_regra desc
       limit greatest(least(coalesce(p_limite, 50), 200), 1) offset greatest(coalesce(p_deslocamento, 0), 0);
  end if;
end $$;
revoke execute on function ilab.listar_regras(text, text, uuid, text, integer, integer) from public, anon;
grant execute on function ilab.listar_regras(text, text, uuid, text, integer, integer) to authenticated;

create function ilab.detalhe_da_regra(p_tabela text, p_regra uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_r jsonb;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.regras', 'consultar') then
    raise exception 'Você não tem permissão para consultar regras.';
  end if;
  perform ilab_interno.validar_tabela_regra(p_tabela);
  execute format('select to_jsonb(r) from ilab.%I r where r.id = $1 and r.empresa_id = $2', p_tabela) into v_r using p_regra, v_emp;
  if v_r is null then raise exception 'Regra não encontrada.'; end if;
  return v_r || jsonb_build_object(
    'material_nome', (select m.codigo || ' · ' || m.descricao from ilab.materiais m where m.id = (v_r ->> 'material_id')::uuid and m.empresa_id = v_emp),
    'unidade_sigla', (select u.sigla from ilab.unidades_medida u where u.id = nullif(v_r ->> 'unidade_id', '')::uuid and u.empresa_id = v_emp),
    'checklist_nome', (select c.nome from ilab.checklist_modelos c where c.id = nullif(v_r ->> 'checklist_id', '')::uuid and c.empresa_id = v_emp),
    'cadastrado_por_nome', (select u.nome from ilab.usuarios u where u.id = (v_r ->> 'cadastrado_por')::uuid),
    'aprovado_por_nome', (select u.nome from ilab.usuarios u where u.id = nullif(v_r ->> 'aprovado_por', '')::uuid));
end $$;
revoke execute on function ilab.detalhe_da_regra(text, uuid) from public, anon;
grant execute on function ilab.detalhe_da_regra(text, uuid) to authenticated;

create function ilab.historico_da_regra(p_tabela text, p_regra uuid)
returns table (em timestamptz, de text, para text, motivo text, assinada boolean, quem text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.regras', 'historico') then
    raise exception 'Você não tem permissão para ver o histórico de regras.';
  end if;
  perform ilab_interno.validar_tabela_regra(p_tabela);
  return query
    select h.em, h.de, h.para, h.motivo, h.assinatura_id is not null, coalesce(u.nome, 'Sistema')
      from ilab.regra_historico h left join ilab.usuarios u on u.id = h.usuario_id
     where h.empresa_id = v_emp and h.tabela = p_tabela and h.regra_id = p_regra order by h.id;
end $$;
revoke execute on function ilab.historico_da_regra(text, uuid) from public, anon;
grant execute on function ilab.historico_da_regra(text, uuid) to authenticated;

create function ilab.regra_vigente(p_tabela text, p_material uuid, p_tipo_analise text)
returns table (id uuid, numero text, versao_regra integer)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.regras', 'consultar') then
    raise exception 'Você não tem permissão para consultar regras.';
  end if;
  perform ilab_interno.validar_tabela_regra(p_tabela);
  return query execute format('select r.id, r.numero, r.versao_regra from ilab.%I r where r.empresa_id = $1 and r.material_id = $2 and r.tipo_analise = $3 and r.situacao = ''vigente'' order by r.numero', p_tabela)
    using v_emp, p_material, p_tipo_analise;
end $$;
revoke execute on function ilab.regra_vigente(text, uuid, text) from public, anon;
grant execute on function ilab.regra_vigente(text, uuid, text) to authenticated;

create function ilab.exportar_regras(p_tabela text, p_situacao text default null)
returns table (numero text, versao_regra text, material text, tipo_analise text, resumo text, situacao text, cadastrado_em text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.regras', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir ou exportar regras.';
  end if;
  perform ilab_interno.validar_tabela_regra(p_tabela);
  if p_situacao is not null and p_situacao not in ('rascunho', 'em_aprovacao', 'vigente', 'substituida', 'descartada') then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.numero, x.versao_regra), '[]'::jsonb) into v_n, v_dados
    from (select l.numero, l.versao_regra::text as versao_regra, l.material,
                 case l.tipo_analise when 'fisico_quimica' then 'Físico-química' else 'Microbiológica' end as tipo_analise, l.resumo,
                 case l.situacao when 'rascunho' then 'Rascunho' when 'em_aprovacao' then 'Em aprovação' when 'vigente' then 'Vigente'
                   when 'substituida' then 'Substituída' else 'Descartada' end as situacao,
                 to_char(c.quando at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') as cadastrado_em
            from ilab.listar_regras(p_tabela, p_situacao, null, null, 200, 0) l
            join (select ra.id as rid, ra.cadastrado_em as quando from ilab.regras_amostragem ra union all select rn.id, rn.cadastrado_em from ilab.regras_analise rn) c on c.rid = l.id) x;
  perform ilab_interno.registrar_emissao(p_tabela, 'exportacao', jsonb_build_object('situacao', p_situacao), v_n);
  return query select t.numero, t.versao_regra, t.material, t.tipo_analise, t.resumo, t.situacao, t.cadastrado_em
    from jsonb_to_recordset(v_dados) as t(numero text, versao_regra text, material text, tipo_analise text, resumo text, situacao text, cadastrado_em text);
end $$;
revoke execute on function ilab.exportar_regras(text, text) from public, anon;
grant execute on function ilab.exportar_regras(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Padrões de referência
-- ---------------------------------------------------------------------------
create function ilab_interno.padrao_impedimento(p_padrao uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare p ilab.padroes_referencia;
begin
  select * into p from ilab.padroes_referencia where id = p_padrao and empresa_id = ilab_interno.empresa_atual();
  if not found then return 'Padrão de referência não encontrado.'; end if;
  if not p.ativo then return 'Padrão de referência inativo.'; end if;
  if p.validade < current_date then return 'Padrão de referência vencido em ' || to_char(p.validade, 'DD/MM/YYYY') || ': não pode ser usado.'; end if;
  return null;
end $$;
revoke execute on function ilab_interno.padrao_impedimento(uuid) from public, anon, authenticated;

create function ilab.salvar_padrao_referencia(p_id uuid, p_codigo text, p_nome text, p_lote text, p_validade date, p_fornecedor uuid,
                                              p_material uuid, p_ativo boolean, p_motivo text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_id uuid;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.padroes_referencia', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para cadastrar padrões de referência.';
  end if;
  if nullif(btrim(coalesce(p_codigo, '')), '') is null or nullif(btrim(coalesce(p_nome, '')), '') is null
     or nullif(btrim(coalesce(p_lote, '')), '') is null or p_validade is null then
    raise exception 'Informe o código, o nome, o lote e a validade do padrão.';
  end if;
  if p_fornecedor is not null and not exists (select 1 from ilab.pessoas_juridicas f where f.id = p_fornecedor and f.empresa_id = v_emp) then
    raise exception 'Fornecedor não encontrado.';
  end if;
  if p_material is not null and not exists (select 1 from ilab.materiais m where m.id = p_material and m.empresa_id = v_emp) then
    raise exception 'Material não encontrado ou inativo.';
  end if;
  if p_id is null then
    if p_validade < current_date then raise exception 'Padrão de referência vencido em %: não pode ser cadastrado.', to_char(p_validade, 'DD/MM/YYYY'); end if;
    insert into ilab.padroes_referencia (empresa_id, codigo, nome, lote, validade, fornecedor_id, material_id, ativo)
      values (v_emp, btrim(p_codigo), btrim(p_nome), btrim(p_lote), p_validade, p_fornecedor, p_material, coalesce(p_ativo, true)) returning id into v_id;
  else
    perform ilab_interno.definir_motivo(ilab_interno.exigir_motivo(p_motivo));
    update ilab.padroes_referencia set codigo = btrim(p_codigo), nome = btrim(p_nome), lote = btrim(p_lote), validade = p_validade,
           fornecedor_id = p_fornecedor, material_id = p_material, ativo = coalesce(p_ativo, ativo)
     where id = p_id and empresa_id = v_emp returning id into v_id;
    if v_id is null then raise exception 'Padrão de referência não encontrado.'; end if;
  end if;
  return v_id;
exception when unique_violation then
  raise exception 'Padrão de referência vencido ou lote já cadastrado para este padrão.';
end $$;
revoke execute on function ilab.salvar_padrao_referencia(uuid, text, text, text, date, uuid, uuid, boolean, text) from public, anon;
grant execute on function ilab.salvar_padrao_referencia(uuid, text, text, text, date, uuid, uuid, boolean, text) to authenticated;

create function ilab.listar_padroes_referencia(p_somente_ativos boolean default false, p_busca text default null)
returns table (id uuid, codigo text, nome text, lote text, validade date, fornecedor text, material text, ativo boolean, dias_restantes integer, vencido boolean, fornecedor_id uuid, material_id uuid)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.padroes_referencia', 'consultar') then
    raise exception 'Você não tem permissão para consultar padrões de referência.';
  end if;
  return query
    select p.id, p.codigo, p.nome, p.lote, p.validade, coalesce(nullif(f.nome_fantasia, ''), f.razao_social),
           m.codigo || ' · ' || m.descricao, p.ativo, (p.validade - current_date), p.validade < current_date, p.fornecedor_id, p.material_id
      from ilab.padroes_referencia p
      left join ilab.pessoas_juridicas f on f.id = p.fornecedor_id and f.empresa_id = p.empresa_id
      left join ilab.materiais m on m.id = p.material_id and m.empresa_id = p.empresa_id
     where p.empresa_id = v_emp and (not p_somente_ativos or p.ativo)
       and (p_busca is null or btrim(p_busca) = '' or p.codigo ilike '%' || btrim(p_busca) || '%' or p.nome ilike '%' || btrim(p_busca) || '%' or p.lote ilike '%' || btrim(p_busca) || '%')
     order by p.validade, p.codigo;
end $$;
revoke execute on function ilab.listar_padroes_referencia(boolean, text) from public, anon;
grant execute on function ilab.listar_padroes_referencia(boolean, text) to authenticated;

notify pgrst, 'reload schema';
