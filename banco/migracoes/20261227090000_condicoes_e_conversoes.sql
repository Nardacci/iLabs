-- iLabs, nova versão. Migração 28: Condições de armazenagem e Conversão de unidades.
-- APLICADA no Supabase em 27/12/2026, com autorização do responsável (nome da migração lá: condicoes_e_conversoes). Testes: banco/testes/testes_condicoes_e_conversoes.mjs.
--
-- Origem: docs/roadmap/requisitos-condicoes-e-conversoes.md (AR-CS-01, 26/12/2026) e as decisões D-CS-01 a 06, aprovadas
-- pelo responsável em 27/12/2026. Antes: o Material guardava a condição como texto livre e não havia conversão de unidade.
--  1. ilab.condicoes_armazenagem: cadastro próprio (código gerado CA-0001, faixa de temperatura, umidade máxima, proteção da luz).
--     O Material passa a escolher da lista (materiais.condicao_armazenagem_id); os textos que já existiam viram condições
--     e a coluna de texto sai.
--  2. ilab.conversoes_unidade: fator entre duas unidades, geral (mesma grandeza) ou de um material (pode cruzar grandeza).
--     A inversa não se cadastra: o banco calcula. Fator entre 0,000001 e 1.000.000.
--  3. ilab.converter_quantidade: a conta feita uma vez só, no banco. Sem conversão cadastrada, recusa (nunca assume fator 1).
--  4. Exportação das duas listas (permissão "imprimir", registrada).
-- SJB, nível de segurança e tipo de armazenagem ficam de fora (D12 em aberto).

-- ---------------------------------------------------------------------------
-- 1. Condições de armazenagem
-- ---------------------------------------------------------------------------
create table ilab.condicoes_armazenagem (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references ilab.empresas (id),
  codigo           text not null,
  nome             text not null check (char_length(btrim(nome)) between 1 and 120),
  temperatura_min  numeric(5, 1) check (temperatura_min is null or temperatura_min between -80 and 60),
  temperatura_max  numeric(5, 1) check (temperatura_max is null or temperatura_max between -80 and 60),
  umidade_max      numeric(4, 1) check (umidade_max is null or umidade_max between 0 and 100),
  proteger_luz     boolean not null default false,
  observacoes      text check (observacoes is null or char_length(observacoes) <= 300),
  situacao         text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo            boolean generated always as (situacao = 'ativo') stored,
  criado_em        timestamptz not null default now(),
  criado_por       uuid default auth.uid(),
  atualizado_em    timestamptz,
  atualizado_por   uuid,
  unique (id, empresa_id)
);
create unique index condicoes_armazenagem_codigo on ilab.condicoes_armazenagem (empresa_id, codigo);
create unique index condicoes_armazenagem_nome_vivo on ilab.condicoes_armazenagem (empresa_id, lower(btrim(nome))) where situacao <> 'excluido';

create function ilab_interno.validar_condicao_armazenagem() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_dup text;
begin
  new.nome := btrim(coalesce(new.nome, ''));
  new.observacoes := nullif(btrim(coalesce(new.observacoes, '')), '');
  if new.nome = '' then raise exception 'Informe o nome da condição de armazenagem.'; end if;
  if new.umidade_max is not null and new.umidade_max not between 0 and 100 then
    raise exception 'A umidade deve ficar entre 0 e 100%%.';
  end if;
  if new.temperatura_min is not null and new.temperatura_max is not null and new.temperatura_min > new.temperatura_max then
    raise exception 'A temperatura mínima não pode ser maior que a máxima.';
  end if;
  if new.situacao <> 'excluido' then
    select c.nome into v_dup from ilab.condicoes_armazenagem c
     where c.empresa_id = new.empresa_id and lower(btrim(c.nome)) = lower(new.nome) and c.situacao <> 'excluido'
       and c.id is distinct from new.id limit 1;
    if v_dup is not null then raise exception 'Já existe uma condição com este nome: %.', v_dup; end if;
  end if;
  if tg_op = 'INSERT' then
    -- o código é gerado pelo sistema; só o dono do banco (carga inicial) pode trazer um
    if new.codigo is null or coalesce(current_setting('role', true), '') in ('authenticated', 'anon') then
      new.codigo := 'CA-' || lpad(ilab_interno.proximo_numero(new.empresa_id, 'condicoes_armazenagem')::text, 4, '0');
    end if;
  elsif new.codigo is distinct from old.codigo then
    raise exception 'O código da condição é gerado pelo sistema e não muda.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_condicao_armazenagem() from public, anon, authenticated;

-- Os textos que o Material já tinha viram condições (um por empresa e texto) e o vínculo passa a ser pelo id
alter table ilab.materiais add column condicao_armazenagem_id uuid;
alter table ilab.materiais add constraint materiais_condicao_fk
  foreign key (condicao_armazenagem_id, empresa_id) references ilab.condicoes_armazenagem (id, empresa_id);

alter table ilab.materiais disable trigger user;
alter table ilab.condicoes_armazenagem disable trigger user;
with textos as (
  select empresa_id, min(btrim(condicao_armazenagem)) as nome, lower(btrim(condicao_armazenagem)) as chave, min(criado_em) as primeiro
    from ilab.materiais where condicao_armazenagem is not null and btrim(condicao_armazenagem) <> ''
   group by empresa_id, lower(btrim(condicao_armazenagem))
), numeradas as (
  select t.*, row_number() over (partition by empresa_id order by primeiro, chave) as rn from textos t
)
insert into ilab.condicoes_armazenagem (empresa_id, codigo, nome, observacoes)
  select empresa_id, 'CA-' || lpad(rn::text, 4, '0'), nome, 'Migrada do texto livre do Material.' from numeradas;
insert into ilab_interno.sequencias (empresa_id, nome, ultimo)
  select empresa_id, 'condicoes_armazenagem', count(*) from ilab.condicoes_armazenagem group by empresa_id;
update ilab.materiais m set condicao_armazenagem_id = c.id
  from ilab.condicoes_armazenagem c
 where c.empresa_id = m.empresa_id and lower(btrim(c.nome)) = lower(btrim(m.condicao_armazenagem));
alter table ilab.materiais enable trigger user;
alter table ilab.condicoes_armazenagem enable trigger user;
alter table ilab.materiais drop constraint materiais_condicao_tamanho;
alter table ilab.materiais drop column condicao_armazenagem;

-- Quem escolhe a condição escolhe uma que esteja ativa
create function ilab_interno.validar_material_condicao() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_sit text;
begin
  if new.condicao_armazenagem_id is not null
     and (tg_op = 'INSERT' or new.condicao_armazenagem_id is distinct from old.condicao_armazenagem_id) then
    select c.situacao into v_sit from ilab.condicoes_armazenagem c
     where c.id = new.condicao_armazenagem_id and c.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' then
      raise exception 'A condição de armazenagem escolhida está inativa. Escolha outra ou reative a condição.';
    end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_material_condicao() from public, anon, authenticated;
create trigger materiais_valida_condicao before insert or update on ilab.materiais
  for each row execute function ilab_interno.validar_material_condicao();

-- ---------------------------------------------------------------------------
-- 2. Conversão de unidades
-- ---------------------------------------------------------------------------
create table ilab.conversoes_unidade (
  id                 uuid primary key default gen_random_uuid(),
  empresa_id         uuid not null references ilab.empresas (id),
  unidade_origem_id  uuid not null,
  unidade_destino_id uuid not null,
  material_id        uuid,
  fator              numeric(14, 6) not null check (fator between 0.000001 and 1000000),
  observacoes        text check (observacoes is null or char_length(observacoes) <= 300),
  situacao           text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo              boolean generated always as (situacao = 'ativo') stored,
  criado_em          timestamptz not null default now(),
  criado_por         uuid default auth.uid(),
  atualizado_em      timestamptz,
  atualizado_por     uuid,
  unique (id, empresa_id),
  foreign key (unidade_origem_id, empresa_id) references ilab.unidades_medida (id, empresa_id),
  foreign key (unidade_destino_id, empresa_id) references ilab.unidades_medida (id, empresa_id),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id),
  check (unidade_origem_id <> unidade_destino_id)
);
create unique index conversoes_unidade_par_ativo on ilab.conversoes_unidade
  (empresa_id, unidade_origem_id, unidade_destino_id, coalesce(material_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where situacao = 'ativo';
create index conversoes_unidade_material on ilab.conversoes_unidade (material_id) where material_id is not null;

create function ilab_interno.validar_conversao_unidade() returns trigger
language plpgsql security definer set search_path = '' as $$
declare g_o text; g_d text; v_existe boolean;
begin
  new.observacoes := nullif(btrim(coalesce(new.observacoes, '')), '');
  if new.unidade_origem_id = new.unidade_destino_id then
    raise exception 'Escolha unidades diferentes para a origem e o destino.';
  end if;
  if new.fator is null or new.fator <= 0 then raise exception 'O fator deve ser maior que zero.'; end if;
  if new.fator < 0.000001 or new.fator > 1000000 then
    raise exception 'O fator deve ficar entre 0,000001 e 1.000.000. Confira a digitação.';
  end if;
  if new.material_id is null then
    select grandeza into g_o from ilab.unidades_medida where id = new.unidade_origem_id and empresa_id = new.empresa_id;
    select grandeza into g_d from ilab.unidades_medida where id = new.unidade_destino_id and empresa_id = new.empresa_id;
    if g_o is distinct from g_d then
      raise exception 'Sem o material, só é possível converter unidades da mesma grandeza.';
    end if;
  end if;
  if new.situacao = 'ativo' then
    select exists (
      select 1 from ilab.conversoes_unidade c
       where c.empresa_id = new.empresa_id and c.situacao = 'ativo' and c.id is distinct from new.id
         and c.material_id is not distinct from new.material_id
         and ((c.unidade_origem_id = new.unidade_origem_id and c.unidade_destino_id = new.unidade_destino_id)
           or (c.unidade_origem_id = new.unidade_destino_id and c.unidade_destino_id = new.unidade_origem_id))
    ) into v_existe;
    if v_existe then
      raise exception 'Já existe uma conversão entre estas unidades (a inversa é calculada sozinha).';
    end if;
  end if;
  if tg_op = 'UPDATE' and (new.unidade_origem_id is distinct from old.unidade_origem_id
       or new.unidade_destino_id is distinct from old.unidade_destino_id or new.material_id is distinct from old.material_id) then
    raise exception 'As unidades e o material de uma conversão não mudam. Inative esta e cadastre outra.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_conversao_unidade() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Gatilhos comuns, função do catálogo e acesso por empresa e função
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['condicoes_armazenagem', 'conversoes_unidade'] loop
    execute format('create trigger %I before insert on ilab.%I for each row execute function ilab_interno.preencher_empresa()', t || '_empresa', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.carimbar()', t || '_carimbo', t);
    execute format('create trigger %I after insert or update or delete on ilab.%I for each row execute function ilab_interno.registrar_auditoria()', t || '_auditoria', t);
    execute format('create trigger %I before insert or update on ilab.%I for each row execute function ilab_interno.guardar_situacao()', t || '_guarda_situacao', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.exigir_motivo_na_alteracao()', t || '_motivo_na_alteracao', t);
  end loop;
end $$;
create trigger condicoes_armazenagem_valida before insert or update on ilab.condicoes_armazenagem
  for each row execute function ilab_interno.validar_condicao_armazenagem();
create trigger conversoes_unidade_valida before insert or update on ilab.conversoes_unidade
  for each row execute function ilab_interno.validar_conversao_unidade();

insert into ilab.funcoes (chave, modulo, nome) values
  ('cadastros.condicoes_armazenagem', 'Cadastros', 'Condições de armazenagem'),
  ('cadastros.conversoes_unidade', 'Cadastros', 'Conversão de unidades');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, true, true, true
    from ilab.perfis p cross join (values ('cadastros.condicoes_armazenagem'), ('cadastros.conversoes_unidade')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

call ilab_interno.proteger_tabela('condicoes_armazenagem', 'cadastros.condicoes_armazenagem');
call ilab_interno.proteger_tabela('conversoes_unidade', 'cadastros.conversoes_unidade');
grant select, insert, update on ilab.condicoes_armazenagem, ilab.conversoes_unidade to authenticated;
revoke delete, truncate on ilab.condicoes_armazenagem, ilab.conversoes_unidade from authenticated, anon;
grant all on ilab.condicoes_armazenagem, ilab.conversoes_unidade to service_role;
-- ---------------------------------------------------------------------------
-- 4. A conversão, feita uma vez só, no banco
-- ---------------------------------------------------------------------------
-- Procura nesta ordem: do material (direta, depois a inversa) e depois a geral (direta, depois a inversa).
-- Sem conversão cadastrada, recusa: nunca assume fator 1.
create function ilab.converter_quantidade(p_quantidade numeric, p_origem uuid, p_destino uuid, p_material uuid default null)
returns numeric
language plpgsql stable security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_fator numeric;
  v_so    text;
  v_sd    text;
begin
  if v_emp is null then raise exception 'Você não tem permissão para esta ação.'; end if;
  if p_quantidade is null then return null; end if;
  select sigla into v_so from ilab.unidades_medida where id = p_origem and empresa_id = v_emp;
  select sigla into v_sd from ilab.unidades_medida where id = p_destino and empresa_id = v_emp;
  if v_so is null or v_sd is null then raise exception 'Unidade de medida não encontrada.'; end if;
  if p_origem = p_destino then return p_quantidade; end if;

  select r.f into v_fator from (
    select c.fator as f, 1 as ordem from ilab.conversoes_unidade c
     where p_material is not null and c.material_id = p_material and c.empresa_id = v_emp and c.situacao = 'ativo'
       and c.unidade_origem_id = p_origem and c.unidade_destino_id = p_destino
    union all
    select 1 / c.fator, 2 from ilab.conversoes_unidade c
     where p_material is not null and c.material_id = p_material and c.empresa_id = v_emp and c.situacao = 'ativo'
       and c.unidade_origem_id = p_destino and c.unidade_destino_id = p_origem
    union all
    select c.fator, 3 from ilab.conversoes_unidade c
     where c.material_id is null and c.empresa_id = v_emp and c.situacao = 'ativo'
       and c.unidade_origem_id = p_origem and c.unidade_destino_id = p_destino
    union all
    select 1 / c.fator, 4 from ilab.conversoes_unidade c
     where c.material_id is null and c.empresa_id = v_emp and c.situacao = 'ativo'
       and c.unidade_origem_id = p_destino and c.unidade_destino_id = p_origem
    order by 2 limit 1) r;
  if v_fator is null then
    raise exception 'Não há conversão cadastrada de % para %. Cadastre antes de usar.', v_so, v_sd;
  end if;
  return round(p_quantidade * v_fator, 6);
end $$;
revoke execute on function ilab.converter_quantidade(numeric, uuid, uuid, uuid) from public, anon;
grant execute on function ilab.converter_quantidade(numeric, uuid, uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Exportar as listas (os mesmos filtros da lista; permissão "imprimir"; registrada)
-- ---------------------------------------------------------------------------
create function ilab.exportar_condicoes_armazenagem(p_busca text default null, p_situacoes text[] default null)
returns table (codigo text, nome text, temperatura_min text, temperatura_max text, umidade_max text, proteger_luz text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.condicoes_armazenagem', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar condições de armazenagem.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(b) order by b.nome), '[]'::jsonb) into v_n, v_dados
    from (
      select c.codigo, c.nome, c.temperatura_min::text, c.temperatura_max::text, c.umidade_max::text,
             case when c.proteger_luz then 'Sim' else 'Não' end as proteger_luz, c.situacao
        from ilab.condicoes_armazenagem c
       where c.empresa_id = v_emp and c.situacao = any (v_sit)
         and (v_busca is null or c.codigo ilike '%' || v_busca || '%' or c.nome ilike '%' || v_busca || '%')
    ) b;
  perform ilab_interno.registrar_emissao('condicoes_armazenagem', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit))), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(
    codigo text, nome text, temperatura_min text, temperatura_max text, umidade_max text, proteger_luz text, situacao text);
end $$;
revoke execute on function ilab.exportar_condicoes_armazenagem(text, text[]) from public, anon;
grant execute on function ilab.exportar_condicoes_armazenagem(text, text[]) to authenticated;

create function ilab.exportar_conversoes_unidade(p_busca text default null, p_situacoes text[] default null)
returns table (unidade_origem text, unidade_destino text, fator text, material text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.conversoes_unidade', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar conversões de unidade.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(b) order by b.unidade_origem, b.unidade_destino), '[]'::jsonb) into v_n, v_dados
    from (
      select uo.sigla as unidade_origem, ud.sigla as unidade_destino, c.fator::text as fator, coalesce(m.descricao, 'Geral') as material, c.situacao
        from ilab.conversoes_unidade c
        join ilab.unidades_medida uo on uo.id = c.unidade_origem_id
        join ilab.unidades_medida ud on ud.id = c.unidade_destino_id
        left join ilab.materiais m on m.id = c.material_id
       where c.empresa_id = v_emp and c.situacao = any (v_sit)
         and (v_busca is null or uo.sigla ilike '%' || v_busca || '%' or ud.sigla ilike '%' || v_busca || '%'
              or uo.nome ilike '%' || v_busca || '%' or ud.nome ilike '%' || v_busca || '%' or coalesce(m.descricao, '') ilike '%' || v_busca || '%')
    ) b;
  perform ilab_interno.registrar_emissao('conversoes_unidade', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit))), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(
    unidade_origem text, unidade_destino text, fator text, material text, situacao text);
end $$;
revoke execute on function ilab.exportar_conversoes_unidade(text, text[]) from public, anon;
grant execute on function ilab.exportar_conversoes_unidade(text, text[]) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. As funções genéricas (reescritas por inteiro; texto vigente da migração 27 mais as linhas novas)
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.funcao_do_cadastro(p_tabela text) returns text
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'         then 'cadastros.unidades_medida'
    when 'pessoas_juridicas'       then 'cadastros.pessoas_juridicas'
    when 'pessoa_juridica_enderecos' then 'cadastros.pessoas_juridicas'
    when 'pessoa_juridica_contatos'  then 'cadastros.pessoas_juridicas'
    when 'almoxarifados'           then 'cadastros.almoxarifados'
    when 'enderecos_almoxarifado'  then 'cadastros.almoxarifados'
    when 'materiais'               then 'cadastros.materiais'
    when 'funcoes_profissionais'   then 'acesso.funcoes_profissionais'
    when 'grupos_usuarios'         then 'acesso.grupos_usuarios'
    when 'profissionais'           then 'acesso.profissionais'
    when 'estrutura_organizacional' then 'organizacao.estrutura'
    when 'centros_custo'           then 'organizacao.centros_custo'
    when 'classificacoes_material' then 'cadastros.classificacoes_material'
    when 'materiais_insumo'        then 'cadastros.materiais'
    when 'materiais_medicamento'   then 'cadastros.materiais'
    when 'materiais_embalagem'     then 'cadastros.materiais'
    when 'materiais_fornecedores'  then 'cadastros.materiais'
    when 'condicoes_armazenagem'   then 'cadastros.condicoes_armazenagem'
    when 'conversoes_unidade'      then 'cadastros.conversoes_unidade'
    when 'kb_documentos'           then 'kb.documentos'
  end
$$;

create or replace function ilab_interno.colunas_editaveis(p_tabela text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'        then array['sigla', 'nome', 'grandeza']
    when 'pessoas_juridicas'      then array['cnpj', 'razao_social', 'nome_fantasia', 'tipos', 'inscricao_estadual', 'inscricao_municipal', 'site']
    when 'almoxarifados'          then array['codigo', 'nome', 'tipo']
    when 'enderecos_almoxarifado' then array['codigo', 'descricao']
    when 'materiais'              then array['codigo', 'descricao', 'tipo', 'unidade_id', 'controla_lote', 'exige_analise', 'prazo_reteste_dias',
      'classificacao_id', 'ncm', 'controla_validade', 'controla_destruicao', 'exige_teor', 'exige_umidade',
      'exige_amostra_retencao', 'exige_amostra_referencia', 'exige_estudo_estabilidade',
      'controle_anvisa', 'controle_policia_federal', 'controle_exercito', 'substancia_controlada',
      'condicao_armazenagem_id', 'refrigerado', 'estoque_minimo', 'estoque_maximo', 'almoxarifado_padrao_id',
      'exige_fornecedor_aprovado', 'exige_fabricante']
    when 'funcoes_profissionais'  then array['codigo', 'descricao', 'pode_assinar']
    when 'grupos_usuarios'        then array['codigo', 'nome']
    when 'profissionais'          then array['codigo', 'nome', 'cpf', 'grupo_id', 'setor_id', 'usuario_id',
      'data_nascimento', 'sexo', 'mae', 'pai', 'naturalidade_uf', 'naturalidade_municipio_id',
      'identidade', 'orgao_emissor_id', 'data_emissao', 'identidade_profissional', 'orgao_classe_id',
      'tel1_ddi', 'tel1_ddd', 'tel1_numero', 'tel2_ddi', 'tel2_ddd', 'tel2_numero',
      'cel1_ddi', 'cel1_ddd', 'cel1_numero', 'cel1_operadora_id', 'cel2_ddi', 'cel2_ddd', 'cel2_numero', 'cel2_operadora_id',
      'email', 'pais_id', 'cep', 'logradouro', 'endereco_numero', 'complemento', 'uf', 'municipio_id', 'bairro',
      'codigo_postal', 'cidade', 'cargo', 'matricula', 'especializacao']
    when 'estrutura_organizacional' then array['codigo', 'nome', 'tipo', 'pai_id', 'responsavel_id']
    when 'centros_custo'          then array['codigo', 'descricao']
    when 'classificacoes_material' then array['codigo', 'nome', 'pai_id']
    when 'materiais_insumo'       then array['dcb', 'importado']
    when 'materiais_medicamento'  then array['notificacao_simplificada', 'registro_anvisa', 'registro_validade', 'validade_produto_meses',
      'classe_terapeutica', 'forma_farmaceutica', 'via_administracao', 'restricao_uso', 'destinacao', 'conservacao', 'composicao', 'gtin']
    when 'materiais_embalagem'    then array['acondicionamento', 'apresentacao']
    when 'materiais_fornecedores' then array['codigo_no_fornecedor']
    when 'condicoes_armazenagem'  then array['nome', 'temperatura_min', 'temperatura_max', 'umidade_max', 'proteger_luz', 'observacoes']
    when 'conversoes_unidade'     then array['fator', 'observacoes']
    -- mantido do banco real (migrações da base de conhecimento, feitas em outra linha de trabalho)
    when 'kb_documentos'          then array['titulo', 'legenda', 'tipo', 'origem', 'confidencialidade', 'data_fonte', 'identificacao_oficial', 'consultado_em', 'situacao_lida']
  end
$$;


notify pgrst, 'reload schema';
