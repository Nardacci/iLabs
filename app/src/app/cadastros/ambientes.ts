import { definirCadastro } from '../compartilhado/cadastro/descricao';

/**
 * Ambientes (AR-AMB-01): salas e áreas da fábrica, com o grau de limpeza de cada uma.
 * O banco confere código único, localização ativa, graus da lista e a inativação (só sem ponto de água ativo).
 */
export const ambientes = definirCadastro({
  tabela: 'ambientes',
  titulo: 'Ambientes',
  singular: 'ambiente',
  genero: 'm',
  funcao: 'cadastros.ambientes',
  identificador: 'nome',
  busca: ['codigo', 'nome'],
  ordenarPor: 'codigo',
  exportacao: {
    funcaoDoBanco: 'exportar_ambientes',
    arquivo: 'ambientes',
    colunas: [
      { chave: 'codigo', rotulo: 'Código' },
      { chave: 'nome', rotulo: 'Nome' },
      { chave: 'localizacao', rotulo: 'Localização' },
      { chave: 'grau_microbiologico', rotulo: 'Grau microbiológico' },
      { chave: 'grau_ar', rotulo: 'Grau do ar' },
      { chave: 'situacao', rotulo: 'Situação' },
    ],
  },
  campos: [
    {
      nome: 'codigo',
      rotulo: 'Código',
      obrigatorio: true,
      max: 20,
      dica: 'A identificação da sala (a antiga TAG). Letras, números, ponto, hífen ou sublinhado. Não muda depois de gravado.',
    },
    { nome: 'nome', rotulo: 'Nome', obrigatorio: true, max: 120 },
    {
      nome: 'local_id',
      rotulo: 'Localização',
      tipo: 'lista',
      obrigatorio: true,
      referencia: { tabela: 'estrutura_organizacional', rotulo: 'nome' },
      dica: 'Onde a sala fica na estrutura da empresa (planta, prédio, departamento ou setor).',
    },
    {
      nome: 'grau_microbiologico_id',
      rotulo: 'Grau microbiológico',
      tipo: 'lista',
      referencia: {
        tabela: 'lista_valores',
        rotulo: 'nome',
        onde: { coluna: 'lista', valor: 'grau_contaminacao' },
      },
    },
    {
      nome: 'grau_ar_id',
      rotulo: 'Grau do ar',
      tipo: 'lista',
      referencia: {
        tabela: 'lista_valores',
        rotulo: 'nome',
        onde: { coluna: 'lista', valor: 'grau_contaminacao' },
      },
    },
  ],
});
