import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import type { EntradasDoFormularioProprio } from '../../compartilhado/cadastro/descricao';
import type { NomeDaTabela } from '../../compartilhado/dados/banco';
import { BancoService } from '../../compartilhado/dados/banco';
import { ConsultaService } from '../../compartilhado/dados/consulta';
import { mensagemDeErro } from '../../compartilhado/dados/mensagem';
import { Campo, type OpcaoDeLista } from '../../compartilhado/ui/campo';
import { Janela } from '../../compartilhado/ui/janela';
import { SessaoService } from '../../compartilhado/sessao/sessao.service';
import type { Json } from '../../../tipos-do-banco';
import { Composicoes } from '../composicoes';
import { TIPOS_DE_MATERIAL } from '../materiais';

type Linha = Record<string, unknown>;
interface ItemPesquisado {
  id: string;
  codigo: string;
  descricao: string;
  unidade: string;
  tipo: string;
  dcb: string;
}
/** Uma lista só: a aba Fórmula e a aba Estrutura mostram partes diferentes do mesmo item. */
interface ItemDaEstrutura {
  item: string;
  rotulo: string;
  unidade: string;
  tipo: string;
  dcb: string;
  naFormula: boolean;
  naEstrutura: boolean;
  quantidade: string;
  perda: string;
  concentracao: string;
  concUnidade: string;
  concSigla: string;
  percentual: string;
  parte: string;
}
interface ListaDoBanco {
  id: string | null;
  nome: string | null;
  ativo: boolean | null;
}
type GrupoDeTexto = FormGroup<Record<string, FormControl<string>>>;

const SIM_NAO: readonly OpcaoDeLista[] = [
  { valor: 'true', rotulo: 'Sim' },
  { valor: 'false', rotulo: 'Não' },
];

/** Um campo do formulário. `ref` busca as opções num cadastro de apoio (só os ativos). */
interface CampoDoMaterial {
  nome: string;
  rotulo: string;
  tipo?: 'texto' | 'numero' | 'data' | 'textolongo' | 'simnao' | 'lista' | 'multipla';
  obrigatorio?: boolean;
  max?: number;
  dica?: string;
  padrao?: string;
  opcoes?: readonly OpcaoDeLista[];
  ref?: { tabela: NomeDaTabela; rotulo: string };
  /** Chave de uma lista de apoio (tela Listas). Em `multipla`, a pessoa marca um ou mais valores. */
  lista?: string;
}

interface PendenciasDoProduto {
  bloqueiam: string[];
  avisos: string[];
  origem: { id: string; codigo: string; descricao: string } | null;
}

type Aba =
  | 'geral'
  | 'controles'
  | 'armazenagem'
  | 'extensao'
  | 'dadosdotipo'
  | 'fornecedores'
  | 'codigos'
  | 'formula'
  | 'estrutura';

const COM_FORMULA = new Set(['produto_acabado', 'produto_intermediario']);

const GERAL: readonly CampoDoMaterial[] = [
  {
    nome: 'codigo',
    rotulo: 'Código',
    obrigatorio: true,
    max: 30,
    dica: 'Letras, números, ponto, hífen ou sublinhado, sem espaço.',
  },
  { nome: 'descricao', rotulo: 'Descrição', obrigatorio: true, max: 200 },
  {
    nome: 'tipo',
    rotulo: 'Tipo',
    tipo: 'lista',
    obrigatorio: true,
    opcoes: TIPOS_DE_MATERIAL,
    dica: 'O tipo define os dados complementares. Depois de usado, não muda mais.',
  },
  {
    nome: 'unidade_id',
    rotulo: 'Unidade de medida',
    tipo: 'lista',
    obrigatorio: true,
    ref: { tabela: 'unidades_medida', rotulo: 'sigla' },
  },
  {
    nome: 'classificacao_id',
    rotulo: 'Classificação',
    tipo: 'lista',
    ref: { tabela: 'classificacoes_material', rotulo: 'nome' },
  },
  { nome: 'ncm', rotulo: 'NCM', max: 8, dica: '8 dígitos, só números.' },
  {
    nome: 'gtin',
    rotulo: 'GTIN (código de barras)',
    max: 14,
    dica: '8, 12, 13 ou 14 dígitos. Um GTIN identifica um só produto.',
  },
  {
    nome: 'custo_inicial',
    rotulo: 'Custo inicial (opcional)',
    tipo: 'numero',
    dica: 'O custo médio e o último são calculados pelo Estoque.',
  },
  { nome: 'comercializado', rotulo: 'Comercializado (permite venda)', tipo: 'simnao' },
];

const CONTROLES: readonly CampoDoMaterial[] = [
  { nome: 'controla_lote', rotulo: 'Controla lote', tipo: 'simnao', padrao: 'true' },
  { nome: 'controla_validade', rotulo: 'Controla validade', tipo: 'simnao', padrao: 'true' },
  { nome: 'exige_analise', rotulo: 'Exige análise (quarentena)', tipo: 'simnao', padrao: 'true' },
  { nome: 'prazo_reteste_dias', rotulo: 'Prazo de reteste (dias)', tipo: 'numero' },
  { nome: 'controla_destruicao', rotulo: 'Controla destruição', tipo: 'simnao' },
  { nome: 'exige_teor', rotulo: 'Exige teor', tipo: 'simnao' },
  {
    nome: 'grau_pureza_pct',
    rotulo: 'Grau de pureza esperado (%)',
    tipo: 'numero',
    dica: 'Obrigatório quando exige teor. Acima de 0 e até 100.',
  },
  { nome: 'exige_umidade', rotulo: 'Exige umidade', tipo: 'simnao' },
  { nome: 'exige_amostra_retencao', rotulo: 'Exige amostra de retenção', tipo: 'simnao' },
  { nome: 'exige_amostra_referencia', rotulo: 'Exige amostra de referência', tipo: 'simnao' },
  { nome: 'exige_estudo_estabilidade', rotulo: 'Exige estudo de estabilidade', tipo: 'simnao' },
  { nome: 'controle_anvisa', rotulo: 'Controle ANVISA', tipo: 'simnao' },
  { nome: 'controle_policia_federal', rotulo: 'Controle da Polícia Federal', tipo: 'simnao' },
  { nome: 'controle_exercito', rotulo: 'Controle do Exército', tipo: 'simnao' },
  { nome: 'substancia_controlada', rotulo: 'Substância controlada', tipo: 'simnao' },
  {
    nome: 'tipo_substancia_id',
    rotulo: 'Tipo de substância (Portaria 344)',
    tipo: 'lista',
    lista: 'tipo_substancia',
    dica: 'Obrigatório quando a substância é controlada.',
  },
  { nome: 'exige_pesagem_entrada', rotulo: 'Exige pesagem na entrada', tipo: 'simnao' },
  { nome: 'exige_pesagem', rotulo: 'Exige pesagem na saída', tipo: 'simnao' },
  {
    nome: 'diferenca_pesagem_pct',
    rotulo: 'Diferença permitida na pesagem (%)',
    tipo: 'numero',
    dica: 'De 0 a 20. Vazio vale o padrão da empresa. Só para material que exige pesagem.',
  },
];

const ARMAZENAGEM: readonly CampoDoMaterial[] = [
  {
    nome: 'condicao_armazenagem_id',
    rotulo: 'Condição de armazenagem',
    tipo: 'lista',
    ref: { tabela: 'condicoes_armazenagem', rotulo: 'nome' },
  },
  { nome: 'refrigerado', rotulo: 'Refrigerado', tipo: 'simnao' },
  { nome: 'estoque_minimo', rotulo: 'Estoque mínimo', tipo: 'numero' },
  { nome: 'estoque_maximo', rotulo: 'Estoque máximo', tipo: 'numero' },
  {
    nome: 'almoxarifado_padrao_id',
    rotulo: 'Almoxarifado padrão',
    tipo: 'lista',
    ref: { tabela: 'almoxarifados', rotulo: 'nome' },
  },
  {
    nome: 'exige_fornecedor_aprovado',
    rotulo: 'Exige fornecedor aprovado',
    tipo: 'simnao',
    padrao: 'true',
  },
  { nome: 'exige_fabricante', rotulo: 'Exige fabricante', tipo: 'simnao' },
  {
    nome: 'almoxarifados_permitidos',
    rotulo: 'Almoxarifados permitidos',
    tipo: 'multipla',
    ref: { tabela: 'almoxarifados', rotulo: 'nome' },
    dica: 'Se marcar algum, o almoxarifado padrão precisa estar entre eles.',
  },
  { nome: 'peso_kg', rotulo: 'Peso (kg)', tipo: 'numero' },
  { nome: 'altura_cm', rotulo: 'Altura (cm)', tipo: 'numero' },
  { nome: 'largura_cm', rotulo: 'Largura (cm)', tipo: 'numero' },
  { nome: 'profundidade_cm', rotulo: 'Profundidade (cm)', tipo: 'numero' },
  {
    nome: 'empilhamento_max',
    rotulo: 'Empilhamento máximo (volumes)',
    tipo: 'numero',
    dica: 'De 1 a 100.',
  },
  { nome: 'dias_reposicao', rotulo: 'Dias de reposição', tipo: 'numero', dica: 'De 0 a 3650.' },
];

const INSUMO: readonly CampoDoMaterial[] = [
  {
    nome: 'dcb',
    rotulo: 'DCB (nome oficial da substância)',
    max: 200,
    dica: 'Obrigatória no insumo ativo.',
  },
  { nome: 'importado', rotulo: 'Importado', tipo: 'simnao' },
];

const UNIDADES_DE_VALIDADE: readonly OpcaoDeLista[] = [
  { valor: 'dias', rotulo: 'dias' },
  { valor: 'meses', rotulo: 'meses' },
  { valor: 'anos', rotulo: 'anos' },
];

const MEDICAMENTO: readonly CampoDoMaterial[] = [
  {
    nome: 'notificacao_simplificada',
    rotulo: 'Notificação simplificada',
    tipo: 'simnao',
    dica: 'Se "Sim", o registro e a data do registro não são exigidos.',
  },
  {
    nome: 'registro_anvisa',
    rotulo: 'Registro na ANVISA',
    max: 20,
    dica: '13 dígitos, com ou sem pontuação.',
  },
  { nome: 'data_registro', rotulo: 'Data do registro', tipo: 'data' },
  { nome: 'registro_validade', rotulo: 'Validade do registro', tipo: 'data' },
  {
    nome: 'classe_terapeutica_id',
    rotulo: 'Classe terapêutica',
    tipo: 'lista',
    lista: 'classe_terapeutica',
    obrigatorio: true,
  },
  {
    nome: 'forma_farmaceutica_id',
    rotulo: 'Forma farmacêutica',
    tipo: 'lista',
    lista: 'forma_farmaceutica',
    obrigatorio: true,
  },
  {
    nome: 'via_administracao_id',
    rotulo: 'Via de administração',
    tipo: 'lista',
    lista: 'via_administracao',
    obrigatorio: true,
  },
  {
    nome: 'restricao_venda_id',
    rotulo: 'Restrição de uso e venda',
    tipo: 'lista',
    lista: 'restricao_venda',
    obrigatorio: true,
  },
  { nome: 'uso_adulto', rotulo: 'Uso adulto', tipo: 'simnao' },
  { nome: 'uso_pediatrico', rotulo: 'Uso pediátrico', tipo: 'simnao' },
  { nome: 'idade_minima_anos', rotulo: 'Idade mínima (anos)', tipo: 'numero', dica: 'De 0 a 120.' },
  {
    nome: 'idade_minima_meses',
    rotulo: 'Idade mínima (meses)',
    tipo: 'numero',
    dica: 'De 0 a 11.',
  },
  {
    nome: 'validade_produto_valor',
    rotulo: 'Validade do produto',
    tipo: 'numero',
    obrigatorio: true,
    dica: 'Até 3650 dias, 120 meses ou 10 anos.',
  },
  {
    nome: 'validade_produto_unidade',
    rotulo: 'Unidade da validade',
    tipo: 'lista',
    opcoes: UNIDADES_DE_VALIDADE,
    obrigatorio: true,
  },
  {
    nome: 'acondicionamento_id',
    rotulo: 'Acondicionamento',
    tipo: 'lista',
    lista: 'acondicionamento',
    obrigatorio: true,
  },
  {
    nome: 'apresentacao_id',
    rotulo: 'Embalagem de apresentação',
    tipo: 'lista',
    lista: 'apresentacao_embalagem',
    obrigatorio: true,
  },
  {
    nome: 'destinacoes',
    rotulo: 'Destinação',
    tipo: 'multipla',
    lista: 'destinacao_produto',
    obrigatorio: true,
  },
  {
    nome: 'cuidados_conservacao',
    rotulo: 'Cuidados de conservação',
    tipo: 'multipla',
    lista: 'cuidado_conservacao',
    obrigatorio: true,
  },
  { nome: 'composicao', rotulo: 'Composição (texto do IUM)', tipo: 'textolongo', max: 2000 },
  { nome: 'ium_cuidados', rotulo: 'Cuidados (texto do IUM)', tipo: 'textolongo', max: 2000 },
  { nome: 'ium_conteudo', rotulo: 'Conteúdo (texto do IUM)', tipo: 'textolongo', max: 2000 },
];

const EMBALAGEM: readonly CampoDoMaterial[] = [
  {
    nome: 'acondicionamento_id',
    rotulo: 'Acondicionamento',
    tipo: 'lista',
    lista: 'acondicionamento',
    dica: 'Informe o acondicionamento ou a apresentação.',
  },
  {
    nome: 'apresentacao_id',
    rotulo: 'Apresentação',
    tipo: 'lista',
    lista: 'apresentacao_embalagem',
  },
];

const PAPEIS_DO_FORNECEDOR: readonly OpcaoDeLista[] = [
  { valor: 'fornecedor', rotulo: 'Fornecedor' },
  { valor: 'fabricante', rotulo: 'Fabricante' },
];

const ABAS: readonly { id: Aba; rotulo: string }[] = [
  { id: 'geral', rotulo: 'Geral' },
  { id: 'controles', rotulo: 'Controles' },
  { id: 'formula', rotulo: 'Estrutura e fórmula' },
  { id: 'estrutura', rotulo: 'Estrutura' },
  { id: 'armazenagem', rotulo: 'Armazenagem' },
  { id: 'extensao', rotulo: 'Medicamento' },
  { id: 'dadosdotipo', rotulo: '' },
  { id: 'fornecedores', rotulo: 'Fornecedores' },
  { id: 'codigos', rotulo: 'Códigos externos' },
];
const PARTES_DO_ITEM: readonly OpcaoDeLista[] = [
  { valor: 'nucleo', rotulo: 'Núcleo' },
  { valor: 'revestimento', rotulo: 'Revestimento' },
];

/** Valor do banco para o controle (texto): lista de valores vira ids separados por vírgula. */
function paraControle(v: unknown): string {
  return Array.isArray(v) ? v.map((x) => texto(x)).join(',') : texto(v);
}

function texto(v: unknown): string {
  if (typeof v === 'string') return v;
  return typeof v === 'number' || typeof v === 'boolean' ? String(v) : '';
}

/** Qual conjunto de dados complementares o tipo pede (o banco confere a combinação). */
function extensaoDoTipo(tipo: string): {
  tabela: NomeDaTabela;
  titulo: string;
  campos: readonly CampoDoMaterial[];
} | null {
  if (tipo === 'insumo_ativo' || tipo === 'excipiente') {
    return { tabela: 'materiais_insumo', titulo: 'Insumo farmacêutico', campos: INSUMO };
  }
  if (tipo === 'produto_acabado') {
    return { tabela: 'materiais_medicamento', titulo: 'Medicamento', campos: MEDICAMENTO };
  }
  if (tipo === 'embalagem_primaria' || tipo === 'embalagem_secundaria') {
    return { tabela: 'materiais_embalagem', titulo: 'Embalagem', campos: EMBALAGEM };
  }
  return null;
}

/**
 * Formulário do material, com abas (Geral, Controles, Armazenagem, dados do tipo e Fornecedores). Só coleta e
 * apresenta: o tipo, a DCB, o registro da ANVISA, o GTIN, os fornecedores, o motivo e o histórico são conferidos pelo
 * banco em `ilab.salvar_material`, numa transação só.
 */
@Component({
  selector: 'il-formulario-material',
  imports: [ReactiveFormsModule, Campo, Janela, Composicoes],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .linha-estrutura {
      display: grid;
      gap: 4px 16px;
      align-items: end;
      margin: 0 0 10px;
    }
    .linha-estrutura.linha1 {
      grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr);
    }
    .linha-estrutura.linha-formula1 {
      grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr);
    }
    .linha-estrutura.linha-formula2 {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
    }
    .linha-estrutura.linha2 {
      grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
    }
    .produto-da-estrutura {
      margin: 0 0 6px;
    }
    .sub {
      margin: 14px 0 6px;
      font-size: 1rem;
    }
    @media (max-width: 760px) {
      .linha-estrutura.linha1,
      .linha-estrutura.linha2,
      .linha-estrutura.linha-formula1,
      .linha-estrutura.linha-formula2 {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .abas {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 0 0 14px;
      border-bottom: 1px solid var(--line);
    }
    .aba {
      border: 0;
      background: none;
      padding: 8px 14px;
      font: inherit;
      cursor: pointer;
      border-bottom: 3px solid transparent;
    }
    .aba[aria-selected='true'] {
      font-weight: 600;
      border-bottom-color: var(--accent, #2563eb);
    }
    .multipla {
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 8px 14px 12px;
      margin: 0;
    }
    .marca {
      display: inline-flex;
      gap: 6px;
      align-items: center;
      margin: 4px 16px 4px 0;
    }
    .item {
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 12px 14px;
      margin-bottom: 12px;
    }
    .item-topo {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
    }
  `,
  template: `
    <form [formGroup]="formulario" (ngSubmit)="pedirSalvar()" novalidate>
      @if (erro(); as texto) {
        <p class="msg bad" role="alert" tabindex="-1" id="erro-material">{{ texto }}</p>
      }
      @if (editando()) {
        <p class="dica">
          Produto <strong>{{ registro()?.['codigo'] }}</strong>
          @if (pendencias()?.origem; as o) {
            · duplicado de <strong>{{ o.codigo }}</strong> ({{ o.descricao }})
          }
          @if (podeDuplicar()) {
            <button type="button" class="btn" (click)="abrirDuplicar()">Duplicar produto</button>
          }
        </p>
        @if (pendencias(); as pend) {
          @if (pend.bloqueiam.length > 0) {
            <div class="msg bad" role="status">
              <strong>Para ativar este produto faltam:</strong>
              <ul>
                @for (f of pend.bloqueiam; track f) {
                  <li>{{ f }}</li>
                }
              </ul>
            </div>
          }
          @if (pend.avisos.length > 0) {
            <div class="msg" role="status">
              <strong>Pendências do produto:</strong>
              <ul>
                @for (a of pend.avisos; track a) {
                  <li>{{ a }}</li>
                }
              </ul>
            </div>
          }
        }
      }

      <div class="abas" role="tablist" aria-label="Partes do cadastro do produto">
        @for (a of abasVisiveis(); track a.id) {
          <button
            type="button"
            role="tab"
            class="aba"
            [id]="'aba-material-' + a.id"
            [attr.aria-selected]="aba() === a.id"
            [attr.aria-controls]="'painel-material'"
            (click)="aba.set(a.id)"
          >
            {{ a.rotulo }}
          </button>
        }
      </div>

      <div id="painel-material" role="tabpanel" [attr.aria-labelledby]="'aba-material-' + aba()">
        @if (aba() === 'formula') {
          @if (comFormula()) {
            <il-composicoes [produtoId]="idDoProduto()" (keydown.enter)="impedirEnvio($event)" />
          } @else if (!editando()) {
            <p class="produto-da-estrutura" role="status">
              Produto: <strong>{{ produtoDaEstrutura() }}</strong>
            </p>
            <p class="dica">
              Informe o que há em uma unidade do produto: cada substância ativa, com a concentração,
              e cada excipiente. Os percentuais devem somar de 98 % a 102 %.
            </p>
            @if (tipoAtual() && !tipoComFormula()) {
              <p class="msg bad" role="status">
                Atenção: este tipo de produto não tem estrutura e fórmula. Só o produto acabado e o
                produto a granel ou intermediário têm; o sistema vai recusar a estrutura ao salvar.
              </p>
            }
            <div class="linha-estrutura linha-formula1">
              <il-campo
                (keydown.enter)="impedirEnvio($event)"
                rotulo="Código do item"
                [obrigatorio]="true"
                [controle]="buscaCodigo"
              />
              <il-campo
                (keydown.enter)="impedirEnvio($event)"
                rotulo="Descrição do item"
                [obrigatorio]="true"
                [controle]="buscaDescricao"
              />
              <il-campo
                (keydown.enter)="impedirEnvio($event)"
                rotulo="Concentração"
                modo="decimal"
                [controle]="fConcentracao"
              />
              <il-campo
                (keydown.enter)="impedirEnvio($event)"
                rotulo="Unidade da concentração"
                tipo="lista"
                [opcoes]="opcoesDeUnidade()"
                [controle]="fUnidade"
              />
            </div>
            @if (listaAberta()) {
              @if (resultadosDaBusca().itens.length > 0) {
                <table class="tabela">
                  <caption class="visually-hidden">
                    Itens encontrados
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Código</th>
                      <th scope="col">Descrição</th>
                      <th scope="col">Unidade</th>
                      <th scope="col">Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (r of resultadosDaBusca().itens; track r.id) {
                      <tr>
                        <td>{{ r.codigo }}</td>
                        <td>{{ r.descricao }}</td>
                        <td>{{ r.unidade }}</td>
                        <td>
                          <button type="button" class="btn" (click)="escolherItem(r)">Usar</button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
                @if (resultadosDaBusca().total > resultadosDaBusca().itens.length) {
                  <p class="dica">
                    Mostrando {{ resultadosDaBusca().itens.length }} de
                    {{ resultadosDaBusca().total }}. Refine o código ou a descrição.
                  </p>
                }
              } @else {
                <p class="msg">Nenhum item encontrado.</p>
              }
            }
            @if (itemEscolhido(); as e) {
              <p class="dica">
                {{ e.tipo === 'insumo_ativo' ? 'Substância ativa' : 'Excipiente ou outro item' }}
                @if (e.dcb) {
                  · DCB: {{ e.dcb }}
                }
                @if (e.tipo !== 'insumo_ativo') {
                  · a concentração só se informa para substância ativa
                }
              </p>
            }
            @if (erroDaEstrutura(); as texto) {
              <p class="msg bad" role="alert">{{ texto }}</p>
            }
            <div class="linha-estrutura linha-formula2">
              <il-campo
                (keydown.enter)="impedirEnvio($event)"
                rotulo="Percentual (%)"
                modo="decimal"
                [obrigatorio]="true"
                [controle]="fPercentual"
              />
              <il-campo
                (keydown.enter)="impedirEnvio($event)"
                rotulo="Parte"
                tipo="lista"
                [opcoes]="partesDoItem"
                [controle]="fParte"
              />
              <button type="button" class="btn primary" (click)="incluirNaFormula()">
                Incluir na fórmula
              </button>
            </div>
            <table class="tabela">
              <caption class="visually-hidden">
                Itens da fórmula
              </caption>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Item</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Concentração</th>
                  <th scope="col">Percentual (%)</th>
                  <th scope="col">Parte</th>
                  <th scope="col">Ações</th>
                </tr>
              </thead>
              <tbody>
                @for (e of itensDaFormula(); track e.item; let n = $index) {
                  <tr>
                    <td>{{ n + 1 }}</td>
                    <td>{{ e.rotulo }}</td>
                    <td>{{ e.tipo === 'insumo_ativo' ? 'Substância ativa' : 'Excipiente' }}</td>
                    <td>{{ e.concentracao ? e.concentracao + ' ' + e.concSigla : '—' }}</td>
                    <td>{{ e.percentual }}</td>
                    <td>{{ e.parte === 'revestimento' ? 'Revestimento' : 'Núcleo' }}</td>
                    <td>
                      <button type="button" class="btn" (click)="tirarDaFormula(e.item)">
                        Remover
                      </button>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7">Nenhum item incluído ainda.</td>
                  </tr>
                }
              </tbody>
            </table>
            @if (itensDaFormula().length > 0) {
              <p [class]="somaFora() ? 'msg bad' : 'msg'" role="status">
                Soma dos percentuais: <strong>{{ somaDosPercentuais() }} %</strong>
                @if (somaFora()) {
                  · fora da faixa de 98 % a 102 %: corrija os percentuais ou justifique ao enviar a
                  fórmula para aprovação
                }
              </p>
            }
          } @else if (!tipoComFormula()) {
            <p class="msg">
              @if (tipoAtual()) {
                Este tipo de produto não tem estrutura e fórmula. Só o produto acabado e o produto a
                granel ou intermediário (semiacabado) têm.
              } @else {
                Escolha o tipo na aba Geral. O produto acabado e o produto a granel ou intermediário
                (semiacabado) têm estrutura e fórmula: os itens e as quantidades para produzi-lo.
              }
            </p>
          } @else {
            <p class="msg bad" role="status">
              Seu perfil não tem acesso à estrutura e fórmula. Peça ao administrador a função
              “Composição do material: elaborar e consultar”.
            </p>
          }
        } @else if (aba() === 'estrutura') {
          <p class="produto-da-estrutura" role="status">
            Produto: <strong>{{ produtoDaEstrutura() }}</strong>
          </p>
          <p class="dica">
            Informe quanto de cada item entra em uma quantidade-base do produto (o lote), a perda
            prevista e a faixa de rendimento esperada, em %. Os itens já incluídos na aba Fórmula
            aparecem na busca.
          </p>
          @if (tipoAtual() && !tipoComFormula()) {
            <p class="msg bad" role="status">
              Atenção: este tipo de produto não tem estrutura e fórmula. Só o produto acabado e o
              produto a granel ou intermediário têm; o sistema vai recusar a estrutura ao salvar.
            </p>
          }
          <div class="linha-estrutura linha1">
            <il-campo
              (keydown.enter)="impedirEnvio($event)"
              rotulo="Código do item"
              [obrigatorio]="true"
              [controle]="buscaCodigo"
            />
            <il-campo
              (keydown.enter)="impedirEnvio($event)"
              rotulo="Descrição do item"
              [obrigatorio]="true"
              [controle]="buscaDescricao"
            />
            <il-campo
              (keydown.enter)="impedirEnvio($event)"
              rotulo="Quantidade do item"
              modo="decimal"
              [obrigatorio]="true"
              [controle]="novaQtd"
            />
            <il-campo
              (keydown.enter)="impedirEnvio($event)"
              rotulo="Perda prevista (%)"
              modo="decimal"
              [controle]="novaPerda"
            />
          </div>
          @if (listaAberta()) {
            @if (resultadosDaBusca().itens.length > 0) {
              <table class="tabela">
                <caption class="visually-hidden">
                  Itens encontrados
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Código</th>
                    <th scope="col">Descrição</th>
                    <th scope="col">Unidade</th>
                    <th scope="col">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of resultadosDaBusca().itens; track r.id) {
                    <tr>
                      <td>{{ r.codigo }}</td>
                      <td>{{ r.descricao }}</td>
                      <td>{{ r.unidade }}</td>
                      <td>
                        <button type="button" class="btn" (click)="escolherItem(r)">Usar</button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
              @if (resultadosDaBusca().total > resultadosDaBusca().itens.length) {
                <p class="dica">
                  Mostrando {{ resultadosDaBusca().itens.length }} de
                  {{ resultadosDaBusca().total }}. Refine o código ou a descrição.
                </p>
              }
            } @else {
              <p class="msg">Nenhum item encontrado.</p>
            }
          }
          @if (erroDaEstrutura(); as texto) {
            <p class="msg bad" role="alert">{{ texto }}</p>
          }
          <div class="linha-estrutura linha2">
            <il-campo
              (keydown.enter)="impedirEnvio($event)"
              rotulo="Quantidade-base do produto"
              modo="decimal"
              [obrigatorio]="true"
              [controle]="estBase"
            />
            <il-campo
              (keydown.enter)="impedirEnvio($event)"
              rotulo="Rendimento mínimo (%)"
              modo="decimal"
              [obrigatorio]="true"
              [controle]="estRendMin"
            />
            <il-campo
              (keydown.enter)="impedirEnvio($event)"
              rotulo="Rendimento máximo (%)"
              modo="decimal"
              [obrigatorio]="true"
              [controle]="estRendMax"
            />
            <button type="button" class="btn primary" (click)="incluirItemDaEstrutura()">
              Incluir item
            </button>
          </div>
          <table class="tabela">
            <caption class="visually-hidden">
              Itens da estrutura
            </caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Item</th>
                <th scope="col">Quantidade</th>
                <th scope="col">Perda (%)</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (e of itensDaEstrutura(); track e.item; let n = $index) {
                <tr>
                  <td>{{ n + 1 }}</td>
                  <td>{{ e.rotulo }}</td>
                  <td>{{ e.quantidade }} {{ e.unidade }}</td>
                  <td>{{ e.perda || '0' }}</td>
                  <td>
                    <button type="button" class="btn" (click)="tirarDaEstrutura(e.item)">
                      Remover
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5">Nenhum item incluído ainda.</td>
                </tr>
              }
            </tbody>
          </table>
        } @else if (aba() === 'codigos') {
          <p class="dica">
            Código deste produto em outros sistemas (o sistema antigo, um distribuidor, um cliente).
            O mesmo código não se repete no mesmo sistema.
          </p>
          @for (e of codigos.controls; track e; let i = $index) {
            <div
              class="item"
              [formGroup]="e"
              role="group"
              [attr.aria-label]="'Código externo ' + (i + 1)"
            >
              <div class="item-topo">
                <strong>Código externo {{ i + 1 }}</strong>
                <button type="button" class="btn" (click)="tirarCodigo(i)">Retirar</button>
              </div>
              <div class="grade-campos">
                <il-campo
                  rotulo="Sistema"
                  [obrigatorio]="true"
                  [maximo]="40"
                  [controle]="g(e, 'sistema')"
                />
                <il-campo
                  rotulo="Código"
                  [obrigatorio]="true"
                  [maximo]="60"
                  [controle]="g(e, 'codigo')"
                />
              </div>
            </div>
          }
          <button type="button" class="btn" (click)="acrescentarCodigo()">
            Acrescentar código externo
          </button>
        } @else if (aba() === 'fornecedores') {
          <p class="dica">
            Pessoas jurídicas que fornecem ou fabricam este material. O papel precisa estar marcado
            no cadastro da pessoa jurídica.
          </p>
          @for (e of fornecedores.controls; track e; let i = $index) {
            <div class="item" [formGroup]="e" role="group" [attr.aria-label]="'Vínculo ' + (i + 1)">
              <div class="item-topo">
                <strong>Vínculo {{ i + 1 }}</strong>
                <button type="button" class="btn" (click)="tirarFornecedor(i)">Retirar</button>
              </div>
              <div class="grade-campos">
                <il-campo
                  rotulo="Papel"
                  tipo="lista"
                  [opcoes]="papeis"
                  [obrigatorio]="true"
                  [controle]="g(e, 'papel')"
                />
                <il-campo
                  rotulo="Pessoa jurídica"
                  tipo="lista"
                  [opcoes]="pessoasDoPapel(g(e, 'papel').value)"
                  [obrigatorio]="true"
                  [controle]="g(e, 'pessoa_juridica_id')"
                />
                <il-campo
                  rotulo="Código do material no fornecedor"
                  [maximo]="60"
                  [controle]="g(e, 'codigo_no_fornecedor')"
                />
              </div>
            </div>
          }
          <button type="button" class="btn" (click)="acrescentarFornecedor()">
            Acrescentar fornecedor ou fabricante
          </button>
        } @else {
          @if (aba() === 'extensao' && !medicamentoGrava()) {
            <p class="dica">
              Estes dados só são gravados quando o tipo do produto é Produto acabado.
            </p>
          }
          <div class="grade-campos">
            @for (campo of camposDaAba(); track campo.nome) {
              @if (campo.tipo === 'multipla') {
                <fieldset class="largo multipla">
                  <legend>
                    {{ campo.rotulo }}
                    @if (campo.obrigatorio) {
                      <span aria-hidden="true">*</span>
                    }
                  </legend>
                  @for (o of opcoesDe(campo); track o.valor) {
                    <label class="marca">
                      <input
                        type="checkbox"
                        [checked]="marcado(campo.nome, o.valor)"
                        (change)="alternar(campo.nome, o.valor)"
                      />
                      {{ o.rotulo }}
                    </label>
                  }
                  @if (opcoesDe(campo).length === 0) {
                    <p class="dica">Nenhum valor cadastrado na lista. Cadastre em Listas.</p>
                  }
                </fieldset>
              } @else {
                <il-campo
                  [class.largo]="campo.tipo === 'textolongo'"
                  [rotulo]="campo.rotulo"
                  [tipo]="tipoDoCampo(campo)"
                  [opcoes]="opcoesDe(campo)"
                  [obrigatorio]="campo.obrigatorio ?? false"
                  [maximo]="campo.max"
                  [modo]="campo.tipo === 'numero' ? 'decimal' : undefined"
                  [dica]="campo.dica"
                  [controle]="c(campo.nome)"
                />
              }
            }
          </div>
        }
      </div>

      <div class="acoes">
        @if (aba() !== 'formula' || !editando()) {
          <button type="submit" class="btn primary" [disabled]="trabalhando()">
            {{ trabalhando() ? 'Salvando…' : 'Salvar' }}
          </button>
        }
        <button type="button" class="btn" (click)="aoCancelar()()">
          {{ aba() === 'formula' && editando() ? 'Fechar' : 'Cancelar' }}
        </button>
      </div>
    </form>

    @if (duplicando()) {
      <il-janela titulo="Duplicar produto" (fechar)="fecharDuplicar()">
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <form [formGroup]="formDuplicar" (ngSubmit)="duplicar()" novalidate>
          <p>
            A cópia leva os dados do produto, do medicamento (sem o registro na ANVISA), os
            fornecedores e os almoxarifados permitidos. Não leva o GTIN, os códigos externos nem a
            fórmula. Ela nasce inativa, até ser completada.
          </p>
          <il-campo
            rotulo="Código do novo produto"
            [obrigatorio]="true"
            [maximo]="30"
            [controle]="codigoNovo"
          />
          <il-campo
            rotulo="Descrição do novo produto"
            [obrigatorio]="true"
            [maximo]="200"
            [controle]="descricaoNova"
          />
          <div class="acoes">
            <button type="submit" class="btn primary" [disabled]="trabalhando()">Duplicar</button>
            <button type="button" class="btn" (click)="fecharDuplicar()">Voltar</button>
          </div>
        </form>
      </il-janela>
    }

    @if (confirmando()) {
      <il-janela titulo="Confirmar as alterações" (fechar)="fecharConfirmacao()">
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <form [formGroup]="formMotivo" (ngSubmit)="confirmar()" novalidate>
          <p>O que vai mudar neste cadastro:</p>
          <ul class="resumo-mudancas">
            @for (m of mudancas(); track m) {
              <li>{{ m }}</li>
            }
          </ul>
          <il-campo
            rotulo="Motivo da alteração (obrigatório)"
            tipo="textolongo"
            [obrigatorio]="true"
            dica="Pelo menos 5 caracteres. Fica registrado no histórico, com o antes e o depois."
            [controle]="motivo"
          />
          <div class="acoes">
            <button type="submit" class="btn primary" [disabled]="trabalhando()">
              Confirmar e salvar
            </button>
            <button type="button" class="btn" (click)="fecharConfirmacao()">Voltar</button>
          </div>
        </form>
      </il-janela>
    }
  `,
})
export class FormularioMaterial implements OnInit {
  readonly registro = input<Linha | null>(null);
  readonly aoSalvar = input.required<EntradasDoFormularioProprio['aoSalvar']>();
  readonly aoCancelar = input.required<EntradasDoFormularioProprio['aoCancelar']>();

  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  private readonly documento = inject(DOCUMENT);
  private readonly sessao = inject(SessaoService);

  protected readonly papeis = PAPEIS_DO_FORNECEDOR;
  protected readonly aba = signal<Aba>('geral');

  /** Todos os campos do formulário (material e dados do tipo) ficam num grupo só, pelo nome da coluna. */
  protected readonly formulario = new FormGroup<Record<string, FormControl<string>>>({});
  protected readonly fornecedores = new FormArray<GrupoDeTexto>([]);
  protected readonly codigos = new FormArray<GrupoDeTexto>([]);
  // estrutura do produto novo: vai junto com o produto; quem confere é o banco
  protected readonly estBase = new FormControl('', { nonNullable: true });
  protected readonly estRendMin = new FormControl('', { nonNullable: true });
  protected readonly estRendMax = new FormControl('', { nonNullable: true });
  protected readonly buscaCodigo = new FormControl('', { nonNullable: true });
  protected readonly buscaDescricao = new FormControl('', { nonNullable: true });
  protected readonly novaQtd = new FormControl('', { nonNullable: true });
  protected readonly novaPerda = new FormControl('', { nonNullable: true });
  protected readonly estrutura = signal<readonly ItemDaEstrutura[]>([]);
  private readonly itensCadastrados = signal<readonly ItemPesquisado[]>([]);
  protected readonly itemEscolhido = signal<ItemPesquisado | null>(null);
  protected readonly listaAberta = signal(false);
  private readonly termos = signal(0);
  private preenchendoBusca = false;
  protected readonly erroDaEstrutura = signal<string | null>(null);
  protected readonly partesDoItem = PARTES_DO_ITEM;
  protected readonly opcoesDeUnidade = signal<readonly OpcaoDeLista[]>([]);
  private readonly siglaDaUnidade = new Map<string, string>();
  protected readonly fConcentracao = new FormControl('', { nonNullable: true });
  protected readonly fUnidade = new FormControl('', { nonNullable: true });
  protected readonly fPercentual = new FormControl('', { nonNullable: true });
  protected readonly fParte = new FormControl('nucleo', { nonNullable: true });
  protected readonly itensDaFormula = computed(() => this.estrutura().filter((e) => e.naFormula));
  protected readonly itensDaEstrutura = computed(() =>
    this.estrutura().filter((e) => e.naEstrutura),
  );
  /** Só conveniência: quem confere a soma (98 % a 102 %) é o banco. */
  protected readonly somaDosPercentuais = computed(() => {
    const soma = this.itensDaFormula().reduce(
      (t, e) => t + (Number(e.percentual.replace(',', '.')) || 0),
      0,
    );
    return Math.round(soma * 1000) / 1000;
  });
  protected readonly somaFora = computed(() => {
    const soma = this.somaDosPercentuais();
    return soma < 98 || soma > 102;
  });
  /** Código e descrição já digitados na aba Geral: a estrutura é deste produto. */
  protected readonly produtoDaEstrutura = computed(() => {
    this.versao();
    const cod = this.c('codigo').value.trim();
    const desc = this.c('descricao').value.trim();
    return cod || desc
      ? `${cod} · ${desc}`.replace(/^ · | · $/g, '')
      : 'informe o código e a descrição na aba Geral';
  });
  protected readonly resultadosDaBusca = computed(() => {
    this.termos();
    const cod = this.buscaCodigo.value.trim().toLowerCase();
    const desc = this.buscaDescricao.value.trim().toLowerCase();
    const todos = this.itensCadastrados().filter(
      (i) => i.codigo.toLowerCase().includes(cod) && i.descricao.toLowerCase().includes(desc),
    );
    return { itens: todos.slice(0, 8), total: todos.length };
  });
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly formMotivo = new FormGroup({ motivo: this.motivo });

  protected readonly erro = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly trabalhando = signal(false);
  protected readonly confirmando = signal(false);
  protected readonly editando = computed(() => this.registro() !== null);
  protected readonly duplicando = signal(false);
  protected readonly pendencias = signal<PendenciasDoProduto | null>(null);
  protected readonly podeDuplicar = computed(
    () => this.editando() && this.sessao.pode('cadastros.materiais', 'incluir'),
  );
  protected readonly codigoNovo = new FormControl('', { nonNullable: true });
  protected readonly descricaoNova = new FormControl('', { nonNullable: true });
  protected readonly formDuplicar = new FormGroup({
    codigo: this.codigoNovo,
    descricao: this.descricaoNova,
  });

  private readonly tipo = signal('');
  protected readonly tipoAtual = this.tipo.asReadonly();
  protected readonly tipoComFormula = computed(() => COM_FORMULA.has(this.tipo()));
  private readonly opcoesDeApoio = signal<Record<string, OpcaoDeLista[]>>({});
  private readonly pessoas = signal<{ id: string; nome: string; tipos: string[] }[]>([]);
  private readonly versao = signal(0);
  private inicial = '';

  protected readonly extensao = computed(() => extensaoDoTipo(this.tipo()));
  /** A aba Medicamento mostra sempre os campos de medicamento (a regra de quando aparece fica para depois). */
  protected readonly extensaoDaAba = computed(() => extensaoDoTipo('produto_acabado'));
  protected readonly medicamentoGrava = computed(
    () => this.extensao()?.tabela === 'materiais_medicamento',
  );
  /** Insumo e embalagem têm dados próprios: aparecem numa aba à parte, só quando o tipo é um deles. */
  protected readonly extensaoDoOutroTipo = computed(() => {
    const e = this.extensao();
    return e && e.tabela !== 'materiais_medicamento' ? e : null;
  });
  /** A fórmula só existe depois do produto gravado (ela precisa do código do produto) e para quem pode consultá-la. */
  protected readonly comFormula = computed(
    () =>
      this.editando() &&
      COM_FORMULA.has(this.tipo()) &&
      this.sessao.pode('principal.composicao', 'consultar'),
  );
  protected readonly idDoProduto = computed(() => {
    const r = this.registro();
    return r ? texto(r['id']) : null;
  });
  protected readonly abasVisiveis = computed(() => {
    const novo = !this.editando();
    return ABAS.filter((a) => {
      // produto já gravado: estrutura e fórmula seguem juntas na composição versionada
      if (a.id === 'estrutura') return novo;
      if (a.id === 'dadosdotipo') return this.extensaoDoOutroTipo() !== null;
      return true;
    }).map((a) => {
      if (a.id === 'dadosdotipo') return { ...a, rotulo: this.extensaoDoOutroTipo()?.titulo ?? '' };
      if (a.id === 'formula' && novo) return { ...a, rotulo: 'Fórmula' };
      return a;
    });
  });
  protected readonly camposDaAba = computed<readonly CampoDoMaterial[]>(() => {
    switch (this.aba()) {
      case 'geral':
        return GERAL;
      case 'controles':
        return CONTROLES;
      case 'armazenagem':
        return ARMAZENAGEM;
      case 'extensao':
        return this.extensaoDaAba()?.campos ?? [];
      case 'dadosdotipo':
        return this.extensaoDoOutroTipo()?.campos ?? [];
      default:
        return [];
    }
  });

  private todosOsCampos(): readonly CampoDoMaterial[] {
    return [...GERAL, ...CONTROLES, ...ARMAZENAGEM, ...INSUMO, ...MEDICAMENTO, ...EMBALAGEM];
  }

  protected readonly mudancas = computed(() => {
    this.versao();
    const lista: string[] = [];
    const ini = this.inicial ? (JSON.parse(this.inicial) as Record<string, unknown>) : {};
    const atual = this.fotografia() as Record<string, unknown>;
    const campos = [...GERAL, ...CONTROLES, ...ARMAZENAGEM, ...(this.extensao()?.campos ?? [])];
    for (const campo of campos) {
      const antes = (ini['campos'] as Linha | undefined)?.[campo.nome];
      if (JSON.stringify(antes) !== JSON.stringify((atual['campos'] as Linha)[campo.nome])) {
        lista.push(`${campo.rotulo} mudou`);
      }
    }
    if (JSON.stringify(ini['fornecedores']) !== JSON.stringify(atual['fornecedores'])) {
      lista.push('Fornecedores e fabricantes mudaram');
    }
    if (JSON.stringify(ini['codigos']) !== JSON.stringify(atual['codigos'])) {
      lista.push('Códigos externos mudaram');
    }
    return lista;
  });

  ngOnInit(): void {
    for (const campo of this.todosOsCampos()) {
      this.formulario.addControl(
        campo.nome,
        new FormControl(campo.padrao ?? (campo.tipo === 'simnao' ? 'false' : ''), {
          nonNullable: true,
        }),
      );
    }
    void this.carregar();
    void this.carregarItensDaEstrutura();
    // a lista aparece e se atualiza enquanto digita
    for (const c of [this.buscaCodigo, this.buscaDescricao]) {
      c.valueChanges.subscribe(() => {
        if (this.preenchendoBusca) return;
        this.itemEscolhido.set(null);
        this.listaAberta.set(true);
        this.termos.update((v) => v + 1);
      });
    }
  }

  private async carregarItensDaEstrutura(): Promise<void> {
    try {
      const [mats, unidades] = await Promise.all([
        this.consulta.linhas('materiais', 'id,codigo,descricao,tipo,unidade_id,dcb', {
          onde: { situacao: 'ativo' },
          ordenarPor: 'codigo',
        }),
        this.consulta.linhas('unidades_medida', 'id,sigla', { onde: { situacao: 'ativo' } }),
      ]);
      const sigla = new Map(unidades.map((u) => [texto(u['id']), texto(u['sigla'])]));
      // só conveniência da busca: quem confere os tipos é o banco
      this.itensCadastrados.set(
        mats
          .filter((m) => m['tipo'] !== 'produto_acabado')
          .map((m) => ({
            id: texto(m['id']),
            codigo: texto(m['codigo']),
            descricao: texto(m['descricao']),
            unidade: sigla.get(texto(m['unidade_id'])) ?? '',
            tipo: texto(m['tipo']),
            dcb: texto(m['dcb']),
          })),
      );
      this.opcoesDeUnidade.set(
        unidades.map((u) => ({ valor: texto(u['id']), rotulo: texto(u['sigla']) })),
      );
      for (const o of this.opcoesDeUnidade()) this.siglaDaUnidade.set(o.valor, o.rotulo);
    } catch {
      this.itensCadastrados.set([]);
    }
  }

  /** Mostra a lista de itens que combinam com o código e a descrição digitados (Enter também pesquisa). */
  protected pesquisarItem(evento?: Event): void {
    evento?.preventDefault();
    this.listaAberta.set(true);
    this.termos.update((v) => v + 1);
  }

  protected escolherItem(item: ItemPesquisado): void {
    this.preenchendoBusca = true;
    this.buscaCodigo.setValue(item.codigo);
    this.buscaDescricao.setValue(item.descricao);
    this.preenchendoBusca = false;
    this.itemEscolhido.set(item);
    this.listaAberta.set(false);
    this.erroDaEstrutura.set(null);
  }

  private mesclar(item: ItemPesquisado, parcial: Partial<ItemDaEstrutura>): void {
    this.estrutura.update((l) => {
      if (l.some((x) => x.item === item.id))
        return l.map((x) => (x.item === item.id ? { ...x, ...parcial } : x));
      return [
        ...l,
        {
          item: item.id,
          rotulo: `${item.codigo} · ${item.descricao}`,
          unidade: item.unidade,
          tipo: item.tipo,
          dcb: item.dcb,
          naFormula: false,
          naEstrutura: false,
          quantidade: '',
          perda: '',
          concentracao: '',
          concUnidade: '',
          concSigla: '',
          percentual: '',
          parte: 'nucleo',
          ...parcial,
        },
      ];
    });
  }

  private limparBusca(): void {
    this.itemEscolhido.set(null);
    this.listaAberta.set(false);
    this.preenchendoBusca = true;
    for (const c of [this.buscaCodigo, this.buscaDescricao]) c.setValue('');
    this.preenchendoBusca = false;
  }

  protected incluirNaFormula(): void {
    const item = this.itemEscolhido();
    if (!item) {
      this.erroDaEstrutura.set('Pesquise o item pelo código ou pela descrição e clique em Usar.');
      return;
    }
    const ativo = item.tipo === 'insumo_ativo';
    const conc = this.fConcentracao.value.trim();
    const unidade = this.fUnidade.value;
    if (!this.fPercentual.value.trim()) {
      this.erroDaEstrutura.set('Informe o percentual do item.');
      return;
    }
    if (ativo && (!conc || !unidade)) {
      this.erroDaEstrutura.set('Informe a concentração e a unidade da substância ativa.');
      return;
    }
    if (!ativo && (conc || unidade)) {
      this.erroDaEstrutura.set('A concentração só se informa para substância ativa.');
      return;
    }
    this.erroDaEstrutura.set(null);
    this.mesclar(item, {
      naFormula: true,
      concentracao: conc,
      concUnidade: unidade,
      concSigla: this.siglaDaUnidade.get(unidade) ?? '',
      percentual: this.fPercentual.value.trim(),
      parte: this.fParte.value,
    });
    this.limparBusca();
    for (const c of [this.fConcentracao, this.fUnidade, this.fPercentual]) c.setValue('');
    this.fParte.setValue('nucleo');
  }

  protected incluirItemDaEstrutura(): void {
    const escolhido = this.itemEscolhido();
    if (!escolhido) {
      this.erroDaEstrutura.set('Pesquise o item pelo código ou pela descrição e clique em Usar.');
      return;
    }
    if (
      !this.novaQtd.value.trim() ||
      !this.estBase.value.trim() ||
      !this.estRendMin.value.trim() ||
      !this.estRendMax.value.trim()
    ) {
      this.erroDaEstrutura.set(
        'Informe a quantidade do item, a quantidade-base e os rendimentos mínimo e máximo.',
      );
      return;
    }
    this.erroDaEstrutura.set(null);
    this.mesclar(escolhido, {
      naEstrutura: true,
      quantidade: this.novaQtd.value.trim(),
      perda: this.novaPerda.value.trim(),
    });
    this.limparBusca();
    for (const c of [this.novaQtd, this.novaPerda]) c.setValue('');
  }

  protected tirarDaFormula(item: string): void {
    this.estrutura.update((l) =>
      l
        .map((x) =>
          x.item === item
            ? {
                ...x,
                naFormula: false,
                concentracao: '',
                concUnidade: '',
                concSigla: '',
                percentual: '',
                parte: 'nucleo',
              }
            : x,
        )
        .filter((x) => x.naFormula || x.naEstrutura),
    );
  }

  protected tirarDaEstrutura(item: string): void {
    this.estrutura.update((l) =>
      l
        .map((x) => (x.item === item ? { ...x, naEstrutura: false, quantidade: '', perda: '' } : x))
        .filter((x) => x.naFormula || x.naEstrutura),
    );
  }

  private estruturaParaGravar(): Record<string, Json> | null {
    if (this.registro() !== null || this.estrutura().length === 0) return null;
    const n = (t: string): number | null => {
      const v = t.trim().replace(',', '.');
      return v === '' || Number.isNaN(Number(v)) ? null : Number(v);
    };
    return {
      quantidade_base: n(this.estBase.value),
      rendimento_min: n(this.estRendMin.value),
      rendimento_max: n(this.estRendMax.value),
      itens: this.estrutura().map((e) => ({
        item: e.item,
        quantidade: n(e.quantidade),
        perda: n(e.perda),
        concentracao: n(e.concentracao),
        concentracao_unidade: e.concUnidade || null,
        percentual: n(e.percentual),
        parte: e.parte,
      })),
    };
  }

  private async carregar(): Promise<void> {
    const r = this.registro();
    await this.carregarApoios();
    if (r) {
      for (const campo of [...GERAL, ...CONTROLES, ...ARMAZENAGEM]) {
        this.c(campo.nome).setValue(texto(r[campo.nome]));
      }
      this.tipo.set(texto(r['tipo']));
      await this.carregarListasDeApoio([...GERAL, ...CONTROLES, ...ARMAZENAGEM], r);
      const id = texto(r['id']);
      try {
        const ext = extensaoDoTipo(this.tipo());
        if (ext) {
          const linhas = await this.consulta.linhas(ext.tabela, '*', {
            onde: { material_id: id, situacao: 'ativo' },
          });
          const dados = linhas[0];
          if (dados) {
            for (const campo of ext.campos)
              this.c(campo.nome).setValue(paraControle(dados[campo.nome]));
          }
          await this.carregarListasDeApoio(ext.campos, dados ?? {});
        }
        const forn = await this.consulta.linhas(
          'materiais_fornecedores',
          'id,pessoa_juridica_id,papel,codigo_no_fornecedor',
          { onde: { material_id: id, situacao: 'ativo' }, ordenarPor: 'criado_em' },
        );
        for (const f of forn) this.fornecedores.push(this.novoFornecedor(f));
        const alm = await this.consulta.linhas('material_almoxarifados', 'almoxarifado_id', {
          onde: { material_id: id, situacao: 'ativo' },
        });
        this.c('almoxarifados_permitidos').setValue(
          alm.map((a) => texto(a['almoxarifado_id'])).join(','),
        );
        const cods = await this.consulta.linhas('material_codigos_externos', 'sistema,codigo', {
          onde: { material_id: id, situacao: 'ativo' },
          ordenarPor: 'criado_em',
        });
        for (const c of cods) this.codigos.push(this.novoCodigo(c));
      } catch (e) {
        this.erro.set(mensagemDeErro(e));
      }
    }
    if (!r) await this.carregarListasDeApoio(this.todosOsCampos(), {});
    else await this.carregarListasDeApoio(MEDICAMENTO, {});
    if (r) void this.carregarPendencias(texto(r['id']));
    this.c('tipo').valueChanges.subscribe((v) => this.tipo.set(v));
    this.inicial = JSON.stringify(this.fotografia());
    this.formulario.valueChanges.subscribe(() => this.versao.update((v) => v + 1));
    this.fornecedores.valueChanges.subscribe(() => this.versao.update((v) => v + 1));
    this.codigos.valueChanges.subscribe(() => this.versao.update((v) => v + 1));
  }

  /** Listas de escolha: só os registros ativos (mais o que já estava gravado, que o banco aceita). */
  private async carregarApoios(): Promise<void> {
    const mapa: Record<string, OpcaoDeLista[]> = {};
    const referencias = this.todosOsCampos().filter((c) => c.ref);
    for (const campo of referencias) {
      if (!campo.ref) continue;
      try {
        const linhas = await this.consulta.linhas(campo.ref.tabela, `id,${campo.ref.rotulo}`, {
          onde: { situacao: 'ativo' },
          ordenarPor: campo.ref.rotulo,
        });
        mapa[campo.nome] = linhas.map((l) => ({
          valor: texto(l['id']),
          rotulo: texto(l[campo.ref?.rotulo ?? '']),
        }));
      } catch (e) {
        this.erro.set(mensagemDeErro(e));
      }
    }
    this.opcoesDeApoio.set(mapa);
    try {
      const pj = await this.consulta.linhas('pessoas_juridicas', 'id,razao_social,tipos', {
        onde: { situacao: 'ativo' },
        ordenarPor: 'razao_social',
      });
      this.pessoas.set(
        pj.map((l) => ({
          id: texto(l['id']),
          nome: texto(l['razao_social']),
          tipos: Array.isArray(l['tipos']) ? (l['tipos'] as string[]) : [],
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  /** Valores ativos das listas de apoio; o valor já gravado reaparece mesmo se foi inativado depois. */
  private async carregarListasDeApoio(
    campos: readonly CampoDoMaterial[],
    gravado: Linha,
  ): Promise<void> {
    const mapa = { ...this.opcoesDeApoio() };
    for (const campo of campos.filter((c) => c.lista)) {
      if (!campo.lista) continue;
      try {
        const ja = paraControle(gravado[campo.nome])
          .split(',')
          .filter((x) => x !== '');
        const buscar = async (incluir: string | null): Promise<ListaDoBanco[]> =>
          this.banco.rpc('valores_ativos_da_lista', {
            p_lista: campo.lista ?? '',
            p_incluir: incluir as unknown as string,
          });
        let valores = await buscar(ja[0] ?? null);
        for (const id of ja.slice(1)) {
          if (!valores.some((v) => v.id === id))
            valores = [...valores, ...(await buscar(id)).filter((v) => v.id === id)];
        }
        mapa[campo.nome] = valores.map((v) => ({
          valor: v.id ?? '',
          rotulo: `${v.nome ?? ''}${v.ativo === false ? ' (inativo)' : ''}`,
        }));
      } catch (e) {
        this.erro.set(mensagemDeErro(e));
      }
    }
    this.opcoesDeApoio.set(mapa);
  }

  private async carregarPendencias(id: string): Promise<void> {
    try {
      const r = (await this.banco.rpc('pendencias_do_produto', {
        p_id: id,
      })) as unknown as Partial<PendenciasDoProduto> | null;
      this.pendencias.set({
        bloqueiam: r?.bloqueiam ?? [],
        avisos: r?.avisos ?? [],
        origem: r?.origem ?? null,
      });
    } catch {
      this.pendencias.set(null); // o aviso é só uma ajuda: a falta dele não impede o cadastro
    }
  }

  protected abrirDuplicar(): void {
    this.codigoNovo.setValue('');
    this.descricaoNova.setValue('');
    this.erroDaJanela.set(null);
    this.duplicando.set(true);
  }

  protected fecharDuplicar(): void {
    this.duplicando.set(false);
  }

  protected async duplicar(): Promise<void> {
    const atual = this.registro();
    if (!atual || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const id = await this.banco.rpc('duplicar_material', {
        p_origem: texto(atual['id']),
        p_codigo: this.codigoNovo.value,
        p_descricao: this.descricaoNova.value,
      });
      this.duplicando.set(false);
      this.aoSalvar()({ id: texto(id), alteracao: false });
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  /** Enter num campo da fórmula não pode gravar o cadastro do produto (o botão continua funcionando). */
  protected impedirEnvio(evento: Event): void {
    if ((evento.target as HTMLElement).tagName === 'INPUT') evento.preventDefault();
  }

  protected marcado(nome: string, valor: string): boolean {
    this.versao();
    return this.c(nome).value.split(',').includes(valor);
  }

  protected alternar(nome: string, valor: string): void {
    const atuais = this.c(nome)
      .value.split(',')
      .filter((x) => x !== '');
    const novos = atuais.includes(valor) ? atuais.filter((x) => x !== valor) : [...atuais, valor];
    this.c(nome).setValue(novos.join(','));
  }

  protected c(nome: string): FormControl<string> {
    return this.formulario.get(nome) as FormControl<string>;
  }

  protected g(grupo: GrupoDeTexto, nome: string): FormControl<string> {
    return grupo.get(nome) as FormControl<string>;
  }

  protected tipoDoCampo(campo: CampoDoMaterial): 'text' | 'date' | 'lista' | 'textolongo' {
    if (campo.tipo === 'data') return 'date';
    if (campo.tipo === 'textolongo') return 'textolongo';
    if (campo.tipo === 'lista' || campo.tipo === 'simnao') return 'lista';
    return 'text';
  }

  protected opcoesDe(campo: CampoDoMaterial): readonly OpcaoDeLista[] {
    if (campo.tipo === 'simnao') return SIM_NAO;
    if (campo.ref || campo.lista) return this.opcoesDeApoio()[campo.nome] ?? [];
    return campo.opcoes ?? [];
  }

  // ---- fornecedores ----
  protected pessoasDoPapel(papel: string): OpcaoDeLista[] {
    return this.pessoas()
      .filter((p) => !papel || p.tipos.includes(papel))
      .map((p) => ({ valor: p.id, rotulo: p.nome }));
  }

  private novoFornecedor(valores: Linha): GrupoDeTexto {
    return new FormGroup<Record<string, FormControl<string>>>({
      id: new FormControl(texto(valores['id']), { nonNullable: true }),
      papel: new FormControl(texto(valores['papel']) || 'fornecedor', { nonNullable: true }),
      pessoa_juridica_id: new FormControl(texto(valores['pessoa_juridica_id']), {
        nonNullable: true,
      }),
      codigo_no_fornecedor: new FormControl(texto(valores['codigo_no_fornecedor']), {
        nonNullable: true,
      }),
    });
  }

  protected acrescentarCodigo(): void {
    this.codigos.push(this.novoCodigo({}));
  }

  protected tirarCodigo(i: number): void {
    this.codigos.removeAt(i);
  }

  private novoCodigo(valores: Linha): GrupoDeTexto {
    return new FormGroup<Record<string, FormControl<string>>>({
      sistema: new FormControl(texto(valores['sistema']), { nonNullable: true }),
      codigo: new FormControl(texto(valores['codigo']), { nonNullable: true }),
    });
  }

  private itensDeCodigo(): Record<string, string>[] {
    return this.codigos.controls.map((grupo) => ({
      sistema: (grupo.controls['sistema']?.value ?? '').trim(),
      codigo: (grupo.controls['codigo']?.value ?? '').trim(),
    }));
  }

  protected acrescentarFornecedor(): void {
    this.fornecedores.push(this.novoFornecedor({}));
  }

  protected tirarFornecedor(i: number): void {
    this.fornecedores.removeAt(i);
  }

  // ---- salvar ----
  private valorDoCampo(campo: CampoDoMaterial): string | boolean | number | string[] | null {
    const bruto = this.c(campo.nome).value.trim();
    if (campo.tipo === 'simnao') return bruto === 'true'; // sim/não nunca vai vazio: o banco tem padrão
    if (campo.tipo === 'multipla') return bruto === '' ? [] : bruto.split(',');
    if (bruto === '') {
      // o banco recusa vazio em campo de lista, número e data; nulo deixa a regra dele falar
      const novo = campo.lista !== undefined || campo.tipo === 'numero' || campo.tipo === 'data';
      return campo.obrigatorio && !novo ? '' : null;
    }
    if (campo.tipo === 'numero') {
      const n = Number(bruto.replace(',', '.'));
      return Number.isNaN(n) ? bruto : n;
    }
    return bruto;
  }

  private objeto(
    campos: readonly CampoDoMaterial[],
  ): Record<string, string | boolean | number | string[] | null> {
    return Object.fromEntries(campos.map((campo) => [campo.nome, this.valorDoCampo(campo)]));
  }

  private itensDeFornecedor(): Record<string, string>[] {
    return this.fornecedores.controls.map((grupo) => {
      const item: Record<string, string> = {};
      const id = grupo.controls['id']?.value ?? '';
      if (id) item['id'] = id;
      else {
        item['pessoa_juridica_id'] = grupo.controls['pessoa_juridica_id']?.value ?? '';
        item['papel'] = grupo.controls['papel']?.value ?? '';
      }
      item['codigo_no_fornecedor'] = (grupo.controls['codigo_no_fornecedor']?.value ?? '').trim();
      return item;
    });
  }

  private fotografia(): {
    campos: Linha;
    fornecedores: Record<string, string>[];
    codigos: Record<string, string>[];
  } {
    const ext = this.extensao()?.campos ?? [];
    return {
      campos: this.objeto([...GERAL, ...CONTROLES, ...ARMAZENAGEM, ...ext]),
      fornecedores: this.itensDeFornecedor(),
      codigos: this.itensDeCodigo(),
    };
  }

  protected pedirSalvar(): void {
    if (this.trabalhando()) return;
    this.erro.set(null);
    if (this.editando()) {
      if (this.mudancas().length === 0) {
        this.mostrarErro('Nada mudou. Altere algum campo ou cancele.');
        return;
      }
      this.erroDaJanela.set(null);
      this.confirmando.set(true);
      return;
    }
    void this.gravar();
  }

  protected fecharConfirmacao(): void {
    this.confirmando.set(false);
  }

  protected confirmar(): void {
    this.motivo.markAsTouched();
    if (this.motivo.value.trim().length < 5) {
      this.erroDaJanela.set('Informe o motivo da alteração (pelo menos 5 caracteres).');
      return;
    }
    void this.gravar();
  }

  private async gravar(): Promise<void> {
    if (this.trabalhando()) return;
    const atual = this.registro();
    // só conveniência: o banco confere as quantidades de toda composição
    if (!atual && this.estrutura().some((e) => !e.naEstrutura)) {
      this.aba.set('estrutura');
      this.erroDaEstrutura.set('Informe a quantidade dos itens da fórmula na aba Estrutura.');
      return;
    }
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const ext = this.extensao();
      const id = await this.banco.rpc('salvar_material', {
        p_id: (atual ? texto(atual['id']) : null) as unknown as string, // nulo = inclusão (o banco aceita)
        p_dados: {
          ...this.objeto([...GERAL, ...CONTROLES, ...ARMAZENAGEM]),
          codigos_externos: this.itensDeCodigo(),
          ...(this.estruturaParaGravar() ? { estrutura: this.estruturaParaGravar() } : {}),
        },
        p_extensao: ext ? this.objeto(ext.campos) : null,
        p_fornecedores: this.itensDeFornecedor(),
        p_motivo: (atual ? this.motivo.value : null) as unknown as string,
      });
      this.confirmando.set(false);
      this.aoSalvar()({ id: texto(id), alteracao: atual !== null });
    } catch (e) {
      // o motivo digitado fica guardado; a recusa do banco aparece no alto
      this.confirmando.set(false);
      this.mostrarErro(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  private mostrarErro(mensagem: string): void {
    this.erro.set(mensagem);
    setTimeout(() => this.documento.getElementById('erro-material')?.focus(), 0);
  }
}
