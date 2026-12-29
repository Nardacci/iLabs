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

interface Etiqueta {
  via: number;
  numeroInterno: string;
  loteFabricante: string;
  material: string;
  validade: string | null;
  quantidade: number;
  unidade: string;
  situacao: string;
  destaque: string;
  emitidaEm: string;
  emitidaPor: string;
}
interface Emissao {
  via: number;
  motivo: string | null;
  emitidaEm: string;
  emitidaPor: string;
}
interface LinhaDaFicha {
  rotulo: string;
  valor: string;
}
interface SecaoDaFicha {
  titulo: string;
  linhas: LinhaDaFicha[];
  nota: string | null;
}
interface Ficha {
  lote: Lote;
  disponivel: boolean;
  motivo: string | null;
  secoes: SecaoDaFicha[];
  passos: (Passo & { fonte: string; assinada: boolean })[];
  passosPermitidos: boolean;
}
type Parte = Record<string, unknown>;
const SEM_PERMISSAO = 'Sem permissão para esta parte da ficha.';

interface Lote {
  id: string;
  numeroInterno: string;
  loteFabricante: string;
  materialCodigo: string;
  materialDescricao: string;
  validade: string | null;
  vencido: boolean;
  quantidade: string;
  situacao: string;
  antesDaRetencao: string | null;
}

interface Passo {
  em: string;
  de: string | null;
  para: string;
  motivo: string | null;
  origem: string;
  quem: string;
}

const ROTULO_SITUACAO: Record<string, string> = {
  quarentena: 'Quarentena',
  em_analise: 'Em análise',
  aprovado: 'Aprovado',
  reprovado: 'Reprovado',
  retido: 'Retido',
};
const ROTULO_ORIGEM: Record<string, string> = {
  criacao: 'Criação',
  analise: 'Análise',
  laudo: 'Laudo',
  retencao: 'Retenção',
  liberacao: 'Liberação da retenção',
  reanalise: 'Reanálise',
};
const SITUACOES: readonly OpcaoDeLista[] = Object.entries(ROTULO_SITUACAO).map(
  ([valor, rotulo]) => ({ valor, rotulo }),
);

/**
 * Lotes (AR-LOT-01). O banco guarda a situação única do lote, confere cada mudança e grava o histórico;
 * a tela só consulta, mostra o histórico e pede a retenção ou a liberação com motivo.
 */
@Component({
  selector: 'il-lotes',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Lotes</h1>
      @if (sessao.pode('estoque.lotes', 'imprimir')) {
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
      <div class="barra">
        <il-campo rotulo="Buscar (lote, material)" [controle]="busca" />
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="filtroSituacao" />
        <label class="check">
          <input type="checkbox" [checked]="somenteVencidos()" (change)="alternarVencidos()" />
          Só vencidos
        </label>
      </div>
      @if (aviso(); as texto) {
        <p class="msg ok" role="status">{{ texto }}</p>
      }
      @if (erro(); as texto) {
        <p class="msg bad" role="alert">{{ texto }}</p>
      }
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (lotes().length === 0) {
        <p class="msg" role="status">
          Nenhum lote encontrado. O lote nasce no recebimento do material.
        </p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Lotes
          </caption>
          <thead>
            <tr>
              <th scope="col">Número interno</th>
              <th scope="col">Lote do fabricante</th>
              <th scope="col">Material</th>
              <th scope="col">Validade</th>
              <th scope="col">Quantidade</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (l of lotes(); track l.id) {
              <tr>
                <td>{{ l.numeroInterno }}</td>
                <td>{{ l.loteFabricante }}</td>
                <td>{{ l.materialCodigo }} · {{ l.materialDescricao }}</td>
                <td>
                  @if (l.validade) {
                    {{ l.validade | date: 'dd/MM/yyyy' }}
                    @if (l.vencido) {
                      <span class="pill bad">Vencido</span>
                    }
                  } @else {
                    —
                  }
                </td>
                <td>{{ l.quantidade }}</td>
                <td>
                  <span
                    class="pill"
                    [class.bad]="l.situacao === 'reprovado'"
                    [class.warn]="l.situacao === 'retido'"
                  >
                    {{ rotuloDaSituacao(l.situacao) }}
                  </span>
                </td>
                <td class="acoes">
                  <button type="button" class="btn" (click)="abrirFicha(l)">Ficha</button>
                  @if (sessao.pode('estoque.etiquetas', 'incluir')) {
                    <button type="button" class="btn" (click)="abrirEtiqueta(l)">Etiqueta</button>
                  }
                  @if (sessao.pode('estoque.lotes', 'consultar_historico')) {
                    <button type="button" class="btn" (click)="abrirHistorico(l)">Histórico</button>
                  }
                  @if (sessao.pode('estoque.lotes', 'alterar')) {
                    @if (l.situacao === 'retido') {
                      <button type="button" class="btn" (click)="abrirMotivo(l, 'liberar')">
                        Liberar da retenção
                      </button>
                    } @else if (l.situacao !== 'reprovado') {
                      <button type="button" class="btn" (click)="abrirMotivo(l, 'reter')">
                        Reter
                      </button>
                    }
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
        <div class="barra">
          <span>{{ total() }} lote(s)</span>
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

    @if (etiquetaDe(); as et) {
      <il-janela
        [titulo]="'Etiqueta do lote ' + et.lote.numeroInterno"
        (fechar)="etiquetaDe.set(null)"
      >
        @if (et.emissoes.length > 0) {
          <p class="sub">
            Este lote já teve {{ et.emissoes.length }} etiqueta(s) emitida(s). Uma nova via exige
            motivo e fica registrada.
          </p>
          <ul>
            @for (m of et.emissoes; track m.via) {
              <li>
                Via {{ m.via }} · {{ m.emitidaEm | date: 'dd/MM/yyyy HH:mm' }} · {{ m.emitidaPor
                }}{{ m.motivo ? ' · ' + m.motivo : '' }}
              </li>
            }
          </ul>
          <il-campo rotulo="Motivo da nova via" [controle]="motivoEtiqueta" [obrigatorio]="true" />
        }
        @if (erroDaEtiqueta(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        @if (et.etiqueta; as e) {
          <div class="etiqueta" role="group" [attr.aria-label]="'Etiqueta via ' + e.via">
            <strong class="etiqueta-destaque">{{ e.destaque }}</strong>
            <div>Lote interno: {{ e.numeroInterno }}</div>
            <div>Lote do fabricante: {{ e.loteFabricante }}</div>
            <div>{{ e.material }}</div>
            <div>Validade: {{ e.validade ? (e.validade | date: 'dd/MM/yyyy') : '—' }}</div>
            <div>Quantidade: {{ e.quantidade }} {{ e.unidade }}</div>
            <div class="sub">
              Via {{ e.via }} · emitida em {{ e.emitidaEm | date: 'dd/MM/yyyy HH:mm' }} por
              {{ e.emitidaPor }}
            </div>
          </div>
        }
        <div class="acoes">
          <button
            type="button"
            class="btn primary"
            [disabled]="emitindo()"
            (click)="emitirEtiqueta()"
          >
            Emitir etiqueta
          </button>
          @if (et.etiqueta) {
            <button type="button" class="btn nao-imprimir" (click)="imprimir()">Imprimir</button>
          }
          <button type="button" class="btn" (click)="etiquetaDe.set(null)">Fechar</button>
        </div>
      </il-janela>
    }

    @if (ficha(); as f) {
      <il-janela [titulo]="'Ficha do lote ' + f.lote.numeroInterno" (fechar)="ficha.set(null)">
        <p>
          <span class="pill" [class.bad]="!f.disponivel">{{
            f.disponivel ? 'Pode ser usado' : 'Não pode ser usado'
          }}</span>
          @if (f.motivo) {
            <span class="sub">{{ f.motivo }}</span>
          }
        </p>
        @for (sec of f.secoes; track sec.titulo) {
          <h2>{{ sec.titulo }}</h2>
          @if (sec.nota) {
            <p class="sub">{{ sec.nota }}</p>
          }
          @if (sec.linhas.length > 0) {
            <table class="tabela">
              <caption class="visually-hidden">
                {{
                  sec.titulo
                }}
              </caption>
              <tbody>
                @for (li of sec.linhas; track li.rotulo) {
                  <tr>
                    <th scope="row">{{ li.rotulo }}</th>
                    <td>{{ li.valor }}</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        }
        <h2>Linha do tempo</h2>
        @if (!f.passosPermitidos) {
          <p class="sub">{{ semPermissao }}</p>
        } @else if (f.passos.length === 0) {
          <p>Sem registros.</p>
        } @else {
          <ol class="linha-do-tempo">
            @for (p of f.passos; track $index) {
              <li>
                <strong>{{ p.em | date: 'dd/MM/yyyy HH:mm' }}</strong>
                · {{ p.fonte }} · {{ p.de ? rotuloDaSituacao(p.de) + ' → ' : ''
                }}{{ rotuloDaSituacao(p.para) }} · {{ p.quem }}{{ p.assinada ? ' · assinada' : '' }}
                @if (p.motivo) {
                  <br />
                  <span class="sub">{{ p.motivo }}</span>
                }
              </li>
            }
          </ol>
        }
        <div class="acoes">
          @if (sessao.pode('estoque.lotes', 'imprimir')) {
            <button
              type="button"
              class="btn"
              [disabled]="exportando()"
              (click)="exportarFicha(f.lote)"
            >
              Exportar ficha
            </button>
          }
          <button type="button" class="btn" (click)="ficha.set(null)">Fechar</button>
        </div>
      </il-janela>
    }

    @if (historico(); as h) {
      <il-janela
        [titulo]="'Histórico do lote ' + h.lote.numeroInterno"
        (fechar)="historico.set(null)"
      >
        @if (h.passos.length === 0) {
          <p>Sem registros.</p>
        } @else {
          <ol class="linha-do-tempo">
            @for (p of h.passos; track $index) {
              <li>
                <strong>{{ p.em | date: 'dd/MM/yyyy HH:mm' }}</strong>
                · {{ p.de ? rotuloDaSituacao(p.de) + ' → ' : '' }}{{ rotuloDaSituacao(p.para) }} ·
                {{ rotuloDaOrigem(p.origem) }} · {{ p.quem }}
                @if (p.motivo) {
                  <br />
                  <span class="sub">Motivo: {{ p.motivo }}</span>
                }
              </li>
            }
          </ol>
        }
        <div class="acoes">
          <button type="button" class="btn" (click)="historico.set(null)">Fechar</button>
        </div>
      </il-janela>
    }

    @if (motivoDe(); as m) {
      <il-janela
        [titulo]="
          (m.acao === 'reter' ? 'Reter o lote ' : 'Liberar da retenção o lote ') +
          m.lote.numeroInterno
        "
        (fechar)="motivoDe.set(null)"
      >
        <il-campo rotulo="Motivo" tipo="textolongo" [controle]="motivo" [obrigatorio]="true" />
        @if (erroDoMotivo(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="confirmar()"
          >
            Confirmar
          </button>
          <button type="button" class="btn" (click)="motivoDe.set(null)">Cancelar</button>
        </div>
      </il-janela>
    }
  `,
})
export class Lotes implements OnInit {
  private readonly banco = inject(BancoService);
  protected readonly sessao = inject(SessaoService);

  protected readonly tamanho = TAMANHO;
  protected readonly situacoes = SITUACOES;
  protected readonly lotes = signal<Lote[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly somenteVencidos = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDoMotivo = signal<string | null>(null);
  protected readonly semPermissao = SEM_PERMISSAO;
  protected readonly etiquetaDe = signal<{
    lote: Lote;
    emissoes: Emissao[];
    etiqueta: Etiqueta | null;
  } | null>(null);
  protected readonly emitindo = signal(false);
  protected readonly erroDaEtiqueta = signal<string | null>(null);
  protected readonly motivoEtiqueta = new FormControl('', { nonNullable: true });
  protected readonly ficha = signal<Ficha | null>(null);
  protected readonly historico = signal<{ lote: Lote; passos: Passo[] } | null>(null);
  protected readonly motivoDe = signal<{ lote: Lote; acao: 'reter' | 'liberar' } | null>(null);
  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly filtroSituacao = new FormControl('', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.busca.valueChanges.subscribe(() => {
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => void this.carregar(0), 300);
    });
    this.filtroSituacao.valueChanges.subscribe(() => void this.carregar(0));
    void this.carregar(0);
  }

  protected rotuloDaSituacao(s: string): string {
    return ROTULO_SITUACAO[s] ?? s;
  }

  protected rotuloDaOrigem(o: string): string {
    return ROTULO_ORIGEM[o] ?? o;
  }

  protected alternarVencidos(): void {
    this.somenteVencidos.update((v) => !v);
    void this.carregar(0);
  }

  protected irParaPagina(pagina: number): void {
    void this.carregar(pagina);
  }

  private async carregar(pagina: number): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_lotes', {
        p_situacao: this.filtroSituacao.value || undefined,
        p_busca: this.busca.value.trim() || undefined,
        p_somente_vencidos: this.somenteVencidos(),
        p_limite: TAMANHO,
        p_deslocamento: pagina * TAMANHO,
      });
      this.pagina.set(pagina);
      this.total.set(linhas[0]?.total ?? 0);
      this.lotes.set(
        linhas.map((l): Lote => ({
          id: l.id ?? '',
          numeroInterno: l.numero_interno ?? '',
          loteFabricante: l.lote_fabricante ?? '',
          materialCodigo: l.material_codigo ?? '',
          materialDescricao: l.material_descricao ?? '',
          validade: l.validade,
          vencido: l.vencido === true,
          quantidade: `${l.quantidade_inicial ?? ''} ${l.unidade ?? ''}`.trim(),
          situacao: l.situacao ?? '',
          antesDaRetencao: l.situacao_antes_retencao,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected async abrirEtiqueta(lote: Lote): Promise<void> {
    this.erro.set(null);
    this.erroDaEtiqueta.set(null);
    this.motivoEtiqueta.reset('');
    try {
      const emissoes = await this.carregarEmissoes(lote);
      this.etiquetaDe.set({ lote, emissoes, etiqueta: null });
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  private async carregarEmissoes(lote: Lote): Promise<Emissao[]> {
    const e = await this.banco.rpc('listar_etiquetas_do_lote', { p_lote: lote.id });
    return e.map((x): Emissao => ({
      via: x.via ?? 0,
      motivo: x.motivo,
      emitidaEm: x.emitida_em ?? '',
      emitidaPor: x.emitida_por ?? '',
    }));
  }

  protected async emitirEtiqueta(): Promise<void> {
    const atual = this.etiquetaDe();
    if (!atual || this.emitindo()) return;
    this.emitindo.set(true);
    this.erroDaEtiqueta.set(null);
    try {
      const [r] = await this.banco.rpc('emitir_etiqueta_lote', {
        p_lote: atual.lote.id,
        p_motivo: this.motivoEtiqueta.value || undefined,
        p_somente_aprovado: false,
      });
      if (!r) throw new Error('A etiqueta não foi emitida.');
      const etiqueta: Etiqueta = {
        via: r.via ?? 0,
        numeroInterno: r.numero_interno ?? '',
        loteFabricante: r.lote_fabricante ?? '',
        material: r.material ?? '',
        validade: r.validade,
        quantidade: r.quantidade ?? 0,
        unidade: r.unidade ?? '',
        situacao: r.situacao ?? '',
        destaque: r.destaque ?? '',
        emitidaEm: r.emitida_em ?? '',
        emitidaPor: r.emitida_por ?? '',
      };
      this.motivoEtiqueta.reset('');
      this.etiquetaDe.set({
        lote: atual.lote,
        emissoes: await this.carregarEmissoes(atual.lote),
        etiqueta,
      });
    } catch (e) {
      this.erroDaEtiqueta.set(mensagemDeErro(e));
    } finally {
      this.emitindo.set(false);
    }
  }

  protected imprimir(): void {
    window.print();
  }

  protected async abrirFicha(lote: Lote): Promise<void> {
    this.erro.set(null);
    try {
      const j = (await this.banco.rpc('ficha_do_lote', { p_lote: lote.id })) as unknown as Parte;
      const parte = (k: string): Parte => (j[k] ?? {}) as Parte;
      const dado = (p: Parte, k: string): string => {
        const v = p[k];
        if (v === null || v === undefined || v === '') return '—';
        if (typeof v === 'boolean') return v ? 'Sim' : 'Não';
        if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v)) {
          return new Date(v).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
        }
        if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v))
          return v.split('-').reverse().join('/');
        return typeof v === 'string' || typeof v === 'number' ? String(v) : '—';
      };
      const secao = (titulo: string, k: string, campos: [string, string][]): SecaoDaFicha => {
        const p = parte(k);
        if (p['permitido'] === false) return { titulo, linhas: [], nota: SEM_PERMISSAO };
        if (p['avulsa'] === true) {
          return { titulo, linhas: [], nota: 'Lote sem recebimento (entrada avulsa).' };
        }
        const nota = typeof p['nota'] === 'string' ? p['nota'] : null;
        return { titulo, linhas: campos.map(([r, c]) => ({ rotulo: r, valor: dado(p, c) })), nota };
      };
      const disp = parte('disponibilidade');
      const tempo = parte('linha_do_tempo');
      const passos = ((tempo['passos'] ?? []) as Parte[]).map((p) => ({
        em: dado(p, 'em') === '—' ? '' : (p['em'] as string),
        de: (p['de'] as string | null) ?? null,
        para: (p['para'] as string | undefined) ?? '',
        motivo: (p['motivo'] as string | null) ?? null,
        origem: '',
        quem: (p['quem'] as string | undefined) ?? '',
        fonte: (p['fonte'] as string | undefined) ?? '',
        assinada: p['assinada'] === true,
      }));
      this.ficha.set({
        lote,
        disponivel: disp['pode'] === true,
        motivo: (disp['motivo'] as string | null) ?? null,
        secoes: [
          secao('Origem', 'origem', [
            ['Recebimento', 'recebimento'],
            ['Fornecedor', 'fornecedor'],
            ['Fabricante', 'fabricante'],
            ['Documento do fornecedor', 'documento_numero'],
            ['Data do documento', 'documento_data'],
            ['Transportadora', 'transportadora'],
          ]),
          secao('Inspeção do veículo', 'inspecao', [
            ['Parecer', 'parecer'],
            ['Placa', 'placa'],
            ['Condutor', 'condutor'],
            ['Inspecionado por', 'inspecionado_por'],
            ['Inspecionado em', 'inspecionado_em'],
          ]),
          secao('Quem fez e quanto chegou', 'responsaveis', [
            ['Registrado por', 'registrado_por'],
            ['Conferido por', 'conferido_por'],
            ['Autorizado por', 'autorizado_por'],
            ['Quantidade recebida', 'quantidade_recebida'],
            ['Quantidade conferida', 'quantidade_conferida'],
            ['Justificativa da divergência', 'justificativa_divergencia'],
          ]),
          secao('Onde está', 'localizacao', [
            ['Almoxarifado', 'almoxarifado'],
            ['Endereço', 'endereco'],
            ['Endereçado em', 'enderecado_em'],
          ]),
          secao('Análise', 'analise', [
            ['Situação da solicitação', 'situacao'],
            ['Aberta em', 'aberta_em'],
          ]),
        ],
        passos,
        passosPermitidos: tempo['permitido'] === true,
      });
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  protected async exportarFicha(lote: Lote): Promise<void> {
    if (this.exportando()) return;
    this.exportando.set(true);
    try {
      const linhas = await this.banco.rpc('exportar_ficha_do_lote', { p_lote: lote.id });
      baixarArquivo(
        `ficha-do-lote-${lote.numeroInterno}.csv`,
        gerarCsv(
          [
            { chave: 'secao', rotulo: 'Seção' },
            { chave: 'campo', rotulo: 'Campo' },
            { chave: 'valor', rotulo: 'Valor' },
          ],
          linhas,
        ),
      );
      this.aviso.set('Ficha exportada e registrada na auditoria.');
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.exportando.set(false);
    }
  }

  protected async abrirHistorico(lote: Lote): Promise<void> {
    this.erro.set(null);
    try {
      const passos = await this.banco.rpc('historico_do_lote', { p_lote: lote.id });
      this.historico.set({
        lote,
        passos: passos.map((p): Passo => ({
          em: p.em ?? '',
          de: p.de,
          para: p.para ?? '',
          motivo: p.motivo,
          origem: p.origem ?? '',
          quem: p.quem ?? '',
        })),
      });
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  protected abrirMotivo(lote: Lote, acao: 'reter' | 'liberar'): void {
    this.motivo.reset('');
    this.erroDoMotivo.set(null);
    this.aviso.set(null);
    this.motivoDe.set({ lote, acao });
  }

  protected async confirmar(): Promise<void> {
    const alvo = this.motivoDe();
    if (!alvo || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDoMotivo.set(null);
    try {
      await this.banco.rpc(alvo.acao === 'reter' ? 'reter_lote' : 'liberar_retencao_lote', {
        p_lote: alvo.lote.id,
        p_motivo: this.motivo.value,
        p_situacao_esperada: alvo.lote.situacao,
      });
      this.motivoDe.set(null);
      this.aviso.set(
        alvo.acao === 'reter'
          ? 'Lote retido. Motivo registrado no histórico.'
          : 'Lote liberado da retenção. Motivo registrado no histórico.',
      );
      await this.carregar(this.pagina());
    } catch (e) {
      this.erroDoMotivo.set(mensagemDeErro(e));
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
      const linhas = await this.banco.rpc('exportar_lotes', {
        p_situacao: this.filtroSituacao.value || undefined,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `lotes-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'numero_interno', rotulo: 'Número interno' },
            { chave: 'lote_fabricante', rotulo: 'Lote do fabricante' },
            { chave: 'material_codigo', rotulo: 'Código do material' },
            { chave: 'material_descricao', rotulo: 'Material' },
            { chave: 'validade', rotulo: 'Validade' },
            { chave: 'quantidade', rotulo: 'Quantidade' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'vencido', rotulo: 'Vencido' },
          ],
          linhas,
        ),
      );
      this.aviso.set(`Lista exportada (${linhas.length} lote(s)) e registrada na auditoria.`);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.exportando.set(false);
    }
  }
}
