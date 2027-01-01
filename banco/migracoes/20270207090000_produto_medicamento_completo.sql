-- iLabs, nova versão. Migração 63: Produto completo, 1ª fatia (AR-PRD-01, PRD-1): medicamento e embalagem com listas de apoio.
-- APLICADA no Supabase em 01/01/2027 (autorizada pelo responsável). Testes: banco/testes/testes_produto_medicamento.mjs.
--
-- Origem: docs/roadmap/analise-produto-item-legado.md (01/01/2027, decisões D-PRD-01 a 11 confirmadas pelo responsável).
-- O cadastro de Produto do legado (produto_ed) tinha 41 colunas; o medicamento do iLabs tinha 11, com texto livre onde o legado usa lista.
--
-- O que muda:
--  1. Oito listas de apoio novas (classe terapêutica, forma, via, restrição de uso e venda, destinação, cuidados de conservação,
--     acondicionamento, embalagem de apresentação), com carga inicial SUGERIDA (a Qualidade ajusta na tela Listas).
--  2. materiais_medicamento: os seis textos livres dão lugar a valores das listas (destinação e conservação aceitam vários); entram a
--     data do registro, a validade do produto com número e unidade (dias, meses ou anos), a faixa etária (adulto, pediátrico e idade
--     mínima), o acondicionamento e a embalagem de apresentação e os dois textos do IUM (cuidados e conteúdo).
--  3. materiais_embalagem: acondicionamento e apresentação passam a ser valores das mesmas listas.
--  4. Regras no banco: número do registro com 13 dígitos (guardado sem pontuação); data do registro entre 01/01/1980 e hoje e não
--     posterior à validade do registro; valor de lista da lista certa e ativo (também nos vários valores); faixa etária coerente;
--     produto acabado ativo só se grava com todos os dados que o legado exigia (salvar_material).
--  5. colunas_editaveis e salvar_material atualizadas.
-- Limite conhecido: o vínculo dos vários valores (destinação, conservação) é conferido ao gravar; inativar depois um valor da lista
-- não apaga o que já foi gravado com ele (o histórico continua legível).
-- As tabelas de medicamento e embalagem estavam vazias no banco aplicado (conferido em 01/01/2027): os textos antigos são descartados.


-- ---------------------------------------------------------------------------
-- 1. Listas de apoio
-- ---------------------------------------------------------------------------
insert into ilab.listas (chave, nome, modulo, ordem) values
  ('classe_terapeutica',     'Classe terapêutica',                       'Principal', 70),
  ('forma_farmaceutica',     'Forma farmacêutica',                       'Principal', 80),
  ('via_administracao',      'Via de administração',                     'Principal', 90),
  ('restricao_venda',        'Restrição de uso e venda',                 'Principal', 100),
  ('destinacao_produto',     'Destinação do produto',                    'Principal', 110),
  ('cuidado_conservacao',    'Cuidados de conservação',                  'Principal', 120),
  ('acondicionamento',       'Acondicionamento (embalagem primária)',    'Principal', 130),
  ('apresentacao_embalagem', 'Embalagem de apresentação',                'Principal', 140);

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
      ('apresentacao_embalagem', 'CARTUCHO', 'Cartucho', 10), ('apresentacao_embalagem', 'CAIXA', 'Caixa', 20), ('apresentacao_embalagem', 'ESTOJO', 'Estojo', 30), ('apresentacao_embalagem', 'ENVELOPE', 'Envelope', 40), ('apresentacao_embalagem', 'POTE', 'Pote', 50), ('apresentacao_embalagem', 'BOLSA', 'Bolsa', 60)
    ) as v(lista, codigo, nome, ordem)
  on conflict do nothing
$$;
revoke execute on function ilab_interno.semear_listas(uuid) from public, anon, authenticated;
select ilab_interno.semear_listas(e.id) from ilab.empresas e;

-- ---------------------------------------------------------------------------
-- 2. Medicamento
-- ---------------------------------------------------------------------------
alter table ilab.materiais_medicamento
  drop column classe_terapeutica, drop column forma_farmaceutica, drop column via_administracao,
  drop column restricao_uso, drop column destinacao, drop column conservacao, drop column validade_produto_meses;

alter table ilab.materiais_medicamento
  add column data_registro           date,
  add column validade_produto_valor  integer,
  add column validade_produto_unidade text check (validade_produto_unidade is null or validade_produto_unidade in ('dias', 'meses', 'anos')),
  add column uso_adulto              boolean not null default false,
  add column uso_pediatrico          boolean not null default false,
  add column idade_minima_anos       integer check (idade_minima_anos is null or idade_minima_anos between 0 and 120),
  add column idade_minima_meses      integer check (idade_minima_meses is null or idade_minima_meses between 0 and 11),
  add column classe_terapeutica_id   uuid,
  add column forma_farmaceutica_id   uuid,
  add column via_administracao_id    uuid,
  add column restricao_venda_id      uuid,
  add column acondicionamento_id     uuid,
  add column apresentacao_id         uuid,
  add column destinacoes             uuid[] not null default '{}',
  add column cuidados_conservacao    uuid[] not null default '{}',
  add column ium_cuidados            text check (ium_cuidados is null or char_length(ium_cuidados) <= 2000),
  add column ium_conteudo            text check (ium_conteudo is null or char_length(ium_conteudo) <= 2000);

alter table ilab.materiais_medicamento
  add constraint materiais_medicamento_validade_par check ((validade_produto_valor is null) = (validade_produto_unidade is null)),
  add constraint materiais_medicamento_validade_faixa check (validade_produto_valor is null or (validade_produto_valor > 0 and (
    (validade_produto_unidade = 'dias' and validade_produto_valor <= 3650) or
    (validade_produto_unidade = 'meses' and validade_produto_valor <= 120) or
    (validade_produto_unidade = 'anos' and validade_produto_valor <= 10)))),
  add foreign key (classe_terapeutica_id, empresa_id) references ilab.lista_valores (id, empresa_id),
  add foreign key (forma_farmaceutica_id, empresa_id) references ilab.lista_valores (id, empresa_id),
  add foreign key (via_administracao_id, empresa_id) references ilab.lista_valores (id, empresa_id),
  add foreign key (restricao_venda_id, empresa_id) references ilab.lista_valores (id, empresa_id),
  add foreign key (acondicionamento_id, empresa_id) references ilab.lista_valores (id, empresa_id),
  add foreign key (apresentacao_id, empresa_id) references ilab.lista_valores (id, empresa_id);

-- ---------------------------------------------------------------------------
-- 3. Embalagem
-- ---------------------------------------------------------------------------
alter table ilab.materiais_embalagem drop column acondicionamento, drop column apresentacao;
alter table ilab.materiais_embalagem
  add column acondicionamento_id uuid,
  add column apresentacao_id     uuid,
  add foreign key (acondicionamento_id, empresa_id) references ilab.lista_valores (id, empresa_id),
  add foreign key (apresentacao_id, empresa_id) references ilab.lista_valores (id, empresa_id),
  add constraint materiais_embalagem_um_dos_dois check (acondicionamento_id is not null or apresentacao_id is not null);

-- ---------------------------------------------------------------------------
-- 4. Regras no banco
-- ---------------------------------------------------------------------------
-- valor de lista: precisa ser da lista certa, da empresa e ativo (valor já gravado e inativado depois continua aceito)
create function ilab_interno.conferir_valor_de_lista(p_empresa uuid, p_id uuid, p_antigo uuid, p_lista text, p_rotulo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_id is null or p_id is not distinct from p_antigo then return; end if;
  if not exists (select 1 from ilab.lista_valores v where v.id = p_id and v.empresa_id = p_empresa and v.lista = p_lista and v.ativo) then
    raise exception 'O valor escolhido em "%" não existe, não é desta lista ou está inativo.', p_rotulo;
  end if;
end $$;
revoke execute on function ilab_interno.conferir_valor_de_lista(uuid, uuid, uuid, text, text) from public, anon, authenticated;

create function ilab_interno.conferir_valores_de_lista(p_empresa uuid, p_ids uuid[], p_antigos uuid[], p_lista text, p_rotulo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if p_ids is null then return; end if;
  if cardinality(p_ids) <> (select count(distinct x) from unnest(p_ids) x) then
    raise exception 'O campo "%" tem o mesmo valor repetido.', p_rotulo;
  end if;
  foreach v in array p_ids loop
    perform ilab_interno.conferir_valor_de_lista(p_empresa, v, case when v = any (coalesce(p_antigos, '{}')) then v end, p_lista, p_rotulo);
  end loop;
end $$;
revoke execute on function ilab_interno.conferir_valores_de_lista(uuid, uuid[], uuid[], text, text) from public, anon, authenticated;

create or replace function ilab_interno.validar_material_medicamento() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_dig text; v_o ilab.materiais_medicamento;
begin
  perform ilab_interno.tipo_do_material_da_extensao(new.material_id, new.empresa_id, 'medicamento', tg_op = 'INSERT');
  if tg_op = 'UPDATE' and new.material_id is distinct from old.material_id then
    raise exception 'Os dados não passam de um material para outro.';
  end if;
  -- data do registro
  if new.data_registro is not null and (tg_op = 'INSERT' or new.data_registro is distinct from old.data_registro) then
    if new.data_registro > current_date then raise exception 'A data do registro não pode ser futura.'; end if;
    if new.data_registro < date '1980-01-01' then raise exception 'A data do registro não pode ser anterior a 1980.'; end if;
  end if;
  if new.data_registro is not null and new.registro_validade is not null and new.registro_validade < new.data_registro then
    raise exception 'A validade do registro não pode ser anterior à data do registro.';
  end if;
  -- registro vencido não entra (nem volta a valer sem informar o registro renovado)
  if new.situacao = 'ativo' and not new.notificacao_simplificada and new.registro_validade < current_date
     and (tg_op = 'INSERT' or new.registro_validade is distinct from old.registro_validade
          or new.registro_anvisa is distinct from old.registro_anvisa
          or new.notificacao_simplificada is distinct from old.notificacao_simplificada) then
    raise exception 'O registro na ANVISA está vencido. Informe o registro renovado.';
  end if;
  -- número do registro: 13 dígitos, guardado sem pontuação
  if new.registro_anvisa is not null and (tg_op = 'INSERT' or new.registro_anvisa is distinct from old.registro_anvisa) then
    v_dig := regexp_replace(new.registro_anvisa, '[^0-9]', '', 'g');
    if char_length(v_dig) <> 13 then
      raise exception 'O número do registro na ANVISA tem 13 dígitos (com ou sem pontuação).';
    end if;
    new.registro_anvisa := v_dig;
  end if;
  -- listas de apoio
  if tg_op = 'UPDATE' then v_o := old; end if;
  perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.classe_terapeutica_id, v_o.classe_terapeutica_id, 'classe_terapeutica', 'Classe terapêutica');
  perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.forma_farmaceutica_id, v_o.forma_farmaceutica_id, 'forma_farmaceutica', 'Forma farmacêutica');
  perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.via_administracao_id, v_o.via_administracao_id, 'via_administracao', 'Via de administração');
  perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.restricao_venda_id, v_o.restricao_venda_id, 'restricao_venda', 'Restrição de uso e venda');
  perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.acondicionamento_id, v_o.acondicionamento_id, 'acondicionamento', 'Acondicionamento');
  perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.apresentacao_id, v_o.apresentacao_id, 'apresentacao_embalagem', 'Embalagem de apresentação');
  perform ilab_interno.conferir_valores_de_lista(new.empresa_id, new.destinacoes, v_o.destinacoes, 'destinacao_produto', 'Destinação');
  perform ilab_interno.conferir_valores_de_lista(new.empresa_id, new.cuidados_conservacao, v_o.cuidados_conservacao, 'cuidado_conservacao', 'Cuidados de conservação');
  return new;
end $$;

create or replace function ilab_interno.validar_material_embalagem() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_o ilab.materiais_embalagem;
begin
  perform ilab_interno.tipo_do_material_da_extensao(new.material_id, new.empresa_id, 'embalagem', tg_op = 'INSERT');
  if tg_op = 'UPDATE' and new.material_id is distinct from old.material_id then
    raise exception 'Os dados não passam de um material para outro.';
  end if;
  if tg_op = 'UPDATE' then v_o := old; end if;
  perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.acondicionamento_id, v_o.acondicionamento_id, 'acondicionamento', 'Acondicionamento');
  perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.apresentacao_id, v_o.apresentacao_id, 'apresentacao_embalagem', 'Apresentação');
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Campos que a gravação aceita e o que o produto acabado exige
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
      'exige_fornecedor_aprovado', 'exige_fabricante', 'exige_pesagem', 'diferenca_pesagem_pct']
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
      'acondicionamento_id', 'apresentacao_id', 'cuidados_conservacao', 'composicao', 'ium_cuidados', 'ium_conteudo', 'gtin']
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
begin
  if v_emp is null or not ilab_interno.pode('cadastros.materiais', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para esta ação.';
  end if;
  if jsonb_typeof(v_dados) <> 'object' then raise exception 'Dados inválidos.'; end if;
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
    raise exception 'Já existe um material com este código ou esta descrição.';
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
  if v_msit = 'ativo' then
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

notify pgrst, 'reload schema';
