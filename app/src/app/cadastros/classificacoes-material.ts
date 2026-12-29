import { definirCadastro } from '../compartilhado/cadastro/descricao';

/**
 * Classificação do material (AR-MA-01): uma árvore de até quatro níveis que agrupa os materiais. Só agrupa: os
 * controles moram no material. Níveis, ciclo e inativação de baixo para cima são conferidos pelo banco.
 */
export const classificacoesMaterial = definirCadastro({
  tabela: 'classificacoes_material',
  titulo: 'Classificação do material',
  singular: 'classificação',
  funcao: 'cadastros.classificacoes_material',
  identificador: 'nome',
  busca: ['codigo', 'nome'],
  ordenarPor: 'nome',
  arvore: { pai: 'pai_id' },
  exportacao: {
    funcaoDoBanco: 'exportar_classificacoes_material',
    arquivo: 'classificacoes-do-material',
    colunas: [
      { chave: 'codigo', rotulo: 'Código' },
      { chave: 'nome', rotulo: 'Nome' },
      { chave: 'dentro_de', rotulo: 'Está dentro de' },
      { chave: 'situacao', rotulo: 'Situação' },
    ],
  },
  campos: [
    {
      nome: 'codigo',
      rotulo: 'Código',
      obrigatorio: true,
      max: 20,
      dica: 'Letras, números, ponto, hífen ou sublinhado, sem espaço.',
    },
    { nome: 'nome', rotulo: 'Nome', obrigatorio: true, max: 120 },
    {
      nome: 'pai_id',
      rotulo: 'Está dentro de',
      tipo: 'lista',
      referencia: { tabela: 'classificacoes_material', rotulo: 'nome' },
      naLista: false,
      dica: 'Deixe em branco para o nível mais alto. A árvore tem no máximo 4 níveis.',
    },
  ],
});
