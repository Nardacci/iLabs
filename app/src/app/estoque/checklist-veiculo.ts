import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

interface Pergunta {
  id: string;
  texto: string;
  obrigatoria: boolean;
}
interface Modelo {
  id: string;
  codigo: string;
  nome: string;
  ativo: boolean;
  perguntas: Pergunta[];
}

const SIM_NAO: readonly OpcaoDeLista[] = [
  { valor: 'sim', rotulo: 'Sim' },
  { valor: 'nao', rotulo: 'Não' },
];

function paraPerguntas(valor: unknown): Pergunta[] {
  return Array.isArray(valor)
    ? (valor as Pergunta[]).map((p) => ({
        id: p.id,
        texto: p.texto,
        obrigatoria: p.obrigatoria,
      }))
    : [];
}

/**
 * Modelos de checklist do veículo (AR-REC-01). O banco confere código repetido, pergunta em branco e motivo;
 * pergunta tirada do modelo fica inativa e as inspeções já feitas guardam o texto da época.
 */
@Component({
  selector: 'il-checklist-veiculo',
  imports: [ReactiveFormsModule, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Modelos de checklist do veículo</h1>
      @if (sessao.pode('estoque.checklist_veiculo', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrir(null)">Novo modelo</button>
      }
    </div>
    <section class="panel">
      <p class="sub">
        O modelo é a lista de perguntas da inspeção do veículo. A inspeção só sai aprovada se todas
        as perguntas obrigatórias forem conformes.
      </p>
      @if (aviso(); as texto) {
        <p class="msg ok" role="status">{{ texto }}</p>
      }
      @if (erro(); as texto) {
        <p class="msg bad" role="alert">{{ texto }}</p>
      }
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (modelos().length === 0) {
        <p class="msg" role="status">Nenhum modelo cadastrado.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Modelos de checklist do veículo
          </caption>
          <thead>
            <tr>
              <th scope="col">Código</th>
              <th scope="col">Nome</th>
              <th scope="col">Perguntas</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (m of modelos(); track m.id) {
              <tr>
                <td>{{ m.codigo }}</td>
                <td>{{ m.nome }}</td>
                <td>{{ m.perguntas.length }}</td>
                <td>
                  <span class="pill" [class.bad]="!m.ativo">{{
                    m.ativo ? 'Ativo' : 'Inativo'
                  }}</span>
                </td>
                <td class="acoes">
                  @if (sessao.pode('estoque.checklist_veiculo', 'alterar')) {
                    <button type="button" class="btn" (click)="abrir(m)">Editar</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>

    @if (editando()) {
      <il-janela
        [titulo]="idEmEdicao() ? 'Editar modelo' : 'Novo modelo'"
        (fechar)="editando.set(false)"
      >
        <il-campo rotulo="Código" [controle]="codigo" [obrigatorio]="true" [maximo]="20" />
        <il-campo rotulo="Nome" [controle]="nome" [obrigatorio]="true" [maximo]="100" />
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="ativo" />
        <h2>Perguntas</h2>
        @for (g of perguntas.controls; track g; let i = $index) {
          <div class="barra" [formGroup]="g">
            <il-campo
              [rotulo]="'Pergunta ' + (i + 1)"
              [controle]="g.controls.texto"
              [obrigatorio]="true"
              [maximo]="300"
            />
            <il-campo
              rotulo="Obrigatória"
              tipo="lista"
              [opcoes]="simNao"
              [controle]="g.controls.obrigatoria"
            />
            <button
              type="button"
              class="btn"
              [disabled]="i === 0"
              (click)="mover(i, -1)"
              [attr.aria-label]="'Subir a pergunta ' + (i + 1)"
            >
              ↑
            </button>
            <button
              type="button"
              class="btn"
              [disabled]="i === perguntas.length - 1"
              (click)="mover(i, 1)"
              [attr.aria-label]="'Descer a pergunta ' + (i + 1)"
            >
              ↓
            </button>
            <button
              type="button"
              class="btn"
              (click)="remover(i)"
              [attr.aria-label]="'Remover a pergunta ' + (i + 1)"
            >
              Remover
            </button>
          </div>
        }
        <button type="button" class="btn" (click)="adicionar()">Adicionar pergunta</button>
        @if (idEmEdicao()) {
          <il-campo
            rotulo="Motivo da alteração"
            tipo="textolongo"
            [controle]="motivo"
            [obrigatorio]="true"
          />
        }
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="salvar()">
            Salvar
          </button>
          <button type="button" class="btn" (click)="editando.set(false)">Cancelar</button>
        </div>
      </il-janela>
    }
  `,
})
export class ChecklistVeiculo implements OnInit {
  private readonly banco = inject(BancoService);
  protected readonly sessao = inject(SessaoService);

  protected readonly simNao = SIM_NAO;
  protected readonly situacoes: readonly OpcaoDeLista[] = [
    { valor: 'sim', rotulo: 'Ativo' },
    { valor: 'nao', rotulo: 'Inativo' },
  ];
  protected readonly modelos = signal<Modelo[]>([]);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly editando = signal(false);
  protected readonly idEmEdicao = signal<string | null>(null);

  protected readonly codigo = new FormControl('', { nonNullable: true });
  protected readonly nome = new FormControl('', { nonNullable: true });
  protected readonly ativo = new FormControl('sim', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly perguntas = new FormArray<
    FormGroup<{
      id: FormControl<string>;
      texto: FormControl<string>;
      obrigatoria: FormControl<string>;
    }>
  >([]);

  ngOnInit(): void {
    void this.carregar();
  }

  private novaPergunta(p?: Pergunta): FormGroup<{
    id: FormControl<string>;
    texto: FormControl<string>;
    obrigatoria: FormControl<string>;
  }> {
    return new FormGroup({
      id: new FormControl(p?.id ?? '', { nonNullable: true }),
      texto: new FormControl(p?.texto ?? '', { nonNullable: true }),
      obrigatoria: new FormControl(p && !p.obrigatoria ? 'nao' : 'sim', { nonNullable: true }),
    });
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_checklist_modelos', {});
      this.modelos.set(
        linhas.map((l): Modelo => ({
          id: l.id ?? '',
          codigo: l.codigo ?? '',
          nome: l.nome ?? '',
          ativo: l.ativo === true,
          perguntas: paraPerguntas(l.perguntas),
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected abrir(m: Modelo | null): void {
    this.idEmEdicao.set(m?.id ?? null);
    this.codigo.setValue(m?.codigo ?? '');
    this.nome.setValue(m?.nome ?? '');
    this.ativo.setValue(m && !m.ativo ? 'nao' : 'sim');
    this.motivo.setValue('');
    this.perguntas.clear();
    for (const p of m?.perguntas ?? [undefined]) this.perguntas.push(this.novaPergunta(p));
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    this.editando.set(true);
  }

  protected adicionar(): void {
    this.perguntas.push(this.novaPergunta());
  }

  protected remover(i: number): void {
    this.perguntas.removeAt(i);
  }

  protected mover(i: number, passo: number): void {
    const g = this.perguntas.at(i);
    this.perguntas.removeAt(i);
    this.perguntas.insert(i + passo, g);
  }

  protected async salvar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const lista = this.perguntas.getRawValue().map((p) => ({
        ...(p.id ? { id: p.id } : {}),
        texto: p.texto,
        obrigatoria: p.obrigatoria !== 'nao',
      }));
      await this.banco.rpc('salvar_checklist_modelo', {
        p_id: this.idEmEdicao() as unknown as string, // nulo = inclusão (o banco aceita)
        p_codigo: this.codigo.value,
        p_nome: this.nome.value,
        p_ativo: this.ativo.value !== 'nao',
        p_perguntas: lista,
        p_motivo: this.motivo.value || undefined,
      });
      this.editando.set(false);
      this.aviso.set('Modelo salvo.');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }
}
