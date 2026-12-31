import { definirCadastro } from '../compartilhado/cadastro/descricao';

/**
 * Pontos de água (AR-AMB-01): lugares fixos de coleta de água, dentro de um ambiente.
 * O banco confere código único, ambiente ativo e tipo de água da lista.
 */
export const pontosAgua = definirCadastro({
  tabela: 'pontos_agua',
  titulo: 'Pontos de água',
  singular: 'ponto de água',
  genero: 'm',
  funcao: 'cadastros.pontos_agua',
  identificador: 'nome',
  busca: ['codigo', 'nome'],
  ordenarPor: 'codigo',
  filtros: ['ambiente_id'],
  exportacao: {
    funcaoDoBanco: 'exportar_pontos_agua',
    arquivo: 'pontos-de-agua',
    colunas: [
      { chave: 'codigo', rotulo: 'Código' },
      { chave: 'nome', rotulo: 'Nome' },
      { chave: 'ambiente', rotulo: 'Ambiente' },
      { chave: 'tipo_agua', rotulo: 'Tipo de água' },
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
      nome: 'ambiente_id',
      rotulo: 'Ambiente',
      tipo: 'lista',
      obrigatorio: true,
      referencia: { tabela: 'ambientes', rotulo: 'nome' },
      dica: 'Precisa estar ativo.',
    },
    {
      nome: 'tipo_agua_id',
      rotulo: 'Tipo de água',
      tipo: 'lista',
      obrigatorio: true,
      referencia: {
        tabela: 'lista_valores',
        rotulo: 'nome',
        onde: { coluna: 'lista', valor: 'tipo_agua' },
      },
    },
  ],
});
