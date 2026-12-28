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
