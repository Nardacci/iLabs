import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

export type ModoDeReanalise = 'reanalise' | 'revalidacao';

interface LoteDaAgenda {
  loteId: string;
  numero: string;
  fabricante: string;
  material: string;
  validade: string;
  proxima: string;
  dias: number;
  bloqueado: boolean;
}
interface Pedido {
  id: string;
  codigo: string;
  situacao: string;
  versao: number;
  lote: string;
  material: string;
  justificativa: string;
  pedidoPor: string;
  pedidoEm: string;
  resultado: string;
}

const TITULOS: Record<ModoDeReanalise, string> = {
  reanalise: 'Agenda de reanálise',
  revalidacao: 'Revalidação de lote',
};
const ROTULO_SITUACAO: Record<string, string> = {
  aberto: 'Aberto',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

/**
 * Agenda de reanálise e revalidação de lote (AR-EST-04). O Estoque só pede; o laudo do CQ conclui. Quem pode pedir, o lote
 * aprovado, o saldo reservado e a validade são conferidos pelo banco.
 */
@Component({
  selector: 'il-reanalise',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>{{ titulo }}</h1>
    </div>
    <section class="panel">
      @if (aviso(); as texto) {
        <p class="msg ok" role="status">{{ texto }}</p>
      }
      @if (erro(); as texto) {
        <p class="msg bad" role="alert">{{ texto }}</p>
      }
      <h2>
        {{
          modo === 'reanalise' ? 'Lotes com reanálise chegando' : 'Lotes com a validade chegando'
        }}
      </h2>
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (agenda().length === 0) {
        <p class="msg" role="status">Nenhum lote na agenda.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Lotes da agenda
          </caption>
          <thead>
            <tr>
              <th scope="col">Lote</th>
              <th scope="col">Material</th>
              <th scope="col">Validade</th>
              <th scope="col">Próxima reanálise</th>
              <th scope="col">Dias</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (l of agenda(); track l.loteId) {
              <tr>
                <td>
                  {{ l.numero }} <span class="sub">fabricante {{ l.fabricante }}</span>
                </td>
                <td>{{ l.material }}</td>
                <td>{{ l.validade ? (l.validade | date: 'dd/MM/yyyy') : '—' }}</td>
                <td>{{ l.proxima ? (l.proxima | date: 'dd/MM/yyyy') : '—' }}</td>
                <td>
                  {{ l.dias }}
                  @if (l.bloqueado) {
                    <span class="pill">Bloqueado</span>
                  }
                </td>
                <td class="acoes">
                  @if (sessao.pode('estoque.reanalise', 'incluir')) {
                    <button type="button" class="btn" (click)="abrirPedido(l)">Pedir</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }

      <h2>Pedidos</h2>
      @if (pedidos().length === 0) {
        <p class="msg" role="status">Nenhum pedido.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Pedidos
          </caption>
          <thead>
            <tr>
              <th scope="col">Pedido</th>
              <th scope="col">Situação</th>
              <th scope="col">Lote</th>
              <th scope="col">Quem pediu</th>
              <th scope="col">Quando</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (p of pedidos(); track p.id) {
              <tr>
                <td>
                  {{ p.codigo }} <span class="sub">{{ p.justificativa }}</span>
                </td>
                <td>
                  <span class="pill">{{ rotulo(p.situacao) }}</span>
                  @if (p.resultado) {
                    <span class="sub">laudo {{ p.resultado }}</span>
                  }
                </td>
                <td>
                  {{ p.lote }} <span class="sub">{{ p.material }}</span>
                </td>
                <td>{{ p.pedidoPor }}</td>
                <td>{{ p.pedidoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td class="acoes">
                  @if (p.situacao === 'aberto' && sessao.pode('estoque.reanalise', 'alterar')) {
                    <button type="button" class="btn" (click)="abrirCancelamento(p)">
                      Cancelar pedido
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>

    @if (pedindo(); as l) {
      <il-janela
        [titulo]="
          (modo === 'reanalise' ? 'Pedir reanálise' : 'Pedir revalidação') + ': lote ' + l.numero
        "
        (fechar)="pedindo.set(null)"
      >
        <il-campo
          rotulo="Justificativa"
          tipo="textolongo"
          [controle]="justificativa"
          [obrigatorio]="true"
        />
        @if (modo === 'revalidacao') {
          <il-campo
            rotulo="Nova validade desejada (só informa o CQ; vale o laudo)"
            tipo="date"
            [controle]="novaValidade"
          />
        }
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="pedir()">
            Pedir
          </button>
          <button type="button" class="btn" (click)="pedindo.set(null)">Voltar</button>
        </div>
      </il-janela>
    }

    @if (cancelando(); as p) {
      <il-janela [titulo]="'Cancelar ' + p.codigo" (fechar)="cancelando.set(null)">
        <il-campo rotulo="Motivo" tipo="textolongo" [controle]="motivo" [obrigatorio]="true" />
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="cancelar()">
            Cancelar o pedido
          </button>
          <button type="button" class="btn" (click)="cancelando.set(null)">Voltar</button>
        </div>
      </il-janela>
    }
  `,
})
export class Reanalise implements OnInit {
  private readonly banco = inject(BancoService);
  protected readonly sessao = inject(SessaoService);
  protected readonly modo = (inject(ActivatedRoute).snapshot.data['modo'] ??
    'reanalise') as ModoDeReanalise;
  protected readonly titulo = TITULOS[this.modo];

  protected readonly agenda = signal<LoteDaAgenda[]>([]);
  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly pedindo = signal<LoteDaAgenda | null>(null);
  protected readonly cancelando = signal<Pedido | null>(null);
  protected readonly justificativa = new FormControl('', { nonNullable: true });
  protected readonly novaValidade = new FormControl('', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    void this.carregar();
  }

  protected rotulo(s: string): string {
    return ROTULO_SITUACAO[s] ?? s;
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const [lotes, pedidos] = await Promise.all([
        this.banco.rpc('agenda_de_reanalise', { p_tipo: this.modo }),
        this.banco.rpc('listar_pedidos_reanalise', { p_tipo: this.modo, p_limite: 200 }),
      ]);
      this.agenda.set(
        lotes.map((l) => ({
          loteId: l.lote_id ?? '',
          numero: l.numero_interno ?? '',
          fabricante: l.lote_fabricante ?? '',
          material: l.material ?? '',
          validade: l.validade ?? '',
          proxima: l.proxima_reanalise ?? '',
          dias: l.dias ?? 0,
          bloqueado: l.bloqueado ?? false,
        })),
      );
      this.pedidos.set(
        pedidos.map((p) => ({
          id: p.id ?? '',
          codigo: p.codigo ?? '',
          situacao: p.situacao ?? '',
          versao: p.versao ?? 1,
          lote: p.numero_interno ?? '',
          material: p.material ?? '',
          justificativa: p.justificativa ?? '',
          pedidoPor: p.pedido_por ?? '',
          pedidoEm: p.pedido_em ?? '',
          resultado: p.resultado ?? '',
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected abrirPedido(l: LoteDaAgenda): void {
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    this.justificativa.reset('');
    this.novaValidade.reset('');
    this.pedindo.set(l);
  }

  protected abrirCancelamento(p: Pedido): void {
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    this.motivo.reset('');
    this.cancelando.set(p);
  }

  protected async pedir(): Promise<void> {
    const l = this.pedindo();
    if (!l || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('pedir_reanalise', {
        p_lote: l.loteId,
        p_tipo: this.modo,
        p_justificativa: this.justificativa.value,
        p_nova_validade:
          this.modo === 'revalidacao' && this.novaValidade.value
            ? this.novaValidade.value
            : (null as unknown as string),
      });
      this.pedindo.set(null);
      this.aviso.set('Pedido aberto. O lote sai do disponível até o laudo do CQ.');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async cancelar(): Promise<void> {
    const p = this.cancelando();
    if (!p || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('cancelar_pedido_reanalise', {
        p_id: p.id,
        p_versao: p.versao,
        p_motivo: this.motivo.value,
      });
      this.cancelando.set(null);
      this.aviso.set('Pedido cancelado. O lote voltou a aprovado.');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }
}
