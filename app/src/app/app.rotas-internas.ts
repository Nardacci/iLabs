import { inject } from '@angular/core';
import { Router, type Routes } from '@angular/router';
import { guardaPermissao } from './compartilhado/guardas/guardas';
import type { DadosDaRota } from './compartilhado/menu';
import { documentos } from './cadastros/documentos';
import { centrosCusto } from './cadastros/centros-custo';
import { estruturaOrganizacional } from './cadastros/estrutura-organizacional';
import { funcoesProfissionais } from './cadastros/funcoes-profissionais';
import { gruposUsuarios } from './cadastros/grupos-usuarios';
import { condicoesArmazenagem } from './cadastros/condicoes-armazenagem';
import { ambientes } from './cadastros/ambientes';
import { locaisFisicos } from './cadastros/locais-fisicos';
import { motivosMovimentacao } from './cadastros/motivos-movimentacao';
import { planoContas } from './cadastros/plano-contas';
import {
  bensNosAmbientes,
  equipamentos,
  instrumentos,
  utensilios,
  utilidades,
} from './cadastros/bens';
import { categoriasBem, manutencoesDaCategoria } from './cadastros/categorias-bem';
import { pontosAgua } from './cadastros/pontos-agua';
import { classificacoesMaterial } from './cadastros/classificacoes-material';
import { materiais } from './cadastros/materiais';
import { conversoesUnidade } from './cadastros/conversoes-unidade';
import { pessoasJuridicas } from './cadastros/pessoas-juridicas';
import { profissionais } from './cadastros/profissionais';
import { unidadesMedida } from './cadastros/unidades-medida';

/**
 * Telas da área logada. UMA descrição por tela: o título, o item de menu e a função do banco que libera a tela
 * ficam em `data`. O menu e a guarda leem daqui (mesmo resultado de ilab.minhas_permissoes).
 * `npm run nova-tela <nome>` acrescenta a tela no marcador abaixo.
 */
const dados = (d: DadosDaRota): DadosDaRota => d;

export const rotasInternas: Routes = [
  {
    path: 'inicio',
    data: dados({ titulo: 'Início', menu: { grupo: 'Início' } }),
    loadComponent: () => import('./inicio/inicio').then((m) => m.Inicio),
  },
  {
    path: 'cadastros/unidades-medida',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Unidades de medida',
        funcao: 'cadastros.unidades_medida',
        menu: { grupo: 'Cadastros Corporativos' },
      }),
      cadastro: unidadesMedida,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/listas',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Listas',
      funcao: 'cadastros.listas',
      menu: { grupo: 'Cadastros Corporativos' },
    }),
    loadComponent: () => import('./cadastros/listas').then((m) => m.Listas),
  },
  {
    path: 'cadastros/ambientes',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Ambientes',
        funcao: 'cadastros.ambientes',
        menu: { grupo: 'Estrutura Física' },
      }),
      cadastro: ambientes,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/pontos-agua',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Pontos de água',
        funcao: 'cadastros.pontos_agua',
        menu: { grupo: 'Estrutura Física' },
      }),
      cadastro: pontosAgua,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/equipamentos',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Equipamentos',
        funcao: 'cadastros.bens',
        menu: { grupo: 'Estrutura Física' },
      }),
      cadastro: equipamentos,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/instrumentos',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Instrumentos',
        funcao: 'cadastros.bens',
        menu: { grupo: 'Estrutura Física' },
      }),
      cadastro: instrumentos,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/utensilios',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Utensílios',
        funcao: 'cadastros.bens',
        menu: { grupo: 'Estrutura Física' },
      }),
      cadastro: utensilios,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/utilidades',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Utilidades',
        funcao: 'cadastros.bens',
        menu: { grupo: 'Estrutura Física' },
      }),
      cadastro: utilidades,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/bens-nos-ambientes',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Bens nos ambientes',
        funcao: 'cadastros.bens',
        menu: { grupo: 'Estrutura Física' },
      }),
      cadastro: bensNosAmbientes,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/categorias-bem',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Categorias de bens',
        funcao: 'cadastros.categorias_bem',
        menu: { grupo: 'Estrutura Física' },
      }),
      cadastro: categoriasBem,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/manutencoes-categoria',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Manutenções por categoria',
        funcao: 'cadastros.categorias_bem',
        menu: { grupo: 'Estrutura Física' },
      }),
      cadastro: manutencoesDaCategoria,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/plano-contas',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Plano de contas',
        funcao: 'cadastros.plano_contas',
        menu: { grupo: 'Cadastros Corporativos' },
      }),
      cadastro: planoContas,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/locais-fisicos',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Locais físicos',
        funcao: 'cadastros.locais_fisicos',
        menu: { grupo: 'Estrutura Física' },
      }),
      cadastro: locaisFisicos,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/almoxarifados',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Almoxarifados',
      funcao: 'cadastros.almoxarifados',
      menu: { grupo: 'Estoque' },
    }),
    loadComponent: () => import('./cadastros/almoxarifados-abas').then((m) => m.AlmoxarifadosAbas),
  },
  {
    // O endereço antigo continua valendo: abre a aba de locais do Almoxarifado.
    path: 'cadastros/enderecos-estoque',
    redirectTo: () => inject(Router).parseUrl('/cadastros/almoxarifados?secao=locais'),
  },
  {
    path: 'cadastros/materiais',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Material',
        funcao: 'cadastros.materiais',
        menu: { grupo: 'Cadastros Farmacêuticos' },
      }),
      cadastro: materiais,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/composicoes',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Composição do produto',
      funcao: 'principal.composicao',
      menu: { grupo: 'Tabelas Compartilhadas' },
    }),
    loadComponent: () => import('./cadastros/composicoes').then((m) => m.Composicoes),
  },
  {
    path: 'cadastros/classificacoes-material',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Classificação do material',
        funcao: 'cadastros.classificacoes_material',
        menu: { grupo: 'Tabelas Compartilhadas' },
      }),
      cadastro: classificacoesMaterial,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/condicoes-armazenagem',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Condições de armazenagem',
        funcao: 'cadastros.condicoes_armazenagem',
        menu: { grupo: 'Tabelas Compartilhadas' },
      }),
      cadastro: condicoesArmazenagem,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/conversoes-unidade',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Conversão de unidades',
        funcao: 'cadastros.conversoes_unidade',
        menu: { grupo: 'Tabelas Compartilhadas' },
      }),
      cadastro: conversoesUnidade,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'cadastros/pessoas-juridicas',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Pessoas jurídicas',
        funcao: 'cadastros.pessoas_juridicas',
        menu: { grupo: 'Cadastros Corporativos' },
      }),
      cadastro: pessoasJuridicas,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'profissionais',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Profissionais',
        funcao: 'acesso.profissionais',
        menu: { grupo: 'Governança de Acesso' },
      }),
      cadastro: profissionais,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'funcoes-profissionais',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Funções profissionais',
        funcao: 'acesso.funcoes_profissionais',
        menu: { grupo: 'Governança de Acesso' },
      }),
      cadastro: funcoesProfissionais,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'grupos-usuarios',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Grupos de usuários',
        funcao: 'acesso.grupos_usuarios',
        menu: { grupo: 'Governança de Acesso' },
      }),
      cadastro: gruposUsuarios,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'estrutura-organizacional',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Estrutura organizacional',
        funcao: 'organizacao.estrutura',
        menu: { grupo: 'Governança Organizacional' },
      }),
      cadastro: estruturaOrganizacional,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'centros-custo',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Centros de custo',
        funcao: 'organizacao.centros_custo',
        menu: { grupo: 'Governança Organizacional' },
      }),
      cadastro: centrosCusto,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'notificacoes',
    data: dados({ titulo: 'Central de Notificações', menu: { grupo: 'Minha conta' } }),
    loadComponent: () => import('./notificacoes/notificacoes').then((m) => m.Notificacoes),
  },
  {
    path: 'estoque/disponibilidade',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Disponibilidade de estoque',
      funcao: 'estoque.disponibilidade',
      menu: { grupo: 'Estoque' },
    }),
    loadComponent: () => import('./estoque/disponibilidade').then((m) => m.Disponibilidade),
  },
  {
    path: 'estoque/movimentacoes',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Movimentações de estoque',
      funcao: 'estoque.movimentacao',
      menu: { grupo: 'Estoque' },
    }),
    loadComponent: () => import('./estoque/movimentacoes').then((m) => m.Movimentacoes),
  },
  {
    path: 'estoque/solicitacao-material',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Solicitação de material',
        funcao: 'estoque.solicitacao',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'pedir',
    },
    loadComponent: () => import('./estoque/solicitacoes').then((m) => m.Solicitacoes),
  },
  {
    path: 'estoque/aprovacao-solicitacao',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Aprovação de solicitação de material',
        funcao: 'estoque.solicitacao_aprovar',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'aprovar',
    },
    loadComponent: () => import('./estoque/solicitacoes').then((m) => m.Solicitacoes),
  },
  {
    path: 'estoque/separacao',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Separação de material',
        funcao: 'estoque.separacao',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'separar',
    },
    loadComponent: () => import('./estoque/solicitacoes').then((m) => m.Solicitacoes),
  },
  {
    path: 'estoque/atendimento',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Atendimento de solicitação',
        funcao: 'estoque.atendimento',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'atender',
    },
    loadComponent: () => import('./estoque/solicitacoes').then((m) => m.Solicitacoes),
  },
  {
    path: 'estoque/devolucao-producao',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Devolução da produção',
        funcao: 'estoque.devolucao',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'sobra',
    },
    loadComponent: () => import('./estoque/devolucoes').then((m) => m.Devolucoes),
  },
  {
    path: 'estoque/destruicao-reprovado',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Destruição de reprovado',
        funcao: 'estoque.devolucao',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'destruicao',
    },
    loadComponent: () => import('./estoque/devolucoes').then((m) => m.Devolucoes),
  },
  {
    path: 'estoque/agenda-reanalise',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Agenda de reanálise',
        funcao: 'estoque.reanalise',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'reanalise',
    },
    loadComponent: () => import('./estoque/reanalise').then((m) => m.Reanalise),
  },
  {
    path: 'estoque/revalidacao-lote',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Revalidação de lote',
        funcao: 'estoque.reanalise',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'revalidacao',
    },
    loadComponent: () => import('./estoque/reanalise').then((m) => m.Reanalise),
  },
  {
    path: 'estoque/inventario',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Inventário',
        funcao: 'estoque.inventario',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'inventarios',
    },
    loadComponent: () => import('./estoque/inventario').then((m) => m.InventarioDoEstoque),
  },
  {
    path: 'estoque/contagem-inventario',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Contagem do inventário',
        funcao: 'estoque.inventario',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'contagem',
    },
    loadComponent: () => import('./estoque/inventario').then((m) => m.InventarioDoEstoque),
  },
  {
    path: 'estoque/apuracao-inventario',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Justificativa e apuração do inventário',
        funcao: 'estoque.inventario_justificar',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'apuracao',
    },
    loadComponent: () => import('./estoque/inventario').then((m) => m.InventarioDoEstoque),
  },
  {
    path: 'estoque/remessa-de-material',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Remessa de material',
        funcao: 'estoque.remessa',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'remessas',
    },
    loadComponent: () => import('./estoque/remessa').then((m) => m.RemessaDeMaterial),
  },
  {
    path: 'estoque/destinos-do-lote',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Destinos do lote',
        funcao: 'estoque.remessa',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'destinos',
    },
    loadComponent: () => import('./estoque/remessa').then((m) => m.RemessaDeMaterial),
  },
  {
    path: 'estoque/central-de-pesagem',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Central de Pesagem',
        funcao: 'estoque.pesagem',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'central',
    },
    loadComponent: () => import('./estoque/pesagem').then((m) => m.PesagemDeMaterial),
  },
  {
    path: 'estoque/pesagens-do-lote',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Pesagens do lote',
        funcao: 'estoque.pesagem',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'lote',
    },
    loadComponent: () => import('./estoque/pesagem').then((m) => m.PesagemDeMaterial),
  },
  {
    path: 'estoque/devolucao-fornecedor',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Devolução ao fornecedor',
        funcao: 'estoque.devolucao',
        menu: { grupo: 'Estoque' },
      }),
      modo: 'fornecedor',
    },
    loadComponent: () => import('./estoque/devolucoes').then((m) => m.Devolucoes),
  },
  {
    path: 'cadastros/motivos-movimentacao',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Motivos de movimentação',
        funcao: 'cadastros.motivos_movimentacao',
        menu: { grupo: 'Estoque' },
      }),
      cadastro: motivosMovimentacao,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'estoque/lotes',
    canActivate: [guardaPermissao],
    data: dados({ titulo: 'Lotes', funcao: 'estoque.lotes', menu: { grupo: 'Estoque' } }),
    loadComponent: () => import('./estoque/lotes').then((m) => m.Lotes),
  },
  {
    path: 'estoque/checklist-veiculo',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Modelos de checklist do veículo',
      funcao: 'estoque.checklist_veiculo',
      menu: { grupo: 'Estoque' },
    }),
    loadComponent: () => import('./estoque/checklist-veiculo').then((m) => m.ChecklistVeiculo),
  },
  {
    path: 'estoque/inspecao-veiculo',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Inspeção do veículo',
      funcao: 'estoque.inspecao_veiculo',
      menu: { grupo: 'Estoque' },
    }),
    loadComponent: () => import('./estoque/inspecao-veiculo').then((m) => m.InspecaoVeiculo),
  },
  {
    path: 'estoque/recebimento',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Recebimento de material',
      funcao: 'estoque.recebimento',
      menu: { grupo: 'Estoque' },
    }),
    loadComponent: () => import('./estoque/recebimento').then((m) => m.RecebimentoDeMaterial),
  },
  {
    path: 'estoque/entrada-de-material',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Entrada de material',
      funcao: 'estoque.entrada',
      menu: { grupo: 'Estoque' },
    }),
    loadComponent: () => import('./estoque/entrada-de-material').then((m) => m.EntradaDeMaterial),
  },
  {
    path: 'estoque/amostras',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Amostras de retenção',
      funcao: 'estoque.amostras',
      menu: { grupo: 'Estoque' },
    }),
    loadComponent: () => import('./estoque/amostras').then((m) => m.Amostras),
  },
  {
    path: 'qualidade/regras',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Regras de amostragem e de análise',
      funcao: 'qualidade.regras',
      menu: { grupo: 'Qualidade' },
    }),
    loadComponent: () => import('./qualidade/regras').then((m) => m.Regras),
  },
  {
    path: 'qualidade/padroes-de-referencia',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Padrões de referência',
      funcao: 'qualidade.padroes_referencia',
      menu: { grupo: 'Qualidade' },
    }),
    loadComponent: () =>
      import('./qualidade/padroes-de-referencia').then((m) => m.PadroesDeReferencia),
  },
  {
    path: 'qualidade/amostragens',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Amostragens',
      funcao: 'qualidade.amostragem',
      menu: { grupo: 'Qualidade' },
    }),
    loadComponent: () => import('./qualidade/amostragens').then((m) => m.Amostragens),
  },
  {
    path: 'qualidade/analises',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Análises',
      funcao: 'qualidade.analise',
      menu: { grupo: 'Qualidade' },
    }),
    loadComponent: () => import('./qualidade/analises').then((m) => m.Analises),
  },
  {
    path: 'qualidade/laudos',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Laudos',
      funcao: 'qualidade.laudo',
      menu: { grupo: 'Qualidade' },
    }),
    loadComponent: () => import('./qualidade/laudos').then((m) => m.Laudos),
  },
  {
    path: 'qualidade/etiquetas',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Etiquetas de aprovado e reprovado',
      funcao: 'qualidade.etiqueta',
      menu: { grupo: 'Qualidade' },
    }),
    loadComponent: () => import('./qualidade/etiquetas').then((m) => m.Etiquetas),
  },
  {
    path: 'qualidade/estabilidade/protocolos',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Protocolos de estabilidade',
      funcao: 'qualidade.estabilidade',
      menu: { grupo: 'Qualidade' },
    }),
    loadComponent: () =>
      import('./qualidade/estabilidade-protocolos').then((m) => m.EstabilidadeProtocolos),
  },
  {
    path: 'qualidade/estabilidade/estudos',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Estudos de estabilidade',
      funcao: 'qualidade.estabilidade',
      menu: { grupo: 'Qualidade' },
    }),
    loadComponent: () =>
      import('./qualidade/estabilidade-estudos').then((m) => m.EstabilidadeEstudos),
  },
  {
    path: 'qualidade/qualificacao-fornecedor',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Qualificação de fornecedor',
      funcao: 'qualidade.qualificacao_fornecedor',
      menu: { grupo: 'Qualidade' },
    }),
    loadComponent: () =>
      import('./qualidade/qualificacao-fornecedor').then((m) => m.QualificacaoFornecedor),
  },
  {
    path: 'configuracao',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Configuração da Plataforma',
      funcao: 'cadastros.parametros',
      menu: { grupo: 'Tabelas Compartilhadas' },
    }),
    loadComponent: () => import('./configuracao/configuracao').then((m) => m.Configuracao),
  },
  {
    path: 'usuarios',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Contas de usuário',
      funcao: 'acesso.usuarios',
      menu: { grupo: 'Governança de Acesso' },
    }),
    loadComponent: () => import('./usuarios/usuarios').then((m) => m.Usuarios),
  },
  {
    path: 'perfis',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Perfis e permissões',
      funcao: 'acesso.perfis',
      menu: { grupo: 'Governança de Acesso' },
    }),
    loadComponent: () => import('./perfis/perfis').then((m) => m.Perfis),
  },
  {
    path: 'registros',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Registro de acessos',
      funcao: 'acesso.registro_acessos',
      menu: { grupo: 'Governança de Acesso' },
    }),
    loadComponent: () => import('./registros/registros').then((m) => m.Registros),
  },
  {
    path: 'assinatura',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Assinatura eletrônica',
      funcao: 'assinatura.consulta',
      menu: { grupo: 'Governança de Acesso' },
    }),
    loadComponent: () => import('./assinatura/assinatura').then((m) => m.Assinatura),
  },
  {
    path: 'seguranca',
    data: dados({ titulo: 'Minha segurança', menu: { grupo: 'Minha conta' } }),
    loadComponent: () => import('./acesso/seguranca/seguranca').then((m) => m.Seguranca),
  },
  {
    path: 'base-conhecimento/buscar',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Buscar',
      funcao: 'kb.documentos',
      menu: { grupo: 'Base de conhecimento' },
    }),
    loadComponent: () => import('./base-conhecimento/buscar').then((m) => m.BuscarKb),
  },
  {
    path: 'base-conhecimento/documentos',
    canActivate: [guardaPermissao],
    data: {
      ...dados({
        titulo: 'Documentos',
        funcao: 'kb.documentos',
        menu: { grupo: 'Base de conhecimento' },
      }),
      cadastro: documentos,
    },
    loadComponent: () => import('./compartilhado/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: 'estudo/roadmap',
    data: dados({ titulo: 'Estudo do roadmap', menu: { grupo: 'Estudo do roadmap' } }),
    loadComponent: () => import('./estudo/estudo-roadmap').then((m) => m.EstudoRoadmap),
  },
  {
    // Um documento do estudo em tela cheia (o `ficha` do endereço chega ao componente por ligação de parâmetro).
    path: 'estudo/roadmap/:ficha',
    data: dados({ titulo: 'Estudo do roadmap' }),
    loadComponent: () => import('./estudo/estudo-roadmap').then((m) => m.EstudoRoadmap),
  },
  {
    path: 'estudo/pratica',
    data: dados({ titulo: 'Na prática' }),
    loadComponent: () => import('./estudo/estudo-pratica').then((m) => m.EstudoPratica),
  },
  {
    path: 'estudo/pratica/:id',
    data: dados({ titulo: 'Na prática' }),
    loadComponent: () => import('./estudo/estudo-pratica').then((m) => m.EstudoPratica),
  },
  {
    path: 'avaliar-funcao',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Avaliar uma função',
      funcao: 'avaliacao.funcoes',
      menu: { grupo: 'Avaliação do sistema' },
    }),
    loadComponent: () => import('./avaliar-funcao/avaliar-funcao').then((m) => m.AvaliarFuncao),
  },
  {
    path: 'aceite-de-versao',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Aceite de versão',
      funcao: 'avaliacao.aceite_versao',
      menu: { grupo: 'Avaliação do sistema' },
    }),
    loadComponent: () =>
      import('./aceite-de-versao/aceite-de-versao').then((m) => m.AceiteDeVersao),
  },
  {
    path: 'avaliacao-periodica',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Avaliação periódica do sistema',
      funcao: 'avaliacao.periodica',
      menu: { grupo: 'Avaliação do sistema' },
    }),
    loadComponent: () =>
      import('./avaliacao-periodica/avaliacao-periodica').then((m) => m.AvaliacaoPeriodica),
  },
  {
    path: 'avaliacao-fornecedor',
    canActivate: [guardaPermissao],
    data: dados({
      titulo: 'Avaliação do fornecedor',
      funcao: 'avaliacao.fornecedor',
      menu: { grupo: 'Avaliação do sistema' },
    }),
    loadComponent: () =>
      import('./avaliacao-fornecedor/avaliacao-fornecedor').then((m) => m.AvaliacaoFornecedor),
  },
  // <novas-telas> (o gerador `npm run nova-tela` acrescenta acima desta linha)
];
