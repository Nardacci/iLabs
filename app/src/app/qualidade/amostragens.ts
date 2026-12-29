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

interface Amostragem {
  id: string;
  numero: string;
  lote: string;
  material: string;
  tipoAnalise: string;
  responsavel: string;
  dataInicio: string;
  situacao: string;
  versao: number;
  regra: string;
  atrasada: boolean;
}
interface Passo {
  em: string;
  passo: string;
  motivo: string | null;
  assinada: boolean;
  quem: string;
}
interface Pergunta {
  ordem: number;
  texto: string;
  obrigatoria: boolean;
  resposta: FormControl<string>;
  observacao: FormControl<string>;
}
interface Resposta {
  ordem: number;
  pergunta: string;
  resposta: string;
  observacao: string | null;
}
type Detalhe = Record<string, unknown>;

const TIPOS: readonly OpcaoDeLista[] = [
  { valor: 'fisico_quimica', rotulo: 'Físico-química' },
  { valor: 'microbiologica', rotulo: 'Microbiológica' },
];
const SITUACOES: readonly OpcaoDeLista[] = [
  { valor: 'programada', rotulo: 'Programada' },
  { valor: 'amostrada', rotulo: 'Amostrada (falta verificar)' },
  { valor: 'concluida', rotulo: 'Concluída' },
  { valor: 'cancelada', rotulo: 'Cancelada' },
];
const RESPOSTAS: readonly OpcaoDeLista[] = [
  { valor: 'sim', rotulo: 'Sim' },
  { valor: 'nao', rotulo: 'Não' },
  { valor: 'nao_se_aplica', rotulo: 'Não se aplica' },
];
const ROTULO_SITUACAO = new Map(SITUACOES.map((s) => [s.valor, s.rotulo]));
const ROTULO_TIPO = new Map(TIPOS.map((t) => [t.valor, t.rotulo]));
const ROTULO_RESPOSTA = new Map(RESPOSTAS.map((r) => [r.valor, r.rotulo]));

function decimal(texto: string): number | null {
  const t = texto.trim().replace(',', '.');
  return t === '' || Number.isNaN(Number(t)) ? null : Number(t);
}

/**
 * Amostragens (AR-AGM-01). A tela coleta e mostra; o banco confere a regra vigente, quem pode,
 * as datas, as quantidades, as assinaturas e a segunda pessoa em toda gravação.
 */
@Component({
  selector: 'il-amostragens',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Amostragens</h1>
      @if (sessao.pode('qualidade.amostragem', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirProgramar()">
          Programar amostragem
        </button>
      }
      @if (sessao.pode('qualidade.amostragem', 'imprimir')) {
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
        A amostragem segue a regra aprovada do material. Quem retira a amostra registra e assina;
        outra pessoa confere e assina.
      </p>
      <div class="barra">
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="filtroSituacao" />
        <il-campo
          rotulo="Só atrasadas"
          tipo="lista"
          [opcoes]="simNao"
          [controle]="filtroAtrasadas"
        />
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
        <p class="msg" role="status">Nenhuma amostragem encontrada.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Amostragens
          </caption>
          <thead>
            <tr>
              <th scope="col">Número</th>
              <th scope="col">Lote</th>
              <th scope="col">Material</th>
              <th scope="col">Análise</th>
              <th scope="col">Responsável</th>
              <th scope="col">Início</th>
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
                <td>{{ a.responsavel }}</td>
                <td>{{ a.dataInicio | date: 'dd/MM/yyyy' }}</td>
                <td>
                  <span class="pill" [class.warn]="a.atrasada">{{
                    rotuloSituacao(a.situacao)
                  }}</span>
                  @if (a.atrasada) {
                    <span class="sub">atrasada</span>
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
          <span>{{ total() }} amostragem(ns)</span>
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
      <il-janela titulo="Programar amostragem" (fechar)="programando.set(false)">
        <il-campo
          rotulo="Solicitação de análise (lote)"
          tipo="lista"
          [opcoes]="solicitacoes()"
          [controle]="solicitacao"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Tipo de análise"
          tipo="lista"
          [opcoes]="tipos"
          [controle]="tipo"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Responsável pela retirada"
          tipo="lista"
          [opcoes]="amostradores()"
          [controle]="responsavel"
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
      <il-janela [titulo]="'Amostragem ' + a.numero" (fechar)="aberta.set(null)">
        <p class="sub">
          {{ a.material }} · lote {{ a.lote }} · {{ rotuloTipo(a.tipoAnalise) }} · regra
          {{ a.regra }} · <strong>{{ rotuloSituacao(a.situacao) }}</strong>
        </p>
        @if (detalhe(); as d) {
          <p class="sub">
            Responsável: {{ d['responsavel_nome'] }} · início
            {{ a.dataInicio | date: 'dd/MM/yyyy' }} · lote com {{ d['lote_quantidade'] }}
            {{ d['unidade_sigla'] }}
            @if (d['regra_metodo']) {
              · método: {{ d['regra_metodo'] }}
            }
            @if (d['regra_utensilios']) {
              · utensílios: {{ d['regra_utensilios'] }}
            }
            @if (d['amostrador_nome']) {
              · retirada por {{ d['amostrador_nome'] }}: análise {{ d['qtd_analise'] }}, retenção
              {{ d['qtd_retencao'] }}, referência {{ d['qtd_referencia'] }}, estabilidade
              {{ d['qtd_estabilidade'] }}
            }
            @if (d['verificador_nome']) {
              · verificada por {{ d['verificador_nome'] }}
            }
          </p>
        }
        @if (respostas().length > 0) {
          <h2>Checklist respondido</h2>
          <ul>
            @for (r of respostas(); track r.ordem) {
              <li>
                {{ r.pergunta }}: <strong>{{ rotuloResposta(r.resposta) }}</strong
                >{{ r.observacao ? ' (' + r.observacao + ')' : '' }}
              </li>
            }
          </ul>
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
          @if (
            a.situacao === 'programada' && sessao.pode('qualidade.amostragem_registrar', 'alterar')
          ) {
            <h2>Registrar a retirada da amostra</h2>
            <il-campo
              rotulo="Data da retirada"
              tipo="date"
              [controle]="dataRetirada"
              [obrigatorio]="true"
            />
            <il-campo
              rotulo="Hora da retirada (HH:MM)"
              [controle]="horaRetirada"
              [maximo]="5"
              [obrigatorio]="true"
            />
            <il-campo
              rotulo="Quantidade para análise"
              modo="decimal"
              [controle]="qtdAnalise"
              [obrigatorio]="true"
            />
            <il-campo rotulo="Quantidade para retenção" modo="decimal" [controle]="qtdRetencao" />
            <il-campo
              rotulo="Quantidade para referência"
              modo="decimal"
              [controle]="qtdReferencia"
            />
            <il-campo
              rotulo="Quantidade para estabilidade"
              modo="decimal"
              [controle]="qtdEstabilidade"
            />
            <il-campo rotulo="Observação" [controle]="observacao" [maximo]="200" />
            @for (p of perguntas(); track p.ordem) {
              <il-campo
                [rotulo]="p.texto + (p.obrigatoria ? ' (obrigatória)' : '')"
                tipo="lista"
                [opcoes]="respostasPossiveis"
                [controle]="p.resposta"
              />
              <il-campo
                [rotulo]="'Observação da pergunta ' + p.ordem"
                [controle]="p.observacao"
                [maximo]="200"
              />
            }
            <il-campo
              rotulo="Sua senha (assinatura de quem retirou)"
              tipo="password"
              autocompletar="current-password"
              [controle]="senha"
            />
            <div class="acoes">
              <button
                type="button"
                class="btn primary"
                [disabled]="trabalhando()"
                (click)="registrar()"
              >
                Assinar e registrar
              </button>
            </div>
          }
          @if (
            a.situacao === 'amostrada' && sessao.pode('qualidade.amostragem_verificar', 'alterar')
          ) {
            <h2>Verificar o registro</h2>
            <il-campo
              rotulo="Sua senha (assinatura do verificador)"
              tipo="password"
              autocompletar="current-password"
              [controle]="senha"
            />
            <div class="acoes">
              <button
                type="button"
                class="btn primary"
                [disabled]="trabalhando()"
                (click)="verificar()"
              >
                Assinar e verificar
              </button>
            </div>
          }
          @if (a.situacao === 'programada' && sessao.pode('qualidade.amostragem', 'alterar')) {
            <h2>Reagendar</h2>
            <il-campo
              rotulo="Novo responsável"
              tipo="lista"
              [opcoes]="amostradores()"
              [controle]="responsavel"
            />
            <il-campo rotulo="Nova data de início" tipo="date" [controle]="dataInicio" />
            <il-campo rotulo="Motivo" [controle]="motivo" />
            <div class="acoes">
              <button type="button" class="btn" [disabled]="trabalhando()" (click)="reagendar()">
                Reagendar
              </button>
            </div>
          }
          @if (
            (a.situacao === 'programada' || a.situacao === 'amostrada') &&
            sessao.pode('qualidade.amostragem', 'alterar')
          ) {
            <h2>Cancelar</h2>
            <il-campo rotulo="Motivo do cancelamento" [controle]="motivoCancelar" />
            <div class="acoes">
              <button type="button" class="btn" [disabled]="trabalhando()" (click)="cancelar()">
                Cancelar amostragem
              </button>
            </div>
          }
        }
        @if (historico().length > 0) {
          <h2>Histórico</h2>
          <ul>
            @for (p of historico(); track $index) {
              <li>
                {{ p.em | date: 'dd/MM/yyyy HH:mm' }} · {{ p.quem }} · {{ p.passo }}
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
export class Amostragens implements OnInit {
  private readonly banco = inject(BancoService);
  protected readonly sessao = inject(SessaoService);

  protected readonly tamanho = TAMANHO;
  protected readonly tipos = TIPOS;
  protected readonly situacoes: readonly OpcaoDeLista[] = [
    { valor: '', rotulo: 'Todas' },
    ...SITUACOES,
  ];
  protected readonly simNao: readonly OpcaoDeLista[] = [
    { valor: '', rotulo: 'Não' },
    { valor: 'sim', rotulo: 'Sim' },
  ];
  protected readonly respostasPossiveis: readonly OpcaoDeLista[] = [
    { valor: '', rotulo: '(escolha)' },
    ...RESPOSTAS,
  ];
  protected readonly linhas = signal<Amostragem[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly programando = signal(false);
  protected readonly aberta = signal<Amostragem | null>(null);
  protected readonly detalhe = signal<Detalhe | null>(null);
  protected readonly respostas = signal<Resposta[]>([]);
  protected readonly perguntas = signal<Pergunta[]>([]);
  protected readonly historico = signal<Passo[]>([]);
  protected readonly pedirCodigo = signal(false);
  protected readonly solicitacoes = signal<OpcaoDeLista[]>([]);
  protected readonly amostradores = signal<OpcaoDeLista[]>([]);

  protected readonly filtroSituacao = new FormControl('', { nonNullable: true });
  protected readonly filtroAtrasadas = new FormControl('', { nonNullable: true });
  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly solicitacao = new FormControl('', { nonNullable: true });
  protected readonly tipo = new FormControl('fisico_quimica', { nonNullable: true });
  protected readonly responsavel = new FormControl('', { nonNullable: true });
  protected readonly dataInicio = new FormControl('', { nonNullable: true });
  protected readonly dataRetirada = new FormControl('', { nonNullable: true });
  protected readonly horaRetirada = new FormControl('', { nonNullable: true });
  protected readonly qtdAnalise = new FormControl('', { nonNullable: true });
  protected readonly qtdRetencao = new FormControl('0', { nonNullable: true });
  protected readonly qtdReferencia = new FormControl('0', { nonNullable: true });
  protected readonly qtdEstabilidade = new FormControl('0', { nonNullable: true });
  protected readonly observacao = new FormControl('', { nonNullable: true });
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
    this.filtroSituacao.valueChanges.subscribe(() => void this.carregar(0));
    this.filtroAtrasadas.valueChanges.subscribe(() => void this.carregar(0));
    void this.carregar(0);
  }

  protected rotuloSituacao(s: string): string {
    return ROTULO_SITUACAO.get(s) ?? s;
  }
  protected rotuloTipo(t: string): string {
    return ROTULO_TIPO.get(t) ?? t;
  }
  protected rotuloResposta(r: string): string {
    return ROTULO_RESPOSTA.get(r) ?? r;
  }
  protected irParaPagina(pagina: number): void {
    void this.carregar(pagina);
  }

  private async carregar(pagina: number): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_amostragens', {
        p_situacao: this.filtroSituacao.value || undefined,
        p_busca: this.busca.value.trim() || undefined,
        p_atrasadas: this.filtroAtrasadas.value === 'sim',
        p_limite: TAMANHO,
        p_deslocamento: pagina * TAMANHO,
      });
      this.pagina.set(pagina);
      this.total.set(linhas[0]?.total ?? 0);
      this.linhas.set(
        linhas.map((l): Amostragem => ({
          id: l.id ?? '',
          numero: l.numero ?? '',
          lote: l.lote ?? '',
          material: l.material ?? '',
          tipoAnalise: l.tipo_analise ?? '',
          responsavel: l.responsavel ?? '',
          dataInicio: l.data_inicio ?? '',
          situacao: l.situacao ?? '',
          versao: l.versao ?? 0,
          regra: l.regra ?? '',
          atrasada: !!l.atrasada,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  private async carregarAmostradores(): Promise<void> {
    const lista = await this.banco.rpc('amostradores');
    this.amostradores.set(lista.map((u) => ({ valor: u.id ?? '', rotulo: u.nome ?? '' })));
  }

  // ---- Programar
  protected async abrirProgramar(): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    try {
      const sols = await this.banco.rpc('solicitacoes_para_amostragem');
      this.solicitacoes.set(
        sols.map((s) => ({
          valor: s.id ?? '',
          rotulo: `${s.lote ?? ''} · ${s.material ?? ''}${s.tipos_programados ? ' (já programada)' : ''}`,
        })),
      );
      await this.carregarAmostradores();
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
      return;
    }
    for (const c of [this.solicitacao, this.responsavel, this.dataInicio]) c.setValue('');
    this.tipo.setValue('fisico_quimica');
    this.programando.set(true);
  }

  protected async programar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('programar_amostragem', {
        p_solicitacao: this.solicitacao.value,
        p_tipo: this.tipo.value,
        p_responsavel: this.responsavel.value,
        p_data: this.dataInicio.value,
      });
      this.programando.set(false);
      this.aviso.set('Amostragem programada.');
      await this.carregar(0);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Detalhe e passos
  protected async abrirDetalhe(a: Amostragem): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    this.pedirCodigo.set(false);
    for (const c of [
      this.senha,
      this.motivo,
      this.motivoCancelar,
      this.codigo,
      this.observacao,
      this.qtdAnalise,
      this.dataRetirada,
      this.horaRetirada,
      this.dataInicio,
      this.responsavel,
    ])
      c.reset('');
    for (const c of [this.qtdRetencao, this.qtdReferencia, this.qtdEstabilidade]) c.setValue('0');
    try {
      if (a.situacao === 'programada' && this.sessao.pode('qualidade.amostragem', 'alterar')) {
        await this.carregarAmostradores();
      }
      await this.recarregarDetalhe(a);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  private async recarregarDetalhe(a: Amostragem): Promise<void> {
    const d = (await this.banco.rpc('detalhe_da_amostragem', {
      p_amostragem: a.id,
    })) as unknown as Detalhe;
    this.detalhe.set(d);
    this.respostas.set(
      ((d['respostas'] as Resposta[] | undefined) ?? []).map((r) => ({
        ordem: r.ordem,
        pergunta: r.pergunta,
        resposta: r.resposta,
        observacao: r.observacao,
      })),
    );
    this.perguntas.set(
      (
        (d['perguntas'] as { ordem: number; texto: string; obrigatoria: boolean }[] | undefined) ??
        []
      ).map((p) => ({
        ordem: p.ordem,
        texto: p.texto,
        obrigatoria: p.obrigatoria,
        resposta: new FormControl('', { nonNullable: true }),
        observacao: new FormControl('', { nonNullable: true }),
      })),
    );
    this.historico.set(
      this.sessao.pode('qualidade.amostragem', 'consultar_historico')
        ? (await this.banco.rpc('historico_da_amostragem', { p_amostragem: a.id })).map(
            (h): Passo => ({
              em: h.em ?? '',
              passo: h.passo ?? '',
              motivo: h.motivo,
              assinada: !!h.assinada,
              quem: h.quem ?? '',
            }),
          )
        : [],
    );
    this.aberta.set(a);
  }

  /** Executa um passo, recarrega a lista e reabre o detalhe com a versão nova (que vem do banco, nunca inventada). */
  private async passo(mensagem: string, fazer: (a: Amostragem) => Promise<void>): Promise<void> {
    const a = this.aberta();
    if (!a || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await fazer(a);
      this.aviso.set(mensagem);
      await this.carregar(this.pagina());
      const atual = this.linhas().find((x) => x.id === a.id);
      if (atual) {
        for (const c of [this.senha, this.motivo, this.motivoCancelar]) c.reset('');
        await this.recarregarDetalhe(atual);
      } else {
        this.aberta.set(null);
      }
    } catch (e) {
      this.erroDaJanela.set(e instanceof ErroDeAssinatura ? e.message : mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  /** Assina e devolve a mensagem de erro, ou null quando a assinatura foi registrada. */
  private async assinar(a: Amostragem, significado: string): Promise<string | null> {
    try {
      const [ass] = await this.banco.rpc('assinar_registro', {
        p_tabela: 'amostragens',
        p_registro_id: a.id,
        p_significado: significado,
        p_motivo: 'Assinatura da amostragem',
        p_senha: this.senha.value,
      });
      return ass?.ok ? null : (ass?.mensagem ?? 'A assinatura não foi registrada.');
    } catch (e) {
      const msg = mensagemDeErro(e);
      if (/duas etapas/i.test(msg)) this.pedirCodigo.set(true);
      return msg;
    } finally {
      this.senha.reset('');
    }
  }

  protected reagendar(): Promise<void> {
    return this.passo('Amostragem reagendada.', async (a) => {
      await this.banco.rpc('reagendar_amostragem', {
        p_amostragem: a.id,
        p_versao: a.versao,
        p_responsavel: this.responsavel.value,
        p_data: this.dataInicio.value,
        p_motivo: this.motivo.value,
      });
    });
  }

  protected cancelar(): Promise<void> {
    return this.passo('Amostragem cancelada.', async (a) => {
      await this.banco.rpc('cancelar_amostragem', {
        p_amostragem: a.id,
        p_versao: a.versao,
        p_motivo: this.motivoCancelar.value,
      });
    });
  }

  protected registrar(): Promise<void> {
    return this.passo('Amostragem registrada. Falta a verificação por outra pessoa.', async (a) => {
      const falha = await this.assinar(a, 'autor');
      if (falha) throw new ErroDeAssinatura(falha);
      const quando = new Date(`${this.dataRetirada.value}T${this.horaRetirada.value.trim()}:00`);
      await this.banco.rpc('registrar_amostragem', {
        p_amostragem: a.id,
        p_versao: this.versaoAtual(a),
        p_retirada_em: Number.isNaN(quando.getTime()) ? '' : quando.toISOString(),
        p_qtd_analise: decimal(this.qtdAnalise.value) as unknown as number,
        p_qtd_retencao: decimal(this.qtdRetencao.value) as unknown as number,
        p_qtd_referencia: decimal(this.qtdReferencia.value) as unknown as number,
        p_qtd_estabilidade: decimal(this.qtdEstabilidade.value) as unknown as number,
        p_observacao: (this.observacao.value.trim() || null) as unknown as string,
        p_respostas: this.perguntas()
          .filter((p) => p.resposta.value !== '')
          .map((p) => ({
            ordem: p.ordem,
            resposta: p.resposta.value,
            observacao: p.observacao.value.trim() || null,
          })),
      });
    });
  }

  protected verificar(): Promise<void> {
    return this.passo('Amostragem verificada e concluída.', async (a) => {
      const falha = await this.assinar(a, 'revisor');
      if (falha) throw new ErroDeAssinatura(falha);
      await this.banco.rpc('verificar_amostragem', {
        p_amostragem: a.id,
        p_versao: this.versaoAtual(a),
      });
    });
  }

  private versaoAtual(a: Amostragem): number {
    const v = this.detalhe()?.['versao'];
    return typeof v === 'number' ? v : a.versao;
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
      const linhas = await this.banco.rpc('exportar_amostragens', {
        p_situacao: this.filtroSituacao.value || undefined,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `amostragens-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'numero', rotulo: 'Número' },
            { chave: 'lote', rotulo: 'Lote' },
            { chave: 'material', rotulo: 'Material' },
            { chave: 'tipo_analise', rotulo: 'Análise' },
            { chave: 'responsavel', rotulo: 'Responsável' },
            { chave: 'data_inicio', rotulo: 'Início' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'regra', rotulo: 'Regra' },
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

/** Falha da assinatura, já com texto para a pessoa; interrompe o passo sem chamar o banco de novo. */
class ErroDeAssinatura extends Error {}
