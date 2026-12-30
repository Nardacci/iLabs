-- Migração 42: Listas simples em estrutura única, Principal fatia P1. Análise AR-LST-01, decisões D-LST-01 a 08 aprovadas em 31/12/2026.
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
--
--  1. listas (catálogo do sistema) e lista_valores (valores por empresa, nunca excluídos).
--  2. Funções para salvar, inativar, reativar, listar, exportar e ler os valores ativos.
--  3. Valores iniciais por empresa (padrão proposto) e gatilho que os cria em empresa nova.
--  4. Profissional ganha estado civil (opções fixas), escolaridade e tipo de funcionário (listas), conferidos pelo banco.
--  5. Função de acesso cadastros.listas.
--  Decisão de detalhe: o código de um valor não muda depois de criado (mais simples e seguro que "só se usado").

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.listas (
  chave  text primary key,
  nome   text not null,
  modulo text not null,
  ordem  integer not null
);
insert into ilab.listas (chave, nome, modulo, ordem) values
  ('escolaridade',      'Escolaridade',                'Principal', 10),
  ('tipo_funcionario',  'Tipo de funcionário',         'Principal', 20),
  ('especificacao',     'Especificação',               'Principal', 30),
  ('grau_contaminacao', 'Grau de contaminação',        'Principal', 40),
  ('tipo_agua',         'Tipo de água',                'Principal', 50),
  ('tipo_manutencao',   'Tipo de manutenção',          'Principal', 60);
alter table ilab.listas enable row level security;
create policy listas_sel on ilab.listas for select to authenticated using (true);
revoke all on ilab.listas from public, anon, authenticated;
grant select on ilab.listas to authenticated;
grant all on ilab.listas to service_role;

create table ilab.lista_valores (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references ilab.empresas (id),
  lista         text not null references ilab.listas (chave),
  codigo        text not null check (char_length(btrim(codigo)) between 1 and 20),
  nome          text not null check (char_length(btrim(nome)) between 1 and 120),
  ordem         integer not null default 0,
  ativo         boolean not null default true,
  versao        integer not null default 1,
  criado_em     timestamptz not null default now(),
  criado_por    uuid default auth.uid(),
  atualizado_em timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id)
);
create unique index lista_valores_codigo on ilab.lista_valores (empresa_id, lista, lower(btrim(codigo)));
create unique index lista_valores_nome on ilab.lista_valores (empresa_id, lista, lower(btrim(nome)));
create trigger lista_valores_carimbo before update on ilab.lista_valores
  for each row execute function ilab_interno.carimbar();
create trigger lista_valores_auditoria after insert or update on ilab.lista_valores
  for each row execute function ilab_interno.registrar_auditoria();

create function ilab_interno.proteger_valor_lista() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    if new.codigo is distinct from old.codigo or new.lista is distinct from old.lista or new.empresa_id is distinct from old.empresa_id then
      raise exception 'O código de um valor não pode ser alterado depois de criado.';
    end if;
    return new;
  end if;
  raise exception 'Valor de lista não se exclui: inative.';
end $$;
revoke execute on function ilab_interno.proteger_valor_lista() from public, anon, authenticated;
create trigger lista_valores_protegida before update or delete on ilab.lista_valores
  for each row execute function ilab_interno.proteger_valor_lista();
create trigger lista_valores_sem_truncate before truncate on ilab.lista_valores
  for each statement execute function ilab_interno.proteger_valor_lista();

alter table ilab.lista_valores enable row level security;
create policy lista_valores_sel on ilab.lista_valores for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('cadastros.listas', 'consultar'));
grant select on ilab.lista_valores to authenticated;
revoke all on ilab.lista_valores from anon;
revoke insert, update, delete, truncate on ilab.lista_valores from authenticated;
grant all on ilab.lista_valores to service_role;

-- ---------------------------------------------------------------------------
-- 2. Função de acesso
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values ('cadastros.listas', 'Cadastros', 'Listas simples');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, 'cadastros.listas', true, true, true, false, true, true from ilab.perfis p where p.nome = 'Administrador'
  on conflict do nothing;

-- ---------------------------------------------------------------------------
-- 3. Valores iniciais (padrão proposto)
-- ---------------------------------------------------------------------------
create function ilab_interno.semear_listas(p_empresa uuid) returns void
language sql security definer set search_path = '' as $$
  insert into ilab.lista_valores (empresa_id, lista, codigo, nome, ordem)
  select p_empresa, v.lista, v.codigo, v.nome, v.ordem
    from (values
      ('escolaridade', 'FUND', 'Fundamental', 10), ('escolaridade', 'MEDIO', 'Médio', 20), ('escolaridade', 'TEC', 'Técnico', 30),
      ('escolaridade', 'SUP', 'Superior', 40), ('escolaridade', 'POS', 'Pós-graduação', 50), ('escolaridade', 'MEST', 'Mestrado', 60),
      ('escolaridade', 'DOUT', 'Doutorado', 70),
      ('tipo_funcionario', 'PROPRIO', 'Próprio', 10), ('tipo_funcionario', 'TERC', 'Terceirizado', 20),
      ('tipo_funcionario', 'ESTAG', 'Estagiário', 30), ('tipo_funcionario', 'TEMP', 'Temporário', 40),
      ('grau_contaminacao', 'A', 'Grau A', 10), ('grau_contaminacao', 'B', 'Grau B', 20),
      ('grau_contaminacao', 'C', 'Grau C', 30), ('grau_contaminacao', 'D', 'Grau D', 40),
      ('tipo_agua', 'POTAVEL', 'Potável', 10), ('tipo_agua', 'PURIF', 'Purificada', 20), ('tipo_agua', 'INJ', 'Para injeção', 30),
      ('tipo_manutencao', 'PREV', 'Preventiva', 10), ('tipo_manutencao', 'CORR', 'Corretiva', 20),
      ('tipo_manutencao', 'CALIB', 'Calibração', 30), ('tipo_manutencao', 'QUALIF', 'Qualificação', 40)
    ) as v(lista, codigo, nome, ordem)
  on conflict do nothing
$$;
revoke execute on function ilab_interno.semear_listas(uuid) from public, anon, authenticated;

create function ilab_interno.semear_listas_da_empresa_nova() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform ilab_interno.semear_listas(new.id);
  return new;
end $$;
revoke execute on function ilab_interno.semear_listas_da_empresa_nova() from public, anon, authenticated;
create trigger empresas_semear_listas after insert on ilab.empresas
  for each row execute function ilab_interno.semear_listas_da_empresa_nova();

select ilab_interno.semear_listas(e.id) from ilab.empresas e;

-- ---------------------------------------------------------------------------
-- 4. Funções
-- ---------------------------------------------------------------------------
create function ilab.listar_listas()
returns table (chave text, nome text, modulo text, total bigint, ativos bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('cadastros.listas', 'consultar') then
    raise exception 'Você não tem permissão para consultar listas.';
  end if;
  return query
    select l.chave, l.nome, l.modulo, count(v.id), count(v.id) filter (where v.ativo)
      from ilab.listas l left join ilab.lista_valores v on v.lista = l.chave and v.empresa_id = v_emp
     group by l.chave, l.nome, l.modulo, l.ordem order by l.ordem;
end $$;
revoke execute on function ilab.listar_listas() from public, anon;
grant execute on function ilab.listar_listas() to authenticated;

create function ilab.listar_valores_lista(p_lista text, p_situacao text default null)
returns table (id uuid, lista text, codigo text, nome text, ordem integer, ativo boolean, versao integer)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('cadastros.listas', 'consultar') then
    raise exception 'Você não tem permissão para consultar listas.';
  end if;
  if not exists (select 1 from ilab.listas l where l.chave = p_lista) then raise exception 'Lista não encontrada.'; end if;
  if p_situacao is not null and p_situacao not in ('ativo', 'inativo') then raise exception 'Situação inválida.'; end if;
  return query
    select v.id, v.lista, v.codigo, v.nome, v.ordem, v.ativo, v.versao from ilab.lista_valores v
     where v.empresa_id = v_emp and v.lista = p_lista
       and (p_situacao is null or v.ativo = (p_situacao = 'ativo'))
     order by v.ordem, v.nome;
end $$;
revoke execute on function ilab.listar_valores_lista(text, text) from public, anon;
grant execute on function ilab.listar_valores_lista(text, text) to authenticated;

-- só os valores ativos, para preencher combos de outros cadastros (qualquer usuário da empresa);
-- p_incluir traz também um valor já gravado no registro, mesmo inativo, para ele não sumir da tela
create function ilab.valores_ativos_da_lista(p_lista text, p_incluir uuid default null)
returns table (id uuid, codigo text, nome text, ativo boolean)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null then raise exception 'Você não tem permissão para consultar listas.'; end if;
  return query select v.id, v.codigo, v.nome, v.ativo from ilab.lista_valores v
    where v.empresa_id = v_emp and v.lista = p_lista and (v.ativo or v.id = p_incluir) order by v.ordem, v.nome;
end $$;
revoke execute on function ilab.valores_ativos_da_lista(text, uuid) from public, anon;
grant execute on function ilab.valores_ativos_da_lista(text, uuid) to authenticated;

create function ilab.salvar_valor_lista(p_id uuid, p_lista text, p_codigo text, p_nome text, p_ordem integer, p_versao integer, p_motivo text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); v_id uuid; a ilab.lista_valores;
  v_cod text := btrim(coalesce(p_codigo, '')); v_nome text := btrim(coalesce(p_nome, ''));
begin
  if v_emp is null or not ilab_interno.pode('cadastros.listas', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para alterar listas.';
  end if;
  if v_cod = '' or v_nome = '' then raise exception 'Informe o código e o nome.'; end if;
  if char_length(v_cod) > 20 or char_length(v_nome) > 120 then raise exception 'Código (até 20) ou nome (até 120 caracteres) grande demais.'; end if;
  if p_ordem is null or p_ordem < 0 or p_ordem > 9999 then raise exception 'A ordem deve ser um número de 0 a 9999.'; end if;
  if p_id is null then
    if not exists (select 1 from ilab.listas l where l.chave = p_lista) then raise exception 'Lista não encontrada.'; end if;
  else
    select * into a from ilab.lista_valores where id = p_id and empresa_id = v_emp for update;
    if not found then raise exception 'Valor não encontrado.'; end if;
    if a.versao is distinct from p_versao then raise exception 'O valor mudou desde que você abriu a tela. Atualize e confira.'; end if;
    if lower(v_cod) <> lower(btrim(a.codigo)) then raise exception 'O código de um valor não pode ser alterado depois de criado.'; end if;
    p_lista := a.lista;
  end if;
  if exists (select 1 from ilab.lista_valores x where x.empresa_id = v_emp and x.lista = p_lista and lower(btrim(x.codigo)) = lower(v_cod)
             and x.id is distinct from p_id) then
    raise exception 'Já existe um valor com este código nesta lista.';
  end if;
  if exists (select 1 from ilab.lista_valores x where x.empresa_id = v_emp and x.lista = p_lista and lower(btrim(x.nome)) = lower(v_nome)
             and x.id is distinct from p_id) then
    raise exception 'Já existe um valor com este nome nesta lista.';
  end if;
  if p_id is null then
    insert into ilab.lista_valores (empresa_id, lista, codigo, nome, ordem) values (v_emp, p_lista, v_cod, v_nome, p_ordem) returning id into v_id;
  else
    perform ilab_interno.definir_motivo(ilab_interno.exigir_motivo(p_motivo));
    update ilab.lista_valores set nome = v_nome, ordem = p_ordem, versao = versao + 1 where id = p_id returning id into v_id;
  end if;
  return v_id;
end $$;
revoke execute on function ilab.salvar_valor_lista(uuid, text, text, text, integer, integer, text) from public, anon;
grant execute on function ilab.salvar_valor_lista(uuid, text, text, text, integer, integer, text) to authenticated;

create function ilab.mudar_situacao_valor_lista(p_id uuid, p_versao integer, p_ativo boolean, p_motivo text)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); a ilab.lista_valores; v_mot text;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.listas', 'alterar') then
    raise exception 'Você não tem permissão para alterar listas.';
  end if;
  if p_ativo is null then raise exception 'Situação inválida.'; end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  select * into a from ilab.lista_valores where id = p_id and empresa_id = v_emp for update;
  if not found then raise exception 'Valor não encontrado.'; end if;
  if a.versao is distinct from p_versao then raise exception 'O valor mudou desde que você abriu a tela. Atualize e confira.'; end if;
  if a.ativo = p_ativo then raise exception 'O valor já está %.', case when p_ativo then 'ativo' else 'inativo' end; end if;
  perform ilab_interno.definir_motivo(v_mot);
  update ilab.lista_valores set ativo = p_ativo, versao = versao + 1 where id = p_id;
end $$;
revoke execute on function ilab.mudar_situacao_valor_lista(uuid, integer, boolean, text) from public, anon;
grant execute on function ilab.mudar_situacao_valor_lista(uuid, integer, boolean, text) to authenticated;

create function ilab.exportar_valores_lista(p_lista text)
returns table (codigo text, nome text, ordem integer, situacao text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.listas', 'imprimir') then
    raise exception 'Você não tem permissão para imprimir ou exportar listas.';
  end if;
  if not exists (select 1 from ilab.listas l where l.chave = p_lista) then raise exception 'Lista não encontrada.'; end if;
  select count(*)::integer into v_n from ilab.lista_valores v where v.empresa_id = v_emp and v.lista = p_lista;
  perform ilab_interno.registrar_emissao('lista_valores', 'exportacao', jsonb_build_object('lista', p_lista), v_n);
  return query select v.codigo, v.nome, v.ordem, case when v.ativo then 'Ativo' else 'Inativo' end from ilab.lista_valores v
    where v.empresa_id = v_emp and v.lista = p_lista order by v.ordem, v.nome;
end $$;
revoke execute on function ilab.exportar_valores_lista(text) from public, anon;
grant execute on function ilab.exportar_valores_lista(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Profissional: estado civil, escolaridade e tipo de funcionário
-- ---------------------------------------------------------------------------
alter table ilab.profissionais
  add column estado_civil        text,
  add column escolaridade_id     uuid,
  add column tipo_funcionario_id uuid,
  add constraint profissionais_estado_civil_ck check (estado_civil is null or estado_civil in ('solteiro', 'casado', 'uniao_estavel', 'separado', 'divorciado', 'viuvo')),
  add constraint profissionais_escolaridade_fk foreign key (escolaridade_id, empresa_id) references ilab.lista_valores (id, empresa_id),
  add constraint profissionais_tipo_funcionario_fk foreign key (tipo_funcionario_id, empresa_id) references ilab.lista_valores (id, empresa_id);

create function ilab_interno.conferir_listas_profissional() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v ilab.lista_valores;
begin
  if new.escolaridade_id is not null and (tg_op = 'INSERT' or new.escolaridade_id is distinct from old.escolaridade_id) then
    select * into v from ilab.lista_valores where id = new.escolaridade_id and empresa_id = new.empresa_id;
    if not found or v.lista <> 'escolaridade' or not v.ativo then
      raise exception 'O valor escolhido não existe, não é desta lista ou está inativo.';
    end if;
  end if;
  if new.tipo_funcionario_id is not null and (tg_op = 'INSERT' or new.tipo_funcionario_id is distinct from old.tipo_funcionario_id) then
    select * into v from ilab.lista_valores where id = new.tipo_funcionario_id and empresa_id = new.empresa_id;
    if not found or v.lista <> 'tipo_funcionario' or not v.ativo then
      raise exception 'O valor escolhido não existe, não é desta lista ou está inativo.';
    end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.conferir_listas_profissional() from public, anon, authenticated;
create trigger profissionais_conferir_listas before insert or update on ilab.profissionais
  for each row execute function ilab_interno.conferir_listas_profissional();

create or replace function ilab_interno.colunas_editaveis(p_tabela text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'        then array['sigla', 'nome', 'grandeza']
    when 'pessoas_juridicas'      then array['cnpj', 'razao_social', 'nome_fantasia', 'tipos', 'inscricao_estadual', 'inscricao_municipal', 'site']
    when 'almoxarifados'          then array['nome', 'tipo']
    when 'enderecos_almoxarifado' then array['descricao', 'sigla', 'quarentena', 'refrigerado', 'controlado', 'umidade_controlada', 'refugo', 'condicao_armazenagem_id']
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
      'codigo_postal', 'cidade', 'cargo', 'matricula', 'especializacao',
      'estado_civil', 'escolaridade_id', 'tipo_funcionario_id']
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
