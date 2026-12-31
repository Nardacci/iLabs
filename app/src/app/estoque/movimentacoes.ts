import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

interface Movimento {
  id: string;
  codigo: string;
  em: string;
  tipo: string;
  motivo: string;
  numeroInterno: string;
  endereco: string;
  sentido: string;
  quantidade: number;
  quem: string;
  observacao: string;
  estornado: boolean;
  estornoDe: string;
}
interface Grupo {
  id: string;
  codigo: string;
  em: string;
  tipo: string;
  motivo: string;
  quem: string;
  observacao: string;
  estornado: boolean;
  estornoDe: string;
  linhas: Movimento[];
}

const ROTULO_TIPO: Record<string, string> = {
  entrada: 'Entrada',
  transferencia: 'Transferência',
  saida: 'Saída',
  estorno: 'Estorno',
};

/**
 * Movimentações de estoque (AR-EST-01): o livro dos movimentos, que nunca se altera. Erro se corrige com estorno,
 * que exige motivo e a assinatura de outra pessoa (anulador); o banco confere tudo.
 */
@Component({
  selector: 'il-movimentacoes',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Movimentações de estoque</h1>
    </div>
    <section class="panel">
      @if (aviso(); as texto) {
        <p class="msg ok" role="status">{{ texto }}</p>
      }
      @if (erro(); as texto) {
        <p class="msg bad" role="alert">{{ texto }}</p>
      }
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (grupos().length === 0) {
        <p class="msg" role="status">Nenhuma movimentação registrada.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Movimentações de estoque
          </caption>
          <thead>
            <tr>
              <th scope="col">Movimento</th>
              <th scope="col">Quando</th>
              <th scope="col">Tipo</th>
              <th scope="col">Lote e endereços</th>
              <th scope="col">Quem</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (g of grupos(); track g.id) {
              <tr>
                <td>{{ g.codigo }}</td>
                <td>{{ g.em | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td>
                  {{ rotuloDoTipo(g.tipo) }}
                  @if (g.estornado) {
                    <span class="pill warn">Estornado</span>
                  }
                  @if (g.estornoDe) {
                    <span class="sub">de {{ g.estornoDe }}</span>
                  }
                  @if (g.motivo) {
                    <br /><span class="sub">{{ g.motivo }}</span>
                  }
                </td>
                <td>
                  @for (l of g.linhas; track $index) {
                    <div>
                      {{ l.numeroInterno }} · {{ l.sentido === 'entrada' ? 'entrou' : 'saiu' }}
                      {{ l.quantidade }} em {{ l.endereco }}
                    </div>
                  }
                  @if (g.observacao) {
                    <span class="sub">{{ g.observacao }}</span>
                  }
                </td>
                <td>{{ g.quem }}</td>
                <td class="acoes">
                  @if (
                    sessao.pode('estoque.movimentacao_estornar', 'alterar') &&
                    (g.tipo === 'transferencia' || g.tipo === 'saida') &&
                    !g.estornado
                  ) {
                    <button type="button" class="btn" (click)="abrirEstorno(g)">Estornar</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>

    @if (estornoDe(); as g) {
      <il-janela [titulo]="'Estornar o movimento ' + g.codigo" (fechar)="estornoDe.set(null)">
        <p class="sub">
          O estorno devolve o saldo ao que era e fica registrado. Quem fez o movimento não pode
          estorná-lo.
        </p>
        <il-campo
          rotulo="Motivo do estorno"
          tipo="textolongo"
          [controle]="motivo"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Sua senha (assinatura do estorno)"
          tipo="password"
          autocompletar="current-password"
          [controle]="senha"
          [obrigatorio]="true"
        />
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="estornar()">
            Estornar
          </button>
          <button type="button" class="btn" (click)="estornoDe.set(null)">Cancelar</button>
        </div>
      </il-janela>
    }
  `,
})
export class Movimentacoes implements OnInit {
  private readonly banco = inject(BancoService);
  protected readonly sessao = inject(SessaoService);

  protected readonly grupos = signal<Grupo[]>([]);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly estornoDe = signal<Grupo | null>(null);
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    void this.carregar();
  }

  protected rotuloDoTipo(t: string): string {
    return ROTULO_TIPO[t] ?? t;
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('historico_de_movimentos', { p_limite: 300 });
      const porMovimento = new Map<string, Grupo>();
      for (const m of linhas) {
        const linha: Movimento = {
          id: m.movimento_id ?? '',
          codigo: m.codigo ?? '',
          em: m.em ?? '',
          tipo: m.tipo ?? '',
          motivo: m.motivo ?? '',
          numeroInterno: m.numero_interno ?? '',
          endereco: m.endereco ?? '',
          sentido: m.sentido ?? '',
          quantidade: m.quantidade ?? 0,
          quem: m.quem ?? '',
          observacao: m.observacao ?? '',
          estornado: m.estornado === true,
          estornoDe: m.estorno_de ?? '',
        };
        const g = porMovimento.get(linha.id);
        if (g) g.linhas.push(linha);
        else porMovimento.set(linha.id, { ...linha, linhas: [linha] });
      }
      this.grupos.set([...porMovimento.values()]);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected abrirEstorno(g: Grupo): void {
    this.motivo.reset('');
    this.senha.reset('');
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    this.estornoDe.set(g);
  }

  protected async estornar(): Promise<void> {
    const g = this.estornoDe();
    if (!g || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const [ass] = await this.banco.rpc('assinar_registro', {
        p_tabela: 'movimentacoes',
        p_registro_id: g.id,
        p_significado: 'anulador',
        p_motivo: 'Assinatura de estorno de movimentação',
        p_senha: this.senha.value,
      });
      this.senha.reset('');
      if (!ass?.ok) throw new Error(ass?.mensagem ?? 'A assinatura não foi registrada.');
      await this.banco.rpc('estornar_movimento', {
        p_movimento: g.id,
        p_motivo: this.motivo.value,
      });
      this.estornoDe.set(null);
      this.aviso.set('Movimento estornado.');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }
}
