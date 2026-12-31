import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

interface Padrao {
  id: string;
  codigo: string;
  nome: string;
  lote: string;
  validade: string;
  fornecedor: string;
  material: string;
  ativo: boolean;
  diasRestantes: number;
  vencido: boolean;
  fornecedorId: string;
  materialId: string;
}

/**
 * Padrões de referência (AR-REG-01). A tela coleta e mostra; o banco confere o lote repetido,
 * a validade e impede o uso de padrão vencido.
 */
@Component({
  selector: 'il-padroes-de-referencia',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Padrões de referência</h1>
      @if (sessao.pode('qualidade.padroes_referencia', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirForm(null)">Novo padrão</button>
      }
    </div>
    <section class="panel">
      <p class="sub">
        Substâncias de referência usadas nos ensaios. Um padrão vencido não pode ser usado.
      </p>
      <div class="barra">
        <il-campo rotulo="Buscar (código, nome, lote)" [controle]="busca" />
        <il-campo rotulo="Mostrar" tipo="lista" [opcoes]="mostrar" [controle]="filtroAtivo" />
      </div>
      @if (aviso(); as texto) {
        <p class="msg ok" role="status">{{ texto }}</p>
      }
      @if (erro(); as texto) {
        <p class="msg bad" role="alert">{{ texto }}</p>
      }
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (linhas().length === 0) {
        <p class="msg" role="status">Nenhum padrão encontrado.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Padrões de referência
          </caption>
          <thead>
            <tr>
              <th scope="col">Código</th>
              <th scope="col">Nome</th>
              <th scope="col">Lote</th>
              <th scope="col">Validade</th>
              <th scope="col">Material</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (p of linhas(); track p.id) {
              <tr>
                <td>{{ p.codigo }}</td>
                <td>{{ p.nome }}</td>
                <td>{{ p.lote }}</td>
                <td>{{ p.validade | date: 'dd/MM/yyyy' }}</td>
                <td>{{ p.material }}</td>
                <td>
                  <span class="pill" [class.warn]="p.vencido || p.diasRestantes <= 30">{{
                    p.vencido ? 'Vencido' : p.ativo ? 'Ativo' : 'Inativo'
                  }}</span>
                </td>
                <td class="acoes">
                  @if (sessao.pode('qualidade.padroes_referencia', 'alterar')) {
                    <button type="button" class="btn" (click)="abrirForm(p)">Editar</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>

    @if (formAberto()) {
      <il-janela
        [titulo]="editando() ? 'Editar padrão de referência' : 'Novo padrão de referência'"
        (fechar)="formAberto.set(false)"
      >
        <il-campo rotulo="Código" [controle]="codigo" [maximo]="40" [obrigatorio]="true" />
        <il-campo rotulo="Nome" [controle]="nome" [maximo]="120" [obrigatorio]="true" />
        <il-campo rotulo="Lote" [controle]="lote" [maximo]="60" [obrigatorio]="true" />
        <il-campo rotulo="Validade" tipo="date" [controle]="validade" [obrigatorio]="true" />
        <il-campo
          rotulo="Fornecedor"
          tipo="lista"
          [opcoes]="fornecedores()"
          [controle]="fornecedor"
        />
        <il-campo
          rotulo="Material relacionado"
          tipo="lista"
          [opcoes]="materiais()"
          [controle]="material"
        />
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="situacao" />
        @if (editando()) {
          <il-campo rotulo="Motivo da alteração" [controle]="motivo" [obrigatorio]="true" />
        }
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="salvar()">
            Salvar
          </button>
          <button type="button" class="btn" (click)="formAberto.set(false)">Cancelar</button>
        </div>
      </il-janela>
    }
  `,
})
export class PadroesDeReferencia implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);

  protected readonly mostrar: readonly OpcaoDeLista[] = [
    { valor: '', rotulo: 'Todos' },
    { valor: 'ativos', rotulo: 'Só ativos' },
  ];
  protected readonly situacoes: readonly OpcaoDeLista[] = [
    { valor: 'ativo', rotulo: 'Ativo' },
    { valor: 'inativo', rotulo: 'Inativo' },
  ];
  protected readonly linhas = signal<Padrao[]>([]);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly formAberto = signal(false);
  protected readonly editando = signal<Padrao | null>(null);
  protected readonly fornecedores = signal<OpcaoDeLista[]>([]);
  protected readonly materiais = signal<OpcaoDeLista[]>([]);

  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly filtroAtivo = new FormControl('', { nonNullable: true });
  protected readonly codigo = new FormControl('', { nonNullable: true });
  protected readonly nome = new FormControl('', { nonNullable: true });
  protected readonly lote = new FormControl('', { nonNullable: true });
  protected readonly validade = new FormControl('', { nonNullable: true });
  protected readonly fornecedor = new FormControl('', { nonNullable: true });
  protected readonly material = new FormControl('', { nonNullable: true });
  protected readonly situacao = new FormControl('ativo', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.busca.valueChanges.subscribe(() => {
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => void this.carregar(), 300);
    });
    this.filtroAtivo.valueChanges.subscribe(() => void this.carregar());
    void this.carregar();
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_padroes_referencia', {
        p_somente_ativos: this.filtroAtivo.value === 'ativos',
        p_busca: this.busca.value.trim() || undefined,
      });
      this.linhas.set(
        linhas.map((l): Padrao => ({
          id: l.id ?? '',
          codigo: l.codigo ?? '',
          nome: l.nome ?? '',
          lote: l.lote ?? '',
          validade: l.validade ?? '',
          fornecedor: l.fornecedor ?? '',
          material: l.material ?? '',
          ativo: !!l.ativo,
          diasRestantes: l.dias_restantes ?? 0,
          vencido: !!l.vencido,
          fornecedorId: l.fornecedor_id ?? '',
          materialId: l.material_id ?? '',
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected async abrirForm(p: Padrao | null): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    try {
      const mats = await this.consulta.linhas('materiais', 'id,codigo,descricao', {
        onde: { situacao: 'ativo' },
        ordenarPor: 'codigo',
      });
      this.materiais.set([
        { valor: '', rotulo: '(nenhum)' },
        ...mats.map((m) => ({
          valor: m['id'] as string,
          rotulo: `${m['codigo'] as string} · ${m['descricao'] as string}`,
        })),
      ]);
      const forn = await this.consulta.linhas('pessoas_juridicas', 'id,razao_social', {
        ordenarPor: 'razao_social',
      });
      this.fornecedores.set([
        { valor: '', rotulo: '(nenhum)' },
        ...forn.map((f) => ({ valor: f['id'] as string, rotulo: f['razao_social'] as string })),
      ]);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
      return;
    }
    this.editando.set(p);
    this.codigo.setValue(p?.codigo ?? '');
    this.nome.setValue(p?.nome ?? '');
    this.lote.setValue(p?.lote ?? '');
    this.validade.setValue(p?.validade ?? '');
    this.fornecedor.setValue(p?.fornecedorId ?? '');
    this.material.setValue(p?.materialId ?? '');
    this.situacao.setValue(p && !p.ativo ? 'inativo' : 'ativo');
    this.motivo.setValue('');
    this.formAberto.set(true);
  }

  protected async salvar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    const atual = this.editando();
    try {
      await this.banco.rpc('salvar_padrao_referencia', {
        p_id: (atual?.id ?? null) as unknown as string,
        p_codigo: this.codigo.value,
        p_nome: this.nome.value,
        p_lote: this.lote.value,
        p_validade: this.validade.value,
        p_fornecedor: (this.fornecedor.value || null) as unknown as string,
        p_material: (this.material.value || null) as unknown as string,
        p_ativo: this.situacao.value === 'ativo',
        p_motivo: atual ? this.motivo.value : undefined,
      });
      this.formAberto.set(false);
      this.aviso.set('Padrão de referência salvo.');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }
}
