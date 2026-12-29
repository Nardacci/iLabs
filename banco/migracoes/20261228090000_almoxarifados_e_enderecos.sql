-- iLabs, nova versão. Migração 29: Almoxarifados e Endereços do estoque (árvore de quatro níveis, marcações, sigla).
-- APLICADA no Supabase em 28/12/2026, com autorização do responsável (nome lá: almoxarifados_e_enderecos). Testes: banco/testes/testes_almoxarifados_enderecos.mjs.
--
-- Origem: docs/roadmap/requisitos-almoxarifados-e-enderecos.md (AR-AL-01, 28/12/2026) e as decisões D-AL-01 a 06, aprovadas
-- pelo responsável em 28/12/2026. Antes: o almoxarifado tinha uma lista PLANA de endereços (código e descrição). Agora:
--  1. ilab.almoxarifados: o código é conferido (letras, números, ponto, hífen e sublinhado; maiúsculas; único sem diferenciar
--     caixa) e não muda; o tipo só muda se não contradisser as marcações dos locais.
--  2. ilab.enderecos_almoxarifado vira uma ÁRVORE de quatro níveis (local, rua, coluna, andar), na ordem. Marcações (quarentena,
--     refrigerado, controlado, umidade controlada, refugo), sigla e condição de armazenagem só existem no LOCAL e valem para tudo
--     que está dentro dele. Código completo montado pelo banco. Código único dentro do mesmo pai.
--  3. Coerência: local "quarentena" só em almoxarifado de quarentena ou geral; "refugo", só em reprovado ou geral.
--  4. Só se inativa de baixo para cima. Exportação das duas listas.
-- As travas que dependem de SALDO ("só inativa se estiver vazio") entram com o Estoque (Onda 2, D-AL-06). A ligação
-- grupo x almoxarifado também (D-AL-05).

-- ---------------------------------------------------------------------------
-- 1. Almoxarifados
-- ---------------------------------------------------------------------------
create unique index almoxarifados_codigo_sem_caixa on ilab.almoxarifados (empresa_id, upper(codigo)) where situacao <> 'excluido';
alter table ilab.almoxarifados add constraint almoxarifados_nome_tam check (char_length(btrim(nome)) between 1 and 120) not valid;

create function ilab_interno.validar_almoxarifado() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_dup text; v_n integer;
begin
  new.codigo := upper(btrim(coalesce(new.codigo, '')));
  new.nome := btrim(coalesce(new.nome, ''));
  if new.codigo !~ '^[A-Z0-9._-]{1,20}$' then
    raise exception 'O código do almoxarifado deve ter de 1 a 20 letras, números, ponto, hífen ou sublinhado.';
  end if;
  if new.nome = '' then raise exception 'Informe o nome do almoxarifado.'; end if;
  if tg_op = 'UPDATE' and new.codigo is distinct from old.codigo then
    raise exception 'O código do almoxarifado não muda. Inative este e cadastre outro.';
  end if;
  if new.situacao <> 'excluido' then
    select a.nome into v_dup from ilab.almoxarifados a
     where a.empresa_id = new.empresa_id and upper(a.codigo) = new.codigo and a.situacao <> 'excluido' and a.id is distinct from new.id limit 1;
    if v_dup is not null then raise exception 'Já existe um almoxarifado com este código: %.', v_dup; end if;
  end if;
  if tg_op = 'UPDATE' and new.tipo is distinct from old.tipo then
    select count(*)::integer into v_n from ilab.enderecos_almoxarifado e
     where e.almoxarifado_id = new.id and e.situacao <> 'excluido'
       and ((e.quarentena and new.tipo not in ('quarentena', 'geral')) or (e.refugo and new.tipo not in ('reprovado', 'geral')));
    if v_n > 0 then
      raise exception 'Não é possível mudar o tipo: % local(is) deste almoxarifado têm marcações que não combinam com o novo tipo.', v_n;
    end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_almoxarifado() from public, anon, authenticated;
create trigger almoxarifados_valida before insert or update on ilab.almoxarifados
  for each row execute function ilab_interno.validar_almoxarifado();

-- ---------------------------------------------------------------------------
-- 2. Endereços do estoque: a árvore
-- ---------------------------------------------------------------------------
alter table ilab.enderecos_almoxarifado add constraint enderecos_almoxarifado_id_empresa unique (id, empresa_id);
drop index ilab.enderecos_almoxarifado_unico_vivo;

alter table ilab.enderecos_almoxarifado
  add column nivel                    text not null default 'local' check (nivel in ('local', 'rua', 'coluna', 'andar')),
  add column pai_id                   uuid,
  add column sigla                    text,
  add column quarentena               boolean not null default false,
  add column refrigerado              boolean not null default false,
  add column controlado               boolean not null default false,
  add column umidade_controlada       boolean not null default false,
  add column refugo                   boolean not null default false,
  add column condicao_armazenagem_id  uuid,
  add column codigo_completo          text,
  add column marcacoes                text;
alter table ilab.enderecos_almoxarifado
  add foreign key (pai_id, empresa_id) references ilab.enderecos_almoxarifado (id, empresa_id),
  add foreign key (condicao_armazenagem_id, empresa_id) references ilab.condicoes_armazenagem (id, empresa_id),
  add constraint enderecos_almoxarifado_descricao_tam check (descricao is null or char_length(descricao) <= 120),
  add check (pai_id is null or pai_id <> id);

alter table ilab.enderecos_almoxarifado disable trigger user;
update ilab.enderecos_almoxarifado e set codigo = upper(btrim(e.codigo)),
  codigo_completo = (select a.codigo from ilab.almoxarifados a where a.id = e.almoxarifado_id) || ' › ' || upper(btrim(e.codigo));
alter table ilab.enderecos_almoxarifado enable trigger user;
alter table ilab.enderecos_almoxarifado alter column codigo_completo set not null;

create unique index enderecos_almoxarifado_codigo_no_pai on ilab.enderecos_almoxarifado
  (almoxarifado_id, coalesce(pai_id, '00000000-0000-0000-0000-000000000000'::uuid), upper(codigo)) where situacao <> 'excluido';
create unique index enderecos_almoxarifado_sigla_unica on ilab.enderecos_almoxarifado (almoxarifado_id, sigla)
  where sigla is not null and situacao <> 'excluido';
create index enderecos_almoxarifado_pai on ilab.enderecos_almoxarifado (pai_id) where pai_id is not null;

create function ilab_interno.validar_endereco_almoxarifado() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_alm      record;
  v_pai      record;
  v_dup      text;
  v_cond     text;
  v_filhos   integer;
  v_nivel_de_cima text;
begin
  new.codigo := upper(btrim(coalesce(new.codigo, '')));
  new.descricao := nullif(btrim(coalesce(new.descricao, '')), '');
  new.sigla := nullif(upper(btrim(coalesce(new.sigla, ''))), '');
  if new.codigo !~ '^[A-Z0-9._-]{1,20}$' then
    raise exception 'O código do endereço deve ter de 1 a 20 letras, números, ponto, hífen ou sublinhado.';
  end if;
  if new.sigla is not null and new.sigla !~ '^[A-Z0-9]{1,4}$' then
    raise exception 'A sigla deve ter de 1 a 4 letras ou números.';
  end if;

  if tg_op = 'UPDATE' and (new.codigo is distinct from old.codigo or new.nivel is distinct from old.nivel
       or new.pai_id is distinct from old.pai_id or new.almoxarifado_id is distinct from old.almoxarifado_id) then
    raise exception 'O código, o nível e o lugar de um endereço não mudam. Inative este e cadastre outro.';
  end if;

  select a.codigo, a.tipo, a.situacao into v_alm from ilab.almoxarifados a where a.id = new.almoxarifado_id and a.empresa_id = new.empresa_id;

  if tg_op = 'INSERT' then
    if new.nivel = 'local' then
      if new.pai_id is not null then raise exception 'Um nível só fica dentro de um nível maior: local, rua, coluna e andar, nessa ordem.'; end if;
      new.codigo_completo := v_alm.codigo || ' › ' || new.codigo;
    else
      if new.pai_id is null then raise exception 'Um nível só fica dentro de um nível maior: local, rua, coluna e andar, nessa ordem.'; end if;
      select p.nivel, p.almoxarifado_id, p.situacao, p.codigo_completo into v_pai from ilab.enderecos_almoxarifado p
       where p.id = new.pai_id and p.empresa_id = new.empresa_id;
      v_nivel_de_cima := case new.nivel when 'rua' then 'local' when 'coluna' then 'rua' when 'andar' then 'coluna' end;
      if v_pai.nivel is distinct from v_nivel_de_cima then
        raise exception 'Um nível só fica dentro de um nível maior: local, rua, coluna e andar, nessa ordem.';
      end if;
      if new.almoxarifado_id is distinct from v_pai.almoxarifado_id then
        raise exception 'O endereço precisa ficar no mesmo almoxarifado do nível de cima.';
      end if;
      if v_pai.situacao <> 'ativo' then raise exception 'O nível de cima está inativo. Reative-o antes de acrescentar endereços dentro dele.'; end if;
      new.codigo_completo := v_pai.codigo_completo || ' › ' || new.codigo;
    end if;
    if v_alm.situacao is distinct from 'ativo' then
      raise exception 'O almoxarifado está inativo. Reative-o antes de acrescentar endereços.';
    end if;
  end if;

  if new.nivel <> 'local' and (new.sigla is not null or new.quarentena or new.refrigerado or new.controlado
       or new.umidade_controlada or new.refugo or new.condicao_armazenagem_id is not null) then
    raise exception 'Marcações, sigla e condição de armazenagem só se definem no local.';
  end if;
  if new.quarentena and v_alm.tipo not in ('quarentena', 'geral') then
    raise exception 'O local marcado como quarentena só pode ficar num almoxarifado de quarentena ou geral.';
  end if;
  if new.refugo and v_alm.tipo not in ('reprovado', 'geral') then
    raise exception 'O local marcado como refugo só pode ficar num almoxarifado de reprovado ou geral.';
  end if;

  if new.situacao <> 'excluido' then
    select e.codigo into v_dup from ilab.enderecos_almoxarifado e
     where e.almoxarifado_id = new.almoxarifado_id and e.pai_id is not distinct from new.pai_id and upper(e.codigo) = new.codigo
       and e.situacao <> 'excluido' and e.id is distinct from new.id limit 1;
    if v_dup is not null then raise exception 'Já existe um endereço com este código neste lugar: %.', v_dup; end if;
    if new.sigla is not null then
      select e.descricao into v_dup from ilab.enderecos_almoxarifado e
       where e.almoxarifado_id = new.almoxarifado_id and e.sigla = new.sigla and e.situacao <> 'excluido' and e.id is distinct from new.id limit 1;
      if found then raise exception 'A sigla já é usada por outro local deste almoxarifado.'; end if;
    end if;
  end if;

  if new.condicao_armazenagem_id is not null and (tg_op = 'INSERT' or new.condicao_armazenagem_id is distinct from old.condicao_armazenagem_id) then
    select c.situacao into v_cond from ilab.condicoes_armazenagem c where c.id = new.condicao_armazenagem_id and c.empresa_id = new.empresa_id;
    if v_cond is distinct from 'ativo' then raise exception 'A condição de armazenagem escolhida está inativa. Escolha outra ou reative a condição.'; end if;
  end if;

  new.marcacoes := nullif(concat_ws(', ',
    case when new.quarentena then 'Quarentena' end, case when new.refrigerado then 'Refrigerado' end,
    case when new.controlado then 'Controlado' end, case when new.umidade_controlada then 'Umidade controlada' end,
    case when new.refugo then 'Refugo' end), '');

  if tg_op = 'UPDATE' and new.situacao is distinct from old.situacao then
    if new.situacao <> 'ativo' then
      select count(*)::integer into v_filhos from ilab.enderecos_almoxarifado f where f.pai_id = new.id and f.situacao = 'ativo';
      if v_filhos > 0 then raise exception 'Inative primeiro os endereços de dentro deste nível (% ativo(s)).', v_filhos; end if;
    else
      if new.pai_id is not null and (select p.situacao from ilab.enderecos_almoxarifado p where p.id = new.pai_id) <> 'ativo' then
        raise exception 'O nível de cima está inativo. Reative-o antes.';
      end if;
      if v_alm.situacao <> 'ativo' then raise exception 'O almoxarifado está inativo. Reative-o antes.'; end if;
    end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_endereco_almoxarifado() from public, anon, authenticated;
create trigger enderecos_almoxarifado_valida before insert or update on ilab.enderecos_almoxarifado
  for each row execute function ilab_interno.validar_endereco_almoxarifado();

-- ---------------------------------------------------------------------------
-- 3. Exportar as listas (os mesmos filtros da lista; permissão "imprimir"; registrada)
-- ---------------------------------------------------------------------------
create function ilab.exportar_almoxarifados(p_busca text default null, p_situacoes text[] default null, p_tipo text default null)
returns table (codigo text, nome text, tipo text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.almoxarifados', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar almoxarifados.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(b) order by b.codigo), '[]'::jsonb) into v_n, v_dados
    from (select a.codigo, a.nome, a.tipo, a.situacao from ilab.almoxarifados a
           where a.empresa_id = v_emp and a.situacao = any (v_sit) and (p_tipo is null or a.tipo = p_tipo)
             and (v_busca is null or a.codigo ilike '%' || v_busca || '%' or a.nome ilike '%' || v_busca || '%')) b;
  perform ilab_interno.registrar_emissao('almoxarifados', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit), 'tipo', p_tipo)), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(codigo text, nome text, tipo text, situacao text);
end $$;
revoke execute on function ilab.exportar_almoxarifados(text, text[], text) from public, anon;
grant execute on function ilab.exportar_almoxarifados(text, text[], text) to authenticated;

create function ilab.exportar_enderecos_almoxarifado(p_busca text default null, p_situacoes text[] default null, p_almoxarifado uuid default null)
returns table (codigo_completo text, nivel text, descricao text, sigla text, marcacoes text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.almoxarifados', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar endereços do estoque.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(b) order by b.codigo_completo), '[]'::jsonb) into v_n, v_dados
    from (select e.codigo_completo, e.nivel, coalesce(e.descricao, '') as descricao, coalesce(e.sigla, '') as sigla, e.marcacoes, e.situacao
            from ilab.enderecos_almoxarifado e
           where e.empresa_id = v_emp and e.situacao = any (v_sit) and (p_almoxarifado is null or e.almoxarifado_id = p_almoxarifado)
             and (v_busca is null or e.codigo_completo ilike '%' || v_busca || '%' or coalesce(e.descricao, '') ilike '%' || v_busca || '%')) b;
  perform ilab_interno.registrar_emissao('enderecos_almoxarifado', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit), 'almoxarifado_id', p_almoxarifado)), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(
    codigo_completo text, nivel text, descricao text, sigla text, marcacoes text, situacao text);
end $$;
revoke execute on function ilab.exportar_enderecos_almoxarifado(text, text[], uuid) from public, anon;
grant execute on function ilab.exportar_enderecos_almoxarifado(text, text[], uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. As funções genéricas (reescritas por inteiro; texto vigente da migração 28 com a linha do almoxarifado e do endereço trocadas)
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
