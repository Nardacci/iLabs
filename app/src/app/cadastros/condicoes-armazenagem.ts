import { definirCadastro } from '../compartilhado/cadastro/descricao';

const SIM_NAO = [
  { valor: 'true', rotulo: 'Sim' },
  { valor: 'false', rotulo: 'Não' },
] as const;

/**
 * Condições de armazenagem (AR-CS-01): em que condições um material deve ser guardado. O Material escolhe daqui.
 * O código (CA-0001) é gerado pelo banco; a faixa de temperatura e de umidade é conferida pelo banco.
 */
export const condicoesArmazenagem = definirCadastro({
  tabela: 'condicoes_armazenagem',
  titulo: 'Condições de armazenagem',
  singular: 'condição de armazenagem',
  funcao: 'cadastros.condicoes_armazenagem',
  identificador: 'nome',
  busca: ['codigo', 'nome'],
  ordenarPor: 'nome',
  exportacao: {
    funcaoDoBanco: 'exportar_condicoes_armazenagem',
    arquivo: 'condicoes-de-armazenagem',
    colunas: [
      { chave: 'codigo', rotulo: 'Código' },
      { chave: 'nome', rotulo: 'Nome' },
      { chave: 'temperatura_min', rotulo: 'Temperatura mínima (°C)' },
      { chave: 'temperatura_max', rotulo: 'Temperatura máxima (°C)' },
      { chave: 'umidade_max', rotulo: 'Umidade máxima (%)' },
      { chave: 'proteger_luz', rotulo: 'Proteger da luz' },
      { chave: 'situacao', rotulo: 'Situação' },
    ],
  },
  campos: [
    { nome: 'codigo', rotulo: 'Código', somenteLista: true },
    { nome: 'nome', rotulo: 'Nome', obrigatorio: true, max: 120 },
    {
      nome: 'temperatura_min',
      rotulo: 'Temperatura mínima (°C)',
      tipo: 'numero',
      dica: 'De −80 a 60. Pode deixar em branco.',
    },
    {
      nome: 'temperatura_max',
      rotulo: 'Temperatura máxima (°C)',
      tipo: 'numero',
      dica: 'De −80 a 60. Não pode ser menor que a mínima.',
    },
    {
      nome: 'umidade_max',
      rotulo: 'Umidade relativa máxima (%)',
      tipo: 'numero',
      dica: 'De 0 a 100.',
    },
    {
      nome: 'proteger_luz',
      rotulo: 'Proteger da luz',
      tipo: 'lista',
      obrigatorio: true,
      padrao: 'false',
      opcoes: SIM_NAO,
    },
    { nome: 'observacoes', rotulo: 'Observações', tipo: 'textolongo', max: 300, naLista: false },
  ],
});
