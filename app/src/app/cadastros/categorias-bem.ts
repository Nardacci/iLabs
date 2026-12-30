import { definirCadastro } from '../compartilhado/cadastro/descricao';

/**
 * Categorias de bens (AR-BEM-01): agrupam equipamentos, instrumentos, utensílios ou utilidades do mesmo tipo
 * e definem as manutenções exigidas (o bem herda da categoria).
 */
export const categoriasBem = definirCadastro({
  tabela: 'categorias_bem',
  titulo: 'Categorias de bens',
  singular: 'categoria de bem',
  genero: 'f',
  funcao: 'cadastros.categorias_bem',
  identificador: 'nome',
  busca: ['nome'],
  ordenarPor: 'nome',
  filtros: ['tipo_bem'],
  exportacao: {
    funcaoDoBanco: 'exportar_categorias_bem',
    arquivo: 'categorias-de-bens',
    colunas: [
      { chave: 'nome', rotulo: 'Nome' },
      { chave: 'tipo_bem', rotulo: 'Tipo de bem' },
      { chave: 'manutencoes', rotulo: 'Manutenções exigidas' },
      { chave: 'situacao', rotulo: 'Situação' },
    ],
  },
  campos: [
    { nome: 'nome', rotulo: 'Nome', obrigatorio: true, max: 100 },
    {
      nome: 'tipo_bem',
      rotulo: 'Tipo de bem',
      tipo: 'lista',
      obrigatorio: true,
      opcoes: [
        { valor: 'equipamento', rotulo: 'Equipamento' },
        { valor: 'instrumento', rotulo: 'Instrumento' },
        { valor: 'utensilio', rotulo: 'Utensílio' },
        { valor: 'utilidade', rotulo: 'Utilidade' },
      ],
      dica: 'Não muda depois de gravado.',
    },
    {
      nome: 'e_balanca',
      rotulo: 'É balança (usada na Central de Pesagem)',
      tipo: 'lista',
      padrao: 'false',
      opcoes: [
        { valor: 'false', rotulo: 'Não' },
        { valor: 'true', rotulo: 'Sim (só equipamento ou instrumento)' },
      ],
    },
  ],
});

/** Manutenções exigidas por categoria: cada linha é uma manutenção (da lista Tipo de manutenção) que a categoria exige. */
export const manutencoesDaCategoria = definirCadastro({
  tabela: 'categorias_bem_manutencao',
  titulo: 'Manutenções por categoria',
  singular: 'manutenção exigida',
  genero: 'f',
  funcao: 'cadastros.categorias_bem',
  identificador: 'categoria_id',
  busca: [],
  ordenarPor: 'criado_em',
  filtros: ['categoria_id'],
  campos: [
    {
      nome: 'categoria_id',
      rotulo: 'Categoria',
      tipo: 'lista',
      obrigatorio: true,
      referencia: { tabela: 'categorias_bem', rotulo: 'nome' },
      dica: 'Não muda depois de gravado.',
    },
    {
      nome: 'tipo_manutencao_id',
      rotulo: 'Manutenção exigida',
      tipo: 'lista',
      obrigatorio: true,
      referencia: {
        tabela: 'lista_valores',
        rotulo: 'nome',
        onde: { coluna: 'lista', valor: 'tipo_manutencao' },
      },
      dica: 'Para deixar de exigir, desfaça a ligação (fica no histórico).',
    },
  ],
});
