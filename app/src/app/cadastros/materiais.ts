import { definirCadastro } from '../compartilhado/cadastro/descricao';

/** Os tipos de material que o banco aceita (o tipo define quais dados complementares valem). */
export const TIPOS_DE_MATERIAL = [
  { valor: 'insumo_ativo', rotulo: 'Insumo ativo' },
  { valor: 'excipiente', rotulo: 'Excipiente' },
  { valor: 'embalagem_primaria', rotulo: 'Embalagem primária' },
  { valor: 'embalagem_secundaria', rotulo: 'Embalagem secundária' },
  { valor: 'material_apoio', rotulo: 'Material de apoio (limpeza e consumo)' },
  { valor: 'produto_intermediario', rotulo: 'Produto a granel ou intermediário' },
  { valor: 'produto_acabado', rotulo: 'Produto acabado' },
] as const;

/**
 * Material (AR-MA-01): um cadastro só para matéria-prima, embalagem, material de apoio e produto. O formulário é
 * próprio (`material/formulario-material.ts`), com abas. Os `campos` abaixo servem à lista, à busca, aos filtros e
 * às mensagens. Tudo é conferido pelo banco, em `ilab.salvar_material`, numa transação só.
 */
export const materiais = definirCadastro({
  tabela: 'materiais',
  titulo: 'Material',
  singular: 'material',
  genero: 'm',
  funcao: 'cadastros.materiais',
  identificador: 'descricao',
  busca: ['codigo', 'descricao'],
  ordenarPor: 'descricao',
  filtros: ['tipo', 'classificacao_id'],
  alertaDoBanco: {
    funcaoDoBanco: 'registros_a_vencer_da_empresa',
    argumentos: {},
    titulo: 'Registro na ANVISA vencido ou perto de vencer (prazo definido em Configuração):',
    linha: (r) => {
      const dias = Number(r['dias_restantes']);
      const quando = dias < 0 ? `vencido há ${-dias} dia(s)` : `vence em ${dias} dia(s)`;
      return `${String(r['codigo'])} · ${String(r['descricao'])}: registro ${String(r['registro_anvisa'])} ${quando}`;
    },
  },
  exportacao: {
    funcaoDoBanco: 'exportar_materiais',
    arquivo: 'materiais',
    filtros: { tipo: 'p_tipo', classificacao_id: 'p_classificacao' },
    colunas: [
      { chave: 'codigo', rotulo: 'Código' },
      { chave: 'descricao', rotulo: 'Descrição' },
      { chave: 'tipo', rotulo: 'Tipo' },
      { chave: 'unidade', rotulo: 'Unidade' },
      { chave: 'classificacao', rotulo: 'Classificação' },
      { chave: 'ncm', rotulo: 'NCM' },
      { chave: 'controla_lote', rotulo: 'Controla lote' },
      { chave: 'controla_validade', rotulo: 'Controla validade' },
      { chave: 'refrigerado', rotulo: 'Refrigerado' },
      { chave: 'condicao_armazenagem', rotulo: 'Condição de armazenagem' },
      { chave: 'situacao', rotulo: 'Situação' },
    ],
  },
  formularioProprio: () =>
    import('./material/formulario-material').then((m) => m.FormularioMaterial),
  campos: [
    { nome: 'codigo', rotulo: 'Código', obrigatorio: true, max: 30 },
    { nome: 'descricao', rotulo: 'Descrição', obrigatorio: true, max: 200 },
    {
      nome: 'tipo',
      rotulo: 'Tipo',
      tipo: 'lista',
      obrigatorio: true,
      opcoes: TIPOS_DE_MATERIAL,
    },
    {
      nome: 'classificacao_id',
      rotulo: 'Classificação',
      tipo: 'lista',
      referencia: { tabela: 'classificacoes_material', rotulo: 'nome' },
    },
  ],
});
