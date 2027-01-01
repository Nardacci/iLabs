-- Migração 62: Estabilidade do produto acabado (AR-ETB-01, decisões D-ETB-01 a 08 aprovadas em 31/12/2026).
-- APLICADA em 01/01/2027, com autorização do responsável. Testes: banco/testes/testes_estabilidade.mjs.
--
-- Protocolo versionado e aprovado com assinatura; estudo aberto sobre lote liberado de produto acabado; cada tempo vira
-- uma coleta de resultados (gerada por botão, na janela da data); o banco classifica dentro ou fora da especificação;
-- resultado fora RETÉM o estudo até a investigação assinada; interromper e concluir com assinatura.
-- CORREÇÃO da análise: os tempos NÃO reaproveitam a "análise" do CQ (ela exige solicitação e mexe na situação do lote,
-- que aqui já está aprovado). Cada tempo guarda os próprios resultados (tabela estudo_resultados): 5 tabelas, não 4.

-- 1. Tabelas
create table ilab.protocolos_estabilidade (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  numero           text not null,
  versao_protocolo integer not null default 1 check (versao_protocolo > 0),
  material_id      uuid not null,
  tipo_estudo      text not null check (tipo_estudo in ('acelerado', 'longa_duracao', 'acompanhamento', 'prateleira')),
  condicao         text not null check (char_length(btrim(condicao)) between 3 and 300),
  num_lotes        integer not null default 1 check (num_lotes between 1 and 50),
  criterios        text check (criterios is null or char_length(criterios) <= 2000),
  tempos_dias      integer[] not null,
  ensaios          jsonb not null,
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
  unique (empresa_id, numero, versao_protocolo),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id)
);
create unique index protocolos_estabilidade_um_vigente on ilab.protocolos_estabilidade (empresa_id, material_id, tipo_estudo) where situacao = 'vigente';
create trigger protocolos_estabilidade_carimbo before update on ilab.protocolos_estabilidade
  for each row execute function ilab_interno.carimbar();
create trigger protocolos_estabilidade_auditoria after insert or update on ilab.protocolos_estabilidade
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.estudos_estabilidade (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references ilab.empresas (id),
  numero              text not null,
  protocolo_id        uuid not null,
  lote_id             uuid not null,
  material_id         uuid not null,
  camara_id           uuid,
  quantidade_reservada numeric(18, 4) not null check (quantidade_reservada > 0),
  data_inicio         date not null,
  situacao            text not null default 'em_andamento' check (situacao in ('em_andamento', 'retido', 'concluido', 'interrompido')),
  resultado_final     text check (resultado_final in ('aprovado', 'reprovado')),
  temperatura         numeric(6, 2),
  conclusao           text,
  encerrado_em        timestamptz,
  encerrado_por       uuid,
  assinatura_id       bigint,
  versao              integer not null default 1,
  aberto_por          uuid not null default auth.uid(),
  criado_em           timestamptz not null default now(),
  criado_por          uuid default auth.uid(),
  atualizado_em       timestamptz,
  atualizado_por      uuid,
  unique (id, empresa_id),
  unique (empresa_id, numero),
  foreign key (protocolo_id, empresa_id) references ilab.protocolos_estabilidade (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id),
  foreign key (camara_id, empresa_id) references ilab.bens (id, empresa_id)
);
create unique index estudos_estabilidade_um_por_lote on ilab.estudos_estabilidade (empresa_id, lote_id, protocolo_id) where situacao <> 'interrompido';
create index estudos_estabilidade_situacao on ilab.estudos_estabilidade (empresa_id, situacao, data_inicio);
create trigger estudos_estabilidade_carimbo before update on ilab.estudos_estabilidade
  for each row execute function ilab_interno.carimbar();
create trigger estudos_estabilidade_auditoria after insert or update on ilab.estudos_estabilidade
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.estudo_tempos (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  estudo_id        uuid not null,
  ordem            integer not null check (ordem > 0),
  dias             integer not null check (dias > 0),
  data_prevista    date not null,
  situacao         text not null default 'pendente' check (situacao in ('pendente', 'em_andamento', 'conforme', 'fora_especificacao')),
  justificativa_atraso text,
  gerado_em        timestamptz,
  gerado_por       uuid,
  concluido_em     timestamptz,
  concluido_por    uuid,
  assinatura_id    bigint,
  unique (id, empresa_id),
  unique (estudo_id, ordem),
  foreign key (estudo_id, empresa_id) references ilab.estudos_estabilidade (id, empresa_id)
);
create trigger estudo_tempos_auditoria after insert or update on ilab.estudo_tempos
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.estudo_resultados (
  id                 uuid primary key default gen_random_uuid(),
  empresa_id         uuid not null references ilab.empresas (id),
  tempo_id           uuid not null,
  ordem              integer not null check (ordem > 0),
  ensaio             text not null,
  metodo             text,
  tipo_resultado     text not null check (tipo_resultado in ('faixa', 'conforme')),
  minimo             numeric(18, 6),
  maximo             numeric(18, 6),
  unidade_id         uuid,
  resultado_num      numeric(18, 6),
  resultado_conforme boolean,
  classificacao      text check (classificacao in ('dentro', 'fora')),
  digitado_por       uuid,
  digitado_em        timestamptz,
  unique (id, empresa_id),
  unique (tempo_id, ordem),
  foreign key (tempo_id, empresa_id) references ilab.estudo_tempos (id, empresa_id),
  foreign key (unidade_id, empresa_id) references ilab.unidades_medida (id, empresa_id)
);
create trigger estudo_resultados_auditoria after insert or update on ilab.estudo_resultados
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.estabilidade_historico (
  id             bigint generated always as identity primary key,
  empresa_id     uuid not null references ilab.empresas (id),
  protocolo_id   uuid,
  estudo_id      uuid,
  passo          text not null,
  de             text,
  para           text,
  motivo         text,
  assinatura_id  bigint unique,
  usuario_id     uuid default auth.uid(),
  em             timestamptz not null default now(),
  check (protocolo_id is not null or estudo_id is not null),
  foreign key (protocolo_id, empresa_id) references ilab.protocolos_estabilidade (id, empresa_id),
  foreign key (estudo_id, empresa_id) references ilab.estudos_estabilidade (id, empresa_id)
);
create index estabilidade_historico_p on ilab.estabilidade_historico (empresa_id, protocolo_id, em);
create index estabilidade_historico_e on ilab.estabilidade_historico (empresa_id, estudo_id, em);
create trigger estabilidade_historico_imutavel before update or delete on ilab.estabilidade_historico
  for each row execute function ilab_interno.bloquear_registro_da_regra();
create trigger estabilidade_historico_sem_truncate before truncate on ilab.estabilidade_historico
  for each statement execute function ilab_interno.bloquear_registro_da_regra();

-- estudo encerrado não se altera nem se reabre (RN-ETB-010)
create function ilab_interno.proteger_estudo() returns trigger
language plpgsql as $$
begin
  if tg_op = 'DELETE' then raise exception 'Estudo de estabilidade não pode ser apagado.'; end if;
  if old.situacao in ('concluido', 'interrompido') then raise exception 'Estudo encerrado não pode ser alterado.'; end if;
  return new;
end $$;
revoke execute on function ilab_interno.proteger_estudo() from public, anon, authenticated;
create trigger estudos_estabilidade_protegido before update or delete on ilab.estudos_estabilidade
  for each row execute function ilab_interno.proteger_estudo();

alter table ilab.protocolos_estabilidade enable row level security;
alter table ilab.estudos_estabilidade enable row level security;
alter table ilab.estudo_tempos enable row level security;
alter table ilab.estudo_resultados enable row level security;
alter table ilab.estabilidade_historico enable row level security;
create policy protocolos_estabilidade_sel on ilab.protocolos_estabilidade for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.estabilidade', 'consultar'));
create policy estudos_estabilidade_sel on ilab.estudos_estabilidade for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.estabilidade', 'consultar'));
create policy estudo_tempos_sel on ilab.estudo_tempos for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.estabilidade', 'consultar'));
create policy estudo_resultados_sel on ilab.estudo_resultados for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.estabilidade', 'consultar'));
create policy estabilidade_historico_sel on ilab.estabilidade_historico for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.estabilidade', 'historico'));
grant select on ilab.protocolos_estabilidade, ilab.estudos_estabilidade, ilab.estudo_tempos, ilab.estudo_resultados, ilab.estabilidade_historico to authenticated;
revoke all on ilab.protocolos_estabilidade, ilab.estudos_estabilidade, ilab.estudo_tempos, ilab.estudo_resultados, ilab.estabilidade_historico from anon;
revoke insert, update, delete, truncate on ilab.protocolos_estabilidade, ilab.estudos_estabilidade, ilab.estudo_tempos, ilab.estudo_resultados, ilab.estabilidade_historico from authenticated;
grant all on ilab.protocolos_estabilidade, ilab.estudos_estabilidade, ilab.estudo_tempos, ilab.estudo_resultados, ilab.estabilidade_historico to service_role;

-- 2. Funções de acesso, parâmetros e avisos
insert into ilab.funcoes (chave, modulo, nome) values
  ('qualidade.estabilidade', 'Qualidade', 'Estabilidade: protocolos, estudos, resultados e interrupção'),
  ('qualidade.estabilidade_aprovar', 'Qualidade', 'Estabilidade: aprovar protocolo, concluir tempo, liberar estudo retido e concluir estudo');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('qualidade.estabilidade'), ('qualidade.estabilidade_aprovar')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('estabilidade_janela_dias', 'estoque', 'Estabilidade', 'Gerar a análise do tempo com antecedência de (dias)',
   'Quantos dias antes da data prevista a Qualidade já pode gerar a coleta de resultados de um tempo do estudo.',
   'inteiro', 0, 90, null, false, '7', null, false, 'Controle da Qualidade', 490),
  ('estabilidade_dias_aviso', 'estoque', 'Estabilidade', 'Avisar tempo de estabilidade com antecedência de (dias)',
   'Quantos dias antes da data prevista de um tempo ele aparece na Central de Notificações. Atrasado aparece como crítico.',
   'inteiro', 1, 180, null, false, '15', null, false, 'Central de Notificações', 500);

create function ilab_interno.avisos_estabilidade_tempo(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language sql stable security definer set search_path = '' as $$
  select t.id::text, e.versao::text,
         case when t.data_prevista < current_date
              then 'O tempo ' || t.ordem || ' (' || t.dias || ' dias) do estudo ' || e.numero || ' está atrasado desde ' || to_char(t.data_prevista, 'DD/MM/YYYY') || '.'
              else 'O tempo ' || t.ordem || ' (' || t.dias || ' dias) do estudo ' || e.numero || ' vence em ' || to_char(t.data_prevista, 'DD/MM/YYYY') || '.' end,
         'qualidade/estabilidade',
         case when t.data_prevista < current_date then 'critico' else 'atencao' end,
         t.data_prevista
    from ilab.estudo_tempos t
    join ilab.estudos_estabilidade e on e.id = t.estudo_id and e.empresa_id = t.empresa_id
   where t.empresa_id = p_empresa and t.situacao = 'pendente' and e.situacao in ('em_andamento')
     and t.data_prevista <= current_date + ilab_interno.valor_do_parametro(p_empresa, 'estabilidade_dias_aviso')::integer
$$;
revoke execute on function ilab_interno.avisos_estabilidade_tempo(uuid) from public, anon, authenticated;

create function ilab_interno.avisos_estudo_retido(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language sql stable security definer set search_path = '' as $$
  select e.id::text, e.versao::text,
         'O estudo ' || e.numero || ' está retido por resultado fora da especificação. Registre a investigação para liberar.',
         'qualidade/estabilidade', 'critico', coalesce(e.atualizado_em, e.criado_em)::date
    from ilab.estudos_estabilidade e
   where e.empresa_id = p_empresa and e.situacao = 'retido'
$$;
revoke execute on function ilab_interno.avisos_estudo_retido(uuid) from public, anon, authenticated;

insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('estabilidade_tempo', 'Qualidade', 'Tempo de estabilidade próximo ou atrasado',
   'Tempo de estudo de estabilidade ainda sem coleta, dentro do prazo de aviso ou já atrasado.',
   'qualidade.estabilidade', 'consultar', 'avisos_estabilidade_tempo', 150),
  ('estabilidade_retida', 'Qualidade', 'Estudo de estabilidade retido',
   'Estudo retido por resultado fora da especificação, aguardando a investigação assinada.',
   'qualidade.estabilidade_aprovar', 'consultar', 'avisos_estudo_retido', 160);

-- 3. Apoio interno
create function ilab_interno.assinatura_da_estabilidade(p_tabela text, p_registro text, p_depois_de timestamptz) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = p_tabela
     and s.registro_id = p_registro and s.significado = 'aprovador'
     and s.assinado_em >= now() - interval '10 minutes' and s.assinado_em >= p_depois_de
     and not exists (select 1 from ilab.estabilidade_historico h where h.assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;
revoke execute on function ilab_interno.assinatura_da_estabilidade(text, text, timestamptz) from public, anon, authenticated;

create function ilab_interno.gravar_passo_estabilidade(p_protocolo uuid, p_estudo uuid, p_passo text, p_de text, p_para text, p_motivo text, p_assinatura bigint)
returns void
language sql security definer set search_path = '' as $$
  insert into ilab.estabilidade_historico (empresa_id, protocolo_id, estudo_id, passo, de, para, motivo, assinatura_id)
  values (ilab_interno.empresa_atual(), p_protocolo, p_estudo, p_passo, p_de, p_para, p_motivo, p_assinatura)
$$;
revoke execute on function ilab_interno.gravar_passo_estabilidade(uuid, uuid, text, text, text, text, bigint) from public, anon, authenticated;

-- confere tempos (positivos, crescentes, sem repetição) e ensaios (lista de objetos com nome e tipo)
create function ilab_interno.validar_protocolo(p_tempos integer[], p_ensaios jsonb) returns void
language plpgsql immutable as $$
declare i integer; e jsonb;
begin
  if p_tempos is null or coalesce(array_length(p_tempos, 1), 0) < 1 or array_length(p_tempos, 1) > 20 then
    raise exception 'Informe de 1 a 20 tempos, em dias.';
  end if;
  for i in 1 .. array_length(p_tempos, 1) loop
    if p_tempos[i] is null or p_tempos[i] <= 0 or (i > 1 and p_tempos[i] <= p_tempos[i - 1]) then
      raise exception 'Os tempos têm de ser positivos e em ordem crescente.';
    end if;
  end loop;
  if p_ensaios is null or jsonb_typeof(p_ensaios) <> 'array' or jsonb_array_length(p_ensaios) < 1 or jsonb_array_length(p_ensaios) > 40 then
    raise exception 'Informe de 1 a 40 ensaios.';
  end if;
  for e in select * from jsonb_array_elements(p_ensaios) loop
    if char_length(btrim(coalesce(e ->> 'ensaio', ''))) < 2 or coalesce(e ->> 'tipo_resultado', '') not in ('faixa', 'conforme') then
      raise exception 'Cada ensaio precisa de nome e tipo de resultado (faixa ou conforme).';
    end if;
    if e ->> 'tipo_resultado' = 'faixa' then
      if (e ->> 'minimo') is null and (e ->> 'maximo') is null then raise exception 'O ensaio "%" precisa de mínimo ou máximo.', e ->> 'ensaio'; end if;
      if (e ->> 'minimo') is not null and (e ->> 'maximo') is not null and (e ->> 'minimo')::numeric > (e ->> 'maximo')::numeric then
        raise exception 'O mínimo do ensaio "%" é maior que o máximo.', e ->> 'ensaio';
      end if;
    end if;
  end loop;
end $$;
revoke execute on function ilab_interno.validar_protocolo(integer[], jsonb) from public, anon, authenticated;

create function ilab_interno.carregar_estudo(p_id uuid, p_versao integer) returns ilab.estudos_estabilidade
language plpgsql security definer set search_path = '' as $$
declare e ilab.estudos_estabilidade;
begin
  select * into e from ilab.estudos_estabilidade where id = p_id and empresa_id = ilab_interno.empresa_atual() for update;
  if not found then raise exception 'Estudo não encontrado.'; end if;
  if p_versao is distinct from e.versao then raise exception 'O estudo mudou desde que você abriu a tela. Atualize e confira.'; end if;
  return e;
end $$;
revoke execute on function ilab_interno.carregar_estudo(uuid, integer) from public, anon, authenticated;

create function ilab_interno.carregar_protocolo(p_id uuid, p_versao integer) returns ilab.protocolos_estabilidade
language plpgsql security definer set search_path = '' as $$
declare p ilab.protocolos_estabilidade;
begin
  select * into p from ilab.protocolos_estabilidade where id = p_id and empresa_id = ilab_interno.empresa_atual() for update;
  if not found then raise exception 'Protocolo não encontrado.'; end if;
  if p_versao is distinct from p.versao then raise exception 'O protocolo mudou desde que você abriu a tela. Atualize e confira.'; end if;
  return p;
end $$;
revoke execute on function ilab_interno.carregar_protocolo(uuid, integer) from public, anon, authenticated;

create function ilab_interno.mudar_situacao_protocolo(p_id uuid, p_de text, p_para text, p_motivo text, p_assinatura bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer;
begin
  if not ((p_de = 'rascunho' and p_para in ('em_aprovacao', 'descartada')) or (p_de = 'em_aprovacao' and p_para in ('vigente', 'rascunho'))
          or (p_de = 'vigente' and p_para = 'substituida')) then
    raise exception 'Mudança de situação do protocolo não permitida: % para %.', p_de, p_para;
  end if;
  update ilab.protocolos_estabilidade set situacao = p_para, versao = versao + 1,
         enviado_em = case when p_para = 'em_aprovacao' then now() else enviado_em end,
         aprovado_por = case when p_para = 'vigente' then auth.uid() else aprovado_por end,
         aprovado_em = case when p_para = 'vigente' then now() else aprovado_em end
   where id = p_id and empresa_id = v_emp and situacao = p_de;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'O protocolo mudou desde que você abriu a tela. Atualize e confira.'; end if;
  perform ilab_interno.gravar_passo_estabilidade(p_id, null, 'protocolo', p_de, p_para, p_motivo, p_assinatura);
end $$;
revoke execute on function ilab_interno.mudar_situacao_protocolo(uuid, text, text, text, bigint) from public, anon, authenticated;

-- 4. Protocolo: salvar, enviar, aprovar, devolver, descartar, nova versão
create function ilab.salvar_protocolo(p_id uuid, p_versao integer, p_material uuid, p_tipo_estudo text, p_condicao text, p_num_lotes integer,
                                      p_criterios text, p_tempos integer[], p_ensaios jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_id uuid; p ilab.protocolos_estabilidade; v_tipo text;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para gravar protocolos de estabilidade.';
  end if;
  select m.tipo into v_tipo from ilab.materiais m where m.id = p_material and m.empresa_id = v_emp;
  if v_tipo is null then raise exception 'Material não encontrado.'; end if;
  if v_tipo <> 'produto_acabado' then raise exception 'O protocolo de estabilidade é só de produto acabado.'; end if;
  if p_tipo_estudo is null or p_tipo_estudo not in ('acelerado', 'longa_duracao', 'acompanhamento', 'prateleira') then
    raise exception 'Escolha o tipo de estudo.';
  end if;
  if char_length(btrim(coalesce(p_condicao, ''))) < 3 then raise exception 'Informe a condição de armazenamento.'; end if;
  if p_num_lotes is null or p_num_lotes not between 1 and 50 then raise exception 'Informe o número de lotes (1 a 50).'; end if;
  perform ilab_interno.validar_protocolo(p_tempos, p_ensaios);
  if p_id is null then
    if exists (select 1 from ilab.protocolos_estabilidade x where x.empresa_id = v_emp and x.material_id = p_material and x.tipo_estudo = p_tipo_estudo
                  and x.situacao in ('rascunho', 'em_aprovacao', 'vigente')) then
      raise exception 'Já existe um protocolo para este material e tipo de estudo. Crie uma nova versão em vez de um novo protocolo.';
    end if;
    insert into ilab.protocolos_estabilidade (empresa_id, numero, material_id, tipo_estudo, condicao, num_lotes, criterios, tempos_dias, ensaios)
      values (v_emp, ilab_interno.numero_da_regra(v_emp, 'PEB'), p_material, p_tipo_estudo, btrim(p_condicao), p_num_lotes, nullif(btrim(coalesce(p_criterios, '')), ''), p_tempos, p_ensaios)
      returning id into v_id;
    perform ilab_interno.gravar_passo_estabilidade(v_id, null, 'protocolo', null, 'rascunho', 'Protocolo criado', null);
    return v_id;
  end if;
  p := ilab_interno.carregar_protocolo(p_id, p_versao);
  if p.situacao <> 'rascunho' then raise exception 'Só se altera protocolo em rascunho. Para mudar um vigente, crie uma nova versão.'; end if;
  if p.material_id <> p_material or p.tipo_estudo <> p_tipo_estudo then
    raise exception 'O material e o tipo de estudo não mudam: crie outro protocolo.';
  end if;
  update ilab.protocolos_estabilidade set condicao = btrim(p_condicao), num_lotes = p_num_lotes, criterios = nullif(btrim(coalesce(p_criterios, '')), ''),
         tempos_dias = p_tempos, ensaios = p_ensaios, versao = versao + 1 where id = p.id;
  return p.id;
end $$;
revoke execute on function ilab.salvar_protocolo(uuid, integer, uuid, text, text, integer, text, integer[], jsonb) from public, anon;
grant execute on function ilab.salvar_protocolo(uuid, integer, uuid, text, text, integer, text, integer[], jsonb) to authenticated;

create function ilab.enviar_protocolo(p_protocolo uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare p ilab.protocolos_estabilidade;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('qualidade.estabilidade', 'alterar') then
    raise exception 'Você não tem permissão para enviar protocolos.';
  end if;
  p := ilab_interno.carregar_protocolo(p_protocolo, p_versao);
  if p.situacao <> 'rascunho' then raise exception 'Só se envia protocolo em rascunho (situação atual: %).', p.situacao; end if;
  perform ilab_interno.mudar_situacao_protocolo(p.id, 'rascunho', 'em_aprovacao', 'Enviado para aprovação', null);
end $$;
revoke execute on function ilab.enviar_protocolo(uuid, integer) from public, anon;
grant execute on function ilab.enviar_protocolo(uuid, integer) to authenticated;

create function ilab.aprovar_protocolo(p_protocolo uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); p ilab.protocolos_estabilidade; v_ass bigint; v_ant uuid;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para aprovar protocolos.';
  end if;
  p := ilab_interno.carregar_protocolo(p_protocolo, p_versao);
  if p.situacao <> 'em_aprovacao' then raise exception 'Só se aprova protocolo enviado para aprovação (situação atual: %).', p.situacao; end if;
  if p.cadastrado_por = auth.uid() then raise exception 'Quem escreveu o protocolo não pode aprová-lo.'; end if;
  v_ass := ilab_interno.assinatura_da_estabilidade('protocolos_estabilidade', p.id::text, p.enviado_em);
  if v_ass is null then raise exception 'Assine com a sua senha antes de aprovar.'; end if;
  select x.id into v_ant from ilab.protocolos_estabilidade x
   where x.empresa_id = v_emp and x.material_id = p.material_id and x.tipo_estudo = p.tipo_estudo and x.situacao = 'vigente';
  if v_ant is not null then
    perform ilab_interno.mudar_situacao_protocolo(v_ant, 'vigente', 'substituida', 'Substituído pela versão ' || p.versao_protocolo, null);
  end if;
  perform ilab_interno.mudar_situacao_protocolo(p.id, 'em_aprovacao', 'vigente', 'Aprovado com assinatura', v_ass);
end $$;
revoke execute on function ilab.aprovar_protocolo(uuid, integer) from public, anon;
grant execute on function ilab.aprovar_protocolo(uuid, integer) to authenticated;

create function ilab.devolver_protocolo(p_protocolo uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare p ilab.protocolos_estabilidade; v_mot text;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('qualidade.estabilidade_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para devolver protocolos.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  p := ilab_interno.carregar_protocolo(p_protocolo, p_versao);
  if p.situacao <> 'em_aprovacao' then raise exception 'Só se devolve protocolo enviado para aprovação (situação atual: %).', p.situacao; end if;
  perform ilab_interno.mudar_situacao_protocolo(p.id, 'em_aprovacao', 'rascunho', v_mot, null);
end $$;
revoke execute on function ilab.devolver_protocolo(uuid, integer, text) from public, anon;
grant execute on function ilab.devolver_protocolo(uuid, integer, text) to authenticated;

create function ilab.descartar_protocolo(p_protocolo uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare p ilab.protocolos_estabilidade; v_mot text;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('qualidade.estabilidade', 'alterar') then
    raise exception 'Você não tem permissão para descartar protocolos.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  p := ilab_interno.carregar_protocolo(p_protocolo, p_versao);
  if p.situacao <> 'rascunho' then raise exception 'Só se descarta protocolo em rascunho (situação atual: %).', p.situacao; end if;
  perform ilab_interno.mudar_situacao_protocolo(p.id, 'rascunho', 'descartada', v_mot, null);
end $$;
revoke execute on function ilab.descartar_protocolo(uuid, integer, text) from public, anon;
grant execute on function ilab.descartar_protocolo(uuid, integer, text) to authenticated;

create function ilab.nova_versao_protocolo(p_protocolo uuid, p_versao integer, p_motivo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); p ilab.protocolos_estabilidade; v_id uuid; v_max integer; v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade', 'incluir') then
    raise exception 'Você não tem permissão para criar versões de protocolo.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  p := ilab_interno.carregar_protocolo(p_protocolo, p_versao);
  if p.situacao <> 'vigente' then raise exception 'Só se cria nova versão a partir do protocolo vigente (situação atual: %).', p.situacao; end if;
  if exists (select 1 from ilab.protocolos_estabilidade x where x.empresa_id = v_emp and x.material_id = p.material_id and x.tipo_estudo = p.tipo_estudo
               and x.situacao in ('rascunho', 'em_aprovacao')) then
    raise exception 'Já existe uma nova versão em andamento para este protocolo.';
  end if;
  select max(x.versao_protocolo) into v_max from ilab.protocolos_estabilidade x where x.empresa_id = v_emp and x.numero = p.numero;
  insert into ilab.protocolos_estabilidade (empresa_id, numero, versao_protocolo, material_id, tipo_estudo, condicao, num_lotes, criterios, tempos_dias, ensaios)
    values (v_emp, p.numero, v_max + 1, p.material_id, p.tipo_estudo, p.condicao, p.num_lotes, p.criterios, p.tempos_dias, p.ensaios)
    returning id into v_id;
  perform ilab_interno.gravar_passo_estabilidade(v_id, null, 'protocolo', null, 'rascunho', 'Nova versão a partir da versão ' || p.versao_protocolo || ': ' || v_mot, null);
  return v_id;
end $$;
revoke execute on function ilab.nova_versao_protocolo(uuid, integer, text) from public, anon;
grant execute on function ilab.nova_versao_protocolo(uuid, integer, text) to authenticated;

-- 5. Estudo: abrir, gerar tempo, resultados, concluir tempo, liberar, interromper, concluir
create function ilab.abrir_estudo(p_protocolo uuid, p_lote uuid, p_camara uuid, p_quantidade numeric, p_inicio date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); p ilab.protocolos_estabilidade; l ilab.lotes; v_id uuid; v_tipo text; i integer;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade', 'incluir') then
    raise exception 'Você não tem permissão para abrir estudos de estabilidade.';
  end if;
  select * into p from ilab.protocolos_estabilidade where id = p_protocolo and empresa_id = v_emp;
  if not found or p.situacao <> 'vigente' then
    raise exception 'Só se abre estudo de lote liberado de produto acabado com protocolo vigente.';
  end if;
  select * into l from ilab.lotes where id = p_lote and empresa_id = v_emp for update;
  if not found then raise exception 'Lote não encontrado.'; end if;
  select m.tipo into v_tipo from ilab.materiais m where m.id = l.material_id and m.empresa_id = v_emp;
  if v_tipo <> 'produto_acabado' or l.situacao <> 'aprovado' or l.material_id <> p.material_id then
    raise exception 'Só se abre estudo de lote liberado de produto acabado com protocolo vigente.';
  end if;
  if p_quantidade is null or p_quantidade <= 0 then raise exception 'Informe a quantidade reservada para o estudo.'; end if;
  if p_inicio is null or p_inicio > current_date then raise exception 'Informe a data de início do estudo (não pode ser futura).'; end if;
  if p_camara is not null and not exists (select 1 from ilab.bens b where b.id = p_camara and b.empresa_id = v_emp and b.situacao = 'ativo') then
    raise exception 'Câmara não encontrada ou inativa.';
  end if;
  if exists (select 1 from ilab.estudos_estabilidade x where x.empresa_id = v_emp and x.lote_id = p_lote and x.protocolo_id = p_protocolo and x.situacao <> 'interrompido') then
    raise exception 'Este lote já tem estudo aberto com este protocolo.';
  end if;
  insert into ilab.estudos_estabilidade (empresa_id, numero, protocolo_id, lote_id, material_id, camara_id, quantidade_reservada, data_inicio)
    values (v_emp, ilab_interno.numero_da_regra(v_emp, 'EST-' || to_char(current_date, 'YYYY')), p.id, l.id, l.material_id, p_camara, p_quantidade, p_inicio)
    returning id into v_id;
  for i in 1 .. array_length(p.tempos_dias, 1) loop
    insert into ilab.estudo_tempos (empresa_id, estudo_id, ordem, dias, data_prevista)
      values (v_emp, v_id, i, p.tempos_dias[i], p_inicio + p.tempos_dias[i]);
  end loop;
  perform ilab_interno.gravar_passo_estabilidade(null, v_id, 'aberto', null, 'em_andamento', 'Estudo aberto com o protocolo ' || p.numero || ' versão ' || p.versao_protocolo, null);
  return v_id;
end $$;
revoke execute on function ilab.abrir_estudo(uuid, uuid, uuid, numeric, date) from public, anon;
grant execute on function ilab.abrir_estudo(uuid, uuid, uuid, numeric, date) to authenticated;

create function ilab.gerar_tempo(p_estudo uuid, p_versao integer, p_tempo uuid, p_justificativa text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); e ilab.estudos_estabilidade; t ilab.estudo_tempos; p ilab.protocolos_estabilidade;
        v_just text := nullif(btrim(coalesce(p_justificativa, '')), ''); v_janela integer; en jsonb; v_i integer := 0;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade', 'alterar') then
    raise exception 'Você não tem permissão para gerar a coleta de um tempo.';
  end if;
  e := ilab_interno.carregar_estudo(p_estudo, p_versao);
  if e.situacao = 'retido' then raise exception 'O estudo está retido por resultado fora da especificação.'; end if;
  if e.situacao <> 'em_andamento' then raise exception 'Estudo encerrado não pode ser alterado.'; end if;
  select * into t from ilab.estudo_tempos where id = p_tempo and estudo_id = e.id and empresa_id = v_emp for update;
  if not found then raise exception 'Tempo não encontrado neste estudo.'; end if;
  if t.situacao <> 'pendente' then raise exception 'Este tempo já foi gerado.'; end if;
  if exists (select 1 from ilab.estudo_tempos x where x.estudo_id = e.id and x.empresa_id = v_emp and x.ordem < t.ordem and x.situacao in ('pendente', 'em_andamento')) then
    raise exception 'Este tempo ainda não chegou, ou há um tempo anterior sem coleta.';
  end if;
  v_janela := ilab_interno.valor_do_parametro(v_emp, 'estabilidade_janela_dias')::integer;
  if current_date < t.data_prevista - v_janela then
    raise exception 'Este tempo ainda não chegou, ou há um tempo anterior sem coleta.';
  end if;
  if current_date > t.data_prevista and (v_just is null or char_length(v_just) < 5) then
    raise exception 'Este tempo está atrasado desde %: informe a justificativa (pelo menos 5 caracteres).', to_char(t.data_prevista, 'DD/MM/YYYY');
  end if;
  select * into p from ilab.protocolos_estabilidade where id = e.protocolo_id and empresa_id = v_emp;
  for en in select * from jsonb_array_elements(p.ensaios) loop
    v_i := v_i + 1;
    insert into ilab.estudo_resultados (empresa_id, tempo_id, ordem, ensaio, metodo, tipo_resultado, minimo, maximo, unidade_id)
      values (v_emp, t.id, v_i, btrim(en ->> 'ensaio'), nullif(btrim(coalesce(en ->> 'metodo', '')), ''), en ->> 'tipo_resultado',
              (en ->> 'minimo')::numeric, (en ->> 'maximo')::numeric, nullif(en ->> 'unidade_id', '')::uuid);
  end loop;
  update ilab.estudo_tempos set situacao = 'em_andamento', gerado_em = now(), gerado_por = auth.uid(), justificativa_atraso = case when current_date > data_prevista then v_just end where id = t.id;
  update ilab.estudos_estabilidade set versao = versao + 1 where id = e.id;
  perform ilab_interno.gravar_passo_estabilidade(null, e.id, 'tempo_gerado', null, null, 'Tempo ' || t.ordem || ' (' || t.dias || ' dias)' || coalesce(': ' || v_just, ''), null);
end $$;
revoke execute on function ilab.gerar_tempo(uuid, integer, uuid, text) from public, anon;
grant execute on function ilab.gerar_tempo(uuid, integer, uuid, text) to authenticated;

create function ilab.registrar_resultado_tempo(p_estudo uuid, p_resultado uuid, p_valor text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); r ilab.estudo_resultados; t ilab.estudo_tempos; e ilab.estudos_estabilidade;
        v_txt text := replace(btrim(coalesce(p_valor, '')), ',', '.'); v_num numeric; v_conf boolean; v_cls text;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade', 'alterar') then
    raise exception 'Você não tem permissão para registrar resultados.';
  end if;
  select * into e from ilab.estudos_estabilidade where id = p_estudo and empresa_id = v_emp for update;
  if not found then raise exception 'Estudo não encontrado.'; end if;
  if e.situacao <> 'em_andamento' then raise exception 'O estudo não aceita resultados (situação: %).', replace(e.situacao, '_', ' '); end if;
  select * into r from ilab.estudo_resultados where id = p_resultado and empresa_id = v_emp for update;
  if not found then raise exception 'Resultado não encontrado.'; end if;
  select * into t from ilab.estudo_tempos where id = r.tempo_id and empresa_id = v_emp;
  if t.estudo_id <> e.id then raise exception 'Resultado não encontrado.'; end if;
  if t.situacao <> 'em_andamento' then raise exception 'Este tempo já foi concluído.'; end if;
  if r.tipo_resultado = 'faixa' then
    if v_txt !~ '^-?[0-9]+(\.[0-9]+)?$' then raise exception 'Informe o resultado como número.'; end if;
    v_num := v_txt::numeric;
    v_cls := case when (r.minimo is null or v_num >= r.minimo) and (r.maximo is null or v_num <= r.maximo) then 'dentro' else 'fora' end;
  else
    if lower(v_txt) not in ('conforme', 'nao_conforme') then raise exception 'Informe "conforme" ou "nao_conforme".'; end if;
    v_conf := lower(v_txt) = 'conforme';
    v_cls := case when v_conf then 'dentro' else 'fora' end;
  end if;
  update ilab.estudo_resultados set resultado_num = v_num, resultado_conforme = v_conf, classificacao = v_cls, digitado_por = auth.uid(), digitado_em = now() where id = r.id;
  return v_cls;
end $$;
revoke execute on function ilab.registrar_resultado_tempo(uuid, uuid, text) from public, anon;
grant execute on function ilab.registrar_resultado_tempo(uuid, uuid, text) to authenticated;

create function ilab.concluir_tempo(p_estudo uuid, p_versao integer, p_tempo uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); e ilab.estudos_estabilidade; t ilab.estudo_tempos; v_ass bigint; v_fora boolean; v_res text;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para concluir um tempo do estudo.';
  end if;
  e := ilab_interno.carregar_estudo(p_estudo, p_versao);
  if e.situacao <> 'em_andamento' then raise exception 'O estudo não aceita esta ação (situação: %).', replace(e.situacao, '_', ' '); end if;
  select * into t from ilab.estudo_tempos where id = p_tempo and estudo_id = e.id and empresa_id = v_emp for update;
  if not found then raise exception 'Tempo não encontrado neste estudo.'; end if;
  if t.situacao <> 'em_andamento' then raise exception 'Só se conclui um tempo com coleta em andamento.'; end if;
  if exists (select 1 from ilab.estudo_resultados r where r.tempo_id = t.id and r.empresa_id = v_emp and r.classificacao is null) then
    raise exception 'Há ensaio sem resultado neste tempo.';
  end if;
  if exists (select 1 from ilab.estudo_resultados r where r.tempo_id = t.id and r.empresa_id = v_emp and r.digitado_por = auth.uid()) then
    raise exception 'Quem digitou os resultados deste tempo não pode concluí-lo.';
  end if;
  v_ass := ilab_interno.assinatura_da_estabilidade('estudos_estabilidade', e.id::text, t.gerado_em);
  if v_ass is null then raise exception 'Assine com a sua senha antes de concluir o tempo.'; end if;
  select exists (select 1 from ilab.estudo_resultados r where r.tempo_id = t.id and r.empresa_id = v_emp and r.classificacao = 'fora') into v_fora;
  v_res := case when v_fora then 'fora_especificacao' else 'conforme' end;
  update ilab.estudo_tempos set situacao = v_res, concluido_em = now(), concluido_por = auth.uid(), assinatura_id = v_ass where id = t.id;
  update ilab.estudos_estabilidade set versao = versao + 1, situacao = case when v_fora then 'retido' else situacao end where id = e.id;
  perform ilab_interno.gravar_passo_estabilidade(null, e.id, 'tempo_concluido', null, v_res, 'Tempo ' || t.ordem || ' (' || t.dias || ' dias)', v_ass);
  if v_fora then
    perform ilab_interno.gravar_passo_estabilidade(null, e.id, 'retido', 'em_andamento', 'retido', 'Resultado fora da especificação no tempo ' || t.ordem, null);
  end if;
  return v_res;
end $$;
revoke execute on function ilab.concluir_tempo(uuid, integer, uuid) from public, anon;
grant execute on function ilab.concluir_tempo(uuid, integer, uuid) to authenticated;

create function ilab.liberar_estudo(p_estudo uuid, p_versao integer, p_investigacao text) returns void
language plpgsql security definer set search_path = '' as $$
declare e ilab.estudos_estabilidade; v_ass bigint; v_inv text := btrim(coalesce(p_investigacao, ''));
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('qualidade.estabilidade_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para liberar o estudo retido.';
  end if;
  e := ilab_interno.carregar_estudo(p_estudo, p_versao);
  if e.situacao <> 'retido' then raise exception 'Só se libera um estudo retido (situação atual: %).', replace(e.situacao, '_', ' '); end if;
  if char_length(v_inv) < 20 then raise exception 'Registre a investigação (pelo menos 20 caracteres) e assine para liberar o estudo.'; end if;
  v_ass := ilab_interno.assinatura_da_estabilidade('estudos_estabilidade', e.id::text, e.atualizado_em);
  if v_ass is null then raise exception 'Registre a investigação e assine para liberar o estudo.'; end if;
  update ilab.estudos_estabilidade set situacao = 'em_andamento', versao = versao + 1 where id = e.id;
  perform ilab_interno.gravar_passo_estabilidade(null, e.id, 'liberado', 'retido', 'em_andamento', v_inv, v_ass);
end $$;
revoke execute on function ilab.liberar_estudo(uuid, integer, text) from public, anon;
grant execute on function ilab.liberar_estudo(uuid, integer, text) to authenticated;

create function ilab.interromper_estudo(p_estudo uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare e ilab.estudos_estabilidade; v_ass bigint; v_mot text;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('qualidade.estabilidade', 'alterar') then
    raise exception 'Você não tem permissão para interromper estudos.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  e := ilab_interno.carregar_estudo(p_estudo, p_versao);
  if e.situacao not in ('em_andamento', 'retido') then raise exception 'Estudo encerrado não pode ser alterado.'; end if;
  if exists (select 1 from ilab.estudo_tempos t where t.estudo_id = e.id and t.empresa_id = e.empresa_id and t.situacao = 'em_andamento') then
    raise exception 'Há coleta em andamento: conclua o tempo antes de interromper.';
  end if;
  v_ass := ilab_interno.assinatura_da_estabilidade('estudos_estabilidade', e.id::text, e.criado_em);
  if v_ass is null then raise exception 'Interromper o estudo exige justificativa e assinatura.'; end if;
  update ilab.estudos_estabilidade set situacao = 'interrompido', encerrado_em = now(), encerrado_por = auth.uid(), conclusao = v_mot, assinatura_id = v_ass, versao = versao + 1 where id = e.id;
  perform ilab_interno.gravar_passo_estabilidade(null, e.id, 'interrompido', e.situacao, 'interrompido', v_mot, v_ass);
end $$;
revoke execute on function ilab.interromper_estudo(uuid, integer, text) from public, anon;
grant execute on function ilab.interromper_estudo(uuid, integer, text) to authenticated;

create function ilab.concluir_estudo(p_estudo uuid, p_versao integer, p_resultado text, p_temperatura numeric, p_conclusao text) returns void
language plpgsql security definer set search_path = '' as $$
declare e ilab.estudos_estabilidade; v_ass bigint; v_con text := btrim(coalesce(p_conclusao, '')); v_fora boolean;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('qualidade.estabilidade_aprovar', 'alterar') then
    raise exception 'Você não tem permissão para concluir estudos.';
  end if;
  e := ilab_interno.carregar_estudo(p_estudo, p_versao);
  if e.situacao = 'retido' then raise exception 'O estudo está retido por resultado fora da especificação.'; end if;
  if e.situacao <> 'em_andamento' then raise exception 'Estudo encerrado não pode ser alterado.'; end if;
  if exists (select 1 from ilab.estudo_tempos t where t.estudo_id = e.id and t.empresa_id = e.empresa_id and t.situacao in ('pendente', 'em_andamento')) then
    raise exception 'Todos os tempos precisam estar concluídos para concluir o estudo.';
  end if;
  select exists (select 1 from ilab.estudo_tempos t where t.estudo_id = e.id and t.empresa_id = e.empresa_id and t.situacao = 'fora_especificacao') into v_fora;
  if p_resultado is null or p_resultado not in ('aprovado', 'reprovado') then raise exception 'Escolha o resultado final: aprovado ou reprovado.'; end if;
  if v_fora and p_resultado = 'aprovado' then raise exception 'O estudo tem tempo fora da especificação: só pode ser concluído como reprovado.'; end if;
  if p_temperatura is null or p_temperatura not between -80 and 80 then raise exception 'Informe a temperatura medida, em graus Celsius.'; end if;
  if char_length(v_con) < 10 then raise exception 'Escreva a conclusão (pelo menos 10 caracteres).'; end if;
  if not exists (select 1 from ilab.estabilidade_historico h where h.estudo_id = e.id and h.passo = 'tempo_gerado' and h.usuario_id <> auth.uid()) then
    raise exception 'Quem conclui o estudo não pode ser a única pessoa que gerou as coletas.';
  end if;
  v_ass := ilab_interno.assinatura_da_estabilidade('estudos_estabilidade', e.id::text, e.criado_em);
  if v_ass is null then raise exception 'Assine com a sua senha antes de concluir o estudo.'; end if;
  update ilab.estudos_estabilidade set situacao = 'concluido', resultado_final = p_resultado, temperatura = p_temperatura, conclusao = v_con,
         encerrado_em = now(), encerrado_por = auth.uid(), assinatura_id = v_ass, versao = versao + 1 where id = e.id;
  perform ilab_interno.gravar_passo_estabilidade(null, e.id, 'concluido', 'em_andamento', 'concluido', p_resultado || ': ' || v_con, v_ass);
end $$;
revoke execute on function ilab.concluir_estudo(uuid, integer, text, numeric, text) from public, anon;
grant execute on function ilab.concluir_estudo(uuid, integer, text, numeric, text) to authenticated;

-- 6. Consultas
create function ilab.listar_protocolos(p_situacao text default null, p_material uuid default null)
returns table (id uuid, numero text, versao_protocolo integer, material text, material_id uuid, tipo_estudo text, condicao text, tempos_dias integer[],
               situacao text, versao integer, cadastrado_por text, aprovado_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade', 'consultar') then
    raise exception 'Você não tem permissão para consultar protocolos de estabilidade.';
  end if;
  if p_situacao is not null and p_situacao not in ('rascunho', 'em_aprovacao', 'vigente', 'substituida', 'descartada') then raise exception 'Situação inválida.'; end if;
  return query
    select p.id, p.numero, p.versao_protocolo, m.codigo || ' · ' || m.descricao, p.material_id, p.tipo_estudo, p.condicao, p.tempos_dias,
           p.situacao, p.versao, u.nome, p.aprovado_em
      from ilab.protocolos_estabilidade p
      join ilab.materiais m on m.id = p.material_id and m.empresa_id = p.empresa_id
      left join ilab.usuarios u on u.id = p.cadastrado_por
     where p.empresa_id = v_emp and (p_situacao is null or p.situacao = p_situacao) and (p_material is null or p.material_id = p_material)
     order by p.numero, p.versao_protocolo desc;
end $$;
revoke execute on function ilab.listar_protocolos(text, uuid) from public, anon;
grant execute on function ilab.listar_protocolos(text, uuid) to authenticated;

create function ilab.detalhe_do_protocolo(p_protocolo uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v jsonb;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade', 'consultar') then
    raise exception 'Você não tem permissão para consultar protocolos de estabilidade.';
  end if;
  select to_jsonb(p) into v from ilab.protocolos_estabilidade p where p.id = p_protocolo and p.empresa_id = v_emp;
  if v is null then raise exception 'Protocolo não encontrado.'; end if;
  return v;
end $$;
revoke execute on function ilab.detalhe_do_protocolo(uuid) from public, anon;
grant execute on function ilab.detalhe_do_protocolo(uuid) to authenticated;

create function ilab.listar_estudos(p_situacao text default null, p_busca text default null)
returns table (id uuid, numero text, situacao text, versao integer, lote text, material text, protocolo text, tipo_estudo text, data_inicio date,
               tempos bigint, concluidos bigint, proxima_data date)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade', 'consultar') then
    raise exception 'Você não tem permissão para consultar estudos de estabilidade.';
  end if;
  if p_situacao is not null and p_situacao not in ('em_andamento', 'retido', 'concluido', 'interrompido') then raise exception 'Situação inválida.'; end if;
  return query
    select e.id, e.numero, e.situacao, e.versao, l.numero_interno, m.codigo || ' · ' || m.descricao, p.numero || ' v' || p.versao_protocolo, p.tipo_estudo, e.data_inicio,
           (select count(*) from ilab.estudo_tempos t where t.estudo_id = e.id and t.empresa_id = e.empresa_id),
           (select count(*) from ilab.estudo_tempos t where t.estudo_id = e.id and t.empresa_id = e.empresa_id and t.situacao in ('conforme', 'fora_especificacao')),
           (select min(t.data_prevista) from ilab.estudo_tempos t where t.estudo_id = e.id and t.empresa_id = e.empresa_id and t.situacao in ('pendente', 'em_andamento'))
      from ilab.estudos_estabilidade e
      join ilab.lotes l on l.id = e.lote_id and l.empresa_id = e.empresa_id
      join ilab.materiais m on m.id = e.material_id and m.empresa_id = e.empresa_id
      join ilab.protocolos_estabilidade p on p.id = e.protocolo_id and p.empresa_id = e.empresa_id
     where e.empresa_id = v_emp and (p_situacao is null or e.situacao = p_situacao)
       and (p_busca is null or btrim(p_busca) = '' or e.numero ilike '%' || btrim(p_busca) || '%' or l.numero_interno ilike '%' || btrim(p_busca) || '%'
            or m.descricao ilike '%' || btrim(p_busca) || '%')
     order by e.data_inicio desc, e.numero;
end $$;
revoke execute on function ilab.listar_estudos(text, text) from public, anon;
grant execute on function ilab.listar_estudos(text, text) to authenticated;

create function ilab.detalhe_do_estudo(p_estudo uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v jsonb;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade', 'consultar') then
    raise exception 'Você não tem permissão para consultar estudos de estabilidade.';
  end if;
  select jsonb_build_object(
           'estudo', to_jsonb(e) || jsonb_build_object('lote', l.numero_interno, 'material', m.codigo || ' · ' || m.descricao,
                                                       'protocolo', p.numero || ' v' || p.versao_protocolo, 'tipo_estudo', p.tipo_estudo, 'condicao', p.condicao,
                                                       'criterios', p.criterios),
           'tempos', coalesce((select jsonb_agg(to_jsonb(t) || jsonb_build_object('resultados',
                        coalesce((select jsonb_agg(to_jsonb(r) order by r.ordem) from ilab.estudo_resultados r where r.tempo_id = t.id and r.empresa_id = t.empresa_id), '[]'::jsonb))
                        order by t.ordem) from ilab.estudo_tempos t where t.estudo_id = e.id and t.empresa_id = e.empresa_id), '[]'::jsonb))
    into v
    from ilab.estudos_estabilidade e
    join ilab.lotes l on l.id = e.lote_id and l.empresa_id = e.empresa_id
    join ilab.materiais m on m.id = e.material_id and m.empresa_id = e.empresa_id
    join ilab.protocolos_estabilidade p on p.id = e.protocolo_id and p.empresa_id = e.empresa_id
   where e.id = p_estudo and e.empresa_id = v_emp;
  if v is null then raise exception 'Estudo não encontrado.'; end if;
  return v;
end $$;
revoke execute on function ilab.detalhe_do_estudo(uuid) from public, anon;
grant execute on function ilab.detalhe_do_estudo(uuid) to authenticated;

create function ilab.historico_da_estabilidade(p_protocolo uuid default null, p_estudo uuid default null)
returns table (passo text, de text, para text, motivo text, assinado boolean, usuario text, em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade', 'historico') then
    raise exception 'Você não tem permissão para consultar o histórico.';
  end if;
  if p_protocolo is null and p_estudo is null then raise exception 'Informe o protocolo ou o estudo.'; end if;
  return query
    select h.passo, h.de, h.para, h.motivo, h.assinatura_id is not null, u.nome, h.em
      from ilab.estabilidade_historico h left join ilab.usuarios u on u.id = h.usuario_id
     where h.empresa_id = v_emp and (p_protocolo is null or h.protocolo_id = p_protocolo) and (p_estudo is null or h.estudo_id = p_estudo)
     order by h.em, h.id;
end $$;
revoke execute on function ilab.historico_da_estabilidade(uuid, uuid) from public, anon;
grant execute on function ilab.historico_da_estabilidade(uuid, uuid) to authenticated;

create function ilab.lotes_para_estudo()
returns table (lote_id uuid, lote text, material text, material_id uuid, protocolo_id uuid, protocolo text, tipo_estudo text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade', 'incluir') then
    raise exception 'Você não tem permissão para abrir estudos de estabilidade.';
  end if;
  return query
    select l.id, l.numero_interno, m.codigo || ' · ' || m.descricao, m.id, p.id, p.numero || ' v' || p.versao_protocolo, p.tipo_estudo
      from ilab.lotes l
      join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id and m.tipo = 'produto_acabado'
      join ilab.protocolos_estabilidade p on p.material_id = l.material_id and p.empresa_id = l.empresa_id and p.situacao = 'vigente'
     where l.empresa_id = v_emp and l.situacao = 'aprovado'
       and not exists (select 1 from ilab.estudos_estabilidade e where e.lote_id = l.id and e.protocolo_id = p.id and e.empresa_id = l.empresa_id and e.situacao <> 'interrompido')
     order by l.numero_interno, p.numero;
end $$;
revoke execute on function ilab.lotes_para_estudo() from public, anon;
grant execute on function ilab.lotes_para_estudo() to authenticated;

create function ilab.exportar_estudos(p_situacao text default null)
returns table (estudo text, situacao text, lote text, material text, protocolo text, tipo_estudo text, data_inicio text, tempo text, dias text,
               data_prevista text, situacao_tempo text, ensaio text, resultado text, classificacao text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.estabilidade', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir ou exportar estudos de estabilidade.';
  end if;
  if p_situacao is not null and p_situacao not in ('em_andamento', 'retido', 'concluido', 'interrompido') then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.estudo, x.tempo, x.ensaio), '[]'::jsonb) into v_n, v_dados
    from (select e.numero as estudo, replace(e.situacao, '_', ' ') as situacao, l.numero_interno as lote, m.codigo || ' - ' || m.descricao as material,
                 p.numero || ' v' || p.versao_protocolo as protocolo, p.tipo_estudo, to_char(e.data_inicio, 'DD/MM/YYYY') as data_inicio,
                 t.ordem::text as tempo, t.dias::text as dias, to_char(t.data_prevista, 'DD/MM/YYYY') as data_prevista, replace(t.situacao, '_', ' ') as situacao_tempo,
                 coalesce(r.ensaio, '') as ensaio, coalesce(r.resultado_num::text, case r.resultado_conforme when true then 'conforme' when false then 'nao_conforme' end, '') as resultado,
                 coalesce(r.classificacao, '') as classificacao
            from ilab.estudos_estabilidade e
            join ilab.lotes l on l.id = e.lote_id and l.empresa_id = e.empresa_id
            join ilab.materiais m on m.id = e.material_id and m.empresa_id = e.empresa_id
            join ilab.protocolos_estabilidade p on p.id = e.protocolo_id and p.empresa_id = e.empresa_id
            join ilab.estudo_tempos t on t.estudo_id = e.id and t.empresa_id = e.empresa_id
            left join ilab.estudo_resultados r on r.tempo_id = t.id and r.empresa_id = t.empresa_id
           where e.empresa_id = v_emp and (p_situacao is null or e.situacao = p_situacao)) x;
  perform ilab_interno.registrar_emissao('estudos_estabilidade', 'exportacao', jsonb_build_object('situacao', p_situacao), v_n);
  return query select t.estudo, t.situacao, t.lote, t.material, t.protocolo, t.tipo_estudo, t.data_inicio, t.tempo, t.dias, t.data_prevista,
                      t.situacao_tempo, t.ensaio, t.resultado, t.classificacao
    from jsonb_to_recordset(v_dados) as t(estudo text, situacao text, lote text, material text, protocolo text, tipo_estudo text, data_inicio text, tempo text,
                                          dias text, data_prevista text, situacao_tempo text, ensaio text, resultado text, classificacao text);
end $$;
revoke execute on function ilab.exportar_estudos(text) from public, anon;
grant execute on function ilab.exportar_estudos(text) to authenticated;

notify pgrst, 'reload schema';
