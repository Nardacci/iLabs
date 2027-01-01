-- iLabs, nova versão. Migração 65: Produto completo, 3ª fatia (AR-PRD-01, PRD-3): dados do Item (físicos, armazenagem, controles e códigos).
-- APLICADA no Supabase em 01/01/2027 (autorizada pelo responsável). Testes: banco/testes/testes_produto_item.mjs (3280 verificações do banco passaram).
--
-- Origem: docs/roadmap/analise-produto-item-legado.md (tabela do Item, pontos 3, 4, 10, 19, 20, 28, 30, 31, 32, 34; D-PRD-04, 08, 10).
--
--  1. Núcleo do Produto (materiais): GTIN para qualquer tipo (sai do medicamento; um GTIN identifica um só produto), custo inicial
--     (opcional; o último e o médio serão calculados pelo Estoque), peso, altura, largura, profundidade, empilhamento máximo,
--     dias de reposição, pesagem na entrada, grau de pureza esperado, tipo de substância da Portaria 344 (lista) e comercializado.
--  2. Tabelas filhas: material_almoxarifados (almoxarifados permitidos) e material_codigos_externos (código do produto em outros sistemas).
--  3. Regras no banco (salvar_material, produto ativo): teor exige o grau de pureza; substância controlada exige o tipo; o almoxarifado
--     padrão precisa estar entre os permitidos (quando há permitidos). O tipo de substância só vale em substância controlada.
--  4. Lista de apoio nova: tipo_substancia (listas da Portaria 344), com carga inicial SUGERIDA, a conferir com a Qualidade.
-- Limites: o Estoque ainda não confere os almoxarifados permitidos nas movimentações nem o "cabe no endereço" pelas medidas
-- (próximas etapas do Estoque); o último inventário aparece na ficha do Estoque, não aqui.

insert into ilab.listas (chave, nome, modulo, ordem) values
  ('tipo_substancia', 'Tipo de substância (Portaria 344)', 'Principal', 150);

create or replace function ilab_interno.semear_listas(p_empresa uuid) returns void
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
      ('tipo_manutencao', 'CALIB', 'Calibração', 30), ('tipo_manutencao', 'QUALIF', 'Qualificação', 40),
      ('classe_terapeutica', 'ATC-A', 'Trato alimentar e metabolismo', 10), ('classe_terapeutica', 'ATC-B', 'Sangue e órgãos hematopoiéticos', 20), ('classe_terapeutica', 'ATC-C', 'Sistema cardiovascular', 30), ('classe_terapeutica', 'ATC-D', 'Dermatológicos', 40), ('classe_terapeutica', 'ATC-G', 'Sistema geniturinário e hormônios sexuais', 50), ('classe_terapeutica', 'ATC-H', 'Preparações hormonais sistêmicas', 60), ('classe_terapeutica', 'ATC-J', 'Anti-infecciosos de uso sistêmico', 70), ('classe_terapeutica', 'ATC-L', 'Antineoplásicos e imunomoduladores', 80), ('classe_terapeutica', 'ATC-M', 'Sistema musculoesquelético', 90), ('classe_terapeutica', 'ATC-N', 'Sistema nervoso', 100), ('classe_terapeutica', 'ATC-P', 'Antiparasitários e repelentes', 110), ('classe_terapeutica', 'ATC-R', 'Sistema respiratório', 120), ('classe_terapeutica', 'ATC-S', 'Órgãos dos sentidos', 130), ('classe_terapeutica', 'ATC-V', 'Vários', 140),
      ('forma_farmaceutica', 'COMP', 'Comprimido', 10), ('forma_farmaceutica', 'COMPREV', 'Comprimido revestido', 20), ('forma_farmaceutica', 'CAPDURA', 'Cápsula dura', 30), ('forma_farmaceutica', 'CAPMOLE', 'Cápsula mole', 40), ('forma_farmaceutica', 'SOLORAL', 'Solução oral', 50), ('forma_farmaceutica', 'SUSPORAL', 'Suspensão oral', 60), ('forma_farmaceutica', 'XAROPE', 'Xarope', 70), ('forma_farmaceutica', 'GOTAS', 'Gotas orais', 80), ('forma_farmaceutica', 'POSUSP', 'Pó para suspensão oral', 90), ('forma_farmaceutica', 'SOLINJ', 'Solução injetável', 100), ('forma_farmaceutica', 'POINJ', 'Pó liofilizado injetável', 110), ('forma_farmaceutica', 'CREME', 'Creme', 120), ('forma_farmaceutica', 'POMADA', 'Pomada', 130), ('forma_farmaceutica', 'GEL', 'Gel', 140), ('forma_farmaceutica', 'SOLTOP', 'Solução tópica', 150), ('forma_farmaceutica', 'SUPOS', 'Supositório', 160), ('forma_farmaceutica', 'OVULO', 'Óvulo', 170), ('forma_farmaceutica', 'COLIRIO', 'Solução oftálmica', 180), ('forma_farmaceutica', 'SPRAYNAS', 'Spray nasal', 190), ('forma_farmaceutica', 'AEROSOL', 'Aerossol', 200), ('forma_farmaceutica', 'ADESIVO', 'Adesivo transdérmico', 210),
      ('via_administracao', 'ORAL', 'Oral', 10), ('via_administracao', 'SUBLING', 'Sublingual', 20), ('via_administracao', 'IV', 'Intravenosa', 30), ('via_administracao', 'IM', 'Intramuscular', 40), ('via_administracao', 'SC', 'Subcutânea', 50), ('via_administracao', 'TOPICA', 'Tópica', 60), ('via_administracao', 'OFTAL', 'Oftálmica', 70), ('via_administracao', 'NASAL', 'Nasal', 80), ('via_administracao', 'RETAL', 'Retal', 90), ('via_administracao', 'VAGINAL', 'Vaginal', 100), ('via_administracao', 'INALAT', 'Inalatória', 110), ('via_administracao', 'OTOLOG', 'Otológica', 120), ('via_administracao', 'TRANSD', 'Transdérmica', 130),
      ('restricao_venda', 'LIVRE', 'Venda livre (isento de prescrição)', 10), ('restricao_venda', 'PRESC', 'Venda sob prescrição médica', 20), ('restricao_venda', 'PRESCRET', 'Venda sob prescrição médica com retenção de receita', 30), ('restricao_venda', 'HOSP', 'Uso restrito a hospitais', 40),
      ('destinacao_produto', 'INST', 'Institucional', 10), ('destinacao_produto', 'INDPROF', 'Industrial/Profissional', 20), ('destinacao_produto', 'COMERC', 'Comercial', 30), ('destinacao_produto', 'HOSP', 'Restrito a hospitais', 40),
      ('cuidado_conservacao', 'AMBIENTE', 'Conservar em temperatura ambiente (15 a 30 °C)', 10), ('cuidado_conservacao', 'GELADEIRA', 'Conservar em geladeira (2 a 8 °C)', 20), ('cuidado_conservacao', 'NAOCONG', 'Não congelar', 30), ('cuidado_conservacao', 'LUZ', 'Proteger da luz', 40), ('cuidado_conservacao', 'UMIDADE', 'Proteger da umidade', 50), ('cuidado_conservacao', 'FECHADA', 'Manter a embalagem bem fechada', 60), ('cuidado_conservacao', 'CRIANCA', 'Manter fora do alcance de crianças', 70),
      ('acondicionamento', 'BLISTER', 'Blister', 10), ('acondicionamento', 'STRIP', 'Strip', 20), ('acondicionamento', 'FRVIDRO', 'Frasco de vidro', 30), ('acondicionamento', 'FRAMBAR', 'Frasco de vidro âmbar', 40), ('acondicionamento', 'FRPLAST', 'Frasco plástico', 50), ('acondicionamento', 'AMPOLA', 'Ampola', 60), ('acondicionamento', 'FRAMPOLA', 'Frasco-ampola', 70), ('acondicionamento', 'BISNAGA', 'Bisnaga', 80), ('acondicionamento', 'SACHE', 'Sachê', 90), ('acondicionamento', 'BOLSA', 'Bolsa', 100), ('acondicionamento', 'SERINGA', 'Seringa preenchida', 110), ('acondicionamento', 'TUBO', 'Tubo', 120),
      ('apresentacao_embalagem', 'CARTUCHO', 'Cartucho', 10), ('apresentacao_embalagem', 'CAIXA', 'Caixa', 20), ('apresentacao_embalagem', 'ESTOJO', 'Estojo', 30), ('apresentacao_embalagem', 'ENVELOPE', 'Envelope', 40), ('apresentacao_embalagem', 'POTE', 'Pote', 50), ('apresentacao_embalagem', 'BOLSA', 'Bolsa', 60),
      ('tipo_substancia', 'A1', 'A1 - Entorpecentes', 10), ('tipo_substancia', 'A2', 'A2 - Entorpecentes (uso permitido só em concentrações especiais)', 20), ('tipo_substancia', 'A3', 'A3 - Psicotrópicos', 30), ('tipo_substancia', 'B1', 'B1 - Psicotrópicos', 40), ('tipo_substancia', 'B2', 'B2 - Psicotrópicos anorexígenos', 50), ('tipo_substancia', 'C1', 'C1 - Outras substâncias sujeitas a controle especial', 60), ('tipo_substancia', 'C2', 'C2 - Retinoides de uso sistêmico', 70), ('tipo_substancia', 'C3', 'C3 - Imunossupressoras', 80), ('tipo_substancia', 'C4', 'C4 - Antirretrovirais', 90), ('tipo_substancia', 'C5', 'C5 - Anabolizantes', 100), ('tipo_substancia', 'D1', 'D1 - Precursores de entorpecentes e psicotrópicos', 110), ('tipo_substancia', 'D2', 'D2 - Insumos químicos de uso controlado', 120), ('tipo_substancia', 'E', 'E - Plantas proscritas', 130), ('tipo_substancia', 'F', 'F - Substâncias proscritas', 140)
    ) as v(lista, codigo, nome, ordem)
  on conflict do nothing
$$;
revoke execute on function ilab_interno.semear_listas(uuid) from public, anon, authenticated;
select ilab_interno.semear_listas(e.id) from ilab.empresas e;

-- ---------------------------------------------------------------------------
-- 1. Núcleo do Produto
-- ---------------------------------------------------------------------------
alter table ilab.materiais
  add column gtin                  text,
  add column custo_inicial         numeric(16, 4) check (custo_inicial is null or custo_inicial >= 0),
  add column peso_kg               numeric(12, 4) check (peso_kg is null or peso_kg > 0),
  add column altura_cm             numeric(10, 2) check (altura_cm is null or altura_cm > 0),
  add column largura_cm            numeric(10, 2) check (largura_cm is null or largura_cm > 0),
  add column profundidade_cm       numeric(10, 2) check (profundidade_cm is null or profundidade_cm > 0),
  add column empilhamento_max      integer check (empilhamento_max is null or empilhamento_max between 1 and 100),
  add column dias_reposicao        integer check (dias_reposicao is null or dias_reposicao between 0 and 3650),
  add column exige_pesagem_entrada boolean not null default false,
  add column grau_pureza_pct       numeric(6, 3) check (grau_pureza_pct is null or (grau_pureza_pct > 0 and grau_pureza_pct <= 100)),
  add column tipo_substancia_id    uuid,
  add column comercializado        boolean not null default false,
  add foreign key (tipo_substancia_id, empresa_id) references ilab.lista_valores (id, empresa_id),
  add constraint materiais_gtin_valido check (gtin is null or ilab_interno.gtin_valido(gtin)),
  add constraint materiais_tipo_substancia_so_controlada check (tipo_substancia_id is null or substancia_controlada);
create unique index materiais_gtin_unico on ilab.materiais (empresa_id, gtin) where gtin is not null and situacao <> 'excluido';

update ilab.materiais m set gtin = e.gtin from ilab.materiais_medicamento e
 where e.material_id = m.id and e.gtin is not null and m.gtin is null;
alter table ilab.materiais_medicamento drop column gtin;

create or replace function ilab_interno.validar_material() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.classificacao_id is not null and (tg_op = 'INSERT' or new.classificacao_id is distinct from old.classificacao_id) then
    if exists (select 1 from ilab.classificacoes_material c
                where c.id = new.classificacao_id and c.empresa_id = new.empresa_id and c.situacao = 'excluido') then
      raise exception 'A classificação está excluída.';
    end if;
  end if;
  if tg_op = 'UPDATE' then
    if (new.tipo is distinct from old.tipo or new.controla_lote is distinct from old.controla_lote
        or new.controla_validade is distinct from old.controla_validade)
       and ilab_interno.contar_usos('materiais', old.id) > 0 then
      raise exception 'Este material já foi usado: o tipo e os controles de lote e validade não mudam mais. Inative-o e cadastre outro.';
    end if;
    if new.tipo is distinct from old.tipo then
      if exists (select 1 from ilab.materiais_insumo e where e.material_id = new.id and e.situacao <> 'excluido')
         and not ilab_interno.tipo_compativel('insumo', new.tipo) then
        raise exception 'O material tem dados de insumo farmacêutico que não valem para o novo tipo. Retire-os antes.';
      end if;
      if exists (select 1 from ilab.materiais_medicamento e where e.material_id = new.id and e.situacao <> 'excluido')
         and not ilab_interno.tipo_compativel('medicamento', new.tipo) then
        raise exception 'O material tem dados de medicamento que não valem para o novo tipo. Retire-os antes.';
      end if;
      if exists (select 1 from ilab.materiais_embalagem e where e.material_id = new.id and e.situacao <> 'excluido')
         and not ilab_interno.tipo_compativel('embalagem', new.tipo) then
        raise exception 'O material tem dados de embalagem que não valem para o novo tipo. Retire-os antes.';
      end if;
      if new.tipo = 'insumo_ativo' and exists (select 1 from ilab.materiais_insumo e
            where e.material_id = new.id and e.situacao <> 'excluido' and nullif(btrim(coalesce(e.dcb, '')), '') is null) then
        raise exception 'O insumo ativo precisa da DCB (nome oficial da substância): informe-a nos dados do insumo antes.';
      end if;
    end if;
  end if;
  perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.tipo_substancia_id,
    case when tg_op = 'UPDATE' then old.tipo_substancia_id end, 'tipo_substancia', 'Tipo de substância');
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Almoxarifados permitidos e códigos externos
-- ---------------------------------------------------------------------------
create table ilab.material_almoxarifados (
  id              uuid primary key default gen_random_uuid(),
  empresa_id      uuid not null references ilab.empresas (id),
  material_id     uuid not null,
  almoxarifado_id uuid not null,
  situacao        text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo           boolean generated always as (situacao = 'ativo') stored,
  criado_em       timestamptz not null default now(),
  criado_por      uuid default auth.uid(),
  atualizado_em   timestamptz,
  atualizado_por  uuid,
  unique (id, empresa_id),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id),
  foreign key (almoxarifado_id, empresa_id) references ilab.almoxarifados (id, empresa_id)
);
create unique index material_almoxarifados_vivo on ilab.material_almoxarifados (material_id, almoxarifado_id) where situacao <> 'excluido';

create table ilab.material_codigos_externos (
  id              uuid primary key default gen_random_uuid(),
  empresa_id      uuid not null references ilab.empresas (id),
  material_id     uuid not null,
  sistema         text not null check (char_length(btrim(sistema)) between 2 and 40),
  codigo          text not null check (char_length(btrim(codigo)) between 1 and 60),
  situacao        text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo           boolean generated always as (situacao = 'ativo') stored,
  criado_em       timestamptz not null default now(),
  criado_por      uuid default auth.uid(),
  atualizado_em   timestamptz,
  atualizado_por  uuid,
  unique (id, empresa_id),
  foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id)
);
create unique index material_codigos_externos_vivo on ilab.material_codigos_externos (material_id, lower(sistema), codigo) where situacao <> 'excluido';

create function ilab_interno.validar_filha_do_material() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_msit text;
begin
  if tg_op = 'UPDATE' and new.material_id is distinct from old.material_id then
    raise exception 'O vínculo não troca de material: inative-o e crie outro.';
  end if;
  if tg_op = 'INSERT' then
    select m.situacao into v_msit from ilab.materiais m where m.id = new.material_id and m.empresa_id = new.empresa_id;
    if v_msit is null then raise exception 'O material não foi encontrado.'; end if;
    if v_msit = 'excluido' then raise exception 'O material está excluído.'; end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_filha_do_material() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['material_almoxarifados', 'material_codigos_externos'] loop
    execute format('create trigger %I before insert on ilab.%I for each row execute function ilab_interno.preencher_empresa()', t || '_empresa', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.carimbar()', t || '_carimbo', t);
    execute format('create trigger %I after insert or update or delete on ilab.%I for each row execute function ilab_interno.registrar_auditoria()', t || '_auditoria', t);
    execute format('create trigger %I before insert or update on ilab.%I for each row execute function ilab_interno.guardar_situacao()', t || '_guarda_situacao', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.exigir_motivo_na_alteracao()', t || '_motivo_na_alteracao', t);
    execute format('create trigger %I before insert or update on ilab.%I for each row execute function ilab_interno.validar_filha_do_material()', t || '_valida', t);
  end loop;
end $$;

call ilab_interno.proteger_tabela('material_almoxarifados', 'cadastros.materiais');
call ilab_interno.proteger_tabela('material_codigos_externos', 'cadastros.materiais');
grant select, insert, update on ilab.material_almoxarifados, ilab.material_codigos_externos to authenticated;
revoke delete, truncate on ilab.material_almoxarifados, ilab.material_codigos_externos from authenticated, anon;
grant all on ilab.material_almoxarifados, ilab.material_codigos_externos to service_role;

-- ---------------------------------------------------------------------------
-- 3. Campos que a gravação aceita e as regras do produto ativo
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.colunas_editaveis(p_tabela text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'        then array['sigla', 'nome', 'grandeza']
    when 'pessoas_juridicas'      then array['cnpj', 'razao_social', 'nome_fantasia', 'tipos', 'inscricao_estadual', 'inscricao_municipal', 'site', 'matriz_id']
    when 'almoxarifados'          then array['nome', 'tipo', 'local_id']
    when 'enderecos_almoxarifado' then array['descricao', 'sigla', 'quarentena', 'refrigerado', 'controlado', 'umidade_controlada', 'refugo', 'condicao_armazenagem_id']
    when 'materiais'              then array['codigo', 'descricao', 'tipo', 'unidade_id', 'controla_lote', 'exige_analise', 'prazo_reteste_dias',
      'classificacao_id', 'ncm', 'controla_validade', 'controla_destruicao', 'exige_teor', 'exige_umidade',
      'exige_amostra_retencao', 'exige_amostra_referencia', 'exige_estudo_estabilidade',
      'controle_anvisa', 'controle_policia_federal', 'controle_exercito', 'substancia_controlada',
      'condicao_armazenagem_id', 'refrigerado', 'estoque_minimo', 'estoque_maximo', 'almoxarifado_padrao_id',
      'exige_fornecedor_aprovado', 'exige_fabricante', 'exige_pesagem', 'diferenca_pesagem_pct',
      'gtin', 'custo_inicial', 'peso_kg', 'altura_cm', 'largura_cm', 'profundidade_cm', 'empilhamento_max', 'dias_reposicao',
      'exige_pesagem_entrada', 'grau_pureza_pct', 'tipo_substancia_id', 'comercializado']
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
    when 'materiais_medicamento'  then array['notificacao_simplificada', 'registro_anvisa', 'data_registro', 'registro_validade',
      'validade_produto_valor', 'validade_produto_unidade', 'classe_terapeutica_id', 'forma_farmaceutica_id', 'via_administracao_id',
      'uso_adulto', 'uso_pediatrico', 'idade_minima_anos', 'idade_minima_meses', 'restricao_venda_id', 'destinacoes',
      'acondicionamento_id', 'apresentacao_id', 'cuidados_conservacao', 'composicao', 'ium_cuidados', 'ium_conteudo']
    when 'materiais_embalagem'    then array['acondicionamento_id', 'apresentacao_id']
    when 'materiais_fornecedores' then array['codigo_no_fornecedor']
    when 'condicoes_armazenagem'  then array['nome', 'temperatura_min', 'temperatura_max', 'umidade_max', 'proteger_luz', 'observacoes']
    when 'conversoes_unidade'     then array['fator', 'observacoes']
    -- mantido do banco real (migrações da base de conhecimento, feitas em outra linha de trabalho)
    when 'ambientes'              then array['codigo', 'nome', 'local_id', 'grau_microbiologico_id', 'grau_ar_id']
    when 'pontos_agua'            then array['codigo', 'nome', 'ambiente_id', 'tipo_agua_id']
    when 'bens'                   then array['descricao', 'patrimonio', 'modelo', 'numero_serie', 'categoria_id', 'fabricante_id', 'fabricante_outro',
      'fornecedor_id', 'local_id', 'mobilidade', 'capacidade_producao', 'data_fabricacao', 'data_inicio_operacao', 'data_fim_operacao']
    when 'categorias_bem'         then array['nome', 'e_balanca']
    when 'categorias_bem_manutencao' then array['categoria_id', 'tipo_manutencao_id']
    when 'bem_ambientes'          then array['bem_id', 'ambiente_id']
    when 'plano_contas'           then array['nome', 'operacao', 'taxa']
    when 'locais_fisicos'         then array['nome', 'unidade_id', 'centro_custo_id', 'responsavel_id']
    when 'motivos_movimentacao'   then array['codigo', 'nome', 'natureza']
    when 'kb_documentos'          then array['titulo', 'legenda', 'tipo', 'origem', 'confidencialidade', 'data_fonte', 'identificacao_oficial', 'consultado_em', 'situacao_lida']
  end
$$;

create or replace function ilab.salvar_material(p_id uuid, p_dados jsonb, p_extensao jsonb, p_fornecedores jsonb, p_motivo text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp     uuid := ilab_interno.empresa_atual();
  v_editav  text[] := ilab_interno.colunas_editaveis('materiais');
  v_dados   jsonb := coalesce(p_dados, '{}'::jsonb);
  v_chaves  text[];
  v_chave   text;
  v_cols    text;
  v_vals    text;
  v_id      uuid := p_id;
  v_atual   text;
  v_antes   jsonb;
  v_depois  jsonb;
  v_mudou   boolean := false;
  v_tipo    text;
  v_msit    text;
  v_tab     text;
  v_ext     jsonb := p_extensao;
  v_eid     uuid;
  v_eantes  jsonb;
  v_it      jsonb;
  v_iid     uuid;
  v_ids     uuid[] := array[]::uuid[];
  v_pj      uuid;
  v_papel   text;
  v_forn    record;
  v_n       integer;
  v_med     ilab.materiais_medicamento;
  v_falta   text[];
  v_alm     jsonb;
  v_cod     jsonb;
  v_aid     uuid;
  v_aids    uuid[] := array[]::uuid[];
  v_cids    uuid[] := array[]::uuid[];
  v_cr      record;
  v_m       ilab.materiais;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.materiais', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para esta ação.';
  end if;
  if jsonb_typeof(v_dados) <> 'object' then raise exception 'Dados inválidos.'; end if;
  -- almoxarifados permitidos e códigos externos vêm junto, mas moram em tabelas próprias
  v_alm := v_dados -> 'almoxarifados_permitidos';
  v_cod := v_dados -> 'codigos_externos';
  v_dados := v_dados - 'almoxarifados_permitidos' - 'codigos_externos';
  if (v_alm is not null and jsonb_typeof(v_alm) <> 'array') or (v_cod is not null and jsonb_typeof(v_cod) <> 'array') then
    raise exception 'Dados inválidos.';
  end if;
  if v_ext is not null and jsonb_typeof(v_ext) <> 'object' then raise exception 'Dados inválidos.'; end if;
  if p_fornecedores is not null and jsonb_typeof(p_fornecedores) <> 'array' then raise exception 'Dados inválidos.'; end if;
  select array_agg(k) into v_chaves from jsonb_object_keys(v_dados) k;
  foreach v_chave in array coalesce(v_chaves, array[]::text[]) loop
    if not (v_chave = any (v_editav)) then raise exception 'O campo "%" não pode ser gravado.', v_chave; end if;
  end loop;
  if p_id is not null then perform ilab_interno.exigir_motivo(p_motivo); end if;

  if p_id is not null then
    select situacao, to_jsonb(t) into v_atual, v_antes from ilab.materiais t where id = p_id and empresa_id = v_emp;
    if v_atual is null then raise exception 'Registro não encontrado.'; end if;
    if v_atual = 'excluido' then raise exception 'Cadastro excluído não se altera. Restaure antes (exige função própria).'; end if;
    perform ilab_interno.definir_motivo(btrim(p_motivo));
    perform set_config('ilab.alteracao_via_funcao', '1', true);
  end if;

  -- 1) o material
  begin
    select string_agg(format('%I', k), ', '), string_agg(format('r.%I', k), ', ') into v_cols, v_vals from jsonb_object_keys(v_dados) k;
    if p_id is null then
      if v_cols is null then raise exception 'Preencha os dados do material.'; end if;
      execute format('insert into ilab.materiais (%s) select %s from jsonb_populate_record(null::ilab.materiais, $1) r returning id', v_cols, v_vals)
        into v_id using v_dados;
      v_mudou := true;
    elsif v_cols is not null then
      execute format('update ilab.materiais t set (%s) = (select %s from jsonb_populate_record(null::ilab.materiais, $1) r) where t.id = $2 and t.empresa_id = $3', v_cols, v_vals)
        using v_dados, p_id, v_emp;
      select to_jsonb(t) into v_depois from ilab.materiais t where id = p_id;
      v_mudou := (v_depois - 'atualizado_em' - 'atualizado_por') is distinct from (v_antes - 'atualizado_em' - 'atualizado_por');
    end if;
  exception when unique_violation then
    raise exception 'Já existe um material com este código, esta descrição ou este GTIN.';
  end;

  select tipo, situacao into v_tipo, v_msit from ilab.materiais where id = v_id;
  v_tab := case v_tipo
    when 'insumo_ativo' then 'materiais_insumo' when 'excipiente' then 'materiais_insumo'
    when 'produto_acabado' then 'materiais_medicamento'
    when 'embalagem_primaria' then 'materiais_embalagem' when 'embalagem_secundaria' then 'materiais_embalagem' end;

  -- 2) os dados do tipo (insumo, medicamento ou embalagem)
  if v_ext is not null and v_ext <> '{}'::jsonb then
    if v_tab is null then raise exception 'Este tipo de material não tem dados complementares.'; end if;
    select array_agg(k) into v_chaves from jsonb_object_keys(v_ext) k;
    foreach v_chave in array coalesce(v_chaves, array[]::text[]) loop
      if not (v_chave = any (ilab_interno.colunas_editaveis(v_tab))) then raise exception 'O campo "%" não pode ser gravado.', v_chave; end if;
    end loop;
    execute format('select id, to_jsonb(t) from ilab.%I t where t.material_id = $1 and t.empresa_id = $2 and t.situacao <> ''excluido''', v_tab)
      into v_eid, v_eantes using v_id, v_emp;
    select string_agg(format('%I', k), ', '), string_agg(format('r.%I', k), ', ') into v_cols, v_vals from jsonb_object_keys(v_ext) k;
    if v_eid is null then
      execute format('insert into ilab.%I (empresa_id, material_id, %s) select $1, $2, %s from jsonb_populate_record(null::ilab.%I, $3) r', v_tab, v_cols, v_vals, v_tab)
        using v_emp, v_id, v_ext;
      v_mudou := true;
    else
      execute format('update ilab.%I t set (%s) = (select %s from jsonb_populate_record(null::ilab.%I, $1) r) where t.id = $2', v_tab, v_cols, v_vals, v_tab)
        using v_ext, v_eid;
      execute format('select to_jsonb(t) from ilab.%I t where t.id = $1', v_tab) into v_depois using v_eid;
      if (v_depois - 'atualizado_em' - 'atualizado_por') is distinct from (v_eantes - 'atualizado_em' - 'atualizado_por') then v_mudou := true; end if;
    end if;
  end if;

  -- 3) os fornecedores e fabricantes (o item com id é alterado, o sem id entra ou reativa, o que não veio fica inativo)
  if p_fornecedores is not null then
    for v_it in select e from jsonb_array_elements(p_fornecedores) e loop
      if jsonb_typeof(v_it) <> 'object' then raise exception 'Dados inválidos.'; end if;
      for v_chave in select k from jsonb_object_keys(v_it) k loop
        if v_chave not in ('id', 'pessoa_juridica_id', 'papel', 'codigo_no_fornecedor') then raise exception 'O campo "%" não pode ser gravado.', v_chave; end if;
      end loop;
      v_iid := nullif(v_it ->> 'id', '')::uuid;
      if v_iid is null then
        v_pj := nullif(v_it ->> 'pessoa_juridica_id', '')::uuid;
        v_papel := v_it ->> 'papel';
        if v_pj is null or v_papel is null then raise exception 'Informe a pessoa jurídica e o papel (fornecedor ou fabricante).'; end if;
        select f.id, f.situacao, f.codigo_no_fornecedor into v_forn from ilab.materiais_fornecedores f
         where f.material_id = v_id and f.empresa_id = v_emp and f.pessoa_juridica_id = v_pj and f.papel = v_papel and f.situacao <> 'excluido';
        if v_forn.id is null then
          insert into ilab.materiais_fornecedores (empresa_id, material_id, pessoa_juridica_id, papel, codigo_no_fornecedor)
            values (v_emp, v_id, v_pj, v_papel, nullif(btrim(coalesce(v_it ->> 'codigo_no_fornecedor', '')), ''))
            returning id into v_iid;
          v_mudou := true;
        else
          v_iid := v_forn.id;
          if v_forn.situacao = 'inativo' then
            perform set_config('ilab.situacao_via_funcao', '1', true);
            update ilab.materiais_fornecedores set situacao = 'ativo' where id = v_iid;
            perform set_config('ilab.situacao_via_funcao', '', true);
            v_mudou := true;
          end if;
          if v_it ? 'codigo_no_fornecedor'
             and nullif(btrim(coalesce(v_it ->> 'codigo_no_fornecedor', '')), '') is distinct from v_forn.codigo_no_fornecedor then
            update ilab.materiais_fornecedores set codigo_no_fornecedor = nullif(btrim(coalesce(v_it ->> 'codigo_no_fornecedor', '')), '') where id = v_iid;
            v_mudou := true;
          end if;
        end if;
      else
        select f.codigo_no_fornecedor into v_forn from ilab.materiais_fornecedores f
         where f.id = v_iid and f.material_id = v_id and f.empresa_id = v_emp and f.situacao = 'ativo';
        if not found then raise exception 'O vínculo informado não pertence a este material ou já foi retirado.'; end if;
        if v_it ? 'codigo_no_fornecedor'
           and nullif(btrim(coalesce(v_it ->> 'codigo_no_fornecedor', '')), '') is distinct from v_forn.codigo_no_fornecedor then
          update ilab.materiais_fornecedores set codigo_no_fornecedor = nullif(btrim(coalesce(v_it ->> 'codigo_no_fornecedor', '')), '') where id = v_iid;
          v_mudou := true;
        end if;
      end if;
      v_ids := v_ids || v_iid;
    end loop;
    perform set_config('ilab.situacao_via_funcao', '1', true);
    update ilab.materiais_fornecedores set situacao = 'inativo'
     where material_id = v_id and empresa_id = v_emp and situacao = 'ativo' and not (id = any (v_ids));
    get diagnostics v_n = row_count;
    perform set_config('ilab.situacao_via_funcao', '', true);
    if v_n > 0 then v_mudou := true; end if;
  end if;

  -- 4) o que o tipo exige (não se grava material pela metade)
  if v_alm is not null then
    v_aids := array[]::uuid[];
    for v_it in select e from jsonb_array_elements(v_alm) e loop
      begin
        v_aid := (v_it #>> '{}')::uuid;
      exception when others then
        raise exception 'Dados inválidos.';
      end;
      if v_aid = any (v_aids) then raise exception 'O mesmo almoxarifado foi escolhido duas vezes.'; end if;
      if not exists (select 1 from ilab.almoxarifados a where a.id = v_aid and a.empresa_id = v_emp and a.situacao = 'ativo') then
        raise exception 'Almoxarifado não encontrado ou inativo.';
      end if;
      v_aids := v_aids || v_aid;
      select x.id, x.situacao into v_cr from ilab.material_almoxarifados x
       where x.material_id = v_id and x.almoxarifado_id = v_aid and x.situacao <> 'excluido';
      if v_cr.id is null then
        insert into ilab.material_almoxarifados (empresa_id, material_id, almoxarifado_id) values (v_emp, v_id, v_aid);
        v_mudou := true;
      elsif v_cr.situacao = 'inativo' then
        perform set_config('ilab.situacao_via_funcao', '1', true);
        update ilab.material_almoxarifados set situacao = 'ativo' where id = v_cr.id;
        perform set_config('ilab.situacao_via_funcao', '', true);
        v_mudou := true;
      end if;
    end loop;
    perform set_config('ilab.situacao_via_funcao', '1', true);
    update ilab.material_almoxarifados set situacao = 'inativo'
     where material_id = v_id and empresa_id = v_emp and situacao = 'ativo' and not (almoxarifado_id = any (v_aids));
    get diagnostics v_n = row_count;
    perform set_config('ilab.situacao_via_funcao', '', true);
    if v_n > 0 then v_mudou := true; end if;
  end if;

  if v_cod is not null then
    v_cids := array[]::uuid[];
    for v_it in select e from jsonb_array_elements(v_cod) e loop
      if jsonb_typeof(v_it) <> 'object' then raise exception 'Dados inválidos.'; end if;
      for v_chave in select k from jsonb_object_keys(v_it) k loop
        if v_chave not in ('sistema', 'codigo') then raise exception 'O campo "%" não pode ser gravado.', v_chave; end if;
      end loop;
      if char_length(btrim(coalesce(v_it ->> 'sistema', ''))) not between 2 and 40
         or char_length(btrim(coalesce(v_it ->> 'codigo', ''))) not between 1 and 60 then
        raise exception 'Informe o sistema (2 a 40 caracteres) e o código (1 a 60 caracteres) de cada código externo.';
      end if;
      select x.id, x.situacao into v_cr from ilab.material_codigos_externos x
       where x.material_id = v_id and lower(x.sistema) = lower(btrim(v_it ->> 'sistema')) and x.codigo = btrim(v_it ->> 'codigo') and x.situacao <> 'excluido';
      if v_cr.id is null then
        insert into ilab.material_codigos_externos (empresa_id, material_id, sistema, codigo)
          values (v_emp, v_id, btrim(v_it ->> 'sistema'), btrim(v_it ->> 'codigo')) returning id into v_iid;
        v_mudou := true;
      else
        v_iid := v_cr.id;
        if v_cr.situacao = 'inativo' then
          perform set_config('ilab.situacao_via_funcao', '1', true);
          update ilab.material_codigos_externos set situacao = 'ativo' where id = v_iid;
          perform set_config('ilab.situacao_via_funcao', '', true);
          v_mudou := true;
        end if;
      end if;
      if v_iid = any (v_cids) then raise exception 'O mesmo código externo foi informado duas vezes.'; end if;
      v_cids := v_cids || v_iid;
    end loop;
    perform set_config('ilab.situacao_via_funcao', '1', true);
    update ilab.material_codigos_externos set situacao = 'inativo'
     where material_id = v_id and empresa_id = v_emp and situacao = 'ativo' and not (id = any (v_cids));
    get diagnostics v_n = row_count;
    perform set_config('ilab.situacao_via_funcao', '', true);
    if v_n > 0 then v_mudou := true; end if;
  end if;

  if v_msit = 'ativo' then
    select * into v_m from ilab.materiais where id = v_id;
    if v_m.exige_teor and v_m.grau_pureza_pct is null then
      raise exception 'O controle de teor exige o grau de pureza esperado.';
    end if;
    if v_m.substancia_controlada and v_m.tipo_substancia_id is null then
      raise exception 'A substância controlada precisa do tipo de substância da Portaria 344.';
    end if;
    if v_m.almoxarifado_padrao_id is not null
       and exists (select 1 from ilab.material_almoxarifados x where x.material_id = v_id and x.situacao = 'ativo')
       and not exists (select 1 from ilab.material_almoxarifados x where x.material_id = v_id and x.situacao = 'ativo'
                        and x.almoxarifado_id = v_m.almoxarifado_padrao_id) then
      raise exception 'O almoxarifado padrão precisa estar entre os almoxarifados permitidos do produto.';
    end if;
    if v_tipo = 'insumo_ativo' and not exists (select 1 from ilab.materiais_insumo e where e.material_id = v_id and e.situacao = 'ativo'
                                                 and nullif(btrim(coalesce(e.dcb, '')), '') is not null) then
      raise exception 'O insumo ativo precisa da DCB (nome oficial da substância).';
    end if;
    if v_tipo = 'produto_acabado' then
      select * into v_med from ilab.materiais_medicamento e where e.material_id = v_id and e.situacao = 'ativo';
      if not found then
        raise exception 'O produto acabado precisa dos dados de medicamento: registro na ANVISA e validade, ou notificação simplificada.';
      end if;
      v_falta := array_remove(array[
        case when not v_med.notificacao_simplificada and v_med.data_registro is null then 'data do registro' end,
        case when v_med.classe_terapeutica_id is null then 'classe terapêutica' end,
        case when v_med.forma_farmaceutica_id is null then 'forma farmacêutica' end,
        case when v_med.via_administracao_id is null then 'via de administração' end,
        case when not (v_med.uso_adulto or v_med.uso_pediatrico) then 'uso adulto ou pediátrico' end,
        case when v_med.validade_produto_valor is null then 'validade do produto' end,
        case when v_med.restricao_venda_id is null then 'restrição de uso e venda' end,
        case when coalesce(cardinality(v_med.destinacoes), 0) = 0 then 'destinação' end,
        case when v_med.acondicionamento_id is null then 'acondicionamento' end,
        case when v_med.apresentacao_id is null then 'embalagem de apresentação' end,
        case when coalesce(cardinality(v_med.cuidados_conservacao), 0) = 0 then 'cuidados de conservação' end,
        case when (select m.classificacao_id from ilab.materiais m where m.id = v_id) is null then 'classificação' end
      ], null);
      if coalesce(cardinality(v_falta), 0) > 0 then
        raise exception 'O produto acabado precisa de: %.', array_to_string(v_falta, ', ');
      end if;
    end if;
    if v_tipo in ('embalagem_primaria', 'embalagem_secundaria')
       and not exists (select 1 from ilab.materiais_embalagem e where e.material_id = v_id and e.situacao = 'ativo') then
      raise exception 'A embalagem precisa de acondicionamento ou de apresentação.';
    end if;
  end if;

  if p_id is not null then
    if not v_mudou then raise exception 'Nada mudou.'; end if;   -- desfaz tudo
    perform set_config('ilab.alteracao_via_funcao', '', true);
    perform ilab_interno.definir_motivo('');
  end if;
  return v_id;
end $$;
revoke execute on function ilab.salvar_material(uuid, jsonb, jsonb, jsonb, text) from public, anon;
grant execute on function ilab.salvar_material(uuid, jsonb, jsonb, jsonb, text) to authenticated;

-- os dados de apoio do produto não contam como uso do produto
create or replace function ilab_interno.contar_usos(p_tabela text, p_id uuid) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare
  r       record;
  v_cond  text;
  v_n     integer;
  v_total integer := 0;
begin
  for r in
    select c.conrelid, c.conrelid::regclass::text as origem, c.conkey, c.confkey
      from pg_constraint c
     where c.contype = 'f' and c.confrelid = ('ilab.' || quote_ident(p_tabela))::regclass
       and not (p_tabela = 'profissionais'
                and c.conrelid in ('ilab.profissional_ocupacoes'::regclass, 'ilab.profissional_funcoes'::regclass))
       and not (p_tabela = 'materiais'
                and c.conrelid in ('ilab.materiais_insumo'::regclass, 'ilab.materiais_medicamento'::regclass,
                                   'ilab.materiais_embalagem'::regclass, 'ilab.materiais_fornecedores'::regclass,
                                   'ilab.material_almoxarifados'::regclass, 'ilab.material_codigos_externos'::regclass))
  loop
    select string_agg(format('o.%I = t.%I', ao.attname, ar.attname), ' and ' order by k.ord) into v_cond
      from unnest(r.conkey, r.confkey) with ordinality as k(o, ref, ord)
      join pg_attribute ao on ao.attrelid = r.conrelid and ao.attnum = k.o
      join pg_attribute ar on ar.attrelid = ('ilab.' || quote_ident(p_tabela))::regclass and ar.attnum = k.ref;
    execute format('select count(*)::int from %s o join ilab.%I t on %s where t.id = $1', r.origem, p_tabela, v_cond)
      into v_n using p_id;
    v_total := v_total + v_n;
  end loop;
  return v_total;
end $$;

notify pgrst, 'reload schema';
