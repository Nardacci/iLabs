import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

interface Linha {
  id: string;
  numero: string;
  lote: string;
  loteFabricante: string;
  material: string;
  decisao: string;
  validade: string | null;
  copias: number;
}
interface Etiqueta {
  laudo: string;
  decisao: string;
  validadeLaudo: string | null;
  lote: string;
  loteFabricante: string;
  validadeLote: string | null;
  material: string;
  copias: number;
}

function texto(v: unknown): string {
  return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
}
function textoOuNulo(v: unknown): string | null {
  return typeof v === 'string' ? v : null;
}

/**
 * Etiqueta de aprovado ou reprovado (AR-LAU-01). Só sai de laudo vigente; cada impressão fica registrada no banco
 * antes de a etiqueta abrir para imprimir pelo navegador.
 */
@Component({
  selector: 'il-etiquetas',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Etiquetas de aprovado e reprovado</h1>
    </div>
    <section class="panel">
      <p class="sub">
        A etiqueta sai de um laudo vigente. Cada impressão é registrada com quem imprimiu e quantas
        cópias.
      </p>
      <div class="barra">
        <il-campo rotulo="Buscar (laudo, lote, material)" [controle]="busca" />
      </div>
      @if (erro(); as msg) {
        <p class="msg bad" role="alert">{{ msg }}</p>
      }
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (linhas().length === 0) {
        <p class="msg" role="status">Nenhum laudo vigente encontrado.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Laudos vigentes
          </caption>
          <thead>
            <tr>
              <th scope="col">Laudo</th>
              <th scope="col">Lote</th>
              <th scope="col">Material</th>
              <th scope="col">Decisão</th>
              <th scope="col">Cópias já impressas</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (l of linhas(); track l.id) {
              <tr>
                <td>{{ l.numero }}</td>
                <td>{{ l.lote }} ({{ l.loteFabricante }})</td>
                <td>{{ l.material }}</td>
                <td>
                  <span class="pill" [class.warn]="l.decisao === 'reprovado'">{{
                    l.decisao === 'aprovado' ? 'Aprovado' : 'Reprovado'
                  }}</span>
                </td>
                <td>{{ l.copias }}</td>
                <td class="acoes">
                  @if (sessao.pode('qualidade.etiqueta', 'imprimir')) {
                    <button type="button" class="btn primary" (click)="abrir(l)">Imprimir</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>

    @if (escolhida(); as l) {
      <il-janela [titulo]="'Etiqueta do laudo ' + l.numero" (fechar)="fechar()">
        @if (etiqueta(); as e) {
          <div class="etiqueta-laudo" [class.reprovado]="e.decisao === 'reprovado'">
            <strong class="etiqueta-laudo-decisao">{{
              e.decisao === 'aprovado' ? 'APROVADO' : 'REPROVADO'
            }}</strong>
            <p>{{ e.material }}</p>
            <p>Lote {{ e.lote }} · fabricante {{ e.loteFabricante }}</p>
            <p>Laudo {{ e.laudo }}</p>
            @if (e.validadeLaudo) {
              <p>Validade do laudo: {{ e.validadeLaudo | date: 'dd/MM/yyyy' }}</p>
            }
            @if (e.validadeLote) {
              <p>Validade do lote: {{ e.validadeLote | date: 'dd/MM/yyyy' }}</p>
            }
          </div>
          <div class="acoes">
            <button type="button" class="btn primary nao-imprimir" (click)="imprimir()">
              Imprimir
            </button>
            <button type="button" class="btn nao-imprimir" (click)="fechar()">Fechar</button>
          </div>
        } @else {
          <il-campo
            rotulo="Quantidade de cópias (1 a 20)"
            modo="numeric"
            [maximo]="2"
            [controle]="copias"
          />
          @if (erroDaJanela(); as msg) {
            <p class="msg bad" role="alert">{{ msg }}</p>
          }
          <div class="acoes">
            <button
              type="button"
              class="btn primary"
              [disabled]="trabalhando()"
              (click)="registrar()"
            >
              Registrar e preparar a etiqueta
            </button>
            <button type="button" class="btn" (click)="fechar()">Cancelar</button>
          </div>
        }
      </il-janela>
    }
  `,
})
export class Etiquetas implements OnInit {
  private readonly banco = inject(BancoService);
  protected readonly sessao = inject(SessaoService);

  protected readonly linhas = signal<Linha[]>([]);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly escolhida = signal<Linha | null>(null);
  protected readonly etiqueta = signal<Etiqueta | null>(null);

  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly copias = new FormControl('1', { nonNullable: true });
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.busca.valueChanges.subscribe(() => {
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => void this.carregar(), 300);
    });
    void this.carregar();
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const lista = await this.banco.rpc('laudos_para_etiqueta', {
        p_busca: this.busca.value.trim() || undefined,
      });
      this.linhas.set(
        lista.map((l): Linha => ({
          id: l.id ?? '',
          numero: l.numero ?? '',
          lote: l.lote ?? '',
          loteFabricante: l.lote_fabricante ?? '',
          material: l.material ?? '',
          decisao: l.decisao ?? '',
          validade: l.validade_laudo,
          copias: l.copias ?? 0,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected abrir(l: Linha): void {
    this.erroDaJanela.set(null);
    this.etiqueta.set(null);
    this.copias.setValue('1');
    this.escolhida.set(l);
  }

  protected fechar(): void {
    this.escolhida.set(null);
    this.etiqueta.set(null);
  }

  protected async registrar(): Promise<void> {
    const l = this.escolhida();
    if (!l || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const d = (await this.banco.rpc('registrar_etiqueta', {
        p_laudo: l.id,
        p_copias: Number.parseInt(this.copias.value, 10),
      })) as unknown as Record<string, unknown>;
      this.etiqueta.set({
        laudo: texto(d['laudo']),
        decisao: texto(d['decisao']),
        validadeLaudo: textoOuNulo(d['validade_laudo']),
        lote: texto(d['lote']),
        loteFabricante: texto(d['lote_fabricante']),
        validadeLote: textoOuNulo(d['validade_lote']),
        material: texto(d['material']),
        copias: Number(d['copias']),
      });
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected imprimir(): void {
    window.print();
  }
}
