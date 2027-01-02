import type { Type } from '@angular/core';
import type { NomeDaFuncao, NomeDaTabela } from '../dados/banco';
import type { ColunaDeCsv } from '../dados/csv';
import type { OpcaoDeLista } from '../ui/campo';

export interface CampoDeCadastro {
  /** Nome da coluna no banco. */
  nome: string;
  rotulo: string;
  tipo?: 'texto' | 'textolongo' | 'email' | 'lista' | 'data' | 'numero' | 'simnao';
  obrigatorio?: boolean;
  min?: number;
  max?: number;
  /** Para `tipo: 'lista'`: as opções de apoio. */
  opcoes?: readonly OpcaoDeLista[];
  dica?: string;
  /** Valor que a inclusão já traz preenchido (por exemplo, "false" num sim/não). */
  padrao?: string;
  /** Aparece como coluna da lista (padrão: sim). */
  naLista?: boolean;
  /**
   * Para `tipo: 'lista'` com opções de OUTRO cadastro (a coluna guarda o id): de onde vêm e qual coluna dá o nome.
   * Para escolher só aparecem os ativos (mais o que já estava gravado); a lista mostra o nome, não o id.
   */
  referencia?: {
    tabela: NomeDaTabela;
    rotulo: string;
    /** Só oferece os registros em que a coluna tem este valor (conveniência da tela: o banco confere a gravação). */
    onde?: { coluna: string; valor: string };
  };
  /**
   * Como mostrar o valor na lista (o banco guarda só os dígitos). `cpf-mascarado` esconde o começo e o fim
   * (***.982.247-**): só a lista e a impressão; o cadastro aberto mostra inteiro para quem pode alterar.
   */
  formato?: 'cpf' | 'cpf-mascarado';
  /** Aparece só na lista (e como filtro): não entra no formulário nem na alteração. */
  somenteLista?: boolean;
}

/**
 * Entradas que o cadastro entrega ao formulário próprio (quando o cadastro é grande demais para o formulário
 * genérico). O formulário só coleta e apresenta; salvar e conferir é do banco.
 */
export interface EntradasDoFormularioProprio {
  /** A linha em edição (nula na inclusão). */
  registro: Record<string, unknown> | null;
  /** Chamado depois que o banco gravou. */
  aoSalvar: (resultado: { id: string; alteracao: boolean }) => void;
  aoCancelar: () => void;
}

/**
 * A descrição curta de um cadastro. Dela saem: lista com busca e paginação, formulário com validação,
 * justificativa nas ações críticas (inativar e reativar), histórico da auditoria e impressão.
 */
export interface DescricaoDeCadastro {
  tabela: NomeDaTabela;
  titulo: string;
  /** Para frases como "Nova {singular}". */
  singular: string;
  /** Gênero do nome, para "Novo" ou "Nova" (padrão: feminino, como "Nova unidade de medida"). */
  genero?: 'm' | 'f';
  /** Função do banco (ilab.funcoes) que libera a tela e as ações. */
  funcao: string;
  /** Campo que nomeia o registro nas ações e no histórico (padrão: o primeiro campo). */
  identificador?: string;
  /** Colunas em que a busca procura. */
  busca: readonly string[];
  ordenarPor: string;
  campos: readonly CampoDeCadastro[];
  /**
   * Cadastro em ÁRVORE: a coluna que guarda o id do nível de cima. A lista mostra os níveis recuados, carregados
   * de uma vez (sem páginas); com busca, mostra só os que combinam, sem recuo.
   */
  arvore?: { pai: string };
  /**
   * Exportação da lista em CSV pelo banco (função própria, com permissão "imprimir", dados mínimos e registro na
   * auditoria). `filtros` liga cada filtro extra da lista (coluna) ao parâmetro da função do banco. A exportação
   * respeita a busca, a situação e esses filtros, como a lista.
   */
  exportacao?: {
    funcaoDoBanco: NomeDaFuncao;
    arquivo: string;
    colunas: readonly ColunaDeCsv[];
    filtros?: Readonly<Record<string, string>>;
  };
  /**
   * Alerta no alto da lista, vindo de uma função do banco (por exemplo, registros da ANVISA a vencer). A função decide
   * o que alertar; a tela só mostra uma linha por resultado.
   */
  alertaDoBanco?: {
    funcaoDoBanco: NomeDaFuncao;
    argumentos: Readonly<Record<string, unknown>>;
    titulo: string;
    linha: (resultado: Record<string, unknown>) => string;
  };
  /**
   * Cadastro com muitos campos: um componente próprio no lugar do formulário genérico da aba Dados (migalhas, abas,
   * histórico, situação e o aviso de "entrar de novo" continuam sendo do cadastro genérico). Recebe
   * `EntradasDoFormularioProprio` como entradas.
   */
  formularioProprio?: () => Promise<Type<unknown>>;
  /**
   * O cadastro NOVO exige um arquivo (TXT, MD, DOCX, PDF ou imagem (PNG, JPG ou WEBP)): o navegador envia ao bucket privado e o banco registra o
   * documento pela função `kb_criar_documento`. Alterar os dados continua pela alteração genérica, com motivo.
   */
  envioDeArquivo?: boolean;
  /**
   * Filtros extras na barra da lista: nomes de campos do tipo lista com `referencia` (por exemplo, a fonte do documento).
   * Cada um vira uma escolha "Todos" ou um dos registros do outro cadastro.
   */
  filtros?: readonly string[];
  /**
   * Valores que a tela mantém fixos (não aparecem no formulário nem na barra): filtram a lista, vão junto na inclusão e na
   * exportação. Serve para telas que mostram uma parte de uma tabela, como "Equipamentos" dentro de "bens".
   */
  valoresFixos?: Readonly<Record<string, string>>;
  /**
   * Coluna de filtro que precisa estar escolhida para incluir (por exemplo, o almoxarifado ao cadastrar locais). Escolhido,
   * o campo some do formulário (a tela já sabe) e vai preenchido. Sem escolher, "Novo" fica desabilitado e a tela diz por quê.
   */
  filtroParaIncluir?: string;
}

/** Só confere o formato da descrição em tempo de compilação. */
export function definirCadastro(descricao: DescricaoDeCadastro): DescricaoDeCadastro {
  return descricao;
}
