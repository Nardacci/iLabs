import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../../compartilhado/dados/banco';
import { ConsultaService } from '../../compartilhado/dados/consulta';
import { mensagemDeErro } from '../../compartilhado/dados/mensagem';
import { SessaoService } from '../../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../../compartilhado/ui/campo';
import { Janela } from '../../compartilhado/ui/janela';

interface Adicional {
  grupoId: string;
  nome: string;
}

function texto(v: unknown): string {
  return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
}

/**
 * Grupos adicionais da pessoa (AR-ALM-02): além do grupo principal, a pessoa pode pertencer a outros grupos, que
 * também lhe dão acesso aos almoxarifados ligados a eles. A tela só mostra e coleta; o banco confere permissão,
 * motivo e situação em toda gravação.
 */
@Component({
  selector: 'il-grupos-adicionais',
  imports: [ReactiveFormsModule, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3>Grupos adicionais</h3>
    <p class="sub">
      Além do grupo principal, a pessoa enxerga os almoxarifados dos grupos adicionais abaixo.
    </p>
    @if (aviso(); as msg) {
      <p class="msg ok" role="status">{{ msg }}</p>
    }
    @if (erro(); as msg) {
      <p class="msg bad" role="alert">{{ msg }}</p>
    }
    @if (adicionais().length === 0) {
      <p class="msg" role="status">Nenhum grupo adicional.</p>
    } @else {
      <ul>
        @for (g of adicionais(); track g.grupoId) {
          <li>
            {{ g.nome }}
            @if (sessao.pode('acesso.profissionais', 'alterar')) {
              <button type="button" class="btn" (click)="retirando.set(g)">Retirar</button>
            }
          </li>
        }
      </ul>
    }
    @if (sessao.pode('acesso.profissionais', 'alterar')) {
      <il-campo
        rotulo="Grupo a adicionar"
        tipo="lista"
        [opcoes]="paraAdicionar()"
        [controle]="novo"
      />
      <il-campo rotulo="Por que adicionar este grupo?" [controle]="motivo" />
      <div class="acoes">
        <button type="button" class="btn" [disabled]="trabalhando()" (click)="adicionar()">
          Adicionar grupo
        </button>
      </div>
    }
    @if (retirando(); as g) {
      <il-janela [titulo]="'Retirar o grupo ' + g.nome" (fechar)="retirando.set(null)">
        @if (erroDaJanela(); as msg) {
          <p class="msg bad" role="alert">{{ msg }}</p>
        }
        <il-campo rotulo="Por que retirar este grupo?" [controle]="motivoRetirar" />
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="retirar()">
            Retirar
          </button>
          <button type="button" class="btn" (click)="retirando.set(null)">Cancelar</button>
        </div>
      </il-janela>
    }
  `,
})
export class GruposAdicionais implements OnInit {
  readonly profissionalId = input.required<string>();

  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);

  protected readonly adicionais = signal<Adicional[]>([]);
  protected readonly paraAdicionar = signal<OpcaoDeLista[]>([]);
  protected readonly trabalhando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly retirando = signal<Adicional | null>(null);

  protected readonly novo = new FormControl('', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly motivoRetirar = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    void this.carregar();
  }

  private async carregar(): Promise<void> {
    try {
      const [grupos, ligacoes] = await Promise.all([
        this.consulta.linhas('grupos_usuarios', 'id,codigo,nome,situacao', { ordenarPor: 'nome' }),
        this.consulta.linhas('profissional_grupos', 'grupo_id,situacao', {
          onde: { profissional_id: this.profissionalId() },
        }),
      ]);
      const nomes = new Map(grupos.map((g) => [texto(g['id']), texto(g['nome'])]));
      const ativos = ligacoes
        .filter((l) => l['situacao'] === 'ativo')
        .map((l) => texto(l['grupo_id']));
      this.adicionais.set(ativos.map((id) => ({ grupoId: id, nome: nomes.get(id) ?? id })));
      this.paraAdicionar.set([
        { valor: '', rotulo: '(escolha)' },
        ...grupos
          .filter((g) => g['situacao'] === 'ativo' && !ativos.includes(texto(g['id'])))
          .map((g) => ({
            valor: texto(g['id']),
            rotulo: `${texto(g['codigo'])} · ${texto(g['nome'])}`,
          })),
      ]);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  protected async adicionar(): Promise<void> {
    if (this.trabalhando()) return;
    this.erro.set(null);
    this.aviso.set(null);
    if (!this.novo.value) {
      this.erro.set('Escolha o grupo a adicionar.');
      return;
    }
    this.trabalhando.set(true);
    try {
      await this.banco.rpc('adicionar_grupo_profissional', {
        p_profissional: this.profissionalId(),
        p_grupo: this.novo.value,
        p_motivo: this.motivo.value,
      });
      this.novo.setValue('');
      this.motivo.setValue('');
      this.aviso.set('Grupo adicionado. A pessoa precisa entrar de novo no sistema.');
      await this.carregar();
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async retirar(): Promise<void> {
    const g = this.retirando();
    if (!g || this.trabalhando()) return;
    this.erroDaJanela.set(null);
    this.trabalhando.set(true);
    try {
      await this.banco.rpc('retirar_grupo_profissional', {
        p_profissional: this.profissionalId(),
        p_grupo: g.grupoId,
        p_motivo: this.motivoRetirar.value,
      });
      this.retirando.set(null);
      this.motivoRetirar.setValue('');
      this.aviso.set('Grupo retirado.');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }
}
