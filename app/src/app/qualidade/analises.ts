import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { baixarArquivo, gerarCsv } from '../compartilhado/dados/csv';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

const TAMANHO = 20;

interface Analise {
  id: string;
  numero: string;
  lote: string;
  material: string;
  tipoAnalise: string;
  analista: string;
  dataInicio: string;
  situacao: string;
  versao: number;
  ensaios: number;
  preenchidos: number;
  foraLimite: boolean;
  atrasada: boolean;
}
interface Ensaio {
  id: string;
  ordem: number;
  nome: string;
  metodo: string | null;
  tipoResultado: string;
  limite: string;
  exigeTeor: boolean;
  regra: string;
  resultado: string;
  classificacao: string | null;
  dataEnsaio: string | null;
  equipamentoId: string | null;
  equipamento: string | null;
  padraoId: string | null;
  padrao: string | null;
  calculo: string | null;
  teor: string;
  observacao: string | null;
}
interface Passo {
  em: string;
  passo: string;
  motivo: string | null;
  valorAnterior: string | null;
  assinada: boolean;
  quem: string;
}
interface Solicitacao {
  id: string;
  tipo: string;
  rotulo: string;
}
type Detalhe = Record<string, unknown>;

const TIPOS: readonly OpcaoDeLista[] = [
  { valor: 'fisico_quimica', rotulo: 'Físico-química' },
  { valor: 'microbiologica', rotulo: 'Microbiológica' },
];
const SITUACOES: readonly OpcaoDeLista[] = [
  { valor: 'programada', rotulo: 'Programada' },
  { valor: 'em_andamento', rotulo: 'Em andamento' },
  { valor: 'concluida', rotulo: 'Concluída (aguarda laudo)' },
  { valor: 'cancelada', rotulo: 'Cancelada' },
];
const SIM_NAO: readonly OpcaoDeLista[] = [
  { valor: '', rotulo: 'Todas' },
  { valor: 'sim', rotulo: 'Só as marcadas' },
];
const CONFORMIDADE: readonly OpcaoDeLista[] = [
  { valor: '', rotulo: '(escolha)' },
  { valor: 'conforme', rotulo: 'Conforme' },
  { valor: 'não conforme', rotulo: 'Não conforme' },
];
const ROTULO_SITUACAO = new Map(SITUACOES.map((s) => [s.valor, s.rotulo]));
const ROTULO_TIPO = new Map(TIPOS.map((t) => [t.valor, t.rotulo]));
const ROTULO_PASSO: Record<string, string> = {
  programada: 'Programada',
  reagendada: 'Reagendada',
  digitado: 'Resultado digitado',
  corrigido: 'Resultado corrigido',
  concluida: 'Concluída',
  cancelada: 'Cancelada',
};

function decimal(texto: string): number {
  const t = texto.trim().replace(',', '.');
  return (t === '' || Number.isNaN(Number(t)) ? null : Number(t)) as unknown as number;
}
function texto(v: unknown): string {
  return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
}
function textoOuNulo(v: unknown): string | null {
  return typeof v === 'string' || typeof v === 'number' ? String(v) : null;
}

/**
 * Análises do CQ (AR-ANA-01). A tela coleta e mostra; o banco confere a amostragem, quem pode, os limites,
 * o equipamento, o padrão, as datas, a assinatura e a classificação dentro ou fora do limite em toda gravação.
 */
@Component({
  selector: 'il-analises',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Análises</h1>
      @if (sessao.pode('qualidade.analise', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirProgramar()">
          Programar análise
        </button>
      }
      @if (sessao.pode('qualidade.analise', 'imprimir')) {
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
        A análise nasce de uma amostragem verificada e copia os ensaios da regra aprovada. O
        analista digita cada resultado, com o equipamento usado, e conclui com assinatura. O laudo
        vem depois.
      </p>
      <div class="barra">
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="filtroSituacao" />
        <il-campo rotulo="Tipo" tipo="lista" [opcoes]="tipos" [controle]="filtroTipo" />
        <il-campo rotulo="Atrasadas" tipo="lista" [opcoes]="simNao" [controle]="filtroAtrasadas" />
        <il-campo rotulo="Fora do limite" tipo="lista" [opcoes]="simNao" [controle]="filtroFora" />
        <il-campo rotulo="Buscar (número, lote, material)" [controle]="busca" />
      </div>
      @if (aviso(); as msg) {
        <p class="msg ok" role="status">{{ msg }}</p>
      }
      @if (erro(); as msg) {
        <p class="msg bad" role="alert">{{ msg }}</p>
      }
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (linhas().length === 0) {
        <p class="msg" role="status">Nenhuma análise encontrada.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Análises
          </caption>
          <thead>
            <tr>
              <th scope="col">Número</th>
              <th scope="col">Lote</th>
              <th scope="col">Material</th>
              <th scope="col">Análise</th>
              <th scope="col">Analista</th>
              <th scope="col">Início</th>
              <th scope="col">Ensaios</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (a of linhas(); track a.id) {
              <tr>
                <td>{{ a.numero }}</td>
                <td>{{ a.lote }}</td>
                <td>{{ a.material }}</td>
                <td>{{ rotuloTipo(a.tipoAnalise) }}</td>
                <td>{{ a.analista }}</td>
                <td>{{ a.dataInicio | date: 'dd/MM/yyyy' }}</td>
                <td>{{ a.preenchidos }} de {{ a.ensaios }}</td>
                <td>
                  <span class="pill" [class.warn]="a.atrasada || a.foraLimite">{{
                    rotuloSituacao(a.situacao)
                  }}</span>
                  @if (a.atrasada) {
                    <span class="sub">atrasada</span>
                  }
                  @if (a.foraLimite) {
                    <span class="sub">fora do limite</span>
                  }
                </td>
                <td class="acoes">
                  <button type="button" class="btn" (click)="abrirDetalhe(a)">Abrir</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        <div class="barra">
          <span>{{ total() }} análise(s)</span>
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

    @if (programando()) {
      <il-janela titulo="Programar análise" (fechar)="programando.set(false)">
        <il-campo
          rotulo="Amostragem concluída (lote · material · análise)"
          tipo="lista"
          [opcoes]="solicitacoesOpcoes()"
          [controle]="solicitacao"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Analista"
          tipo="lista"
          [opcoes]="analistasDoTipo()"
          [controle]="analista"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Data de início"
          tipo="date"
          [controle]="dataInicio"
          [obrigatorio]="true"
        />
        @if (erroDaJanela(); as msg) {
          <p class="msg bad" role="alert">{{ msg }}</p>
        }
        <div class="acoes">
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="programar()"
          >
            Programar
          </button>
          <button type="button" class="btn" (click)="programando.set(false)">Cancelar</button>
        </div>
      </il-janela>
    }

    @if (aberta(); as a) {
      <il-janela [titulo]="'Análise ' + a.numero" (fechar)="fecharDetalhe()">
        <p class="sub">
          {{ a.material }} · lote {{ a.lote }} · {{ rotuloTipo(a.tipoAnalise) }} ·
          <strong>{{ rotuloSituacao(a.situacao) }}</strong>
        </p>
        @if (detalhe(); as d) {
          <p class="sub">
            Analista {{ d['analista_nome'] }} · início {{ a.dataInicio | date: 'dd/MM/yyyy' }} ·
            amostragem {{ d['amostragem_numero'] }} · situação do lote {{ d['lote_situacao'] }}
            @if (d['concluida_por_nome']) {
              · concluída por {{ d['concluida_por_nome'] }}
            }
          </p>
        }
        @if (a.foraLimite) {
          <p class="msg bad" role="status">
            Há resultado fora do limite. O laudo não poderá aprovar este lote sem tratamento.
          </p>
        }
        <table class="tabela">
          <caption class="visually-hidden">
            Ensaios da análise
          </caption>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Ensaio</th>
              <th scope="col">Limite</th>
              <th scope="col">Resultado</th>
              <th scope="col">Equipamento</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (e of ensaios(); track e.id) {
              <tr>
                <td>{{ e.ordem }}</td>
                <td>
                  {{ e.nome }}
                  @if (e.metodo) {
                    <span class="sub">método: {{ e.metodo }}</span>
                  }
                  <span class="sub">regra {{ e.regra }}</span>
                </td>
                <td>{{ e.limite }}</td>
                <td>
                  {{ e.resultado }}
                  @if (e.teor) {
                    <span class="sub">teor {{ e.teor }} %</span>
                  }
                </td>
                <td>
                  {{ e.equipamento }}
                  @if (e.padrao) {
                    <span class="sub">padrão {{ e.padrao }}</span>
                  }
                </td>
                <td>
                  @if (e.classificacao) {
                    <span class="pill" [class.warn]="e.classificacao === 'fora'">{{
                      e.classificacao === 'fora' ? 'Fora do limite' : 'Dentro'
                    }}</span>
                  } @else {
                    <span class="sub">sem resultado</span>
                  }
                </td>
                <td class="acoes">
                  @if (podeDigitar()) {
                    <button type="button" class="btn" (click)="escolherEnsaio(e)">
                      {{ e.classificacao ? 'Corrigir' : 'Digitar' }}
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>

        @if (ensaioAberto(); as e) {
          <h2>{{ e.classificacao ? 'Corrigir' : 'Digitar' }}: {{ e.nome }}</h2>
          @if (e.tipoResultado === 'faixa') {
            <il-campo
              rotulo="Resultado (número)"
              modo="decimal"
              [controle]="resultado"
              [obrigatorio]="true"
            />
          } @else {
            <il-campo
              rotulo="Resultado"
              tipo="lista"
              [opcoes]="conformidade"
              [controle]="resultado"
              [obrigatorio]="true"
            />
          }
          <il-campo
            rotulo="Data do ensaio"
            tipo="date"
            [controle]="dataEnsaio"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Equipamento usado"
            tipo="lista"
            [opcoes]="equipamentos()"
            [controle]="equipamento"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Padrão de referência (se usou)"
            tipo="lista"
            [opcoes]="padroes()"
            [controle]="padrao"
          />
          <il-campo rotulo="Cálculo" [controle]="calculo" [maximo]="300" />
          @if (e.exigeTeor) {
            <il-campo rotulo="Teor (%)" modo="decimal" [controle]="teor" [obrigatorio]="true" />
          }
          <il-campo rotulo="Observação (obrigatória se fora do limite)" [controle]="observacao" />
          @if (e.classificacao) {
            <il-campo
              rotulo="Motivo da correção"
              [controle]="motivoCorrecao"
              [obrigatorio]="true"
            />
          }
          <div class="acoes">
            <button
              type="button"
              class="btn primary"
              [disabled]="trabalhando()"
              (click)="salvarResultado()"
            >
              Salvar resultado
            </button>
            <button type="button" class="btn" (click)="ensaioAberto.set(null)">Fechar</button>
          </div>
        }

        @if (erroDaJanela(); as msg) {
          <p class="msg bad" role="alert">{{ msg }}</p>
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
          @if (podeDigitar()) {
            <h2>Concluir a análise</h2>
            <il-campo
              rotulo="Sua senha (assinatura do analista)"
              tipo="password"
              autocompletar="current-password"
              [controle]="senha"
            />
            <div class="acoes">
              <button
                type="button"
                class="btn primary"
                [disabled]="trabalhando()"
                (click)="concluir()"
              >
                Assinar e concluir
              </button>
            </div>
          }
          @if (podeAdministrar()) {
            @if (a.situacao === 'programada') {
              <h2>Reagendar</h2>
              <il-campo
                rotulo="Novo analista"
                tipo="lista"
                [opcoes]="analistasDoTipo()"
                [controle]="analista"
              />
              <il-campo rotulo="Nova data de início" tipo="date" [controle]="dataInicio" />
              <il-campo rotulo="Motivo do reagendamento" [controle]="motivo" />
              <div class="acoes">
                <button type="button" class="btn" [disabled]="trabalhando()" (click)="reagendar()">
                  Reagendar
                </button>
              </div>
            }
            <h2>Cancelar a análise</h2>
            <il-campo rotulo="Motivo do cancelamento" [controle]="motivoCancelar" />
            <div class="acoes">
              <button type="button" class="btn" [disabled]="trabalhando()" (click)="cancelar()">
                Cancelar análise
              </button>
            </div>
          }
        }
        @if (historico().length > 0) {
          <h2>Histórico</h2>
          <ul>
            @for (p of historico(); track $index) {
              <li>
                {{ p.em | date: 'dd/MM/yyyy HH:mm' }} · {{ p.quem }} · {{ rotuloPasso(p.passo) }}
                @if (p.assinada) {
                  · assinada
                }
                @if (p.motivo) {
                  · {{ p.motivo }}
                }
                @if (p.valorAnterior) {
                  · valor anterior: {{ p.valorAnterior }}
                }
              </li>
            }
          </ul>
        }
      </il-janela>
    }
  `,
})
export class Analises implements OnInit {
  private readonly banco = inject(BancoService);
  protected readonly sessao = inject(SessaoService);

  protected readonly tamanho = TAMANHO;
  protected readonly tipos = TIPOS;
  protected readonly situacoes = SITUACOES;
  protected readonly simNao = SIM_NAO;
  protected readonly conformidade = CONFORMIDADE;
  protected readonly linhas = signal<Analise[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly programando = signal(false);
  protected readonly aberta = signal<Analise | null>(null);
  protected readonly detalhe = signal<Detalhe | null>(null);
  protected readonly ensaios = signal<Ensaio[]>([]);
  protected readonly ensaioAberto = signal<Ensaio | null>(null);
  protected readonly historico = signal<Passo[]>([]);
  protected readonly pedirCodigo = signal(false);
  protected readonly solicitacoes = signal<Solicitacao[]>([]);
  protected readonly analistasPorTipo = signal<Record<string, OpcaoDeLista[]>>({});
  protected readonly equipamentos = signal<OpcaoDeLista[]>([]);
  protected readonly padroes = signal<OpcaoDeLista[]>([]);
  protected readonly solicitacoesOpcoes = signal<OpcaoDeLista[]>([]);
  protected readonly tipoDaTela = signal('fisico_quimica');

  protected readonly filtroSituacao = new FormControl('', { nonNullable: true });
  protected readonly filtroTipo = new FormControl('', { nonNullable: true });
  protected readonly filtroAtrasadas = new FormControl('', { nonNullable: true });
  protected readonly filtroFora = new FormControl('', { nonNullable: true });
  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly solicitacao = new FormControl('', { nonNullable: true });
  protected readonly analista = new FormControl('', { nonNullable: true });
  protected readonly dataInicio = new FormControl('', { nonNullable: true });
  protected readonly resultado = new FormControl('', { nonNullable: true });
  protected readonly dataEnsaio = new FormControl('', { nonNullable: true });
  protected readonly equipamento = new FormControl('', { nonNullable: true });
  protected readonly padrao = new FormControl('', { nonNullable: true });
  protected readonly calculo = new FormControl('', { nonNullable: true });
  protected readonly teor = new FormControl('', { nonNullable: true });
  protected readonly observacao = new FormControl('', { nonNullable: true });
  protected readonly motivoCorrecao = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly motivoCancelar = new FormControl('', { nonNullable: true });
  protected readonly codigo = new FormControl('', { nonNullable: true });
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.busca.valueChanges.subscribe(() => {
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => void this.carregar(0), 300);
    });
    for (const c of [this.filtroSituacao, this.filtroTipo, this.filtroAtrasadas, this.filtroFora]) {
      c.valueChanges.subscribe(() => void this.carregar(0));
    }
    this.solicitacao.valueChanges.subscribe((id) => {
      const s = this.solicitacoes().find((x) => x.id + '|' + x.tipo === id);
      if (s) this.tipoDaTela.set(s.tipo);
      this.analista.setValue('');
    });
    void this.carregar(0);
  }

  /** Só o analista digita e conclui: a tela mostra os botões por conveniência; o banco confere. */
  protected podeDigitar(): boolean {
    const a = this.aberta();
    if (!a || !['programada', 'em_andamento'].includes(a.situacao)) return false;
    const funcao =
      a.tipoAnalise === 'fisico_quimica' ? 'qualidade.analise_fq' : 'qualidade.analise_micro';
    return this.sessao.pode(funcao, 'alterar');
  }
  protected podeAdministrar(): boolean {
    const a = this.aberta();
    return (
      !!a &&
      ['programada', 'em_andamento'].includes(a.situacao) &&
      this.sessao.pode('qualidade.analise', 'alterar')
    );
  }
  protected analistasDoTipo(): OpcaoDeLista[] {
    const a = this.aberta();
    const tipo = a ? a.tipoAnalise : this.tipoDaTela();
    return [{ valor: '', rotulo: '(escolha)' }, ...(this.analistasPorTipo()[tipo] ?? [])];
  }
  protected rotuloSituacao(s: string): string {
    return ROTULO_SITUACAO.get(s) ?? s;
  }
  protected rotuloTipo(t: string): string {
    return ROTULO_TIPO.get(t) ?? t;
  }
  protected rotuloPasso(p: string): string {
    return ROTULO_PASSO[p] ?? p;
  }
  protected irParaPagina(pagina: number): void {
    void this.carregar(pagina);
  }

  private async carregar(pagina: number): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_analises', {
        p_situacao: this.filtroSituacao.value || undefined,
        p_busca: this.busca.value.trim() || undefined,
        p_tipo: this.filtroTipo.value || undefined,
        p_atrasadas: this.filtroAtrasadas.value === 'sim',
        p_fora_limite: this.filtroFora.value === 'sim',
        p_limite: TAMANHO,
        p_deslocamento: pagina * TAMANHO,
      });
      this.pagina.set(pagina);
      this.total.set(linhas[0]?.total ?? 0);
      this.linhas.set(
        linhas.map((l): Analise => ({
          id: l.id ?? '',
          numero: l.numero ?? '',
          lote: l.lote ?? '',
          material: l.material ?? '',
          tipoAnalise: l.tipo_analise ?? '',
          analista: l.analista ?? '',
          dataInicio: l.data_inicio ?? '',
          situacao: l.situacao ?? '',
          versao: l.versao ?? 0,
          ensaios: l.ensaios ?? 0,
          preenchidos: l.preenchidos ?? 0,
          foraLimite: !!l.fora_limite,
          atrasada: !!l.atrasada,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  private async carregarAnalistas(): Promise<void> {
    const mapa: Record<string, OpcaoDeLista[]> = {};
    for (const t of TIPOS) {
      const lista = await this.banco.rpc('analistas', { p_tipo: t.valor });
      mapa[t.valor] = lista.map((u) => ({ valor: u.id ?? '', rotulo: u.nome ?? '' }));
    }
    this.analistasPorTipo.set(mapa);
  }

  // ---- Programar
  protected async abrirProgramar(): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    this.aberta.set(null);
    try {
      const sols = await this.banco.rpc('solicitacoes_para_analise');
      const lista = sols.map((s): Solicitacao => ({
        id: s.id ?? '',
        tipo: s.tipo_analise ?? '',
        rotulo: `${s.lote ?? ''} · ${s.material ?? ''} · ${this.rotuloTipo(s.tipo_analise ?? '')}`,
      }));
      this.solicitacoes.set(lista);
      this.solicitacoesOpcoes.set([
        { valor: '', rotulo: '(escolha)' },
        ...lista.map((s) => ({ valor: s.id + '|' + s.tipo, rotulo: s.rotulo })),
      ]);
      await this.carregarAnalistas();
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
      return;
    }
    for (const c of [this.solicitacao, this.analista, this.dataInicio]) c.setValue('');
    this.programando.set(true);
  }

  protected async programar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const [id, tipo] = this.solicitacao.value.split('|');
      await this.banco.rpc('programar_analise', {
        p_solicitacao: id ?? '',
        p_tipo: tipo ?? '',
        p_analista: this.analista.value,
        p_data: this.dataInicio.value,
      });
      this.programando.set(false);
      this.aviso.set('Análise programada.');
      await this.carregar(0);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Detalhe
  protected async abrirDetalhe(a: Analise): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    this.pedirCodigo.set(false);
    this.ensaioAberto.set(null);
    for (const c of [
      this.senha,
      this.motivo,
      this.motivoCancelar,
      this.codigo,
      this.analista,
      this.dataInicio,
    ]) {
      c.reset('');
    }
    try {
      await this.carregarApoioDoEnsaio();
      await this.recarregarDetalhe(a);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  protected fecharDetalhe(): void {
    this.aberta.set(null);
    this.ensaioAberto.set(null);
  }

  private async carregarApoioDoEnsaio(): Promise<void> {
    const eq = await this.banco.rpc('equipamentos_para_analise');
    this.equipamentos.set([
      { valor: '', rotulo: '(escolha)' },
      ...eq.map((b) => ({ valor: b.id ?? '', rotulo: `${b.codigo ?? ''} · ${b.descricao ?? ''}` })),
    ]);
    const pd = await this.banco.rpc('padroes_para_analise', {});
    this.padroes.set([
      { valor: '', rotulo: '(não usou)' },
      ...pd.map((p) => ({ valor: p.id ?? '', rotulo: `${p.codigo ?? ''} · lote ${p.lote ?? ''}` })),
    ]);
    if (
      Object.keys(this.analistasPorTipo()).length === 0 &&
      this.sessao.pode('qualidade.analise', 'alterar')
    ) {
      await this.carregarAnalistas();
    }
  }

  private async recarregarDetalhe(a: Analise): Promise<void> {
    const d = (await this.banco.rpc('detalhe_da_analise', {
      p_analise: a.id,
    })) as unknown as Detalhe;
    this.detalhe.set(d);
    const lista = (d['ensaios'] as Record<string, unknown>[] | undefined) ?? [];
    this.ensaios.set(
      lista.map((e): Ensaio => {
        const faixa = e['tipo_resultado'] === 'faixa';
        const min = textoOuNulo(e['minimo']);
        const max = textoOuNulo(e['maximo']);
        const un = texto(e['unidade']);
        const limite = faixa
          ? [min !== null ? `mín. ${Number(min)}` : '', max !== null ? `máx. ${Number(max)}` : '']
              .filter((x) => x)
              .join(' · ') + (un ? ` ${un}` : '')
          : 'conforme';
        const num = textoOuNulo(e['resultado_num']);
        const conf = e['resultado_conforme'];
        return {
          id: texto(e['id']),
          ordem: Number(e['ordem']),
          nome: texto(e['ensaio']),
          metodo: textoOuNulo(e['metodo']),
          tipoResultado: texto(e['tipo_resultado']),
          limite,
          exigeTeor: !!e['exige_teor'],
          regra: texto(e['regra']),
          resultado:
            num !== null
              ? `${Number(num)} ${un}`.trim()
              : conf === true
                ? 'Conforme'
                : conf === false
                  ? 'Não conforme'
                  : '',
          classificacao: textoOuNulo(e['classificacao']),
          dataEnsaio: textoOuNulo(e['data_ensaio']),
          equipamentoId: textoOuNulo(e['equipamento_id']),
          equipamento: textoOuNulo(e['equipamento']),
          padraoId: textoOuNulo(e['padrao_id']),
          padrao: textoOuNulo(e['padrao']),
          calculo: textoOuNulo(e['calculo']),
          teor: e['teor'] === null || e['teor'] === undefined ? '' : String(Number(e['teor'])),
          observacao: textoOuNulo(e['observacao']),
        };
      }),
    );
    this.historico.set(
      this.sessao.pode('qualidade.analise', 'consultar_historico')
        ? (await this.banco.rpc('historico_da_analise', { p_analise: a.id })).map((h): Passo => ({
            em: h.em ?? '',
            passo: h.passo ?? '',
            motivo: h.motivo,
            valorAnterior: h.valor_anterior,
            assinada: !!h.assinada,
            quem: h.quem ?? '',
          }))
        : [],
    );
    this.aberta.set(a);
  }

  protected escolherEnsaio(e: Ensaio): void {
    this.erroDaJanela.set(null);
    this.resultado.setValue(
      e.tipoResultado === 'faixa'
        ? e.resultado.replace(/[^0-9,.-]/g, '').trim()
        : e.resultado === 'Conforme'
          ? 'conforme'
          : e.resultado === 'Não conforme'
            ? 'não conforme'
            : '',
    );
    this.dataEnsaio.setValue(e.dataEnsaio ?? '');
    this.equipamento.setValue(e.equipamentoId ?? '');
    this.padrao.setValue(e.padraoId ?? '');
    this.calculo.setValue(e.calculo ?? '');
    this.teor.setValue(e.teor);
    this.observacao.setValue(e.observacao ?? '');
    this.motivoCorrecao.setValue('');
    this.ensaioAberto.set(e);
  }

  /** Executa um passo, recarrega a lista e reabre o detalhe com a versão nova (que vem do banco, nunca inventada). */
  private async passo(
    mensagem: string,
    fazer: (a: Analise) => Promise<void>,
    fecharDepois = false,
  ): Promise<void> {
    const a = this.aberta();
    if (!a || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await fazer(a);
      this.aviso.set(mensagem);
      await this.carregar(this.pagina());
      const atual = this.linhas().find((x) => x.id === a.id);
      if (atual && !fecharDepois) {
        for (const c of [this.senha, this.motivo, this.motivoCancelar]) c.reset('');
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

  protected async salvarResultado(): Promise<void> {
    const e = this.ensaioAberto();
    if (!e) return;
    await this.passo('Resultado gravado.', async (a) => {
      await this.banco.rpc('registrar_resultado', {
        p_analise: a.id,
        p_versao: a.versao,
        p_ensaio: e.id,
        p_resultado: this.resultado.value,
        p_data: this.dataEnsaio.value,
        p_equipamento: this.equipamento.value || (null as unknown as string),
        p_padrao: this.padrao.value || (null as unknown as string),
        p_calculo: this.calculo.value,
        p_teor: decimal(this.teor.value),
        p_observacao: this.observacao.value,
        p_motivo: this.motivoCorrecao.value || undefined,
      });
    });
    if (!this.erroDaJanela()) this.ensaioAberto.set(null);
  }

  protected reagendar(): Promise<void> {
    return this.passo('Análise reagendada.', async (a) => {
      await this.banco.rpc('reagendar_analise', {
        p_analise: a.id,
        p_versao: a.versao,
        p_analista: this.analista.value,
        p_data: this.dataInicio.value,
        p_motivo: this.motivo.value,
      });
    });
  }

  protected cancelar(): Promise<void> {
    return this.passo(
      'Análise cancelada.',
      async (a) => {
        await this.banco.rpc('cancelar_analise', {
          p_analise: a.id,
          p_versao: a.versao,
          p_motivo: this.motivoCancelar.value,
        });
      },
      true,
    );
  }

  protected async concluir(): Promise<void> {
    const a = this.aberta();
    if (!a || this.trabalhando()) return;
    this.erroDaJanela.set(null);
    const falha = await this.assinar(a);
    this.senha.reset('');
    if (falha) {
      this.erroDaJanela.set(falha);
      return;
    }
    await this.passo('Análise concluída. Ela aguarda o laudo.', async (x) => {
      await this.banco.rpc('concluir_analise', { p_analise: x.id, p_versao: x.versao });
    });
  }

  /** Assina e devolve a mensagem de erro, ou null quando a assinatura foi registrada. */
  private async assinar(a: Analise): Promise<string | null> {
    this.trabalhando.set(true);
    try {
      const [ass] = await this.banco.rpc('assinar_registro', {
        p_tabela: 'analises',
        p_registro_id: a.id,
        p_significado: 'autor',
        p_motivo: 'Conclusão da análise',
        p_senha: this.senha.value,
      });
      return ass?.ok ? null : (ass?.mensagem ?? 'A assinatura não foi registrada.');
    } catch (e) {
      const msg = mensagemDeErro(e);
      if (/duas etapas/i.test(msg)) this.pedirCodigo.set(true);
      return msg;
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

  protected async exportar(): Promise<void> {
    if (this.exportando()) return;
    this.exportando.set(true);
    this.erro.set(null);
    this.aviso.set(null);
    try {
      const linhas = await this.banco.rpc('exportar_analises', {
        p_situacao: this.filtroSituacao.value || undefined,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `analises-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'numero', rotulo: 'Número' },
            { chave: 'lote', rotulo: 'Lote' },
            { chave: 'material', rotulo: 'Material' },
            { chave: 'tipo_analise', rotulo: 'Análise' },
            { chave: 'analista', rotulo: 'Analista' },
            { chave: 'data_inicio', rotulo: 'Início' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'fora_limite', rotulo: 'Fora do limite' },
            { chave: 'concluida_em', rotulo: 'Concluída em' },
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
