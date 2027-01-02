import type { Route } from '@angular/router';
import type { NomeDeIcone } from './ui/icone';

/** O que cada rota declara em `data` (única descrição: serve ao título, ao menu e à guarda de permissão). */
export interface DadosDaRota {
  titulo: string;
  /** Função do banco (ilab.funcoes) que libera a tela. Sem ela, qualquer pessoa logada vê. */
  funcao?: string;
  /** Presente = a tela aparece no menu, dentro deste grupo. */
  menu?: { grupo: string };
}

export interface ItemDeMenu {
  rotulo: string;
  rota: string;
}

export interface GrupoDeMenu {
  grupo: string;
  icone: NomeDeIcone;
  itens: ItemDeMenu[];
  /** O próprio grupo é o link (Início): sem submenu. */
  direto?: boolean;
  /** Grupo previsto no menu que ainda não tem nenhuma tela: aparece apagado, com "em breve". */
  emBreve?: boolean;
  /** `false` = não aparece no menu lateral (continua na pesquisa de telas). */
  lateral?: boolean;
  /** Grupo montado no menu só de atalhos para telas que já pertencem a outro grupo (não entra de novo na pesquisa). */
  atalhos?: boolean;
}

interface Estrutura {
  grupo: string;
  icone: NomeDeIcone;
  direto?: true;
  lateral?: false;
}

/**
 * Ordem e ícones do menu (a estrutura final do produto). As telas entram pelo `data.menu.grupo` da rota;
 * grupo previsto aqui e sem nenhuma tela aparece como "em breve". Grupo novo usado por uma rota e que
 * não esteja aqui entra no fim, com o ícone de cadastros.
 */
const ESTRUTURA: Estrutura[] = [
  { grupo: 'Início', icone: 'inicio', direto: true },
  { grupo: 'Governança de Acesso', icone: 'acesso' },
  { grupo: 'Governança Organizacional', icone: 'organizacao' },
  { grupo: 'Estrutura Física', icone: 'fisica' },
  { grupo: 'Cadastros Corporativos', icone: 'corporativo' },
  { grupo: 'Cadastros Farmacêuticos', icone: 'farmaceuticos' },
  { grupo: 'Estoque', icone: 'fisica' },
  { grupo: 'Cadastros do Estoque', icone: 'cadastros' },
  { grupo: 'Qualidade', icone: 'cadastros' },
  { grupo: 'Tabelas Compartilhadas', icone: 'cadastros' },
  // Onde o cliente avalia o iLabs (IN 134/2022, arts. 21 a 23 e 35): formulários A a D.
  { grupo: 'Avaliação do sistema', icone: 'cadastros' },
  // Abre pelo botão flutuante (Documentos e Buscar), não pelo menu lateral; continua na pesquisa de telas (Ctrl + K).
  { grupo: 'Base de conhecimento', icone: 'busca', lateral: false },
  { grupo: 'Central de Notificações', icone: 'sino' },
  { grupo: 'Configuração da Plataforma', icone: 'construtor' },
  // A segurança da própria conta abre pelo menu da pessoa (avatar), não pelo menu lateral.
  { grupo: 'Minha conta', icone: 'conta', lateral: false },
  // Ferramenta de avaliação do estudo do roadmap: abre pelo cartão da página inicial, não pelo menu lateral.
  { grupo: 'Estudo do roadmap', icone: 'cadastros', lateral: false },
];

/**
 * Menu do Estoque em montagem (pedido do responsável, 02/01/2027): o menu foi esvaziado e as telas voltam uma a uma.
 * Para trazer uma tela de volta, acrescente aqui o caminho dela (por exemplo 'estoque/lotes').
 * As telas continuam existindo e abrem pelo endereço; só deixam de aparecer no menu e na pesquisa.
 */
export const ESTOQUE_NO_MENU: ReadonlySet<string> = new Set<string>([]);

/**
 * Cadastros do Estoque (pedido do responsável, 02/01/2027): atalhos, na ordem do menu, para os cadastros que o módulo
 * Estoque usa. As telas continuam nos grupos de origem (Principal, Tabelas Compartilhadas); aqui só aparecem de novo.
 * O que o menu do Estoque antigo tinha e ainda não existe aqui: docs/roadmap/cadastros-do-estoque-no-menu.md.
 */
export const CADASTROS_DO_ESTOQUE: readonly string[] = [
  'cadastros/almoxarifados',
  'cadastros/materiais',
  'cadastros/classificacoes-material',
  'cadastros/condicoes-armazenagem',
  'cadastros/unidades-medida',
  'cadastros/conversoes-unidade',
  'cadastros/motivos-movimentacao',
  'centros-custo',
];

/** O menu é GERADO das rotas: criar a rota com `data.menu` já cria o item. `pode` é o resultado de minhas_permissoes. */
export function menuDasRotas(
  rotas: Route[],
  pode: (funcao: string | undefined) => boolean,
): GrupoDeMenu[] {
  const itensPorGrupo = new Map<string, ItemDeMenu[]>();
  const comTela = new Set<string>();
  const porCaminho = new Map<string, DadosDaRota>();
  for (const r of rotas) {
    const d = r.data as DadosDaRota | undefined;
    if (!d?.menu || typeof r.path !== 'string') continue;
    porCaminho.set(r.path, d);
    comTela.add(d.menu.grupo);
    if (d.menu.grupo === 'Estoque' && !ESTOQUE_NO_MENU.has(r.path)) continue;
    if (!pode(d.funcao)) continue;
    const lista = itensPorGrupo.get(d.menu.grupo) ?? [];
    lista.push({ rotulo: d.titulo, rota: `/${r.path}` });
    itensPorGrupo.set(d.menu.grupo, lista);
  }
  comTela.add('Cadastros do Estoque');
  for (const caminho of CADASTROS_DO_ESTOQUE) {
    const d = porCaminho.get(caminho);
    if (!d || !pode(d.funcao)) continue;
    const lista = itensPorGrupo.get('Cadastros do Estoque') ?? [];
    lista.push({ rotulo: d.titulo, rota: `/${caminho}` });
    itensPorGrupo.set('Cadastros do Estoque', lista);
  }
  const conhecidos = new Set(ESTRUTURA.map((e) => e.grupo));
  const estrutura: Estrutura[] = [
    ...ESTRUTURA,
    ...[...comTela]
      .filter((g) => !conhecidos.has(g))
      .map((grupo): Estrutura => ({ grupo, icone: 'cadastros' })),
  ];
  const menu: GrupoDeMenu[] = [];
  for (const e of estrutura) {
    const itens = itensPorGrupo.get(e.grupo) ?? [];
    const emBreve = !comTela.has(e.grupo);
    if (itens.length === 0 && !(emBreve && e.lateral !== false)) continue;
    menu.push({
      grupo: e.grupo,
      icone: e.icone,
      itens,
      ...(e.direto ? { direto: true } : {}),
      ...(emBreve ? { emBreve: true } : {}),
      ...(e.lateral === false ? { lateral: false } : {}),
      ...(e.grupo === 'Cadastros do Estoque' ? { atalhos: true } : {}),
    });
  }
  return menu;
}
