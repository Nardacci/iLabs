import { definirCadastro } from '../compartilhado/cadastro/descricao';

/**
 * Plano de contas (AR-PLC-01): árvore de sete níveis no formato 9.9.9.9.9.99.99. A conta principal sai do próprio
 * código e o tipo (sintética ou analítica) tem de combinar com o nível: tudo isso o banco confere; a tela só mostra.
 */
export const planoContas = definirCadastro({
  tabela: 'plano_contas',
  titulo: 'Plano de contas',
  singular: 'conta',
  genero: 'f',
  funcao: 'cadastros.plano_contas',
  identificador: 'nome',
  busca: ['codigo', 'nome'],
  ordenarPor: 'codigo',
  arvore: { pai: 'pai_id' },
  filtros: ['tipo'],
  exportacao: {
    funcaoDoBanco: 'exportar_plano_contas',
    arquivo: 'plano-de-contas',
    filtros: { tipo: 'p_tipo' },
    colunas: [
      { chave: 'codigo', rotulo: 'Código' },
      { chave: 'nome', rotulo: 'Nome' },
      { chave: 'tipo', rotulo: 'Tipo' },
      { chave: 'conta_principal', rotulo: 'Conta principal' },
      { chave: 'operacao', rotulo: 'Operação' },
      { chave: 'taxa', rotulo: 'Taxa' },
      { chave: 'situacao', rotulo: 'Situação' },
    ],
  },
  campos: [
    {
      nome: 'codigo',
      rotulo: 'Código',
      obrigatorio: true,
      max: 15,
      dica: 'No formato 9.9.9.9.9.99.99 (por exemplo 1.1.2.0.0.00.00). A conta principal sai do código. Não muda depois de gravado.',
    },
    { nome: 'nome', rotulo: 'Nome', obrigatorio: true, max: 255 },
    {
      nome: 'tipo',
      rotulo: 'Tipo',
      tipo: 'lista',
      obrigatorio: true,
      opcoes: [
        { valor: 'sintetica', rotulo: 'Sintética' },
        { valor: 'analitica', rotulo: 'Analítica' },
      ],
      dica: 'O último nível (…99.99) é sempre analítico; os demais, sintéticos. Não muda depois de gravado.',
    },
    {
      nome: 'operacao',
      rotulo: 'Operação',
      tipo: 'lista',
      obrigatorio: true,
      padrao: 'depreciacao',
      opcoes: [
        { valor: 'depreciacao', rotulo: 'Depreciação' },
        { valor: 'amortizacao', rotulo: 'Amortização' },
      ],
    },
    {
      nome: 'taxa',
      rotulo: 'Taxa (%)',
      tipo: 'numero',
      padrao: '0',
      naLista: false,
      dica: 'Só na conta analítica; na sintética fica em zero.',
    },
  ],
});
