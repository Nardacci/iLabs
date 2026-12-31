import { definirCadastro } from '../compartilhado/cadastro/descricao';

/**
 * Almoxarifados (AR-AL-01): o depósito grande. Os locais de armazenagem de dentro ficam na aba "Locais de armazenagem" da mesma tela.
 * O tipo ajuda o banco a conferir a segregação (quarentena, aprovado, reprovado).
 */
export const almoxarifados = definirCadastro({
  tabela: 'almoxarifados',
  titulo: 'Almoxarifados',
  singular: 'almoxarifado',
  genero: 'm',
  funcao: 'cadastros.almoxarifados',
  identificador: 'nome',
  busca: ['codigo', 'nome'],
  ordenarPor: 'codigo',
  exportacao: {
    funcaoDoBanco: 'exportar_almoxarifados',
    arquivo: 'almoxarifados',
    colunas: [
      { chave: 'codigo', rotulo: 'Código' },
      { chave: 'nome', rotulo: 'Nome' },
      { chave: 'tipo', rotulo: 'Tipo' },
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
    { nome: 'nome', rotulo: 'Nome', obrigatorio: true, max: 120 },
    {
      nome: 'tipo',
      rotulo: 'Tipo',
      tipo: 'lista',
      obrigatorio: true,
      opcoes: [
        { valor: 'geral', rotulo: 'Geral' },
        { valor: 'quarentena', rotulo: 'Quarentena' },
        { valor: 'aprovado', rotulo: 'Aprovado' },
        { valor: 'reprovado', rotulo: 'Reprovado' },
        { valor: 'producao', rotulo: 'Produção' },
        { valor: 'expedicao', rotulo: 'Expedição' },
      ],
      dica: 'Um local de quarentena só fica em almoxarifado de quarentena ou geral; refugo, em reprovado ou geral.',
    },
    {
      nome: 'local_id',
      rotulo: 'Setor responsável',
      tipo: 'lista',
      referencia: { tabela: 'estrutura_organizacional', rotulo: 'nome' },
      naLista: false,
      dica: 'Opcional. Informa onde o almoxarifado fica na estrutura da empresa. Quem enxerga e movimenta o estoque dele é decidido pelos grupos de usuários (aba "Grupos que enxergam").',
    },
  ],
});
