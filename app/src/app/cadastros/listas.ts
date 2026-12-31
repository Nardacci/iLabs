import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { baixarArquivo, gerarCsv } from '../compartilhado/dados/csv';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

interface Valor {
  id: string;
  codigo: string;
  nome: string;
  ordem: number;
  ativo: boolean;
  versao: number;
}

const SITUACOES: readonly OpcaoDeLista[] = [
  { valor: '', rotulo: 'Todos' },
  { valor: 'ativo', rotulo: 'Ativos' },
  { valor: 'inativo', rotulo: 'Inativos' },
];

/**
 * Listas simples (AR-LST-01). A tela coleta e mostra; o banco confere código e nome repetidos,
 * permissão, versão, motivo e o fato de que valor nunca se exclui.
 */
@Component({
  selector: 'il-listas',
  imports: [ReactiveFormsModule, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Listas</h1>
      @if (sessao.pode('cadastros.listas', 'incluir') && lista.value) {
        <button type="button" class="btn primary" (click)="abrirNovo()">Novo valor</button>
      }
      @if (sessao.pode('cadastros.listas', 'imprimir') && lista.value) {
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
        Listas de apoio usadas nos cadastros (escolaridade, tipo de água…). Um valor nunca é
        excluído: quando não serve mais, é inativado e continua valendo nos cadastros antigos.
      </p>
      <div class="barra">
        <il-campo rotulo="Lista" tipo="lista" [opcoes]="listas()" [controle]="lista" />
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="situacao" />
      </div>
      @if (aviso(); as msg) {
        <p class="msg ok" role="status">{{ msg }}</p>
      }
      @if (erro(); as msg) {
        <p class="msg bad" role="alert">{{ msg }}</p>
      }
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (valores().length === 0) {
        <p class="msg" role="status">Nenhum valor encontrado.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Valores da lista
          </caption>
          <thead>
            <tr>
              <th scope="col">Código</th>
              <th scope="col">Nome</th>
              <th scope="col">Ordem</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (v of valores(); track v.id) {
              <tr>
                <td>{{ v.codigo }}</td>
                <td>{{ v.nome }}</td>
                <td>{{ v.ordem }}</td>
                <td>
                  <span class="pill" [class.warn]="!v.ativo">{{
                    v.ativo ? 'Ativo' : 'Inativo'
                  }}</span>
                </td>
                <td class="acoes">
                  @if (sessao.pode('cadastros.listas', 'alterar')) {
                    <button type="button" class="btn" (click)="abrirEdicao(v)">Editar</button>
                    <button type="button" class="btn" (click)="abrirSituacao(v)">
                      {{ v.ativo ? 'Inativar' : 'Reativar' }}
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>

    @if (formulario(); as f) {
      <il-janela
        [titulo]="f === 'novo' ? 'Novo valor' : 'Editar valor'"
        (fechar)="formulario.set(null)"
      >
        <il-campo
          rotulo="Código"
          [maximo]="20"
          [obrigatorio]="true"
          dica="Não muda depois de criado."
          [controle]="codigo"
        />
        <il-campo rotulo="Nome" [maximo]="120" [obrigatorio]="true" [controle]="nome" />
        <il-campo rotulo="Ordem" modo="numeric" [maximo]="4" [controle]="ordem" />
        @if (f === 'editar') {
          <il-campo rotulo="Motivo da alteração" [obrigatorio]="true" [controle]="motivo" />
        }
        @if (erroDaJanela(); as msg) {
          <p class="msg bad" role="alert">{{ msg }}</p>
        }
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="salvar()">
            Salvar
          </button>
          <button type="button" class="btn" (click)="formulario.set(null)">Cancelar</button>
        </div>
      </il-janela>
    }

    @if (alvo(); as v) {
      <il-janela
        [titulo]="(v.ativo ? 'Inativar ' : 'Reativar ') + v.nome"
        (fechar)="alvo.set(null)"
      >
        <il-campo rotulo="Motivo" [obrigatorio]="true" [controle]="motivo" />
        @if (erroDaJanela(); as msg) {
          <p class="msg bad" role="alert">{{ msg }}</p>
        }
        <div class="acoes">
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="mudarSituacao()"
          >
            {{ v.ativo ? 'Inativar' : 'Reativar' }}
          </button>
          <button type="button" class="btn" (click)="alvo.set(null)">Cancelar</button>
        </div>
      </il-janela>
    }
  `,
})
export class Listas implements OnInit {
  private readonly banco = inject(BancoService);
  protected readonly sessao = inject(SessaoService);

  protected readonly situacoes = SITUACOES;
  protected readonly listas = signal<OpcaoDeLista[]>([]);
  protected readonly valores = signal<Valor[]>([]);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly formulario = signal<'novo' | 'editar' | null>(null);
  protected readonly alvo = signal<Valor | null>(null);
  private editando: Valor | null = null;

  protected readonly lista = new FormControl('', { nonNullable: true });
  protected readonly situacao = new FormControl('', { nonNullable: true });
  protected readonly codigo = new FormControl('', { nonNullable: true });
  protected readonly nome = new FormControl('', { nonNullable: true });
  protected readonly ordem = new FormControl('0', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    this.lista.valueChanges.subscribe(() => void this.carregar());
    this.situacao.valueChanges.subscribe(() => void this.carregar());
    void this.carregarListas();
  }

  private async carregarListas(): Promise<void> {
    try {
      const l = await this.banco.rpc('listar_listas');
      this.listas.set(
        l.map((x) => ({
          valor: x.chave ?? '',
          rotulo: `${x.nome ?? ''} (${x.ativos ?? 0} ativos)`,
        })),
      );
      const primeira = l[0]?.chave ?? '';
      if (primeira) this.lista.setValue(primeira);
      else this.carregando.set(false);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
      this.carregando.set(false);
    }
  }

  private async carregar(): Promise<void> {
    if (!this.lista.value) return;
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const v = await this.banco.rpc('listar_valores_lista', {
        p_lista: this.lista.value,
        p_situacao: this.situacao.value || undefined,
      });
      this.valores.set(
        v.map((x): Valor => ({
          id: x.id ?? '',
          codigo: x.codigo ?? '',
          nome: x.nome ?? '',
          ordem: x.ordem ?? 0,
          ativo: !!x.ativo,
          versao: x.versao ?? 0,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected abrirNovo(): void {
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    this.editando = null;
    this.codigo.setValue('');
    this.nome.setValue('');
    this.ordem.setValue('0');
    this.motivo.setValue('');
    this.formulario.set('novo');
  }

  protected abrirEdicao(v: Valor): void {
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    this.editando = v;
    this.codigo.setValue(v.codigo);
    this.nome.setValue(v.nome);
    this.ordem.setValue(String(v.ordem));
    this.motivo.setValue('');
    this.formulario.set('editar');
  }

  protected abrirSituacao(v: Valor): void {
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    this.motivo.setValue('');
    this.alvo.set(v);
  }

  protected async salvar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const atual = this.editando;
      await this.banco.rpc('salvar_valor_lista', {
        p_id: (atual?.id ?? null) as unknown as string,
        p_lista: this.lista.value,
        p_codigo: this.codigo.value,
        p_nome: this.nome.value,
        p_ordem: Number(this.ordem.value.trim() || '0'),
        p_versao: (atual?.versao ?? null) as unknown as number,
        p_motivo: (atual ? this.motivo.value : null) as unknown as string,
      });
      this.formulario.set(null);
      this.aviso.set(atual ? 'Valor alterado.' : 'Valor incluído.');
      await Promise.all([this.carregar(), this.carregarListas()]);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async mudarSituacao(): Promise<void> {
    const v = this.alvo();
    if (!v || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('mudar_situacao_valor_lista', {
        p_id: v.id,
        p_versao: v.versao,
        p_ativo: !v.ativo,
        p_motivo: this.motivo.value,
      });
      this.alvo.set(null);
      this.aviso.set(v.ativo ? 'Valor inativado.' : 'Valor reativado.');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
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
      const linhas = await this.banco.rpc('exportar_valores_lista', { p_lista: this.lista.value });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `lista-${this.lista.value}-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'codigo', rotulo: 'Código' },
            { chave: 'nome', rotulo: 'Nome' },
            { chave: 'ordem', rotulo: 'Ordem' },
            { chave: 'situacao', rotulo: 'Situação' },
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
