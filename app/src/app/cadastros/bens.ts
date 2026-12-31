import {
  definirCadastro,
  type CampoDeCadastro,
  type DescricaoDeCadastro,
} from '../compartilhado/cadastro/descricao';

export type TipoDeBem = 'equipamento' | 'instrumento' | 'utensilio' | 'utilidade';

const TIPOS: Record<TipoDeBem, { titulo: string; singular: string; genero: 'm' | 'f' }> = {
  equipamento: { titulo: 'Equipamentos', singular: 'equipamento', genero: 'm' },
  instrumento: { titulo: 'Instrumentos', singular: 'instrumento', genero: 'm' },
  utensilio: { titulo: 'Utensílios', singular: 'utensílio', genero: 'm' },
  utilidade: { titulo: 'Utilidades', singular: 'utilidade', genero: 'f' },
};

const pessoaComPapel = (rotulo: string): CampoDeCadastro['referencia'] => ({
  tabela: 'pessoas_juridicas',
  rotulo,
});

/**
 * Bens (AR-BEM-01): equipamentos, instrumentos, utensílios e utilidades são UM cadastro (a tabela `bens`), com quatro
 * atalhos de menu. Cada tela mostra só o seu tipo (o tipo vai junto na inclusão). Os campos que não se aplicam a um
 * tipo nem aparecem; o banco recusa se vierem (móvel ou fixo só em equipamento e instrumento; capacidade só no equipamento).
 */
export function bensDoTipo(tipo: TipoDeBem): DescricaoDeCadastro {
  const d = TIPOS[tipo];
  const campos: CampoDeCadastro[] = [
    {
      nome: 'codigo',
      rotulo: 'Código (TAG)',
      obrigatorio: true,
      max: 30,
      dica: 'A identificação do bem. Letras, números, ponto, hífen ou sublinhado. Não muda depois de gravado.',
    },
    { nome: 'descricao', rotulo: 'Descrição', obrigatorio: true, max: 255 },
    {
      nome: 'categoria_id',
      rotulo: 'Categoria',
      tipo: 'lista',
      referencia: { tabela: 'categorias_bem', rotulo: 'nome' },
      dica: 'Define as manutenções exigidas. Só aparecem categorias deste tipo de bem.',
    },
    { nome: 'patrimonio', rotulo: 'Patrimônio', max: 30, naLista: false },
    { nome: 'modelo', rotulo: 'Modelo', max: 30, naLista: false },
    { nome: 'numero_serie', rotulo: 'Número de série', max: 30, naLista: false },
  ];
  if (tipo === 'equipamento' || tipo === 'instrumento') {
    campos.push({
      nome: 'mobilidade',
      rotulo: 'Móvel ou fixo',
      tipo: 'lista',
      obrigatorio: true,
      opcoes: [
        { valor: 'movel', rotulo: 'Móvel' },
        { valor: 'fixo', rotulo: 'Fixo' },
      ],
    });
  }
  if (tipo === 'equipamento') {
    campos.push({
      nome: 'capacidade_producao',
      rotulo: 'Capacidade de produção',
      max: 255,
      naLista: false,
      dica: 'Opcional.',
    });
  }
  campos.push(
    {
      nome: 'fabricante_id',
      rotulo: 'Fabricante cadastrado',
      tipo: 'lista',
      naLista: false,
      referencia: pessoaComPapel('razao_social'),
      dica: 'Pessoa jurídica com o papel de fabricante. Ou informe o nome abaixo, nunca os dois.',
    },
    {
      nome: 'fabricante_outro',
      rotulo: 'Outro fabricante (nome)',
      max: 255,
      naLista: false,
      dica: 'Só se o fabricante não estiver cadastrado.',
    },
    {
      nome: 'fornecedor_id',
      rotulo: 'Fornecedor',
      tipo: 'lista',
      naLista: false,
      referencia: pessoaComPapel('razao_social'),
      dica: 'Pessoa jurídica com o papel de fornecedor.',
    },
    {
      nome: 'local_id',
      rotulo: 'Localização',
      tipo: 'lista',
      naLista: false,
      referencia: { tabela: 'estrutura_organizacional', rotulo: 'nome' },
      dica: 'Onde fica na estrutura da empresa. Os ambientes onde o bem está são ligados na tela "Bens nos ambientes".',
    },
    { nome: 'data_fabricacao', rotulo: 'Data de fabricação', tipo: 'data', naLista: false },
    { nome: 'data_inicio_operacao', rotulo: 'Início de operação', tipo: 'data', naLista: false },
    { nome: 'data_fim_operacao', rotulo: 'Fim de operação', tipo: 'data', naLista: false },
  );
  return definirCadastro({
    tabela: 'bens',
    titulo: d.titulo,
    singular: d.singular,
    genero: d.genero,
    funcao: 'cadastros.bens',
    identificador: 'descricao',
    busca: ['codigo', 'descricao', 'patrimonio', 'numero_serie'],
    ordenarPor: 'codigo',
    valoresFixos: { tipo },
    filtros: ['categoria_id'],
    exportacao: {
      funcaoDoBanco: 'exportar_bens',
      arquivo: d.titulo.toLowerCase(),
      filtros: { tipo: 'p_tipo', categoria_id: 'p_categoria' },
      colunas: [
        { chave: 'codigo', rotulo: 'Código' },
        { chave: 'descricao', rotulo: 'Descrição' },
        { chave: 'patrimonio', rotulo: 'Patrimônio' },
        { chave: 'modelo', rotulo: 'Modelo' },
        { chave: 'numero_serie', rotulo: 'Número de série' },
        { chave: 'categoria', rotulo: 'Categoria' },
        { chave: 'fabricante', rotulo: 'Fabricante' },
        { chave: 'fornecedor', rotulo: 'Fornecedor' },
        { chave: 'mobilidade', rotulo: 'Móvel ou fixo' },
        { chave: 'ambientes', rotulo: 'Ambientes' },
        { chave: 'sem_ambiente', rotulo: 'Sem ambiente' },
        { chave: 'situacao', rotulo: 'Situação' },
      ],
    },
    campos,
  });
}

export const equipamentos = bensDoTipo('equipamento');
export const instrumentos = bensDoTipo('instrumento');
export const utensilios = bensDoTipo('utensilio');
export const utilidades = bensDoTipo('utilidade');

/** Bens nos ambientes: liga, desliga e religa. Um bem pode estar em vários ambientes. */
export const bensNosAmbientes = definirCadastro({
  tabela: 'bem_ambientes',
  titulo: 'Bens nos ambientes',
  singular: 'ligação de bem com ambiente',
  genero: 'f',
  funcao: 'cadastros.bens',
  identificador: 'bem_id',
  busca: [],
  ordenarPor: 'criado_em',
  filtros: ['ambiente_id', 'bem_id'],
  campos: [
    {
      nome: 'bem_id',
      rotulo: 'Bem',
      tipo: 'lista',
      obrigatorio: true,
      referencia: { tabela: 'bens', rotulo: 'descricao' },
      dica: 'Não muda depois de gravado. Para tirar o bem do ambiente, desligue a ligação (fica no histórico).',
    },
    {
      nome: 'ambiente_id',
      rotulo: 'Ambiente',
      tipo: 'lista',
      obrigatorio: true,
      referencia: { tabela: 'ambientes', rotulo: 'nome' },
      dica: 'Precisa estar ativo.',
    },
  ],
});
