import { definirCadastro } from '../compartilhado/cadastro/descricao';

/** Motivos de movimentação do estoque (AR-EST-01): a natureza decide se o motivo serve a consumo, descarte, devolução ou transferência. */
export const motivosMovimentacao = definirCadastro({
  tabela: 'motivos_movimentacao',
  titulo: 'Motivos de movimentação',
  singular: 'motivo de movimentação',
  genero: 'm',
  funcao: 'cadastros.motivos_movimentacao',
  identificador: 'nome',
  busca: ['codigo', 'nome'],
  ordenarPor: 'codigo',
  exportacao: {
    funcaoDoBanco: 'exportar_motivos_movimentacao',
    arquivo: 'motivos-de-movimentacao',
    colunas: [
      { chave: 'codigo', rotulo: 'Código' },
      { chave: 'nome', rotulo: 'Nome' },
      { chave: 'natureza', rotulo: 'Natureza' },
      { chave: 'situacao', rotulo: 'Situação' },
    ],
  },
  campos: [
    {
      nome: 'codigo',
      rotulo: 'Código',
      obrigatorio: true,
      max: 20,
      dica: 'Letras, números, ponto, hífen ou sublinhado. Não muda depois de gravado.',
    },
    { nome: 'nome', rotulo: 'Nome', obrigatorio: true, max: 80 },
    {
      nome: 'natureza',
      rotulo: 'Natureza',
      tipo: 'lista',
      obrigatorio: true,
      opcoes: [
        { valor: 'consumo', rotulo: 'Consumo' },
        { valor: 'descarte', rotulo: 'Descarte' },
        { valor: 'devolucao_fornecedor', rotulo: 'Devolução ao fornecedor' },
        { valor: 'transferencia', rotulo: 'Transferência' },
        { valor: 'outra', rotulo: 'Outra saída' },
      ],
      dica: 'Descarte, devolução e outra saída exigem assinatura; consumo só sai de lote aprovado e dentro da validade. A natureza não muda depois que o motivo foi usado.',
    },
  ],
});
