-- Migração 41: Amostragem (fatia 2 da Onda 2b). Análise AR-AGM-01, decisões D-AGM-01 a 07 aprovadas em 31/12/2026.
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
--
--  1. amostragens (programada, amostrada, concluída, cancelada), respostas do checklist e histórico imutáveis.
--  2. Programar uma vez por solicitação e tipo, só com regra de amostragem vigente (a versão fica guardada); reagendar e cancelar com motivo.
--  3. Registrar (só o responsável, com assinatura de autor) e verificar (outra pessoa, com assinatura de revisor).
--  4. Quantidades conferidas pelo banco (estabilidade entra na soma; não passa do lote); sem baixa de saldo (Onda 3).
--  5. Funções de acesso qualidade.amostragem, qualidade.amostragem_registrar e qualidade.amostragem_verificar; aviso de amostragem atrasada.
--  Limite conhecido: a tolerância da regra só é conferida quando o critério é "quantidade fixa" e a unidade da regra é a do lote.

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.amostragens (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  numero           text not null,
  solicitacao_id   uuid not null,
  lote_id          uuid not null,
  tipo_analise     text not null check (tipo_analise in ('fisico_quimica', 'microbiologica')),
  regra_id         uuid not null,
  regra_numero     text not null,
  regra_versao     integer not null,
  responsavel_id   uuid not null,
  data_inicio      date not null,
  situacao         text not null default 'programada' check (situacao in ('programada', 'amostrada', 'concluida', 'cancelada')),
  amostrador_id    uuid,
  retirada_em      timestamptz,
  qtd_analise      numeric(18, 4) check (qtd_analise is null or qtd_analise >= 0),
  qtd_retencao     numeric(18, 4) check (qtd_retencao is null or qtd_retencao >= 0),
  qtd_referencia   numeric(18, 4) check (qtd_referencia is null or qtd_referencia >= 0),
  qtd_estabilidade numeric(18, 4) check (qtd_estabilidade is null or qtd_estabilidade >= 0),
  observacao       text,
  verificador_id   uuid,
  verificada_em    timestamptz,
  programada_em    timestamptz not null default now(),
  programada_por   uuid not null default auth.uid(),
  versao           integer not null default 1,
  criado_em        timestamptz not null default now(),
  criado_por       uuid default auth.uid(),
  atualizado_em    timestamptz,
  atualizado_por   uuid,
  unique (id, empresa_id),
  unique (empresa_id, numero),
  foreign key (solicitacao_id, empresa_id) references ilab.solicitacoes_analise (id, empresa_id),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  foreign key (regra_id, empresa_id) references ilab.regras_amostragem (id, empresa_id)
);
create unique index amostragens_uma_por_tipo on ilab.amostragens (empresa_id, solicitacao_id, tipo_analise) where situacao <> 'cancelada';
create index amostragens_lote on ilab.amostragens (empresa_id, lote_id);
create index amostragens_situacao on ilab.amostragens (empresa_id, situacao, data_inicio);
create trigger amostragens_carimbo before update on ilab.amostragens
  for each row execute function ilab_interno.carimbar();
create trigger amostragens_auditoria after insert or update on ilab.amostragens
  for each row execute function ilab_interno.registrar_auditoria();

create table ilab.amostragem_respostas (
  id            bigint generated always as identity primary key,
  empresa_id    uuid not null references ilab.empresas (id),
  amostragem_id uuid not null,
  ordem         integer not null,
  pergunta      text not null,
  obrigatoria   boolean not null,
  resposta      text not null check (resposta in ('sim', 'nao', 'nao_se_aplica')),
  observacao    text,
  foreign key (amostragem_id, empresa_id) references ilab.amostragens (id, empresa_id)
);
create index amostragem_respostas_a on ilab.amostragem_respostas (empresa_id, amostragem_id, ordem);

create table ilab.amostragem_historico (
  id            bigint generated always as identity primary key,
  empresa_id    uuid not null references ilab.empresas (id),
  amostragem_id uuid not null,
  passo         text not null check (passo in ('programada', 'reagendada', 'registrada', 'verificada', 'cancelada')),
  de            text,
  para          text not null,
  motivo        text,
  assinatura_id bigint unique,
  usuario_id    uuid default auth.uid(),
  em            timestamptz not null default now(),
  foreign key (amostragem_id, empresa_id) references ilab.amostragens (id, empresa_id)
);
create index amostragem_historico_a on ilab.amostragem_historico (empresa_id, amostragem_id, em);

create function ilab_interno.proteger_amostragem() returns trigger
language plpgsql as $$
begin
  if tg_table_name = 'amostragens' and tg_op = 'UPDATE' and old.situacao in ('programada', 'amostrada') then
    return new;
  end if;
  raise exception 'Amostragem verificada ou cancelada não pode ser alterada nem apagada.';
end $$;
revoke execute on function ilab_interno.proteger_amostragem() from public, anon, authenticated;
create trigger amostragens_protegida before update or delete on ilab.amostragens
  for each row execute function ilab_interno.proteger_amostragem();
create trigger amostragens_sem_truncate before truncate on ilab.amostragens
  for each statement execute function ilab_interno.proteger_amostragem();

create function ilab_interno.bloquear_registro_da_amostragem() returns trigger
language plpgsql as $$
begin
  raise exception 'Este registro da amostragem não pode ser alterado nem apagado.';
end $$;
revoke execute on function ilab_interno.bloquear_registro_da_amostragem() from public, anon, authenticated;
create trigger amostragem_respostas_imutavel before update or delete on ilab.amostragem_respostas
  for each row execute function ilab_interno.bloquear_registro_da_amostragem();
create trigger amostragem_respostas_sem_truncate before truncate on ilab.amostragem_respostas
  for each statement execute function ilab_interno.bloquear_registro_da_amostragem();
create trigger amostragem_historico_imutavel before update or delete on ilab.amostragem_historico
  for each row execute function ilab_interno.bloquear_registro_da_amostragem();
create trigger amostragem_historico_sem_truncate before truncate on ilab.amostragem_historico
  for each statement execute function ilab_interno.bloquear_registro_da_amostragem();

alter table ilab.amostragens enable row level security;
alter table ilab.amostragem_respostas enable row level security;
alter table ilab.amostragem_historico enable row level security;
create policy amostragens_sel on ilab.amostragens for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.amostragem', 'consultar'));
create policy amostragem_respostas_sel on ilab.amostragem_respostas for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.amostragem', 'consultar'));
create policy amostragem_historico_sel on ilab.amostragem_historico for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('qualidade.amostragem', 'historico'));
grant select on ilab.amostragens, ilab.amostragem_respostas, ilab.amostragem_historico to authenticated;
revoke all on ilab.amostragens, ilab.amostragem_respostas, ilab.amostragem_historico from anon;
revoke insert, update, delete, truncate on ilab.amostragens, ilab.amostragem_respostas, ilab.amostragem_historico from authenticated;
grant all on ilab.amostragens, ilab.amostragem_respostas, ilab.amostragem_historico to service_role;

-- ---------------------------------------------------------------------------
-- 2. Funções de acesso e aviso
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('qualidade.amostragem', 'Qualidade', 'Amostragem: programar e consultar'),
  ('qualidade.amostragem_registrar', 'Qualidade', 'Amostragem: registrar a retirada (amostrador)'),
  ('qualidade.amostragem_verificar', 'Qualidade', 'Amostragem: verificar o registro (verificador)');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('qualidade.amostragem'), ('qualidade.amostragem_registrar'), ('qualidade.amostragem_verificar')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

create function ilab_interno.avisos_amostragem_atrasada(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language sql stable security definer set search_path = '' as $$
  select a.id::text, a.versao::text,
         'A amostragem ' || a.numero || ' estava programada para ' || to_char(a.data_inicio, 'DD/MM/YYYY') || ' e ainda não foi registrada.',
         'qualidade/amostragens', 'atencao', a.data_inicio
    from ilab.amostragens a
   where a.empresa_id = p_empresa and a.situacao = 'programada' and a.data_inicio < current_date
$$;
revoke execute on function ilab_interno.avisos_amostragem_atrasada(uuid) from public, anon, authenticated;

insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('amostragem_atrasada', 'Qualidade', 'Amostragem atrasada',
   'Amostragem programada cuja data de início já passou e que ainda não foi registrada.',
   'qualidade.amostragem', 'consultar', 'avisos_amostragem_atrasada', 110);

-- ---------------------------------------------------------------------------
-- 3. Apoio interno
-- ---------------------------------------------------------------------------
create function ilab_interno.usuario_tem_funcao(p_usuario uuid, p_funcao text, p_acao text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(bool_or(case p_acao when 'consultar' then pf.consultar when 'incluir' then pf.incluir when 'alterar' then pf.alterar else false end), false)
    from ilab.usuario_perfis up
    join ilab.usuarios u on u.id = up.usuario_id and u.ativo and u.empresa_id = ilab_interno.empresa_atual()
    join ilab.perfis p on p.id = up.perfil_id and p.ativo
    join ilab.perfil_funcoes pf on pf.perfil_id = p.id
   where up.usuario_id = p_usuario and pf.funcao_chave = p_funcao
$$;
revoke execute on function ilab_interno.usuario_tem_funcao(uuid, text, text) from public, anon, authenticated;

create function ilab_interno.assinatura_da_amostragem(p_amostragem uuid, p_significado text, p_depois_de timestamptz) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = 'amostragens'
     and s.registro_id = p_amostragem::text and s.significado = p_significado
     and s.assinado_em >= now() - interval '10 minutes' and s.assinado_em >= p_depois_de
     and not exists (select 1 from ilab.amostragem_historico h where h.assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;
revoke execute on function ilab_interno.assinatura_da_amostragem(uuid, text, timestamptz) from public, anon, authenticated;

create function ilab_interno.gravar_passo_amostragem(p_amostragem uuid, p_passo text, p_de text, p_para text, p_motivo text, p_assinatura bigint)
returns void
language sql security definer set search_path = '' as $$
  insert into ilab.amostragem_historico (empresa_id, amostragem_id, passo, de, para, motivo, assinatura_id)
  values (ilab_interno.empresa_atual(), p_amostragem, p_passo, p_de, p_para, p_motivo, p_assinatura)
$$;
revoke execute on function ilab_interno.gravar_passo_amostragem(uuid, text, text, text, text, bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Programar, reagendar e cancelar
-- ---------------------------------------------------------------------------
create function ilab.programar_amostragem(p_solicitacao uuid, p_tipo text, p_responsavel uuid, p_data date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); s ilab.solicitacoes_analise; v_lote ilab.lotes; r ilab.regras_amostragem; v_id uuid;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.amostragem', 'incluir') then
    raise exception 'Você não tem permissão para programar amostragens.';
  end if;
  select * into s from ilab.solicitacoes_analise where id = p_solicitacao and empresa_id = v_emp for update;
  if not found then raise exception 'Solicitação de análise não encontrada.'; end if;
  if s.situacao not in ('aberta', 'em_andamento') then
    raise exception 'A solicitação não está em condição de receber amostragem (situação: %).', s.situacao;
  end if;
  if p_tipo is null or p_tipo not in ('fisico_quimica', 'microbiologica') then raise exception 'Tipo de análise inválido.'; end if;
  select * into v_lote from ilab.lotes where id = s.lote_id and empresa_id = v_emp;
  if exists (select 1 from ilab.amostragens a where a.empresa_id = v_emp and a.solicitacao_id = p_solicitacao and a.tipo_analise = p_tipo and a.situacao <> 'cancelada') then
    raise exception 'Já existe amostragem para esta solicitação e tipo de análise. Use reagendar.';
  end if;
  select * into r from ilab.regras_amostragem
   where empresa_id = v_emp and material_id = v_lote.material_id and tipo_analise = p_tipo and situacao = 'vigente';
  if not found then
    raise exception 'Este material não tem regra de amostragem vigente para este tipo de análise. Cadastre e aprove a regra antes.';
  end if;
  if p_responsavel is null or not ilab_interno.usuario_tem_funcao(p_responsavel, 'qualidade.amostragem_registrar', 'alterar') then
    raise exception 'O responsável precisa ter a função de amostrador.';
  end if;
  if p_data is null or p_data < current_date then raise exception 'A data de início não pode ser anterior a hoje.'; end if;
  insert into ilab.amostragens (empresa_id, numero, solicitacao_id, lote_id, tipo_analise, regra_id, regra_numero, regra_versao, responsavel_id, data_inicio)
    values (v_emp, ilab_interno.numero_da_regra(v_emp, 'AGM-' || to_char(current_date, 'YYYY')), p_solicitacao, s.lote_id, p_tipo,
            r.id, r.numero, r.versao_regra, p_responsavel, p_data)
    returning id into v_id;
  update ilab.solicitacoes_analise set situacao = 'em_andamento' where id = p_solicitacao and situacao = 'aberta';
  perform ilab_interno.gravar_passo_amostragem(v_id, 'programada', null, 'programada', 'Amostragem programada', null);
  return v_id;
end $$;
revoke execute on function ilab.programar_amostragem(uuid, text, uuid, date) from public, anon;
grant execute on function ilab.programar_amostragem(uuid, text, uuid, date) to authenticated;

create function ilab.reagendar_amostragem(p_amostragem uuid, p_versao integer, p_responsavel uuid, p_data date, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); a ilab.amostragens; v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.amostragem', 'alterar') then
    raise exception 'Você não tem permissão para reagendar amostragens.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  select * into a from ilab.amostragens where id = p_amostragem and empresa_id = v_emp for update;
  if not found then raise exception 'Amostragem não encontrada.'; end if;
  if a.versao is distinct from p_versao then raise exception 'A amostragem mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if a.situacao <> 'programada' then raise exception 'Amostragem verificada ou cancelada não pode ser alterada nem apagada.'; end if;
  if p_responsavel is null or not ilab_interno.usuario_tem_funcao(p_responsavel, 'qualidade.amostragem_registrar', 'alterar') then
    raise exception 'O responsável precisa ter a função de amostrador.';
  end if;
  if p_data is null or p_data < current_date then raise exception 'A data de início não pode ser anterior a hoje.'; end if;
  update ilab.amostragens set responsavel_id = p_responsavel, data_inicio = p_data, versao = versao + 1 where id = p_amostragem;
  perform ilab_interno.gravar_passo_amostragem(p_amostragem, 'reagendada', 'programada', 'programada',
    v_mot || ' (de ' || to_char(a.data_inicio, 'DD/MM/YYYY') || ' para ' || to_char(p_data, 'DD/MM/YYYY') || ')', null);
end $$;
revoke execute on function ilab.reagendar_amostragem(uuid, integer, uuid, date, text) from public, anon;
grant execute on function ilab.reagendar_amostragem(uuid, integer, uuid, date, text) to authenticated;

create function ilab.cancelar_amostragem(p_amostragem uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); a ilab.amostragens; v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.amostragem', 'alterar') then
    raise exception 'Você não tem permissão para cancelar amostragens.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  select * into a from ilab.amostragens where id = p_amostragem and empresa_id = v_emp for update;
  if not found then raise exception 'Amostragem não encontrada.'; end if;
  if a.versao is distinct from p_versao then raise exception 'A amostragem mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if a.situacao not in ('programada', 'amostrada') then raise exception 'Amostragem verificada ou cancelada não pode ser alterada nem apagada.'; end if;
  update ilab.amostragens set situacao = 'cancelada', versao = versao + 1 where id = p_amostragem;
  perform ilab_interno.gravar_passo_amostragem(p_amostragem, 'cancelada', a.situacao, 'cancelada', v_mot, null);
  if not exists (select 1 from ilab.amostragens x where x.empresa_id = v_emp and x.solicitacao_id = a.solicitacao_id and x.situacao <> 'cancelada') then
    update ilab.solicitacoes_analise set situacao = 'aberta' where id = a.solicitacao_id and situacao = 'em_andamento';
  end if;
end $$;
revoke execute on function ilab.cancelar_amostragem(uuid, integer, text) from public, anon;
grant execute on function ilab.cancelar_amostragem(uuid, integer, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Registrar e verificar
-- ---------------------------------------------------------------------------
-- p_respostas: lista JSON de {"ordem": 1, "resposta": "sim|nao|nao_se_aplica", "observacao": "..."}
create function ilab.registrar_amostragem(p_amostragem uuid, p_versao integer, p_retirada_em timestamptz,
  p_qtd_analise numeric, p_qtd_retencao numeric, p_qtd_referencia numeric, p_qtd_estabilidade numeric,
  p_observacao text, p_respostas jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); a ilab.amostragens; r ilab.regras_amostragem; v_lote ilab.lotes; m ilab.materiais;
  v_total numeric; v_outros numeric; v_ass bigint; p record; v_resp record; v_esp numeric; v_dif numeric; v_fora boolean := false;
  v_obs text := nullif(btrim(coalesce(p_observacao, '')), '');
begin
  if v_emp is null or not ilab_interno.pode('qualidade.amostragem_registrar', 'alterar') then
    raise exception 'Você não tem permissão para registrar amostragens.';
  end if;
  select * into a from ilab.amostragens where id = p_amostragem and empresa_id = v_emp for update;
  if not found then raise exception 'Amostragem não encontrada.'; end if;
  if a.versao is distinct from p_versao then raise exception 'A amostragem mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if a.situacao <> 'programada' then raise exception 'Amostragem verificada ou cancelada não pode ser alterada nem apagada.'; end if;
  if a.responsavel_id <> auth.uid() then raise exception 'Só o responsável programado registra esta amostragem.'; end if;
  if p_retirada_em is null or p_retirada_em > now() or p_retirada_em < a.programada_em then
    raise exception 'A data e a hora da retirada não podem estar no futuro nem antes da programação.';
  end if;
  if p_qtd_analise is null or p_qtd_retencao is null or p_qtd_referencia is null or p_qtd_estabilidade is null
     or p_qtd_analise < 0 or p_qtd_retencao < 0 or p_qtd_referencia < 0 or p_qtd_estabilidade < 0 then
    raise exception 'Quantidades inválidas: nenhuma negativa, total maior que zero e dentro da quantidade do lote.';
  end if;
  v_total := p_qtd_analise + p_qtd_retencao + p_qtd_referencia + p_qtd_estabilidade;
  if v_total <= 0 then
    raise exception 'Quantidades inválidas: nenhuma negativa, total maior que zero e dentro da quantidade do lote.';
  end if;
  select * into v_lote from ilab.lotes where id = a.lote_id and empresa_id = v_emp for update;
  select coalesce(sum(coalesce(x.qtd_analise, 0) + coalesce(x.qtd_retencao, 0) + coalesce(x.qtd_referencia, 0) + coalesce(x.qtd_estabilidade, 0)), 0)
    into v_outros from ilab.amostragens x
   where x.empresa_id = v_emp and x.lote_id = a.lote_id and x.id <> a.id and x.situacao in ('amostrada', 'concluida');
  if v_outros + v_total > v_lote.quantidade_inicial then
    raise exception 'Quantidades inválidas: nenhuma negativa, total maior que zero e dentro da quantidade do lote.';
  end if;
  select * into m from ilab.materiais where id = v_lote.material_id and empresa_id = v_emp;
  if p_qtd_retencao > 0 and not m.exige_amostra_retencao then raise exception 'Este material não tem a marca para amostra de retenção.'; end if;
  if p_qtd_referencia > 0 and not m.exige_amostra_referencia then raise exception 'Este material não tem a marca para amostra de referência.'; end if;
  if p_qtd_estabilidade > 0 and not m.exige_estudo_estabilidade then raise exception 'Este material não tem a marca para amostra de estabilidade.'; end if;

  select * into r from ilab.regras_amostragem where id = a.regra_id and empresa_id = v_emp;
  -- tolerância: só quando o critério é quantidade fixa e a unidade da regra é a do lote
  if r.criterio = 'quantidade_fixa' and r.unidade_id = v_lote.unidade_id and r.quantidade > 0 then
    v_dif := abs(v_total - r.quantidade);
    v_fora := case r.tipo_tolerancia when 'percentual' then v_dif / r.quantidade * 100 > r.tolerancia else v_dif > r.tolerancia end;
    if v_fora and v_obs is null then raise exception 'A quantidade está fora da tolerância da regra: informe a observação.'; end if;
  end if;

  -- checklist da regra
  if p_respostas is null or jsonb_typeof(p_respostas) <> 'array' then p_respostas := '[]'::jsonb; end if;
  if r.checklist_id is not null then
    for p in select q.ordem, q.texto, q.obrigatoria from ilab.checklist_modelo_perguntas q
              where q.empresa_id = v_emp and q.modelo_id = r.checklist_id and q.ativo order by q.ordem loop
      select x.resposta, nullif(btrim(coalesce(x.observacao, '')), '') as observacao into v_resp
        from jsonb_to_recordset(p_respostas) as x(ordem integer, resposta text, observacao text) where x.ordem = p.ordem limit 1;
      if v_resp.resposta is null then
        if p.obrigatoria then raise exception 'Responda o checklist: há pergunta obrigatória sem resposta ou respondida "não".'; end if;
        continue;
      end if;
      if v_resp.resposta not in ('sim', 'nao', 'nao_se_aplica') then raise exception 'Resposta de checklist inválida.'; end if;
      if v_resp.resposta = 'nao' and (p.obrigatoria or v_resp.observacao is null) then
        raise exception 'Responda o checklist: há pergunta obrigatória sem resposta ou respondida "não".';
      end if;
      insert into ilab.amostragem_respostas (empresa_id, amostragem_id, ordem, pergunta, obrigatoria, resposta, observacao)
        values (v_emp, a.id, p.ordem, p.texto, p.obrigatoria, v_resp.resposta, v_resp.observacao);
    end loop;
  end if;

  v_ass := ilab_interno.assinatura_da_amostragem(a.id, 'autor', a.programada_em);
  if v_ass is null then raise exception 'Assine com a sua senha antes de continuar.'; end if;

  update ilab.amostragens set situacao = 'amostrada', amostrador_id = auth.uid(), retirada_em = p_retirada_em,
         qtd_analise = p_qtd_analise, qtd_retencao = p_qtd_retencao, qtd_referencia = p_qtd_referencia, qtd_estabilidade = p_qtd_estabilidade,
         observacao = v_obs, versao = versao + 1
   where id = a.id;
  perform ilab_interno.gravar_passo_amostragem(a.id, 'registrada', 'programada', 'amostrada', 'Amostragem registrada com assinatura', v_ass);
end $$;
revoke execute on function ilab.registrar_amostragem(uuid, integer, timestamptz, numeric, numeric, numeric, numeric, text, jsonb) from public, anon;
grant execute on function ilab.registrar_amostragem(uuid, integer, timestamptz, numeric, numeric, numeric, numeric, text, jsonb) to authenticated;

create function ilab.verificar_amostragem(p_amostragem uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); a ilab.amostragens; v_ass bigint;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.amostragem_verificar', 'alterar') then
    raise exception 'Você não tem permissão para verificar amostragens.';
  end if;
  select * into a from ilab.amostragens where id = p_amostragem and empresa_id = v_emp for update;
  if not found then raise exception 'Amostragem não encontrada.'; end if;
  if a.versao is distinct from p_versao then raise exception 'A amostragem mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if a.situacao <> 'amostrada' then raise exception 'Só se verifica uma amostragem já registrada (situação atual: %).', a.situacao; end if;
  if a.amostrador_id = auth.uid() then raise exception 'Quem retirou a amostra não pode verificá-la.'; end if;
  v_ass := ilab_interno.assinatura_da_amostragem(a.id, 'revisor', a.retirada_em);
  if v_ass is null then raise exception 'Assine com a sua senha antes de continuar.'; end if;
  update ilab.amostragens set situacao = 'concluida', verificador_id = auth.uid(), verificada_em = now(), versao = versao + 1 where id = a.id;
  perform ilab_interno.gravar_passo_amostragem(a.id, 'verificada', 'amostrada', 'concluida', 'Verificada com assinatura', v_ass);
end $$;
revoke execute on function ilab.verificar_amostragem(uuid, integer) from public, anon;
grant execute on function ilab.verificar_amostragem(uuid, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Consultas
-- ---------------------------------------------------------------------------
create function ilab.solicitacoes_para_amostragem()
returns table (id uuid, lote text, lote_fabricante text, material text, situacao text, aberta_em timestamptz, tipos_programados text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.amostragem', 'consultar') then
    raise exception 'Você não tem permissão para consultar amostragens.';
  end if;
  return query
    select s.id, l.numero_interno, l.lote_fabricante, m.codigo || ' · ' || m.descricao, s.situacao, s.aberta_em,
           coalesce((select string_agg(a.tipo_analise, ',' order by a.tipo_analise) from ilab.amostragens a
                      where a.empresa_id = s.empresa_id and a.solicitacao_id = s.id and a.situacao <> 'cancelada'), '')
      from ilab.solicitacoes_analise s
      join ilab.lotes l on l.id = s.lote_id and l.empresa_id = s.empresa_id
      join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
     where s.empresa_id = v_emp and s.situacao in ('aberta', 'em_andamento')
     order by s.aberta_em;
end $$;
revoke execute on function ilab.solicitacoes_para_amostragem() from public, anon;
grant execute on function ilab.solicitacoes_para_amostragem() to authenticated;

create function ilab.amostradores()
returns table (id uuid, nome text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.amostragem', 'consultar') then
    raise exception 'Você não tem permissão para consultar amostragens.';
  end if;
  return query
    select u.id, u.nome from ilab.usuarios u
     where u.empresa_id = v_emp and u.ativo and ilab_interno.usuario_tem_funcao(u.id, 'qualidade.amostragem_registrar', 'alterar')
     order by u.nome;
end $$;
revoke execute on function ilab.amostradores() from public, anon;
grant execute on function ilab.amostradores() to authenticated;

create function ilab.listar_amostragens(p_situacao text default null, p_busca text default null, p_atrasadas boolean default false,
                                        p_limite integer default 50, p_deslocamento integer default 0)
returns table (id uuid, numero text, lote text, material text, tipo_analise text, responsavel text, data_inicio date, situacao text,
               versao integer, regra text, atrasada boolean, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.amostragem', 'consultar') then
    raise exception 'Você não tem permissão para consultar amostragens.';
  end if;
  if p_situacao is not null and p_situacao not in ('programada', 'amostrada', 'concluida', 'cancelada') then raise exception 'Situação inválida.'; end if;
  return query
    with b as (
      select a.id, a.numero, l.numero_interno as lote, m.codigo || ' · ' || m.descricao as material, a.tipo_analise, u.nome as responsavel,
             a.data_inicio, a.situacao, a.versao, a.regra_numero || ' v' || a.regra_versao as regra,
             (a.situacao = 'programada' and a.data_inicio < current_date) as atrasada
        from ilab.amostragens a
        join ilab.lotes l on l.id = a.lote_id and l.empresa_id = a.empresa_id
        join ilab.materiais m on m.id = l.material_id and m.empresa_id = l.empresa_id
        left join ilab.usuarios u on u.id = a.responsavel_id
       where a.empresa_id = v_emp)
    select b.id, b.numero, b.lote, b.material, b.tipo_analise, b.responsavel, b.data_inicio, b.situacao, b.versao, b.regra, b.atrasada, count(*) over ()
      from b
     where (p_situacao is null or b.situacao = p_situacao)
       and (not coalesce(p_atrasadas, false) or b.atrasada)
       and (p_busca is null or btrim(p_busca) = '' or b.numero ilike '%' || btrim(p_busca) || '%' or b.lote ilike '%' || btrim(p_busca) || '%'
            or b.material ilike '%' || btrim(p_busca) || '%')
     order by b.data_inicio, b.numero
     limit greatest(least(coalesce(p_limite, 50), 200), 1) offset greatest(coalesce(p_deslocamento, 0), 0);
end $$;
revoke execute on function ilab.listar_amostragens(text, text, boolean, integer, integer) from public, anon;
grant execute on function ilab.listar_amostragens(text, text, boolean, integer, integer) to authenticated;

create function ilab.detalhe_da_amostragem(p_amostragem uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); a ilab.amostragens; r ilab.regras_amostragem; v_l ilab.lotes;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.amostragem', 'consultar') then
    raise exception 'Você não tem permissão para consultar amostragens.';
  end if;
  select * into a from ilab.amostragens where id = p_amostragem and empresa_id = v_emp;
  if not found then raise exception 'Amostragem não encontrada.'; end if;
  select * into r from ilab.regras_amostragem where id = a.regra_id and empresa_id = v_emp;
  select * into v_l from ilab.lotes where id = a.lote_id and empresa_id = v_emp;
  return to_jsonb(a) || jsonb_build_object(
    'lote_numero', v_l.numero_interno,
    'lote_quantidade', v_l.quantidade_inicial,
    'material_nome', (select m.codigo || ' · ' || m.descricao from ilab.materiais m where m.id = v_l.material_id and m.empresa_id = v_emp),
    'unidade_sigla', (select u.sigla from ilab.unidades_medida u where u.id = v_l.unidade_id and u.empresa_id = v_emp),
    'responsavel_nome', (select u.nome from ilab.usuarios u where u.id = a.responsavel_id),
    'amostrador_nome', (select u.nome from ilab.usuarios u where u.id = a.amostrador_id),
    'verificador_nome', (select u.nome from ilab.usuarios u where u.id = a.verificador_id),
    'regra_criterio', r.criterio, 'regra_quantidade', r.quantidade,
    'regra_unidade', (select u.sigla from ilab.unidades_medida u where u.id = r.unidade_id and u.empresa_id = v_emp),
    'regra_tolerancia', r.tolerancia, 'regra_tipo_tolerancia', r.tipo_tolerancia,
    'regra_metodo', r.metodo, 'regra_utensilios', r.utensilios, 'regra_recipiente', r.recipiente,
    'regra_identificacao', r.identificacao, 'regra_precaucoes', r.precaucoes,
    'perguntas', case when a.situacao = 'programada' and r.checklist_id is not null then
      (select coalesce(jsonb_agg(jsonb_build_object('ordem', q.ordem, 'texto', q.texto, 'obrigatoria', q.obrigatoria) order by q.ordem), '[]'::jsonb)
         from ilab.checklist_modelo_perguntas q where q.empresa_id = v_emp and q.modelo_id = r.checklist_id and q.ativo)
      else '[]'::jsonb end,
    'respostas', (select coalesce(jsonb_agg(jsonb_build_object('ordem', x.ordem, 'pergunta', x.pergunta, 'obrigatoria', x.obrigatoria,
                    'resposta', x.resposta, 'observacao', x.observacao) order by x.ordem), '[]'::jsonb)
                    from ilab.amostragem_respostas x where x.empresa_id = v_emp and x.amostragem_id = a.id));
end $$;
revoke execute on function ilab.detalhe_da_amostragem(uuid) from public, anon;
grant execute on function ilab.detalhe_da_amostragem(uuid) to authenticated;

create function ilab.historico_da_amostragem(p_amostragem uuid)
returns table (em timestamptz, passo text, de text, para text, motivo text, assinada boolean, quem text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('qualidade.amostragem', 'historico') then
    raise exception 'Você não tem permissão para ver o histórico de amostragens.';
  end if;
  return query
    select h.em, h.passo, h.de, h.para, h.motivo, h.assinatura_id is not null, coalesce(u.nome, 'Sistema')
      from ilab.amostragem_historico h left join ilab.usuarios u on u.id = h.usuario_id
     where h.empresa_id = v_emp and h.amostragem_id = p_amostragem order by h.id;
end $$;
revoke execute on function ilab.historico_da_amostragem(uuid) from public, anon;
grant execute on function ilab.historico_da_amostragem(uuid) to authenticated;

create function ilab.exportar_amostragens(p_situacao text default null)
returns table (numero text, lote text, material text, tipo_analise text, responsavel text, data_inicio text, situacao text, regra text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('qualidade.amostragem', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir ou exportar amostragens.';
  end if;
  if p_situacao is not null and p_situacao not in ('programada', 'amostrada', 'concluida', 'cancelada') then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.numero), '[]'::jsonb) into v_n, v_dados
    from (select l.numero, l.lote, l.material,
                 case l.tipo_analise when 'fisico_quimica' then 'Físico-química' else 'Microbiológica' end as tipo_analise,
                 l.responsavel, to_char(l.data_inicio, 'DD/MM/YYYY') as data_inicio,
                 case l.situacao when 'programada' then 'Programada' when 'amostrada' then 'Amostrada' when 'concluida' then 'Concluída' else 'Cancelada' end as situacao,
                 l.regra
            from ilab.listar_amostragens(p_situacao, null, false, 200, 0) l) x;
  perform ilab_interno.registrar_emissao('amostragens', 'exportacao', jsonb_build_object('situacao', p_situacao), v_n);
  return query select t.numero, t.lote, t.material, t.tipo_analise, t.responsavel, t.data_inicio, t.situacao, t.regra
    from jsonb_to_recordset(v_dados) as t(numero text, lote text, material text, tipo_analise text, responsavel text, data_inicio text, situacao text, regra text);
end $$;
revoke execute on function ilab.exportar_amostragens(text) from public, anon;
grant execute on function ilab.exportar_amostragens(text) to authenticated;

notify pgrst, 'reload schema';
