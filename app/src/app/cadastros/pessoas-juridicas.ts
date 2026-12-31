import { definirCadastro } from '../compartilhado/cadastro/descricao';

/** Os papéis que uma pessoa jurídica pode ter (a lista que o banco aceita). */
export const PAPEIS_DA_PESSOA_JURIDICA = [
  { valor: 'fornecedor', rotulo: 'Fornecedor' },
  { valor: 'fabricante', rotulo: 'Fabricante' },
  { valor: 'transportadora', rotulo: 'Transportadora' },
  { valor: 'cliente', rotulo: 'Cliente' },
  { valor: 'laboratorio', rotulo: 'Laboratório' },
  { valor: 'unidade_propria', rotulo: 'Unidade própria' },
] as const;

/**
 * Pessoas jurídicas: fornecedores, fabricantes, transportadoras, clientes, laboratórios e unidades próprias, num só cadastro por empresa
 * (AR-PJ-01). O formulário é próprio (`pessoa-juridica/formulario-pessoa-juridica.ts`): vários papéis, endereços e
 * contatos. Os `campos` abaixo servem à lista, à busca, ao filtro por papel e às mensagens.
 */
export const pessoasJuridicas = definirCadastro({
  tabela: 'pessoas_juridicas',
  titulo: 'Pessoas jurídicas',
  singular: 'pessoa jurídica',
  funcao: 'cadastros.pessoas_juridicas',
  identificador: 'razao_social',
  busca: ['codigo', 'razao_social', 'nome_fantasia', 'cnpj'],
  ordenarPor: 'razao_social',
  filtros: ['tipos', 'vinculo'],
  exportacao: {
    funcaoDoBanco: 'exportar_pessoas_juridicas',
    arquivo: 'pessoas-juridicas',
    filtros: { tipos: 'p_papel', vinculo: 'p_vinculo' },
    colunas: [
      { chave: 'codigo', rotulo: 'Código' },
      { chave: 'razao_social', rotulo: 'Razão social' },
      { chave: 'nome_fantasia', rotulo: 'Nome fantasia' },
      { chave: 'cnpj', rotulo: 'CNPJ' },
      { chave: 'papeis', rotulo: 'Papéis' },
      { chave: 'matriz', rotulo: 'Matriz' },
      { chave: 'situacao', rotulo: 'Situação' },
    ],
  },
  formularioProprio: () =>
    import('./pessoa-juridica/formulario-pessoa-juridica').then((m) => m.FormularioPessoaJuridica),
  campos: [
    { nome: 'codigo', rotulo: 'Código', obrigatorio: true, max: 20, somenteLista: true },
    { nome: 'razao_social', rotulo: 'Razão social', obrigatorio: true, max: 150 },
    { nome: 'nome_fantasia', rotulo: 'Nome fantasia', max: 150 },
    { nome: 'cnpj', rotulo: 'CNPJ', obrigatorio: true, max: 18 },
    {
      nome: 'tipos',
      rotulo: 'Papel',
      tipo: 'lista',
      opcoes: PAPEIS_DA_PESSOA_JURIDICA,
      obrigatorio: true,
    },
    // Filtro da lista (não é coluna): só filiais ou só matrizes. A conta é do banco/consulta (matriz_id).
    {
      nome: 'vinculo',
      rotulo: 'Vínculo',
      tipo: 'lista',
      opcoes: [
        { valor: 'filiais', rotulo: 'Só filiais' },
        { valor: 'matrizes', rotulo: 'Só matrizes' },
      ],
      somenteLista: true,
      naLista: false,
    },
  ],
});
