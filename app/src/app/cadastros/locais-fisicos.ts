import { definirCadastro } from '../compartilhado/cadastro/descricao';

/** Locais físicos (AR-PLC-01): onde as coisas ficam, por unidade, com centro de custo e responsável. */
export const locaisFisicos = definirCadastro({
  tabela: 'locais_fisicos',
  titulo: 'Locais físicos',
  singular: 'local físico',
  genero: 'm',
  funcao: 'cadastros.locais_fisicos',
  identificador: 'nome',
  busca: ['nome'],
  ordenarPor: 'nome',
  filtros: ['unidade_id'],
  exportacao: {
    funcaoDoBanco: 'exportar_locais_fisicos',
    arquivo: 'locais-fisicos',
    filtros: { unidade_id: 'p_unidade' },
    colunas: [
      { chave: 'nome', rotulo: 'Nome' },
      { chave: 'unidade', rotulo: 'Unidade' },
      { chave: 'centro_custo', rotulo: 'Centro de custo' },
      { chave: 'responsavel', rotulo: 'Responsável' },
      { chave: 'situacao', rotulo: 'Situação' },
    ],
  },
  campos: [
    { nome: 'nome', rotulo: 'Nome', obrigatorio: true, max: 50 },
    {
      nome: 'unidade_id',
      rotulo: 'Unidade',
      tipo: 'lista',
      obrigatorio: true,
      referencia: {
        tabela: 'pessoas_juridicas',
        rotulo: 'razao_social',
        onde: { coluna: 'tipos', valor: 'unidade_propria' },
      },
      dica: 'A matriz ou filial da própria empresa a que o local pertence (pessoa jurídica com o papel Unidade própria).',
    },
    {
      nome: 'centro_custo_id',
      rotulo: 'Centro de custo',
      tipo: 'lista',
      referencia: { tabela: 'centros_custo', rotulo: 'descricao' },
      naLista: false,
    },
    {
      nome: 'responsavel_id',
      rotulo: 'Responsável',
      tipo: 'lista',
      referencia: { tabela: 'profissionais', rotulo: 'nome' },
    },
  ],
});
