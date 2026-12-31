import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

interface Grupo {
  id: string;
  codigo: string;
  nome: string;
  situacao: string;
  membros: number;
}

function texto(v: unknown): string {
  return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
}

/**
 * Aba "Grupos que enxergam" do Almoxarifado (AR-ALM-02). A tela só mostra e coleta: quem enxerga cada almoxarifado
 * é decidido e conferido no banco, em toda leitura e gravação.
 */
@Component({
  selector: 'il-almoxarifado-grupos',
  imports: [ReactiveFormsModule, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Grupos que enxergam o almoxarifado</h1>
    <p class="sub">
      O grupo de usuários decide <strong>onde</strong> a pessoa atua; o perfil continua decidindo
      <strong>o que</strong> ela pode fazer. Almoxarifado sem nenhum grupo ligado fica visível a
      todos; com grupo, só quem pertence a um deles enxerga e movimenta.
    </p>
    @if (aviso(); as msg) {
      <p class="msg ok" role="status">{{ msg }}</p>
    }
    @if (erro(); as msg) {
      <p class="msg bad" role="alert">{{ msg }}</p>
    }
    <il-campo
      rotulo="Almoxarifado"
      tipo="lista"
      [opcoes]="almoxarifados()"
      [controle]="escolhido"
    />
    @if (escolhido.value) {
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else {
        @if (grupos().length === 0) {
          <p class="msg" role="status">
            Nenhum grupo ligado: este almoxarifado está visível a todos.
          </p>
        } @else {
          <table class="tabela">
            <caption class="visually-hidden">
              Grupos ligados ao almoxarifado
            </caption>
            <thead>
              <tr>
                <th scope="col">Grupo</th>
                <th scope="col">Pessoas</th>
                <th scope="col">Situação</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (g of grupos(); track g.id) {
                <tr>
                  <td>{{ g.codigo }} · {{ g.nome }}</td>
                  <td>{{ g.membros }}</td>
                  <td>{{ g.situacao === 'ativo' ? 'Ligado' : 'Desligado' }}</td>
                  <td class="acoes">
                    @if (
                      g.situacao === 'ativo' && sessao.pode('cadastros.almoxarifados', 'alterar')
                    ) {
                      <button type="button" class="btn" (click)="abrirDesligar(g)">Desligar</button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
        @if (sessao.pode('cadastros.almoxarifados', 'alterar')) {
          <h2>Ligar um grupo</h2>
          <il-campo rotulo="Grupo" tipo="lista" [opcoes]="paraLigar()" [controle]="grupoNovo" />
          <il-campo rotulo="Motivo" [controle]="motivoLigar" />
          <div class="acoes">
            <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="ligar()">
              Ligar grupo
            </button>
          </div>
        }
      }
    }

    @if (desligando(); as g) {
      <il-janela [titulo]="'Desligar o grupo ' + g.nome" (fechar)="desligando.set(null)">
        <p class="sub">
          As pessoas deste grupo deixam de enxergar este almoxarifado (a menos que estejam em outro
          grupo ligado). O histórico é mantido.
        </p>
        @if (erroDaJanela(); as msg) {
          <p class="msg bad" role="alert">{{ msg }}</p>
        }
        <il-campo rotulo="Motivo" [controle]="motivoDesligar" />
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="desligar()">
            Desligar
          </button>
          <button type="button" class="btn" (click)="desligando.set(null)">Cancelar</button>
        </div>
      </il-janela>
    }
  `,
})
export class AlmoxarifadoGrupos implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);

  protected readonly almoxarifados = signal<OpcaoDeLista[]>([]);
  protected readonly grupos = signal<Grupo[]>([]);
  protected readonly paraLigar = signal<OpcaoDeLista[]>([]);
  protected readonly carregando = signal(false);
  protected readonly trabalhando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly desligando = signal<Grupo | null>(null);

  protected readonly escolhido = new FormControl('', { nonNullable: true });
  protected readonly grupoNovo = new FormControl('', { nonNullable: true });
  protected readonly motivoLigar = new FormControl('', { nonNullable: true });
  protected readonly motivoDesligar = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    this.escolhido.valueChanges.subscribe(() => void this.carregar());
    void this.carregarAlmoxarifados();
  }

  private async carregarAlmoxarifados(): Promise<void> {
    try {
      const linhas = await this.consulta.linhas('almoxarifados', 'id,codigo,nome,situacao', {
        ordenarPor: 'codigo',
      });
      this.almoxarifados.set([
        { valor: '', rotulo: '(escolha)' },
        ...linhas
          .filter((l) => l['situacao'] === 'ativo')
          .map((l) => ({
            valor: texto(l['id']),
            rotulo: `${texto(l['codigo'])} · ${texto(l['nome'])}`,
          })),
      ]);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  private async carregar(): Promise<void> {
    const id = this.escolhido.value;
    this.erro.set(null);
    this.aviso.set(null);
    if (!id) return;
    this.carregando.set(true);
    try {
      const [ligados, todos] = await Promise.all([
        this.banco.rpc('grupos_do_almoxarifado', { p_almoxarifado: id }),
        this.banco.rpc('grupos_para_ligar'),
      ]);
      this.grupos.set(
        ligados.map((g): Grupo => ({
          id: g.grupo_id ?? '',
          codigo: g.codigo ?? '',
          nome: g.nome ?? '',
          situacao: g.situacao ?? '',
          membros: g.membros ?? 0,
        })),
      );
      const ativos = new Set(ligados.filter((g) => g.situacao === 'ativo').map((g) => g.grupo_id));
      this.paraLigar.set([
        { valor: '', rotulo: '(escolha)' },
        ...todos
          .filter((g) => !ativos.has(g.id))
          .map((g) => ({ valor: g.id ?? '', rotulo: `${g.codigo ?? ''} · ${g.nome ?? ''}` })),
      ]);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected async ligar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erro.set(null);
    this.aviso.set(null);
    try {
      await this.banco.rpc('ligar_grupo_almoxarifado', {
        p_almoxarifado: this.escolhido.value,
        p_grupo: this.grupoNovo.value,
        p_motivo: this.motivoLigar.value,
      });
      this.grupoNovo.reset('');
      this.motivoLigar.reset('');
      this.aviso.set('Grupo ligado ao almoxarifado.');
      await this.carregar();
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected abrirDesligar(g: Grupo): void {
    this.motivoDesligar.reset('');
    this.erroDaJanela.set(null);
    this.desligando.set(g);
  }

  protected async desligar(): Promise<void> {
    const g = this.desligando();
    if (!g || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('desligar_grupo_almoxarifado', {
        p_almoxarifado: this.escolhido.value,
        p_grupo: g.id,
        p_motivo: this.motivoDesligar.value,
      });
      this.desligando.set(null);
      this.aviso.set('Grupo desligado do almoxarifado.');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }
}
