import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { baixarArquivo, gerarCsv } from '../compartilhado/dados/csv';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

const TAMANHO = 20;

interface Entrada {
  id: string;
  numero: string;
  tipo: string;
  motivo: string;
  situacao: string;
  versao: number;
  ordemProducao: string | null;
  itens: number;
  paradoHoras: number;
}
interface ItemVisto {
  id: string;
  material: string;
  exigeAnalise: boolean;
  lote: string;
  validade: string | null;
  quantidade: number;
  loteOrigem: string | null;
  loteInterno: string | null;
  endereco: string | null;
  solicitacao: string | null;
}
interface Passo {
  em: string;
  de: string | null;
  para: string;
  motivo: string | null;
  assinada: boolean;
  quem: string;
}
interface LinhaNova {
  material: FormControl<string>;
  fabricante: FormControl<string>;
  lote: FormControl<string>;
  validade: FormControl<string>;
  quantidade: FormControl<string>;
  loteOrigem: FormControl<string>;
}
interface Enderecamento {
  item: ItemVisto;
  endereco: FormControl<string>;
}
interface Motivo {
  id: string;
  codigo: string;
  nome: string;
  tipo: string;
  ativo: boolean;
}

const ROTULO: Record<string, string> = {
  registrada: 'Aguardando autorização',
  autorizada: 'Aguardando endereçamento',
  enderecada: 'Endereçada',
  recusada: 'Recusada',
};
const TIPOS: readonly OpcaoDeLista[] = [
  { valor: 'outras', rotulo: 'Outras entradas' },
  { valor: 'devolucao', rotulo: 'Devolução de material' },
  { valor: 'produto_acabado', rotulo: 'Produto acabado (sem a Produção)' },
];
const TIPOS_DE_MOTIVO: readonly OpcaoDeLista[] = [
  { valor: 'todos', rotulo: 'Todos os tipos' },
  ...TIPOS,
];
const SITUACOES: readonly OpcaoDeLista[] = Object.entries(ROTULO).map(([valor, rotulo]) => ({
  valor,
  rotulo,
}));
const ROTULO_DO_TIPO = new Map(TIPOS_DE_MOTIVO.map((t) => [t.valor, t.rotulo]));

/**
 * Entrada de material fora da compra (AR-ENT-01). A tela coleta e mostra; o banco confere motivo, lote, validade,
 * segregação de funções e assinatura em toda gravação.
 */
@Component({
  selector: 'il-entrada-de-material',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Entrada de material</h1>
      @if (sessao.pode('estoque.entrada', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirNovo()">Nova entrada</button>
      }
      @if (sessao.pode('estoque.motivos_entrada', 'consultar')) {
        <button type="button" class="btn" (click)="abrirMotivos()">Motivos de entrada</button>
      }
      @if (sessao.pode('estoque.entrada', 'imprimir')) {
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
        Para material que entra fora da compra: produto acabado, devolução e outras entradas. O lote
        só nasce depois que outra pessoa autoriza, e material que exige análise vai para a
        quarentena.
      </p>
      <div class="barra">
        <il-campo rotulo="Buscar (número, ordem de produção, lote)" [controle]="busca" />
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="filtroSituacao" />
      </div>
      @if (aviso(); as texto) {
        <p class="msg ok" role="status">{{ texto }}</p>
      }
      @if (erro(); as texto) {
        <p class="msg bad" role="alert">{{ texto }}</p>
      }
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (linhas().length === 0) {
        <p class="msg" role="status">Nenhuma entrada encontrada.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Entradas de material
          </caption>
          <thead>
            <tr>
              <th scope="col">Número</th>
              <th scope="col">Tipo</th>
              <th scope="col">Motivo</th>
              <th scope="col">Itens</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (e of linhas(); track e.id) {
              <tr>
                <td>{{ e.numero }}</td>
                <td>{{ rotuloDoTipo(e.tipo) }}</td>
                <td>{{ e.motivo }}</td>
                <td>{{ e.itens }}</td>
                <td>
                  <span
                    class="pill"
                    [class.bad]="e.situacao === 'recusada'"
                    [class.warn]="e.paradoHoras > 0"
                    >{{ rotulo(e.situacao) }}</span
                  >
                  @if (e.paradoHoras > 0) {
                    <span class="sub">parada há {{ e.paradoHoras }} h</span>
                  }
                </td>
                <td class="acoes">
                  <button type="button" class="btn" (click)="abrirDetalhe(e)">Abrir</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        <div class="barra">
          <span>{{ total() }} entrada(s)</span>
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

    @if (novo()) {
      <il-janela titulo="Nova entrada" (fechar)="novo.set(false)">
        <il-campo
          rotulo="Tipo de entrada"
          tipo="lista"
          [opcoes]="tipos"
          [controle]="tipo"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Motivo"
          tipo="lista"
          [opcoes]="motivosDoTipo()"
          [controle]="motivo"
          [obrigatorio]="true"
        />
        @if (tipo.value === 'produto_acabado') {
          <il-campo
            rotulo="Número da ordem de produção"
            [controle]="ordem"
            [obrigatorio]="true"
            [maximo]="40"
          />
          <p class="sub">
            A certificação para venda não é feita aqui: ela vem depois, no Controle da Qualidade.
          </p>
        }
        <il-campo
          rotulo="Justificativa"
          tipo="textolongo"
          [controle]="justificativa"
          [obrigatorio]="true"
        />
        <h2>Itens</h2>
        @for (l of itensNovos(); track l; let i = $index) {
          <fieldset class="barra">
            <legend>Item {{ i + 1 }}</legend>
            <il-campo
              rotulo="Material"
              tipo="lista"
              [opcoes]="materiais()"
              [controle]="l.material"
              [obrigatorio]="true"
            />
            @if (tipo.value === 'devolucao') {
              <il-campo
                rotulo="Lote de origem"
                tipo="lista"
                [opcoes]="lotesDoMaterial(l)"
                [controle]="l.loteOrigem"
                [obrigatorio]="true"
              />
              <p class="sub">
                O lote devolvido recebe um número novo, ligado ao lote de origem, e a mesma validade
                dele.
              </p>
            } @else {
              <il-campo
                rotulo="Fabricante"
                tipo="lista"
                [opcoes]="fabricantes()"
                [controle]="l.fabricante"
              />
              <il-campo
                rotulo="Lote do fabricante"
                [controle]="l.lote"
                [obrigatorio]="true"
                [maximo]="40"
              />
              <il-campo rotulo="Validade" tipo="date" [controle]="l.validade" />
            }
            <il-campo
              rotulo="Quantidade (unidade do material)"
              modo="decimal"
              [controle]="l.quantidade"
              [obrigatorio]="true"
            />
            @if (itensNovos().length > 1) {
              <button type="button" class="btn" (click)="removerItem(i)">
                Remover item {{ i + 1 }}
              </button>
            }
          </fieldset>
        }
        <button type="button" class="btn" (click)="adicionarItem()">Adicionar item</button>
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="registrar()"
          >
            Registrar entrada
          </button>
          <button type="button" class="btn" (click)="novo.set(false)">Cancelar</button>
        </div>
      </il-janela>
    }

    @if (detalhe(); as d) {
      <il-janela
        [titulo]="'Entrada ' + d.numero + ' · ' + rotulo(d.situacao)"
        (fechar)="detalhe.set(null)"
      >
        <p class="sub">
          {{ rotuloDoTipo(d.tipo) }} · {{ d.motivo
          }}{{ d.ordemProducao ? ' · ordem ' + d.ordemProducao : '' }}
        </p>
        <table class="tabela">
          <caption class="visually-hidden">
            Itens da entrada
          </caption>
          <thead>
            <tr>
              <th scope="col">Material</th>
              <th scope="col">Lote</th>
              <th scope="col">Validade</th>
              <th scope="col">Quantidade</th>
              <th scope="col">Lote interno</th>
              <th scope="col">Endereço</th>
            </tr>
          </thead>
          <tbody>
            @for (i of itens(); track i.id) {
              <tr>
                <td>{{ i.material }}{{ i.exigeAnalise ? ' (exige análise)' : '' }}</td>
                <td>
                  {{ i.lote }}
                  @if (i.loteOrigem) {
                    <span class="sub">origem {{ i.loteOrigem }}</span>
                  }
                </td>
                <td>{{ i.validade ? (i.validade | date: 'dd/MM/yyyy') : '—' }}</td>
                <td>{{ i.quantidade }}</td>
                <td>{{ i.loteInterno ?? '—' }}</td>
                <td>
                  {{ i.endereco ?? '—' }}
                  @if (i.solicitacao) {
                    <span class="sub">análise {{ i.solicitacao }}</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>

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
          @if (d.situacao === 'registrada' && sessao.pode('estoque.entrada_autorizar', 'alterar')) {
            <h2>Autorizar</h2>
            <p class="sub">
              A autorização cria os lotes. Quem registrou a entrada não pode autorizá-la.
            </p>
            <il-campo
              rotulo="Sua senha (assinatura da autorização)"
              tipo="password"
              autocompletar="current-password"
              [controle]="senha"
              [obrigatorio]="true"
            />
            <button
              type="button"
              class="btn primary"
              [disabled]="trabalhando()"
              (click)="autorizar()"
            >
              Assinar e autorizar
            </button>
          }
          @if (d.situacao === 'autorizada' && sessao.pode('estoque.entrada_enderecar', 'alterar')) {
            <h2>Endereçar</h2>
            @for (e of enderecamentos(); track e.item.id) {
              <div class="barra">
                <il-campo
                  [rotulo]="'Endereço de ' + e.item.material + ' · lote ' + e.item.lote"
                  tipo="lista"
                  [opcoes]="enderecos()"
                  [controle]="e.endereco"
                />
                <button type="button" class="btn" [disabled]="trabalhando()" (click)="enderecar(e)">
                  Endereçar
                </button>
              </div>
            } @empty {
              <p class="sub">Todos os itens já têm endereço.</p>
            }
          }
          @if (d.situacao === 'registrada' && sessao.pode('estoque.entrada', 'alterar')) {
            <h2>Recusar</h2>
            <il-campo rotulo="Motivo da recusa" tipo="textolongo" [controle]="motivoRecusa" />
            <button type="button" class="btn" [disabled]="trabalhando()" (click)="recusar()">
              Recusar entrada
            </button>
          }
        }
        @if (sessao.pode('estoque.entrada', 'consultar_historico')) {
          <h2>Histórico</h2>
          <ol class="linha-do-tempo">
            @for (p of historico(); track $index) {
              <li>
                <strong>{{ p.em | date: 'dd/MM/yyyy HH:mm' }}</strong> ·
                {{ p.de ? rotulo(p.de) + ' → ' : '' }}{{ rotulo(p.para) }} · {{ p.quem
                }}{{ p.assinada ? ' · assinada' : '' }}
                @if (p.motivo) {
                  <br /><span class="sub">{{ p.motivo }}</span>
                }
              </li>
            }
          </ol>
        }
        <div class="acoes">
          <button type="button" class="btn" (click)="detalhe.set(null)">Fechar</button>
        </div>
      </il-janela>
    }

    @if (verMotivos()) {
      <il-janela titulo="Motivos de entrada" (fechar)="verMotivos.set(false)">
        <table class="tabela">
          <caption class="visually-hidden">
            Motivos de entrada
          </caption>
          <thead>
            <tr>
              <th scope="col">Código</th>
              <th scope="col">Nome</th>
              <th scope="col">Vale para</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (m of motivos(); track m.id) {
              <tr>
                <td>{{ m.codigo }}</td>
                <td>{{ m.nome }}</td>
                <td>{{ rotuloDoTipo(m.tipo) }}</td>
                <td>{{ m.ativo ? 'Ativo' : 'Inativo' }}</td>
                <td class="acoes">
                  @if (sessao.pode('estoque.motivos_entrada', 'alterar')) {
                    <button type="button" class="btn" (click)="alternarMotivo(m)">
                      {{ m.ativo ? 'Inativar' : 'Reativar' }}
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5">Nenhum motivo cadastrado.</td>
              </tr>
            }
          </tbody>
        </table>
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        @if (sessao.pode('estoque.motivos_entrada', 'incluir')) {
          <h2>Novo motivo</h2>
          <il-campo rotulo="Código" [controle]="novoCodigo" [obrigatorio]="true" [maximo]="20" />
          <il-campo rotulo="Nome" [controle]="novoNome" [obrigatorio]="true" [maximo]="80" />
          <il-campo
            rotulo="Vale para"
            tipo="lista"
            [opcoes]="tiposDeMotivo"
            [controle]="novoTipo"
          />
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="criarMotivo()"
          >
            Cadastrar motivo
          </button>
        }
        <div class="acoes">
          <button type="button" class="btn" (click)="verMotivos.set(false)">Fechar</button>
        </div>
      </il-janela>
    }
  `,
})
export class EntradaDeMaterial implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);

  protected readonly tamanho = TAMANHO;
  protected readonly situacoes = SITUACOES;
  protected readonly tipos = TIPOS;
  protected readonly tiposDeMotivo = TIPOS_DE_MOTIVO;
  protected readonly linhas = signal<Entrada[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly novo = signal(false);
  protected readonly verMotivos = signal(false);
  protected readonly detalhe = signal<Entrada | null>(null);
  protected readonly itens = signal<ItemVisto[]>([]);
  protected readonly historico = signal<Passo[]>([]);
  protected readonly enderecamentos = signal<Enderecamento[]>([]);
  protected readonly pedirCodigo = signal(false);
  protected readonly motivos = signal<Motivo[]>([]);
  protected readonly materiais = signal<OpcaoDeLista[]>([]);
  protected readonly fabricantes = signal<OpcaoDeLista[]>([]);
  protected readonly enderecos = signal<OpcaoDeLista[]>([]);
  protected readonly itensNovos = signal<LinhaNova[]>([]);
  private lotes: { id: string; materialId: string; rotulo: string }[] = [];

  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly filtroSituacao = new FormControl('', { nonNullable: true });
  protected readonly tipo = new FormControl('outras', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly ordem = new FormControl('', { nonNullable: true });
  protected readonly justificativa = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly codigo = new FormControl('', { nonNullable: true });
  protected readonly motivoRecusa = new FormControl('', { nonNullable: true });
  protected readonly novoCodigo = new FormControl('', { nonNullable: true });
  protected readonly novoNome = new FormControl('', { nonNullable: true });
  protected readonly novoTipo = new FormControl('todos', { nonNullable: true });
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.busca.valueChanges.subscribe(() => {
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => void this.carregar(0), 300);
    });
    this.filtroSituacao.valueChanges.subscribe(() => void this.carregar(0));
    this.tipo.valueChanges.subscribe(() => this.motivo.setValue(''));
    void this.carregar(0);
  }

  protected rotulo(s: string): string {
    return ROTULO[s] ?? s;
  }

  protected rotuloDoTipo(t: string): string {
    return ROTULO_DO_TIPO.get(t) ?? t;
  }

  protected irParaPagina(pagina: number): void {
    void this.carregar(pagina);
  }

  protected motivosDoTipo(): OpcaoDeLista[] {
    return this.motivos()
      .filter((m) => m.ativo && (m.tipo === 'todos' || m.tipo === this.tipo.value))
      .map((m) => ({ valor: m.id, rotulo: `${m.codigo} · ${m.nome}` }));
  }

  protected lotesDoMaterial(l: LinhaNova): OpcaoDeLista[] {
    return this.lotes
      .filter((x) => x.materialId === l.material.value)
      .map((x) => ({ valor: x.id, rotulo: x.rotulo }));
  }

  private async carregar(pagina: number): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_entradas', {
        p_situacao: this.filtroSituacao.value || undefined,
        p_busca: this.busca.value.trim() || undefined,
        p_limite: TAMANHO,
        p_deslocamento: pagina * TAMANHO,
      });
      this.pagina.set(pagina);
      this.total.set(linhas[0]?.total ?? 0);
      this.linhas.set(
        linhas.map((l): Entrada => ({
          id: l.id ?? '',
          numero: l.numero ?? '',
          tipo: l.tipo ?? '',
          motivo: l.motivo ?? '',
          situacao: l.situacao ?? '',
          versao: l.versao ?? 0,
          ordemProducao: l.ordem_producao,
          itens: l.itens ?? 0,
          paradoHoras: l.parado_horas ?? 0,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  // ---- Motivos
  private async carregarMotivos(): Promise<void> {
    const m = await this.banco.rpc('listar_motivos_entrada', { p_somente_ativos: false });
    this.motivos.set(
      m.map((x): Motivo => ({
        id: x.id ?? '',
        codigo: x.codigo ?? '',
        nome: x.nome ?? '',
        tipo: x.tipo_aplicavel ?? 'todos',
        ativo: x.ativo === true,
      })),
    );
  }

  protected async abrirMotivos(): Promise<void> {
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    try {
      await this.carregarMotivos();
      this.verMotivos.set(true);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  protected async criarMotivo(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('salvar_motivo_entrada', {
        p_id: null as unknown as string,
        p_codigo: this.novoCodigo.value,
        p_nome: this.novoNome.value,
        p_tipo: this.novoTipo.value,
        p_ativo: true,
      });
      this.novoCodigo.reset('');
      this.novoNome.reset('');
      await this.carregarMotivos();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async alternarMotivo(m: Motivo): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('salvar_motivo_entrada', {
        p_id: m.id,
        p_codigo: m.codigo,
        p_nome: m.nome,
        p_tipo: m.tipo,
        p_ativo: !m.ativo,
        p_motivo: m.ativo ? 'Motivo inativado pela tela' : 'Motivo reativado pela tela',
      });
      await this.carregarMotivos();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Nova entrada
  private novaLinha(): LinhaNova {
    const c = (): FormControl<string> => new FormControl('', { nonNullable: true });
    return {
      material: c(),
      fabricante: c(),
      lote: c(),
      validade: c(),
      quantidade: c(),
      loteOrigem: c(),
    };
  }

  protected async abrirNovo(): Promise<void> {
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    this.tipo.setValue('outras');
    for (const c of [this.motivo, this.ordem, this.justificativa]) c.setValue('');
    this.itensNovos.set([this.novaLinha()]);
    try {
      await this.carregarMotivos();
      const pj = await this.consulta.linhas('pessoas_juridicas', 'id,razao_social,tipos', {
        onde: { situacao: 'ativo' },
        ordenarPor: 'razao_social',
      });
      this.fabricantes.set(
        pj
          .filter(
            (l) => Array.isArray(l['tipos']) && (l['tipos'] as string[]).includes('fabricante'),
          )
          .map((l) => ({ valor: l['id'] as string, rotulo: l['razao_social'] as string })),
      );
      const mats = await this.consulta.linhas('materiais', 'id,codigo,descricao', {
        onde: { situacao: 'ativo' },
        ordenarPor: 'codigo',
      });
      this.materiais.set(
        mats.map((m) => ({
          valor: m['id'] as string,
          rotulo: `${m['codigo'] as string} · ${m['descricao'] as string}`,
        })),
      );
      this.lotes = [];
      try {
        const lotes = await this.consulta.linhas(
          'lotes',
          'id,material_id,numero_interno,lote_fabricante',
          {
            ordenarPor: 'numero_interno',
          },
        );
        this.lotes = lotes.map((l) => ({
          id: l['id'] as string,
          materialId: l['material_id'] as string,
          rotulo: `${l['numero_interno'] as string} · ${l['lote_fabricante'] as string}`,
        }));
      } catch {
        // sem a função de lotes, a devolução fica sem lista de lotes de origem
      }
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
      return;
    }
    this.novo.set(true);
  }

  protected adicionarItem(): void {
    this.itensNovos.update((l) => [...l, this.novaLinha()]);
  }

  protected removerItem(i: number): void {
    this.itensNovos.update((l) => l.filter((_, k) => k !== i));
  }

  protected async registrar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('registrar_entrada', {
        p_tipo: this.tipo.value,
        p_motivo: this.motivo.value,
        p_ordem_producao: (this.ordem.value || null) as unknown as string,
        p_justificativa: this.justificativa.value,
        p_itens: this.itensNovos().map((l) => ({
          material_id: l.material.value,
          fabricante_id: l.fabricante.value || null,
          lote_fabricante: l.lote.value,
          validade: l.validade.value || null,
          quantidade: l.quantidade.value.replace(',', '.'),
          lote_origem_id: l.loteOrigem.value || null,
        })),
      });
      this.novo.set(false);
      this.aviso.set('Entrada registrada. Agora ela aguarda a autorização de outra pessoa.');
      await this.carregar(0);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Detalhe e passos
  protected async abrirDetalhe(e: Entrada): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    this.pedirCodigo.set(false);
    this.senha.reset('');
    this.motivoRecusa.reset('');
    try {
      await this.recarregarDetalhe(e);
    } catch (erro) {
      this.erro.set(mensagemDeErro(erro));
    }
  }

  private async recarregarDetalhe(e: Entrada): Promise<void> {
    const itens = await this.banco.rpc('itens_da_entrada', { p_entrada: e.id });
    const vistos = itens.map((i): ItemVisto => ({
      id: i.item_id ?? '',
      material: `${i.material_codigo ?? ''} · ${i.material_descricao ?? ''}`,
      exigeAnalise: i.exige_analise === true,
      lote: i.lote_fabricante ?? '',
      validade: i.validade,
      quantidade: i.quantidade ?? 0,
      loteOrigem: i.lote_origem,
      loteInterno: i.lote_numero,
      endereco: i.endereco,
      solicitacao: i.solicitacao_analise,
    }));
    this.itens.set(vistos);
    if (e.situacao === 'autorizada') await this.carregarEnderecos();
    this.enderecamentos.set(
      vistos
        .filter((item) => !item.endereco)
        .map((item) => ({ item, endereco: new FormControl('', { nonNullable: true }) })),
    );
    if (this.sessao.pode('estoque.entrada', 'consultar_historico')) {
      const h = await this.banco.rpc('historico_da_entrada', { p_entrada: e.id });
      this.historico.set(
        h.map((p): Passo => ({
          em: p.em ?? '',
          de: p.de,
          para: p.para ?? '',
          motivo: p.motivo,
          assinada: p.assinada === true,
          quem: p.quem ?? '',
        })),
      );
    }
    this.detalhe.set(e);
  }

  private async carregarEnderecos(): Promise<void> {
    try {
      const ends = await this.consulta.linhas(
        'enderecos_almoxarifado',
        'id,codigo,almoxarifado_id',
        { onde: { ativo: true } },
      );
      const alms = await this.consulta.linhas('almoxarifados', 'id,codigo,tipo', {
        onde: { ativo: true },
      });
      const mapa = new Map(
        alms.map((a) => [a['id'] as string, `${a['codigo'] as string} (${a['tipo'] as string})`]),
      );
      this.enderecos.set(
        ends
          .filter((x) => mapa.has(x['almoxarifado_id'] as string))
          .map((x) => ({
            valor: x['id'] as string,
            rotulo: `${mapa.get(x['almoxarifado_id'] as string) ?? ''} / ${x['codigo'] as string}`,
          })),
      );
    } catch {
      this.enderecos.set([]);
    }
  }

  private async depoisDoPasso(e: Entrada, mensagem: string): Promise<void> {
    this.aviso.set(mensagem);
    await this.carregar(this.pagina());
    const atual = this.linhas().find((x) => x.id === e.id);
    if (atual) await this.recarregarDetalhe(atual);
    else this.detalhe.set(null);
  }

  protected async autorizar(): Promise<void> {
    const e = this.detalhe();
    if (!e || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const [ass] = await this.banco.rpc('assinar_registro', {
        p_tabela: 'entradas',
        p_registro_id: e.id,
        p_significado: 'aprovador',
        p_motivo: 'Autorização da entrada de material',
        p_senha: this.senha.value,
      });
      this.senha.reset('');
      if (!ass?.ok) {
        this.erroDaJanela.set(ass?.mensagem ?? 'A assinatura não foi registrada.');
        return;
      }
      await this.banco.rpc('autorizar_entrada', { p_entrada: e.id, p_versao: e.versao });
      await this.depoisDoPasso(e, 'Entrada autorizada e lotes criados. Agora falta endereçar.');
    } catch (erro) {
      this.senha.reset('');
      const texto = mensagemDeErro(erro);
      if (/duas etapas/i.test(texto)) this.pedirCodigo.set(true);
      else this.erroDaJanela.set(texto);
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

  protected async enderecar(en: Enderecamento): Promise<void> {
    const e = this.detalhe();
    if (!e || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('enderecar_item_entrada', {
        p_item: en.item.id,
        p_endereco: en.endereco.value,
      });
      await this.depoisDoPasso(e, 'Item endereçado.');
    } catch (erro) {
      this.erroDaJanela.set(mensagemDeErro(erro));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async recusar(): Promise<void> {
    const e = this.detalhe();
    if (!e || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('recusar_entrada', {
        p_entrada: e.id,
        p_versao: e.versao,
        p_motivo: this.motivoRecusa.value,
      });
      this.detalhe.set(null);
      this.aviso.set('Entrada recusada.');
      await this.carregar(this.pagina());
    } catch (erro) {
      this.erroDaJanela.set(mensagemDeErro(erro));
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
      const linhas = await this.banco.rpc('exportar_entradas', {
        p_situacao: this.filtroSituacao.value || undefined,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `entradas-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'numero', rotulo: 'Número' },
            { chave: 'tipo', rotulo: 'Tipo' },
            { chave: 'motivo', rotulo: 'Motivo' },
            { chave: 'ordem_producao', rotulo: 'Ordem de produção' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'itens', rotulo: 'Itens' },
            { chave: 'registrado_em', rotulo: 'Registrado em' },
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
