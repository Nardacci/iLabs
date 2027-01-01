import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { baixarArquivo, gerarCsv } from '../compartilhado/dados/csv';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

const TAMANHO = 20;
const COM_COMPOSICAO = new Set(['produto_acabado', 'produto_intermediario']);
const SIM_NAO: readonly OpcaoDeLista[] = [
  { valor: 'false', rotulo: 'Não' },
  { valor: 'true', rotulo: 'Sim' },
];

interface Composicao {
  id: string;
  numero: string;
  versaoComposicao: number;
  materialId: string;
  produto: string;
  situacao: string;
  versao: number;
  itens: number;
}
interface Passo {
  em: string;
  de: string | null;
  para: string;
  motivo: string | null;
  assinada: boolean;
  quem: string;
}
interface ItemDaLista {
  ordem: number;
  item: string;
  unidade: string;
  quantidade: number;
  perdaPct: number;
  inativo: boolean;
  concentracao: string;
  percentual: string;
  parte: string;
  perdeNoProcesso: boolean;
  excesso: number;
  corrigePorTeor: boolean;
  itemId: string;
}
interface Conferencia {
  usaPercentual: boolean;
  soma: number;
  dentroDaFaixa: boolean;
  justificativa: string;
}
interface LinhaDoForm {
  chave: number;
  item: FormControl<string>;
  quantidade: FormControl<string>;
  perda: FormControl<string>;
  observacao: FormControl<string>;
  concentracao: FormControl<string>;
  unidadeConcentracao: FormControl<string>;
  percentual: FormControl<string>;
  parte: FormControl<string>;
  perdeNoProcesso: FormControl<string>;
  excesso: FormControl<string>;
  justificativaExcesso: FormControl<string>;
  corrigePorTeor: FormControl<string>;
}
interface Necessidade {
  material: string;
  unidade: string;
  quantidade: number;
  aviso: string;
}
interface Uso {
  numero: string;
  versao: number;
  situacao: string;
  produto: string;
  quantidade: number;
  unidade: string;
}
type Detalhe = Record<string, unknown>;

const SITUACOES: readonly OpcaoDeLista[] = [
  { valor: 'rascunho', rotulo: 'Rascunho' },
  { valor: 'em_aprovacao', rotulo: 'Em aprovação' },
  { valor: 'vigente', rotulo: 'Vigente' },
  { valor: 'substituida', rotulo: 'Substituída' },
  { valor: 'descartada', rotulo: 'Descartada' },
];
const PARTES: readonly OpcaoDeLista[] = [
  { valor: 'nucleo', rotulo: 'Núcleo' },
  { valor: 'revestimento', rotulo: 'Revestimento' },
];
const ROTULO_PARTE = new Map(PARTES.map((p) => [p.valor, p.rotulo]));

const ROTULO_SITUACAO = new Map(SITUACOES.map((s) => [s.valor, s.rotulo]));

function texto(v: unknown): string {
  return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
}

/** Número digitado, ou null quando em branco ou inválido: nunca vira zero, o banco recusa. */
function numero(texto: string): number {
  const t = texto.trim().replace(',', '.');
  return (t === '' || Number.isNaN(Number(t)) ? null : Number(t)) as unknown as number;
}

/**
 * Composição do produto (AR-MAT-02): a fórmula do produto acabado ou intermediário, com versão aprovada.
 * A tela coleta e mostra; o banco confere tipos, quantidades, ciclos, a versão, a assinatura e a segunda pessoa.
 */
@Component({
  selector: 'il-composicoes',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      @if (produtoId()) {
        <h2>Estrutura e fórmula</h2>
      } @else {
        <h1>Composição do produto</h1>
      }
      @if (sessao.pode('principal.composicao', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirForm(null)">Nova composição</button>
      }
      @if (!produtoId() && sessao.pode('principal.composicao', 'imprimir')) {
        <button
          type="button"
          class="btn nao-imprimir"
          [disabled]="exportando()"
          (click)="exportar()"
        >
          Exportar lista
        </button>
      }
    </div>
    <section class="panel">
      <p class="sub">
        A composição é a fórmula do produto acabado ou intermediário: o que entra, em que
        quantidade, com que perda. Só vale depois de aprovada com assinatura por outra pessoa. Para
        mudar uma composição em vigor, crie uma nova versão: a anterior fica guardada.
      </p>
      @if (!produtoId()) {
        <div class="barra">
          <il-campo
            rotulo="Situação"
            tipo="lista"
            [opcoes]="situacoes"
            [controle]="filtroSituacao"
          />
          <il-campo rotulo="Buscar (produto, número)" [controle]="busca" />
        </div>
      }
      @if (aviso(); as texto) {
        <p class="msg ok" role="status">{{ texto }}</p>
      }
      @if (erro(); as texto) {
        <p class="msg bad" role="alert">{{ texto }}</p>
      }
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (linhas().length === 0) {
        <p class="msg" role="status">Nenhuma composição encontrada.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Composições
          </caption>
          <thead>
            <tr>
              <th scope="col">Número</th>
              <th scope="col">Versão</th>
              <th scope="col">Produto</th>
              <th scope="col">Itens</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (c of linhas(); track c.id) {
              <tr>
                <td>{{ c.numero }}</td>
                <td>{{ c.versaoComposicao }}</td>
                <td>{{ c.produto }}</td>
                <td>{{ c.itens }}</td>
                <td>
                  <span class="pill" [class.warn]="c.situacao === 'em_aprovacao'">{{
                    rotuloSituacao(c.situacao)
                  }}</span>
                </td>
                <td class="acoes">
                  <button type="button" class="btn" (click)="abrirDetalhe(c)">Abrir</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        <div class="barra">
          <span>{{ total() }} composição(ões)</span>
          <button
            type="button"
            class="btn"
            [disabled]="pagina() === 0"
            (click)="irParaPagina(pagina() - 1)"
          >
            Anterior
          </button>
          <button
            type="button"
            class="btn"
            [disabled]="(pagina() + 1) * tamanho >= total()"
            (click)="irParaPagina(pagina() + 1)"
          >
            Próxima
          </button>
        </div>
      }
    </section>

    @if (formAberto()) {
      <il-janela
        [titulo]="editando() ? 'Editar composição em rascunho' : 'Nova composição'"
        (fechar)="formAberto.set(false)"
      >
        @if (!editando() && !produtoId()) {
          <il-campo
            rotulo="Produto (acabado ou intermediário)"
            tipo="lista"
            [opcoes]="produtos()"
            [controle]="produto"
            [obrigatorio]="true"
          />
        }
        <il-campo
          rotulo="Quantidade-base (na unidade do produto)"
          modo="decimal"
          [controle]="quantidadeBase"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Rendimento esperado, mínimo (%)"
          modo="decimal"
          [controle]="rendimentoMin"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Rendimento esperado, máximo (%)"
          modo="decimal"
          [controle]="rendimentoMax"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Referência da mudança aprovada (opcional)"
          [controle]="referencia"
          [maximo]="80"
        />
        <h2>Itens</h2>
        @for (l of itensDoForm(); track l.chave; let i = $index) {
          <fieldset class="barra">
            <legend>Item {{ i + 1 }}</legend>
            <il-campo
              rotulo="Produto do item"
              tipo="lista"
              [opcoes]="itensPossiveis()"
              [controle]="l.item"
              [obrigatorio]="true"
            />
            <il-campo
              rotulo="Quantidade para a quantidade-base"
              modo="decimal"
              [controle]="l.quantidade"
              [obrigatorio]="true"
            />
            <il-campo rotulo="Perda prevista (%)" modo="decimal" [controle]="l.perda" />
            <il-campo rotulo="Parte" tipo="lista" [opcoes]="partes" [controle]="l.parte" />
            <il-campo rotulo="Percentual (%)" modo="decimal" [controle]="l.percentual" />
            <il-campo
              rotulo="Concentração do ativo (valor)"
              modo="decimal"
              [controle]="l.concentracao"
            />
            <il-campo
              rotulo="Unidade da concentração"
              tipo="lista"
              [opcoes]="unidades()"
              [controle]="l.unidadeConcentracao"
            />
            <il-campo
              rotulo="Perde-se no processo (solvente, água que evapora)"
              tipo="lista"
              [opcoes]="simNao"
              [controle]="l.perdeNoProcesso"
            />
            <il-campo
              rotulo="Excesso do ativo (%)"
              modo="decimal"
              [controle]="l.excesso"
              dica="Quantidade extra para compensar perda prevista até o fim da validade. Exige justificativa."
            />
            <il-campo
              rotulo="Justificativa do excesso"
              [controle]="l.justificativaExcesso"
              [maximo]="300"
            />
            <il-campo
              rotulo="Corrigir pelo teor do ativo"
              tipo="lista"
              [opcoes]="simNao"
              [controle]="l.corrigePorTeor"
            />
            <il-campo rotulo="Observação" [controle]="l.observacao" [maximo]="200" />
            <button type="button" class="btn" (click)="removerItem(l.chave)">Remover item</button>
          </fieldset>
        }
        <div class="acoes">
          <button type="button" class="btn" (click)="adicionarItem()">Adicionar item</button>
        </div>
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="salvar()">
            Salvar rascunho
          </button>
          <button type="button" class="btn" (click)="formAberto.set(false)">Cancelar</button>
        </div>
      </il-janela>
    }

    @if (aberta(); as c) {
      <il-janela
        [titulo]="'Composição ' + c.numero + ' · versão ' + c.versaoComposicao"
        (fechar)="aberta.set(null)"
      >
        <p class="sub">
          {{ c.produto }} · <strong>{{ rotuloSituacao(c.situacao) }}</strong>
        </p>
        @if (detalhe(); as d) {
          <p class="sub">
            Quantidade-base {{ d['quantidade_base'] }} {{ d['unidade'] }} · rendimento esperado
            {{ d['rendimento_min_pct'] }} a {{ d['rendimento_max_pct'] }} % · elaborada por
            {{ d['elaborado_por_nome'] }}
            @if (d['aprovado_por_nome']) {
              · aprovada por {{ d['aprovado_por_nome'] }}
            }
            @if (d['versao_origem']) {
              · a partir da versão {{ d['versao_origem'] }}: {{ d['motivo_versao'] }}
            }
            @if (d['referencia_mudanca']) {
              · mudança {{ d['referencia_mudanca'] }}
            }
          </p>
        }
        <table class="tabela">
          <caption class="visually-hidden">
            Itens da composição
          </caption>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Item</th>
              <th scope="col">Quantidade</th>
              <th scope="col">Perda (%)</th>
              <th scope="col">Parte</th>
              <th scope="col">Percentual (%)</th>
              <th scope="col">Concentração</th>
              <th scope="col">Ajustes</th>
            </tr>
          </thead>
          <tbody>
            @for (i of itensDoDetalhe(); track i.ordem) {
              <tr>
                <td>{{ i.ordem }}</td>
                <td>
                  {{ i.item }}
                  @if (i.inativo) {
                    <span class="pill warn">inativo</span>
                  }
                </td>
                <td>{{ i.quantidade }} {{ i.unidade }}</td>
                <td>{{ i.perdaPct }}</td>
                <td>{{ rotuloParte(i.parte) }}</td>
                <td>{{ i.percentual || '—' }}</td>
                <td>{{ i.concentracao || '—' }}</td>
                <td>{{ ajustes(i) }}</td>
              </tr>
            }
          </tbody>
        </table>
        @if (conferencia(); as cf) {
          @if (cf.usaPercentual) {
            <p class="msg" [class.bad]="!cf.dentroDaFaixa" role="status">
              Soma dos percentuais: <strong>{{ cf.soma }} %</strong>
              @if (cf.dentroDaFaixa) {
                (dentro da faixa de 98 a 102 %).
              } @else {
                (fora da faixa de 98 a 102 %: para enviar, corrija os percentuais ou justifique).
              }
              @if (cf.justificativa) {
                Justificativa: {{ cf.justificativa }}
              }
            </p>
            @if (
              c.situacao === 'rascunho' &&
              !cf.dentroDaFaixa &&
              sessao.pode('principal.composicao', 'alterar')
            ) {
              <il-campo
                rotulo="Justificativa da soma (de 10 a 500 caracteres)"
                [controle]="justificativa"
                [maximo]="500"
              />
              <div class="acoes">
                <button
                  type="button"
                  class="btn"
                  [disabled]="trabalhando()"
                  (click)="justificarSoma()"
                >
                  Registrar justificativa
                </button>
              </div>
            }
          }
        }
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        @if (pedirCodigo()) {
          <il-campo
            rotulo="Código de 6 dígitos (verificação em duas etapas)"
            modo="numeric"
            [maximo]="6"
            [controle]="codigo"
          />
          <div class="acoes">
            <button
              type="button"
              class="btn primary"
              [disabled]="trabalhando()"
              (click)="confirmarCodigo()"
            >
              Confirmar código
            </button>
          </div>
        } @else {
          @if (c.situacao === 'rascunho' && sessao.pode('principal.composicao', 'alterar')) {
            <div class="acoes">
              <button type="button" class="btn" (click)="abrirForm(c)">Editar</button>
              <button
                type="button"
                class="btn primary"
                [disabled]="trabalhando()"
                (click)="enviar()"
              >
                Enviar para aprovação
              </button>
            </div>
            <il-campo rotulo="Motivo (para descartar)" [controle]="motivo" />
            <div class="acoes">
              <button type="button" class="btn" [disabled]="trabalhando()" (click)="descartar()">
                Descartar rascunho
              </button>
            </div>
          }
          @if (
            c.situacao === 'em_aprovacao' && sessao.pode('principal.composicao_aprovar', 'alterar')
          ) {
            <h2>Decisão do aprovador</h2>
            <il-campo
              rotulo="Sua senha (assinatura da aprovação)"
              tipo="password"
              autocompletar="current-password"
              [controle]="senha"
            />
            <il-campo rotulo="Motivo (para devolver)" [controle]="motivo" />
            <div class="acoes">
              <button
                type="button"
                class="btn primary"
                [disabled]="trabalhando()"
                (click)="aprovar()"
              >
                Assinar e aprovar
              </button>
              <button type="button" class="btn" [disabled]="trabalhando()" (click)="devolver()">
                Devolver ao rascunho
              </button>
            </div>
          }
          @if (c.situacao === 'vigente' && sessao.pode('principal.composicao', 'incluir')) {
            <il-campo rotulo="Motivo da nova versão" [controle]="motivo" />
            <il-campo
              rotulo="Referência da mudança aprovada (opcional)"
              [controle]="referencia"
              [maximo]="80"
            />
            <div class="acoes">
              <button type="button" class="btn" [disabled]="trabalhando()" (click)="novaVersao()">
                Criar nova versão
              </button>
            </div>
          }
        }
        @if (c.situacao === 'vigente') {
          <h2>Quanto de cada insumo para uma quantidade</h2>
          <il-campo
            rotulo="Quantidade desejada do produto"
            modo="decimal"
            [controle]="qtdDesejada"
          />
          <il-campo
            rotulo="Teor do insumo ativo (%), para os itens corrigidos pelo teor"
            modo="decimal"
            [controle]="teorDoAtivo"
            dica="Deixe em branco para considerar 100%."
          />
          <div class="acoes">
            <button type="button" class="btn" [disabled]="trabalhando()" (click)="calcular()">
              Calcular
            </button>
          </div>
          @if (necessidade().length > 0) {
            <table class="tabela">
              <caption class="visually-hidden">
                Necessidade de insumos
              </caption>
              <thead>
                <tr>
                  <th scope="col">Insumo</th>
                  <th scope="col">Quantidade (com a perda)</th>
                </tr>
              </thead>
              <tbody>
                @for (n of necessidade(); track n.material) {
                  <tr>
                    <td>{{ n.material }}</td>
                    <td>
                      {{ n.quantidade }} {{ n.unidade }}
                      @if (n.aviso) {
                        <span class="pill warn">{{ n.aviso }}</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        }
        @if (usos().length > 0) {
          <h2>Onde este produto é usado</h2>
          <ul>
            @for (u of usos(); track u.numero + u.versao) {
              <li>
                {{ u.produto }} · {{ u.numero }} versão {{ u.versao }} ({{
                  rotuloSituacao(u.situacao)
                }}) · {{ u.quantidade }} {{ u.unidade }}
              </li>
            }
          </ul>
        }
        @if (historico().length > 0) {
          <h2>Histórico</h2>
          <ul>
            @for (p of historico(); track $index) {
              <li>
                {{ p.em | date: 'dd/MM/yyyy HH:mm' }} · {{ p.quem }} ·
                {{ p.de ? rotuloSituacao(p.de) + ' → ' : '' }}{{ rotuloSituacao(p.para) }}
                @if (p.assinada) {
                  · assinada
                }
                @if (p.motivo) {
                  · {{ p.motivo }}
                }
              </li>
            }
          </ul>
        }
      </il-janela>
    }
  `,
})
export class Composicoes implements OnInit {
  /** Quando preenchido, a tela abre de dentro do cadastro do Produto e mostra só a fórmula dele. */
  readonly produtoId = input<string | null>(null);

  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);

  protected readonly tamanho = TAMANHO;
  protected readonly situacoes = SITUACOES;
  protected readonly partes = PARTES;
  protected readonly simNao = SIM_NAO;
  protected readonly unidades = signal<OpcaoDeLista[]>([]);
  protected readonly conferencia = signal<Conferencia | null>(null);
  protected readonly justificativa = new FormControl('', { nonNullable: true });
  protected readonly linhas = signal<Composicao[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly formAberto = signal(false);
  protected readonly editando = signal<Composicao | null>(null);
  protected readonly aberta = signal<Composicao | null>(null);
  protected readonly detalhe = signal<Detalhe | null>(null);
  protected readonly itensDoDetalhe = signal<ItemDaLista[]>([]);
  protected readonly historico = signal<Passo[]>([]);
  protected readonly necessidade = signal<Necessidade[]>([]);
  protected readonly usos = signal<Uso[]>([]);
  protected readonly pedirCodigo = signal(false);
  protected readonly produtos = signal<OpcaoDeLista[]>([]);
  protected readonly itensPossiveis = signal<OpcaoDeLista[]>([]);
  protected readonly itensDoForm = signal<LinhaDoForm[]>([]);

  protected readonly filtroSituacao = new FormControl('', { nonNullable: true });
  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly produto = new FormControl('', { nonNullable: true });
  protected readonly quantidadeBase = new FormControl('', { nonNullable: true });
  protected readonly rendimentoMin = new FormControl('', { nonNullable: true });
  protected readonly rendimentoMax = new FormControl('', { nonNullable: true });
  protected readonly referencia = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly codigo = new FormControl('', { nonNullable: true });
  protected readonly qtdDesejada = new FormControl('', { nonNullable: true });
  protected readonly teorDoAtivo = new FormControl('', { nonNullable: true });
  private chave = 0;

  ngOnInit(): void {
    void this.carregarApoio();
    this.filtroSituacao.valueChanges.subscribe(() => void this.carregar(0));
    this.busca.valueChanges.subscribe(() => void this.carregar(0));
    void this.carregar(0);
  }

  protected rotuloParte(p: string): string {
    return ROTULO_PARTE.get(p) ?? p;
  }

  protected rotuloSituacao(s: string): string {
    return ROTULO_SITUACAO.get(s) ?? s;
  }

  protected irParaPagina(pagina: number): void {
    void this.carregar(pagina);
  }

  private async carregar(pagina: number): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_composicoes', {
        p_situacao: this.filtroSituacao.value || undefined,
        p_busca: this.produtoId() ? undefined : this.busca.value.trim() || undefined,
        p_limite: this.produtoId() ? 100 : TAMANHO,
        p_deslocamento: pagina * TAMANHO,
      });
      this.pagina.set(pagina);
      const doProduto = this.produtoId();
      const vistas = doProduto ? linhas.filter((l) => l.material_id === doProduto) : linhas;
      this.total.set(doProduto ? vistas.length : (linhas[0]?.total ?? 0));
      this.linhas.set(
        vistas.map((l): Composicao => ({
          id: l.id ?? '',
          numero: l.numero ?? '',
          versaoComposicao: l.versao_composicao ?? 1,
          materialId: l.material_id ?? '',
          produto: l.produto ?? '',
          situacao: l.situacao ?? '',
          versao: l.versao ?? 0,
          itens: l.itens ?? 0,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  // ---- Formulário
  private async carregarApoio(): Promise<void> {
    const mats = await this.consulta.linhas('materiais', 'id,codigo,descricao,tipo', {
      onde: { situacao: 'ativo' },
      ordenarPor: 'codigo',
    });
    const opcao = (m: Record<string, unknown>): OpcaoDeLista => ({
      valor: m['id'] as string,
      rotulo: `${m['codigo'] as string} · ${m['descricao'] as string}`,
    });
    const unidades = await this.consulta.linhas('unidades_medida', 'id,sigla', {
      onde: { situacao: 'ativo' },
      ordenarPor: 'sigla',
    });
    this.unidades.set(
      unidades.map((u) => ({ valor: u['id'] as string, rotulo: u['sigla'] as string })),
    );
    // só conveniência da lista: quem confere os tipos é o banco
    this.produtos.set(mats.filter((m) => COM_COMPOSICAO.has(m['tipo'] as string)).map(opcao));
    this.itensPossiveis.set(mats.filter((m) => m['tipo'] !== 'produto_acabado').map(opcao));
  }

  private novaLinha(
    item = '',
    quantidade = '',
    perda = '',
    observacao = '',
    extra: Partial<
      Record<
        | 'concentracao'
        | 'unidadeConcentracao'
        | 'percentual'
        | 'parte'
        | 'perdeNoProcesso'
        | 'excesso'
        | 'justificativaExcesso'
        | 'corrigePorTeor',
        string
      >
    > = {},
  ): LinhaDoForm {
    return {
      concentracao: new FormControl(extra.concentracao ?? '', { nonNullable: true }),
      unidadeConcentracao: new FormControl(extra.unidadeConcentracao ?? '', { nonNullable: true }),
      percentual: new FormControl(extra.percentual ?? '', { nonNullable: true }),
      parte: new FormControl(extra.parte ?? 'nucleo', { nonNullable: true }),
      perdeNoProcesso: new FormControl(extra.perdeNoProcesso ?? 'false', { nonNullable: true }),
      excesso: new FormControl(extra.excesso ?? '', { nonNullable: true }),
      justificativaExcesso: new FormControl(extra.justificativaExcesso ?? '', {
        nonNullable: true,
      }),
      corrigePorTeor: new FormControl(extra.corrigePorTeor ?? 'false', { nonNullable: true }),
      chave: ++this.chave,
      item: new FormControl(item, { nonNullable: true }),
      quantidade: new FormControl(quantidade, { nonNullable: true }),
      perda: new FormControl(perda, { nonNullable: true }),
      observacao: new FormControl(observacao, { nonNullable: true }),
    };
  }

  protected adicionarItem(): void {
    this.itensDoForm.update((l) => [...l, this.novaLinha()]);
  }

  protected removerItem(chave: number): void {
    this.itensDoForm.update((l) => l.filter((x) => x.chave !== chave));
  }

  protected async abrirForm(c: Composicao | null): Promise<void> {
    this.erroDaJanela.set(null);
    this.editando.set(c);
    for (const x of [this.produto, this.quantidadeBase, this.rendimentoMin, this.rendimentoMax]) {
      x.reset('');
    }
    this.referencia.reset('');
    this.itensDoForm.set([]);
    if (!c && this.produtoId()) this.produto.setValue(this.produtoId() ?? '');
    if (c) {
      try {
        const d = (await this.banco.rpc('detalhe_da_composicao', { p_id: c.id })) as Detalhe;
        this.produto.setValue(c.materialId);
        this.quantidadeBase.setValue(texto(d['quantidade_base']));
        this.rendimentoMin.setValue(texto(d['rendimento_min_pct']));
        this.rendimentoMax.setValue(texto(d['rendimento_max_pct']));
        this.referencia.setValue(texto(d['referencia_mudanca']));
        const itens = (d['itens'] as Record<string, unknown>[] | undefined) ?? [];
        this.itensDoForm.set(
          itens.map((i) =>
            this.novaLinha(
              i['item_id'] as string,
              texto(i['quantidade']),
              texto(i['perda_pct']),
              (i['observacao'] as string | null) ?? '',
              {
                concentracao: texto(i['concentracao_valor']),
                unidadeConcentracao: texto(i['concentracao_unidade_id']),
                percentual: texto(i['percentual']),
                parte: texto(i['parte']) || 'nucleo',
                perdeNoProcesso: i['perde_no_processo'] === true ? 'true' : 'false',
                excesso: Number(i['excesso_pct'] ?? 0) > 0 ? texto(i['excesso_pct']) : '',
                justificativaExcesso: texto(i['justificativa_excesso']),
                corrigePorTeor: i['corrige_por_teor'] === true ? 'true' : 'false',
              },
            ),
          ),
        );
      } catch (e) {
        this.erroDaJanela.set(mensagemDeErro(e));
      }
    } else {
      this.itensDoForm.set([this.novaLinha()]);
    }
    this.formAberto.set(true);
  }

  protected async salvar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const atual = this.editando();
      await this.banco.rpc('salvar_composicao', {
        p_id: (atual?.id ?? null) as unknown as string,
        p_versao: (atual?.versao ?? null) as unknown as number,
        p_material: atual?.materialId ?? this.produto.value,
        p_quantidade_base: numero(this.quantidadeBase.value),
        p_rendimento_min: numero(this.rendimentoMin.value),
        p_rendimento_max: numero(this.rendimentoMax.value),
        p_referencia: this.referencia.value,
        p_itens: this.itensDoForm().map((l) => ({
          item: l.item.value,
          quantidade: numero(l.quantidade.value),
          perda: numero(l.perda.value),
          observacao: l.observacao.value,
          concentracao: numero(l.concentracao.value),
          concentracao_unidade: l.unidadeConcentracao.value,
          percentual: numero(l.percentual.value),
          parte: l.parte.value,
          perde_no_processo: l.perdeNoProcesso.value === 'true',
          excesso: numero(l.excesso.value),
          justificativa_excesso: l.justificativaExcesso.value,
          corrige_por_teor: l.corrigePorTeor.value === 'true',
        })),
      });
      this.formAberto.set(false);
      this.aviso.set('Composição salva em rascunho. Abra-a para enviar para aprovação.');
      this.aberta.set(null);
      await this.carregar(this.pagina());
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Detalhe
  protected async abrirDetalhe(c: Composicao): Promise<void> {
    this.erroDaJanela.set(null);
    this.pedirCodigo.set(false);
    for (const x of [this.senha, this.motivo, this.codigo, this.qtdDesejada, this.teorDoAtivo])
      x.reset('');
    this.referencia.reset('');
    this.necessidade.set([]);
    await this.recarregarDetalhe(c);
  }

  private async recarregarDetalhe(c: Composicao): Promise<void> {
    try {
      const d = (await this.banco.rpc('detalhe_da_composicao', { p_id: c.id })) as Detalhe;
      this.detalhe.set(d);
      const itens = (d['itens'] as Record<string, unknown>[] | undefined) ?? [];
      this.itensDoDetalhe.set(
        itens.map((i): ItemDaLista => ({
          ordem: Number(i['ordem']),
          item: i['item'] as string,
          unidade: i['unidade'] as string,
          quantidade: i['quantidade'] as number,
          perdaPct: i['perda_pct'] as number,
          inativo: i['situacao_item'] !== 'ativo',
          concentracao: i['concentracao_valor']
            ? `${texto(i['concentracao_valor'])} ${texto(i['concentracao_unidade'])}`
            : '',
          percentual: texto(i['percentual']),
          parte: texto(i['parte']),
          perdeNoProcesso: i['perde_no_processo'] === true,
          excesso: Number(i['excesso_pct'] ?? 0),
          corrigePorTeor: i['corrige_por_teor'] === true,
          itemId: texto(i['item_id']),
        })),
      );
      const cf = (d['conferencia'] ?? {}) as Record<string, unknown>;
      this.conferencia.set({
        usaPercentual: cf['usa_percentual'] === true,
        soma: Number(cf['soma_percentual'] ?? 0),
        dentroDaFaixa: cf['dentro_da_faixa'] === true,
        justificativa: texto(cf['justificativa_soma']),
      });
      this.justificativa.reset('');
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    }
    this.historico.set(
      this.sessao.pode('principal.composicao', 'consultar_historico')
        ? (await this.banco.rpc('historico_da_composicao', { p_id: c.id })).map((h): Passo => ({
            em: h.em ?? '',
            de: h.de,
            para: h.para ?? '',
            motivo: h.motivo,
            assinada: !!h.assinada,
            quem: h.usuario ?? '',
          }))
        : [],
    );
    this.usos.set(
      (await this.banco.rpc('onde_e_usado', { p_material: c.materialId })).map((u): Uso => ({
        numero: u.numero ?? '',
        versao: u.versao_composicao ?? 1,
        situacao: u.situacao ?? '',
        produto: u.produto ?? '',
        quantidade: u.quantidade ?? 0,
        unidade: u.unidade ?? '',
      })),
    );
    this.aberta.set(c);
  }

  /** Executa um passo e recarrega a lista; a versão que a tela guarda vem da lista, nunca é inventada. */
  private async passo(
    mensagem: string,
    fazer: (c: Composicao) => Promise<void>,
    fecharDepois = false,
  ): Promise<void> {
    const c = this.aberta();
    if (!c || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await fazer(c);
      this.aviso.set(mensagem);
      await this.carregar(this.pagina());
      const atual = this.linhas().find((x) => x.id === c.id);
      if (atual && !fecharDepois) {
        for (const x of [this.senha, this.motivo]) x.reset('');
        await this.recarregarDetalhe(atual);
      } else {
        this.aberta.set(null);
      }
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected justificarSoma(): Promise<void> {
    return this.passo('Justificativa da soma registrada.', async (c) => {
      await this.banco.rpc('justificar_soma_composicao', {
        p_id: c.id,
        p_versao: c.versao,
        p_texto: this.justificativa.value,
      });
    });
  }

  protected enviar(): Promise<void> {
    return this.passo('Composição enviada para aprovação.', async (c) => {
      await this.banco.rpc('enviar_composicao', { p_id: c.id, p_versao: c.versao });
    });
  }

  protected descartar(): Promise<void> {
    return this.passo(
      'Rascunho descartado.',
      async (c) => {
        await this.banco.rpc('descartar_composicao', {
          p_id: c.id,
          p_versao: c.versao,
          p_motivo: this.motivo.value,
        });
      },
      true,
    );
  }

  protected devolver(): Promise<void> {
    return this.passo('Composição devolvida ao rascunho.', async (c) => {
      await this.banco.rpc('devolver_composicao', {
        p_id: c.id,
        p_versao: c.versao,
        p_motivo: this.motivo.value,
      });
    });
  }

  protected novaVersao(): Promise<void> {
    return this.passo(
      'Nova versão criada em rascunho. Edite e envie para aprovação.',
      async (c) => {
        await this.banco.rpc('nova_versao_composicao', {
          p_id: c.id,
          p_motivo: this.motivo.value,
          p_referencia: this.referencia.value || undefined,
        });
      },
      true,
    );
  }

  protected async aprovar(): Promise<void> {
    const c = this.aberta();
    if (!c || this.trabalhando()) return;
    this.erroDaJanela.set(null);
    const falha = await this.assinar(c);
    this.senha.reset('');
    if (falha) {
      this.erroDaJanela.set(falha);
      return;
    }
    await this.passo('Composição aprovada e em vigor.', async (x) => {
      await this.banco.rpc('aprovar_composicao', { p_id: x.id, p_versao: x.versao });
    });
  }

  /** Assina e devolve a mensagem de erro, ou null quando a assinatura foi registrada. */
  private async assinar(c: Composicao): Promise<string | null> {
    this.trabalhando.set(true);
    try {
      const [ass] = await this.banco.rpc('assinar_registro', {
        p_tabela: 'material_composicoes',
        p_registro_id: c.id,
        p_significado: 'aprovador',
        p_motivo: 'Aprovação da composição do produto',
        p_senha: this.senha.value,
      });
      return ass?.ok ? null : (ass?.mensagem ?? 'A assinatura não foi registrada.');
    } catch (e) {
      const texto = mensagemDeErro(e);
      if (/duas etapas/i.test(texto)) this.pedirCodigo.set(true);
      return texto;
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async confirmarCodigo(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    const ok = await this.sessao.confirmarSegundaEtapa(this.codigo.value);
    this.trabalhando.set(false);
    this.codigo.reset('');
    if (ok) {
      this.pedirCodigo.set(false);
      this.erroDaJanela.set('Código confirmado. Digite a senha e confirme de novo.');
    } else {
      this.erroDaJanela.set(
        'Código incorreto ou duas etapas não configuradas. Veja Minha segurança.',
      );
    }
  }

  protected ajustes(i: ItemDaLista): string {
    const partes: string[] = [];
    if (i.perdeNoProcesso) partes.push('perde-se no processo');
    if (i.excesso > 0) partes.push(`excesso de ${i.excesso}%`);
    if (i.corrigePorTeor) partes.push('corrigido pelo teor');
    return partes.length > 0 ? partes.join(', ') : '—';
  }

  // o teor informado vale para todos os insumos marcados para correção
  private teoresInformados(): Record<string, number> {
    const teor = numero(this.teorDoAtivo.value);
    if (!teor) return {};
    const r: Record<string, number> = {};
    for (const i of this.itensDoDetalhe()) if (i.corrigePorTeor) r[i.itemId] = teor;
    return r;
  }

  protected async calcular(): Promise<void> {
    const c = this.aberta();
    if (!c || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const linhas = await this.banco.rpc('necessidade_da_composicao', {
        p_material: c.materialId,
        p_quantidade: numero(this.qtdDesejada.value),
        p_teores: this.teoresInformados(),
      });
      this.necessidade.set(
        linhas.map((n): Necessidade => ({
          material: n.material ?? '',
          unidade: n.unidade ?? '',
          quantidade: n.quantidade ?? 0,
          aviso: n.aviso ?? '',
        })),
      );
    } catch (e) {
      this.necessidade.set([]);
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async exportar(): Promise<void> {
    if (this.exportando()) return;
    this.exportando.set(true);
    this.erro.set(null);
    this.aviso.set(null);
    try {
      const linhas = await this.banco.rpc('exportar_composicoes', {
        p_situacao: this.filtroSituacao.value || undefined,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `composicoes-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'numero', rotulo: 'Número' },
            { chave: 'versao', rotulo: 'Versão' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'produto', rotulo: 'Produto' },
            { chave: 'quantidade_base', rotulo: 'Quantidade-base' },
            { chave: 'rendimento', rotulo: 'Rendimento esperado (%)' },
            { chave: 'ordem', rotulo: 'Ordem' },
            { chave: 'item', rotulo: 'Item' },
            { chave: 'quantidade', rotulo: 'Quantidade' },
            { chave: 'perda_pct', rotulo: 'Perda (%)' },
          ],
          linhas,
        ),
      );
      this.aviso.set(`Lista exportada (${linhas.length} linha(s)) e registrada na auditoria.`);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.exportando.set(false);
    }
  }
}
