import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { rotasInternas } from '../app.rotas-internas';
import { BancoService } from '../compartilhado/dados/banco';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { NotificacoesService } from './notificacoes.service';

type Modo = 'nao_lidas' | 'pendencias';
const TAMANHO = 20;

interface Aviso {
  tipo: string;
  tipoRotulo: string;
  modulo: string;
  referencia: string;
  versao: string;
  mensagem: string;
  link: string;
  gravidade: string;
  quando: string | null;
  lida: boolean;
}

const GRAVIDADES: readonly OpcaoDeLista[] = [
  { valor: 'critico', rotulo: 'Crítico' },
  { valor: 'atencao', rotulo: 'Atenção' },
  { valor: 'informativo', rotulo: 'Informativo' },
];
const ROTULO_DA_GRAVIDADE: Record<string, string> = {
  critico: 'Crítico',
  atencao: 'Atenção',
  informativo: 'Informativo',
};

/**
 * Central de Notificações (AR-NOT-01). O banco calcula os avisos do dado, decide quem vê cada um e guarda o "lido"
 * por pessoa; a tela só apresenta, filtra e leva à origem. Lido não é resolvido: a pendência fica em "Pendências".
 */
@Component({
  selector: 'il-notificacoes',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, Campo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Central de Notificações</h1>
      <button
        type="button"
        class="btn nao-imprimir"
        [disabled]="trabalhando() || avisos().length === 0 || modo() === 'pendencias'"
        (click)="marcarTodos()"
      >
        Marcar todos como lidos
      </button>
    </div>

    <div role="tablist" aria-label="Modo da lista" class="barra">
      <button
        type="button"
        role="tab"
        class="btn"
        [attr.aria-selected]="modo() === 'nao_lidas'"
        [class.primary]="modo() === 'nao_lidas'"
        (click)="trocarModo('nao_lidas')"
      >
        Não lidos
      </button>
      <button
        type="button"
        role="tab"
        class="btn"
        [attr.aria-selected]="modo() === 'pendencias'"
        [class.primary]="modo() === 'pendencias'"
        (click)="trocarModo('pendencias')"
      >
        Pendências
      </button>
    </div>

    <section
      class="panel"
      role="tabpanel"
      [attr.aria-label]="modo() === 'nao_lidas' ? 'Não lidos' : 'Pendências'"
    >
      @if (modo() === 'pendencias') {
        <p class="sub">
          Tudo o que ainda precisa de ação, lido ou não. O aviso só sai daqui quando o problema é
          resolvido na origem.
        </p>
      }
      <div class="barra">
        <il-campo
          rotulo="Gravidade"
          tipo="lista"
          [opcoes]="gravidades"
          [controle]="filtroGravidade"
        />
        <il-campo rotulo="Módulo" tipo="lista" [opcoes]="modulos()" [controle]="filtroModulo" />
      </div>
      @if (erro(); as texto) {
        <p class="msg bad" role="alert">{{ texto }}</p>
      }
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (avisos().length === 0) {
        <p class="msg ok" role="status">Nenhum aviso. Tudo em dia.</p>
      } @else {
        <ul class="avisos">
          @for (a of avisos(); track a.tipo + a.referencia + a.versao) {
            <li class="aviso" [class.lido]="a.lida">
              <span
                class="pill"
                [class.bad]="a.gravidade === 'critico'"
                [class.warn]="a.gravidade === 'atencao'"
              >
                {{ rotuloDaGravidade(a.gravidade) }}
              </span>
              <div class="aviso-corpo">
                <p class="aviso-msg">{{ a.mensagem }}</p>
                <p class="sub">
                  {{ a.modulo }} · {{ a.tipoRotulo }}
                  @if (a.quando) {
                    · Referência: {{ a.quando | date: 'dd/MM/yyyy' }}
                  }
                  @if (a.lida) {
                    · lido
                  }
                </p>
              </div>
              <div class="acoes">
                @if (podeIr(a.link)) {
                  <a class="btn" [routerLink]="'/' + a.link">Ir para</a>
                }
                @if (!a.lida) {
                  <button type="button" class="btn" [disabled]="trabalhando()" (click)="marcar(a)">
                    Marcar como lido
                  </button>
                }
              </div>
            </li>
          }
        </ul>
        <div class="barra">
          <span>{{ total() }} aviso(s)</span>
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
  `,
})
export class Notificacoes implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly sessao = inject(SessaoService);
  private readonly servico = inject(NotificacoesService);

  protected readonly tamanho = TAMANHO;
  protected readonly gravidades = GRAVIDADES;
  protected readonly modo = signal<Modo>('nao_lidas');
  protected readonly avisos = signal<Aviso[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly modulos = signal<OpcaoDeLista[]>([]);
  protected readonly filtroGravidade = new FormControl('', { nonNullable: true });
  protected readonly filtroModulo = new FormControl('', { nonNullable: true });

  /** Só mostra "Ir para" se a pessoa tem acesso à tela de origem (a decisão final continua sendo do banco). */
  private readonly rotasLiberadas = computed(
    () =>
      new Set(
        rotasInternas
          .filter(
            (r) => r.path && this.sessao.pode((r.data as { funcao?: string } | undefined)?.funcao),
          )
          .map((r) => r.path),
      ),
  );

  ngOnInit(): void {
    this.filtroGravidade.valueChanges.subscribe(() => void this.carregar(0));
    this.filtroModulo.valueChanges.subscribe(() => void this.carregar(0));
    void this.carregar(0);
  }

  protected rotuloDaGravidade(g: string): string {
    return ROTULO_DA_GRAVIDADE[g] ?? g;
  }

  protected podeIr(link: string): boolean {
    return link !== '' && this.rotasLiberadas().has(link);
  }

  protected trocarModo(modo: Modo): void {
    this.modo.set(modo);
    void this.carregar(0);
  }

  protected irParaPagina(pagina: number): void {
    void this.carregar(pagina);
  }

  private async carregar(pagina: number): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('minhas_notificacoes', {
        p_modo: this.modo(),
        p_gravidade: this.filtroGravidade.value || undefined,
        p_modulo: this.filtroModulo.value || undefined,
        p_limite: TAMANHO,
        p_deslocamento: pagina * TAMANHO,
      });
      this.pagina.set(pagina);
      this.total.set(linhas[0]?.total ?? 0);
      this.avisos.set(
        linhas.map((l): Aviso => ({
          tipo: l.tipo ?? '',
          tipoRotulo: l.tipo_rotulo ?? '',
          modulo: l.modulo ?? '',
          referencia: l.referencia ?? '',
          versao: l.versao ?? '',
          mensagem: l.mensagem ?? '',
          link: l.link ?? '',
          gravidade: l.gravidade ?? '',
          quando: l.quando,
          lida: l.lida === true,
        })),
      );
      if (this.modulos().length === 0) {
        const todos = await this.banco.rpc('minhas_notificacoes', {
          p_modo: 'pendencias',
          p_limite: 200,
        });
        const nomes = [...new Set(todos.map((l) => l.modulo ?? ''))].filter((m) => m !== '').sort();
        this.modulos.set(nomes.map((m) => ({ valor: m, rotulo: m })));
      }
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected async marcar(a: Aviso): Promise<void> {
    await this.executar(() =>
      this.banco.rpc('marcar_notificacao_lida', {
        p_tipo: a.tipo,
        p_referencia: a.referencia,
        p_versao: a.versao,
      }),
    );
  }

  protected async marcarTodos(): Promise<void> {
    await this.executar(() => this.banco.rpc('marcar_notificacoes_lidas', {}));
  }

  private async executar(acao: () => Promise<unknown>): Promise<void> {
    this.trabalhando.set(true);
    this.erro.set(null);
    try {
      await acao();
      await this.carregar(this.pagina());
      await this.servico.atualizar();
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }
}
