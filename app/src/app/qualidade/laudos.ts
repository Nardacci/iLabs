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

interface Pendente {
  id: string;
  numero: string;
  versao: number;
  lote: string;
  material: string;
  tipoAnalise: string;
  foraLimite: boolean;
  concluidaEm: string;
  concluidaPor: string;
}
interface Laudo {
  id: string;
  numero: string;
  analise: string;
  analiseId: string;
  lote: string;
  material: string;
  tipoAnalise: string;
  decisao: string;
  motivo: string | null;
  validade: string | null;
  situacao: string;
  emitidoEm: string;
  emitidoPor: string;
  versao: number;
  pedido: boolean;
}
interface Ensaio {
  ordem: number;
  nome: string;
  limite: string;
  resultado: string;
  classificacao: string;
  equipamento: string;
  observacao: string;
}
interface Passo {
  em: string;
  passo: string;
  motivo: string | null;
  copias: number | null;
  assinada: boolean;
  quem: string;
}

const TIPOS: readonly OpcaoDeLista[] = [
  { valor: 'fisico_quimica', rotulo: 'Físico-química' },
  { valor: 'microbiologica', rotulo: 'Microbiológica' },
];
const SITUACOES: readonly OpcaoDeLista[] = [
  { valor: 'vigente', rotulo: 'Vigente' },
  { valor: 'substituido', rotulo: 'Substituído' },
];
const DECISOES: readonly OpcaoDeLista[] = [
  { valor: 'aprovado', rotulo: 'Aprovado' },
  { valor: 'reprovado', rotulo: 'Reprovado' },
];
const ESCOLHA: readonly OpcaoDeLista[] = [{ valor: '', rotulo: '(escolha)' }, ...DECISOES];
const ROTULO_TIPO = new Map(TIPOS.map((t) => [t.valor, t.rotulo]));
const ROTULO_SITUACAO = new Map(SITUACOES.map((s) => [s.valor, s.rotulo]));
const ROTULO_DECISAO = new Map(DECISOES.map((d) => [d.valor, d.rotulo]));
const ROTULO_PASSO: Record<string, string> = {
  emitido: 'Laudo emitido',
  reaberto: 'Laudo reaberto',
  etiqueta: 'Etiqueta impressa',
};

/**
 * Laudos do CQ (AR-LAU-01). A tela coleta e mostra; o banco confere a função, a segregação (quem digitou não emite),
 * a trava de resultado fora do limite, a validade, a assinatura e a mudança do lote em toda gravação.
 */
@Component({
  selector: 'il-laudos',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Laudos</h1>
      @if (sessao.pode('qualidade.laudo', 'imprimir')) {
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
    @if (aviso(); as msg) {
      <p class="msg ok" role="status">{{ msg }}</p>
    }
    @if (erro(); as msg) {
      <p class="msg bad" role="alert">{{ msg }}</p>
    }
    <section class="panel">
      <h2>Aguardando laudo</h2>
      <p class="sub">
        Análises concluídas pelo analista. Quem digitou ou concluiu os ensaios não pode emitir o
        laudo.
      </p>
      @if (pendentes().length === 0) {
        <p class="msg" role="status">Nenhuma análise aguardando laudo.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Análises aguardando laudo
          </caption>
          <thead>
            <tr>
              <th scope="col">Análise</th>
              <th scope="col">Lote</th>
              <th scope="col">Material</th>
              <th scope="col">Tipo</th>
              <th scope="col">Concluída por</th>
              <th scope="col">Concluída em</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (p of pendentes(); track p.id) {
              <tr>
                <td>
                  {{ p.numero }}
                  @if (p.foraLimite) {
                    <span class="pill warn">fora do limite</span>
                  }
                </td>
                <td>{{ p.lote }}</td>
                <td>{{ p.material }}</td>
                <td>{{ rotuloTipo(p.tipoAnalise) }}</td>
                <td>{{ p.concluidaPor }}</td>
                <td>{{ p.concluidaEm | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td class="acoes">
                  @if (sessao.pode('qualidade.laudo', 'incluir')) {
                    <button type="button" class="btn primary" (click)="abrirEmissao(p)">
                      Emitir laudo
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>

    <section class="panel">
      <h2>Laudos emitidos</h2>
      <div class="barra">
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="filtroSituacao" />
        <il-campo rotulo="Decisão" tipo="lista" [opcoes]="decisoes" [controle]="filtroDecisao" />
        <il-campo rotulo="Tipo" tipo="lista" [opcoes]="tipos" [controle]="filtroTipo" />
        <il-campo rotulo="Buscar (número, lote, material)" [controle]="busca" />
      </div>
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (linhas().length === 0) {
        <p class="msg" role="status">Nenhum laudo encontrado.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Laudos emitidos
          </caption>
          <thead>
            <tr>
              <th scope="col">Laudo</th>
              <th scope="col">Lote</th>
              <th scope="col">Material</th>
              <th scope="col">Tipo</th>
              <th scope="col">Decisão</th>
              <th scope="col">Validade</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (l of linhas(); track l.id) {
              <tr>
                <td>{{ l.numero }}</td>
                <td>{{ l.lote }}</td>
                <td>{{ l.material }}</td>
                <td>{{ rotuloTipo(l.tipoAnalise) }}</td>
                <td>
                  <span class="pill" [class.warn]="l.decisao === 'reprovado'">{{
                    rotuloDecisao(l.decisao)
                  }}</span>
                </td>
                <td>{{ l.validade | date: 'dd/MM/yyyy' }}</td>
                <td>{{ rotuloSituacao(l.situacao) }}</td>
                <td class="acoes">
                  <button type="button" class="btn" (click)="abrirLaudo(l)">Abrir</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        <div class="barra">
          <span>{{ total() }} laudo(s)</span>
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

    @if (emitindo(); as p) {
      <il-janela [titulo]="'Emitir laudo da análise ' + p.numero" (fechar)="emitindo.set(null)">
        <p class="sub">{{ p.material }} · lote {{ p.lote }} · {{ rotuloTipo(p.tipoAnalise) }}</p>
        @if (p.foraLimite) {
          <p class="msg bad" role="status">
            Há resultado fora do limite. Este laudo só pode ser reprovado.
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
            </tr>
          </thead>
          <tbody>
            @for (e of ensaios(); track e.ordem) {
              <tr>
                <td>{{ e.ordem }}</td>
                <td>
                  {{ e.nome }}
                  @if (e.observacao) {
                    <span class="sub">{{ e.observacao }}</span>
                  }
                </td>
                <td>{{ e.limite }}</td>
                <td>{{ e.resultado }}</td>
                <td>{{ e.equipamento }}</td>
                <td>
                  <span class="pill" [class.warn]="e.classificacao === 'fora'">{{
                    e.classificacao === 'fora' ? 'Fora do limite' : 'Dentro'
                  }}</span>
                </td>
              </tr>
            }
          </tbody>
        </table>
        <il-campo
          rotulo="Decisão"
          tipo="lista"
          [opcoes]="escolha"
          [controle]="decisao"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Motivo (obrigatório na reprovação)"
          tipo="textolongo"
          [controle]="motivo"
        />
        <il-campo
          rotulo="Validade do laudo (obrigatória na aprovação)"
          tipo="date"
          [controle]="validade"
        />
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
          <il-campo
            rotulo="Sua senha (assinatura do aprovador)"
            tipo="password"
            autocompletar="current-password"
            [controle]="senha"
          />
          <div class="acoes">
            <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="emitir()">
              Assinar e emitir o laudo
            </button>
            <button type="button" class="btn" (click)="emitindo.set(null)">Cancelar</button>
          </div>
        }
      </il-janela>
    }

    @if (aberto(); as l) {
      <il-janela [titulo]="'Laudo ' + l.numero" (fechar)="aberto.set(null)">
        <p class="sub">
          {{ l.material }} · lote {{ l.lote }} · análise {{ l.analise }} ·
          {{ rotuloTipo(l.tipoAnalise) }}
        </p>
        <p>
          <span class="pill" [class.warn]="l.decisao === 'reprovado'">{{
            rotuloDecisao(l.decisao)
          }}</span>
          · {{ rotuloSituacao(l.situacao) }} · emitido por {{ l.emitidoPor }} em
          {{ l.emitidoEm | date: 'dd/MM/yyyy HH:mm' }}
          @if (l.validade) {
            · validade {{ l.validade | date: 'dd/MM/yyyy' }}
          }
        </p>
        @if (l.motivo) {
          <p>Motivo: {{ l.motivo }}</p>
        }
        @if (ensaios().length > 0) {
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
                <th scope="col">Situação</th>
              </tr>
            </thead>
            <tbody>
              @for (e of ensaios(); track e.ordem) {
                <tr>
                  <td>{{ e.ordem }}</td>
                  <td>{{ e.nome }}</td>
                  <td>{{ e.limite }}</td>
                  <td>{{ e.resultado }}</td>
                  <td>{{ e.classificacao === 'fora' ? 'Fora do limite' : 'Dentro' }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
        @if (erroDaJanela(); as msg) {
          <p class="msg bad" role="alert">{{ msg }}</p>
        }
        @if (l.situacao === 'vigente' && !l.pedido && sessao.pode('qualidade.laudo', 'alterar')) {
          <h2>Reabrir o laudo</h2>
          <p class="sub">
            Para corrigir, reabra com justificativa e assinatura. O laudo atual fica como
            substituído e o lote volta a "em análise" até o novo laudo.
          </p>
          <il-campo rotulo="Justificativa" [controle]="motivoReabrir" />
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
            <il-campo
              rotulo="Sua senha (assinatura do aprovador)"
              tipo="password"
              autocompletar="current-password"
              [controle]="senha"
            />
            <div class="acoes">
              <button type="button" class="btn" [disabled]="trabalhando()" (click)="reabrir()">
                Assinar e reabrir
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
                @if (p.copias) {
                  · {{ p.copias }} cópia(s)
                }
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
export class Laudos implements OnInit {
  private readonly banco = inject(BancoService);
  protected readonly sessao = inject(SessaoService);

  protected readonly tamanho = TAMANHO;
  protected readonly tipos = TIPOS;
  protected readonly situacoes = SITUACOES;
  protected readonly decisoes = DECISOES;
  protected readonly escolha = ESCOLHA;
  protected readonly pendentes = signal<Pendente[]>([]);
  protected readonly linhas = signal<Laudo[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly emitindo = signal<Pendente | null>(null);
  protected readonly aberto = signal<Laudo | null>(null);
  protected readonly ensaios = signal<Ensaio[]>([]);
  protected readonly historico = signal<Passo[]>([]);
  protected readonly pedirCodigo = signal(false);

  protected readonly filtroSituacao = new FormControl('', { nonNullable: true });
  protected readonly filtroDecisao = new FormControl('', { nonNullable: true });
  protected readonly filtroTipo = new FormControl('', { nonNullable: true });
  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly decisao = new FormControl('', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly validade = new FormControl('', { nonNullable: true });
  protected readonly motivoReabrir = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly codigo = new FormControl('', { nonNullable: true });
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.busca.valueChanges.subscribe(() => {
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => void this.carregar(0), 300);
    });
    for (const c of [this.filtroSituacao, this.filtroDecisao, this.filtroTipo]) {
      c.valueChanges.subscribe(() => void this.carregar(0));
    }
    void this.carregarPendentes();
    void this.carregar(0);
  }

  protected rotuloTipo(t: string): string {
    return ROTULO_TIPO.get(t) ?? t;
  }
  protected rotuloSituacao(s: string): string {
    return ROTULO_SITUACAO.get(s) ?? s;
  }
  protected rotuloDecisao(d: string): string {
    return ROTULO_DECISAO.get(d) ?? d;
  }
  protected rotuloPasso(p: string): string {
    return ROTULO_PASSO[p] ?? p;
  }
  protected irParaPagina(pagina: number): void {
    void this.carregar(pagina);
  }

  private async carregarPendentes(): Promise<void> {
    try {
      const lista = await this.banco.rpc('analises_para_laudo');
      this.pendentes.set(
        lista.map((p): Pendente => ({
          id: p.id ?? '',
          numero: p.numero ?? '',
          versao: p.versao ?? 0,
          lote: p.lote ?? '',
          material: p.material ?? '',
          tipoAnalise: p.tipo_analise ?? '',
          foraLimite: !!p.fora_limite,
          concluidaEm: p.concluida_em ?? '',
          concluidaPor: p.concluida_por ?? '',
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  private async carregar(pagina: number): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_laudos', {
        p_situacao: this.filtroSituacao.value || undefined,
        p_decisao: this.filtroDecisao.value || undefined,
        p_tipo: this.filtroTipo.value || undefined,
        p_busca: this.busca.value.trim() || undefined,
        p_limite: TAMANHO,
        p_deslocamento: pagina * TAMANHO,
      });
      this.pagina.set(pagina);
      this.total.set(linhas[0]?.total ?? 0);
      this.linhas.set(
        linhas.map((l): Laudo => ({
          id: l.id ?? '',
          numero: l.numero ?? '',
          analise: l.analise ?? '',
          analiseId: l.analise_id ?? '',
          lote: l.lote ?? '',
          material: l.material ?? '',
          tipoAnalise: l.tipo_analise ?? '',
          decisao: l.decisao ?? '',
          motivo: l.motivo,
          validade: l.validade_laudo,
          situacao: l.situacao ?? '',
          emitidoEm: l.emitido_em ?? '',
          emitidoPor: l.emitido_por ?? '',
          versao: l.versao ?? 0,
          pedido: !!l.pedido,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  private async carregarEnsaios(analise: string): Promise<void> {
    const lista = await this.banco.rpc('ensaios_para_laudo', { p_analise: analise });
    this.ensaios.set(
      lista.map((e): Ensaio => ({
        ordem: e.ordem ?? 0,
        nome: e.ensaio ?? '',
        limite: e.limite ?? '',
        resultado: e.resultado ?? '',
        classificacao: e.classificacao ?? '',
        equipamento: e.equipamento ?? '',
        observacao: e.observacao ?? '',
      })),
    );
  }

  private limparFormulario(): void {
    for (const c of [
      this.decisao,
      this.motivo,
      this.validade,
      this.motivoReabrir,
      this.senha,
      this.codigo,
    ]) {
      c.reset('');
    }
    this.pedirCodigo.set(false);
    this.erroDaJanela.set(null);
    this.erro.set(null);
    this.aviso.set(null);
  }

  // ---- Emitir
  protected async abrirEmissao(p: Pendente): Promise<void> {
    this.limparFormulario();
    try {
      await this.carregarEnsaios(p.id);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
      return;
    }
    this.emitindo.set(p);
  }

  /** Assina como aprovador a análise (o banco confere a senha, o segundo fator e a segregação). */
  private async assinar(analise: string, motivo: string): Promise<string | null> {
    this.trabalhando.set(true);
    try {
      const [ass] = await this.banco.rpc('assinar_registro', {
        p_tabela: 'analises',
        p_registro_id: analise,
        p_significado: 'aprovador',
        p_motivo: motivo,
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

  protected async emitir(): Promise<void> {
    const p = this.emitindo();
    if (!p || this.trabalhando()) return;
    this.erroDaJanela.set(null);
    const falha = await this.assinar(p.id, 'Laudo do CQ');
    this.senha.reset('');
    if (falha) {
      this.erroDaJanela.set(falha);
      return;
    }
    this.trabalhando.set(true);
    try {
      await this.banco.rpc('emitir_laudo', {
        p_analise: p.id,
        p_versao: p.versao,
        p_decisao: this.decisao.value,
        p_motivo: this.motivo.value.trim() || (null as unknown as string),
        p_validade: this.validade.value || (null as unknown as string),
      });
      this.emitindo.set(null);
      this.aviso.set('Laudo emitido. O lote já mudou de situação.');
      await Promise.all([this.carregarPendentes(), this.carregar(0)]);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Consultar e reabrir
  protected async abrirLaudo(l: Laudo): Promise<void> {
    this.limparFormulario();
    try {
      await this.carregarEnsaios(l.analiseId);
      await this.carregarHistorico(l);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
      return;
    }
    this.aberto.set(l);
  }

  private async carregarHistorico(l: Laudo): Promise<void> {
    this.historico.set(
      this.sessao.pode('qualidade.laudo', 'consultar_historico')
        ? (await this.banco.rpc('historico_do_laudo', { p_laudo: l.id })).map((h): Passo => ({
            em: h.em ?? '',
            passo: h.passo ?? '',
            motivo: h.motivo,
            copias: h.copias,
            assinada: !!h.assinada,
            quem: h.quem ?? '',
          }))
        : [],
    );
  }

  protected async reabrir(): Promise<void> {
    const l = this.aberto();
    if (!l || this.trabalhando()) return;
    this.erroDaJanela.set(null);
    const falha = await this.assinar(l.analiseId, 'Reabertura do laudo');
    this.senha.reset('');
    if (falha) {
      this.erroDaJanela.set(falha);
      return;
    }
    this.trabalhando.set(true);
    try {
      await this.banco.rpc('reabrir_laudo', {
        p_laudo: l.id,
        p_versao: l.versao,
        p_motivo: this.motivoReabrir.value,
      });
      this.aberto.set(null);
      this.aviso.set(
        'Laudo reaberto. O lote voltou a "em análise" e a análise aguarda um novo laudo.',
      );
      await Promise.all([this.carregarPendentes(), this.carregar(0)]);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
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
      const linhas = await this.banco.rpc('exportar_laudos', {
        p_situacao: this.filtroSituacao.value || undefined,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `laudos-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'numero', rotulo: 'Laudo' },
            { chave: 'analise', rotulo: 'Análise' },
            { chave: 'lote', rotulo: 'Lote' },
            { chave: 'material', rotulo: 'Material' },
            { chave: 'tipo_analise', rotulo: 'Tipo' },
            { chave: 'decisao', rotulo: 'Decisão' },
            { chave: 'validade_laudo', rotulo: 'Validade' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'emitido_em', rotulo: 'Emitido em' },
            { chave: 'emitido_por', rotulo: 'Emitido por' },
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
