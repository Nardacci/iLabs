-- iLabs, nova versão. Migração 70: Cliente no local de armazenagem (pedido do responsável, 02/01/2027).
-- Não aplicada. Testes: banco/testes/testes_cliente_do_local.mjs.
--
-- Origem: a tela "Local de armazenagem" do legado tem o campo Cliente (local dedicado ao material de um cliente, como em
-- armazenagem de terceiros). O iLabs não tinha.
--  1. ilab.enderecos_almoxarifado ganha cliente_id (opcional; só no LOCAL, como as marcações). Aponta para uma pessoa
--     jurídica do tipo "cliente", ativa. Em branco = local de uso geral.
--  2. ilab_interno.colunas_editaveis passa a aceitar cliente_id no endereço (o resto da função é o da migração 63, igual).
-- Limite desta migração: o produto ainda não tem "dono" (cliente), então o Estoque ainda NÃO impede guardar material de
-- outro dono num local de cliente. A regra entra junto com o dono do produto (registrado no diário e no modelo de dados).

alter table ilab.enderecos_almoxarifado add column cliente_id uuid;
alter table ilab.enderecos_almoxarifado
  add foreign key (cliente_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id);

create function ilab_interno.validar_cliente_do_endereco() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  if new.cliente_id is null then return new; end if;
  if tg_op = 'UPDATE' and new.cliente_id is not distinct from old.cliente_id then return new; end if;
  if new.nivel <> 'local' then
    raise exception 'O cliente só se define no local; rua, coluna e andar seguem o local onde estão.';
  end if;
  select p.situacao, p.tipos into v from ilab.pessoas_juridicas p where p.id = new.cliente_id and p.empresa_id = new.empresa_id;
  if not found then raise exception 'Cliente não encontrado.'; end if;
  if v.situacao is distinct from 'ativo' then raise exception 'O cliente escolhido está inativo. Escolha outro ou reative o cadastro dele.'; end if;
  if not ('cliente' = any (v.tipos)) then
    raise exception 'A pessoa jurídica escolhida não está cadastrada como cliente. Acrescente o tipo "cliente" no cadastro dela.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_cliente_do_endereco() from public, anon, authenticated;
create trigger enderecos_almoxarifado_valida_cliente before insert or update on ilab.enderecos_almoxarifado
  for each row execute function ilab_interno.validar_cliente_do_endereco();

create or replace function ilab_interno.colunas_editaveis(p_tabela text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'        then array['sigla', 'nome', 'grandeza']
    when 'pessoas_juridicas'      then array['cnpj', 'razao_social', 'nome_fantasia', 'tipos', 'inscricao_estadual', 'inscricao_municipal', 'site', 'matriz_id']
    when 'almoxarifados'          then array['nome', 'tipo', 'local_id']
    when 'enderecos_almoxarifado' then array['descricao', 'sigla', 'quarentena', 'refrigerado', 'controlado', 'umidade_controlada', 'refugo', 'condicao_armazenagem_id', 'cliente_id']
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

notify pgrst, 'reload schema';
