import { definirCadastro } from '../compartilhado/cadastro/descricao';

/**
 * Conversão de unidades (AR-CS-01): 1 unidade de origem = fator unidades de destino. Sem material, vale para
 * qualquer um (mesma grandeza); com material, só para ele (pode cruzar a grandeza, como a densidade). A inversa
 * não se cadastra: o banco calcula (`converter_quantidade`).
 */
export const conversoesUnidade = definirCadastro({
  tabela: 'conversoes_unidade',
  titulo: 'Conversão de unidades',
  singular: 'conversão de unidade',
  funcao: 'cadastros.conversoes_unidade',
  identificador: 'fator',
  busca: ['observacoes'],
  ordenarPor: 'criado_em',
  filtros: ['material_id'],
  exportacao: {
    funcaoDoBanco: 'exportar_conversoes_unidade',
    arquivo: 'conversoes-de-unidade',
    colunas: [
      { chave: 'unidade_origem', rotulo: 'Unidade de origem' },
      { chave: 'unidade_destino', rotulo: 'Unidade de destino' },
      { chave: 'fator', rotulo: 'Fator' },
      { chave: 'material', rotulo: 'Material' },
      { chave: 'situacao', rotulo: 'Situação' },
    ],
  },
  campos: [
    {
      nome: 'unidade_origem_id',
      rotulo: 'Unidade de origem',
      tipo: 'lista',
      obrigatorio: true,
      referencia: { tabela: 'unidades_medida', rotulo: 'sigla' },
    },
    {
      nome: 'unidade_destino_id',
      rotulo: 'Unidade de destino',
      tipo: 'lista',
      obrigatorio: true,
      referencia: { tabela: 'unidades_medida', rotulo: 'sigla' },
    },
    {
      nome: 'fator',
      rotulo: 'Fator',
      tipo: 'numero',
      obrigatorio: true,
      dica: '1 unidade de origem vale quantas de destino? Entre 0,000001 e 1.000.000.',
    },
    {
      nome: 'material_id',
      rotulo: 'Material',
      tipo: 'lista',
      dica: 'Deixe em branco para valer para todos (só entre unidades da mesma grandeza).',
      referencia: { tabela: 'materiais', rotulo: 'descricao' },
    },
    { nome: 'observacoes', rotulo: 'Observações', tipo: 'textolongo', max: 300, naLista: false },
  ],
});
