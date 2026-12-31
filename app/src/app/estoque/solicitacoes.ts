import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

export type ModoDeSolicitacao = 'pedir' | 'aprovar' | 'separar' | 'atender';

interface Linha {
  id: string;
  codigo: string;
  tipo: string;
  prioridade: string;
  situacao: string;
  versao: number;
  almoxarifado: string;
  centroCusto: string;
  necessarioEm: string | null;
  referencia: string;
  solicitante: string;
  solicitanteId: string;
  criadoEm: string;
  itens: number;
}
interface ItemDaFicha {
  id: string;
  material: string;
  unidade: string;
  pedida: number;
  separada: number;
  entregue: number;
  nao_atendido: boolean;
}
interface LinhaSeparada {
  id: string;
  item_id: string;
  lote: string;
  validade: string | null;
  endereco: string;
  quantidade: number;
  situacao: string;
  justificativa_fefo: string | null;
}
interface Passo {
  em: string;
  passo: string;
  quem?: string;
  motivo?: string;
}
interface Ficha {
  solicitacao: {
    id: string;
    codigo: string;
    tipo: string;
    prioridade: string;
    situacao: string;
    versao: number;
    almoxarifado: string;
    centro_custo: string;
    necessario_em: string | null;
    referencia: string | null;
    observacao: string | null;
    motivo_decisao: string | null;
    justificativa_parcial: string | null;
    solicitante_id: string;
  };
  itens: ItemDaFicha[];
  separacao: { id: string; situacao: string; separado_por: string } | null;
  linhas: LinhaSeparada[];
  linha_do_tempo: Passo[] | null;
}
interface Sugestao {
  loteId: string;
  numeroInterno: string;
  loteFabricante: string;
  validade: string | null;
  enderecoId: string;
  endereco: string;
  livre: number;
  ordem: number;
}
interface ItemPedido {
  material: string;
  rotulo: string;
  quantidade: number;
}
type Acao = 'aprovar' | 'recusar' | 'cancelar' | 'entregar' | 'cancelarSeparacao';

const TITULOS: Record<ModoDeSolicitacao, string> = {
  pedir: 'Solicitação de material',
  aprovar: 'Aprovação de solicitação de material',
  separar: 'Separação de material',
  atender: 'Atendimento de solicitação',
};
const SITUACOES_DO_MODO: Record<ModoDeSolicitacao, readonly string[] | null> = {
  pedir: null,
  aprovar: ['aberta'],
  separar: ['aprovada', 'em_separacao', 'separada'],
  atender: ['separada'],
};
const ROTULO_SITUACAO: Record<string, string> = {
  aberta: 'Aberta',
  aprovada: 'Aprovada',
  em_separacao: 'Em separação',
  separada: 'Separada',
  atendida: 'Atendida',
  recusada: 'Recusada',
  cancelada: 'Cancelada',
};
const ROTULO_PRIORIDADE: Record<string, string> = {
  urgente: 'Urgente',
  alta: 'Alta',
  normal: 'Normal',
  baixa: 'Baixa',
};
const TIPOS: OpcaoDeLista[] = [
  { valor: 'producao', rotulo: 'Produção' },
  { valor: 'consumo', rotulo: 'Consumo interno' },
];
const PRIORIDADES: OpcaoDeLista[] = [
  { valor: 'baixa', rotulo: 'Baixa' },
  { valor: 'normal', rotulo: 'Normal' },
  { valor: 'alta', rotulo: 'Alta' },
  { valor: 'urgente', rotulo: 'Urgente' },
];

/**
 * Solicitação, aprovação, separação e atendimento de material (AR-EST-02). Uma só tela com quatro modos (pela
 * rota). Quem pode o quê, a ordem das situações, a reserva e a assinatura são conferidos pelo banco.
 */
@Component({
  selector: 'il-solicitacoes',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>{{ titulo }}</h1>
      @if (modo === 'pedir' && sessao.pode('estoque.solicitacao', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirFormulario(null)">
          Nova solicitação
        </button>
      }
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
      } @else if (visiveis().length === 0) {
        <p class="msg" role="status">Nenhuma solicitação nesta lista.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            {{
              titulo
            }}
          </caption>
          <thead>
            <tr>
              <th scope="col">Solicitação</th>
              <th scope="col">Situação</th>
              <th scope="col">Prioridade</th>
              <th scope="col">Almoxarifado e centro de custo</th>
              <th scope="col">Necessário em</th>
              <th scope="col">Quem pediu</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (s of visiveis(); track s.id) {
              <tr>
                <td>
                  {{ s.codigo }}
                  <br /><span class="sub"
                    >{{ s.tipo === 'producao' ? 'Produção' : 'Consumo interno' }} ·
                    {{ s.itens }} item(ns)
                    @if (s.referencia) {
                      · {{ s.referencia }}
                    }
                  </span>
                </td>
                <td>
                  <span class="pill">{{ rotuloDaSituacao(s.situacao) }}</span>
                </td>
                <td>{{ rotuloDaPrioridade(s.prioridade) }}</td>
                <td>{{ s.almoxarifado }} · {{ s.centroCusto }}</td>
                <td>{{ s.necessarioEm ? (s.necessarioEm | date: 'dd/MM/yyyy') : '—' }}</td>
                <td>{{ s.solicitante }}</td>
                <td class="acoes">
                  <button type="button" class="btn" (click)="abrirFicha(s)">
                    {{ rotuloDoAbrir() }}
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>

    @if (ficha(); as f) {
      <il-janela
        [titulo]="f.solicitacao.codigo + ' · ' + rotuloDaSituacao(f.solicitacao.situacao)"
        (fechar)="fecharFicha()"
      >
        <p class="sub">
          {{ f.solicitacao.tipo === 'producao' ? 'Produção' : 'Consumo interno' }} ·
          {{ f.solicitacao.almoxarifado }} · {{ f.solicitacao.centro_custo }} · prioridade
          {{ rotuloDaPrioridade(f.solicitacao.prioridade) }}
        </p>
        @if (f.solicitacao.observacao) {
          <p class="sub">{{ f.solicitacao.observacao }}</p>
        }
        @if (f.solicitacao.motivo_decisao) {
          <p class="sub">Motivo: {{ f.solicitacao.motivo_decisao }}</p>
        }
        @if (f.solicitacao.justificativa_parcial) {
          <p class="sub">Entrega parcial: {{ f.solicitacao.justificativa_parcial }}</p>
        }
        <table class="tabela">
          <caption class="visually-hidden">
            Itens da solicitação
          </caption>
          <thead>
            <tr>
              <th scope="col">Material</th>
              <th scope="col">Pedida</th>
              <th scope="col">Separada</th>
              <th scope="col">Entregue</th>
              @if (modo === 'separar' && f.solicitacao.situacao === 'em_separacao') {
                <th scope="col">Ações</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (i of f.itens; track i.id) {
              <tr>
                <td>
                  {{ i.material }}
                  @if (i.nao_atendido) {
                    <span class="pill warn">Não atendido por inteiro</span>
                  }
                </td>
                <td>{{ i.pedida }} {{ i.unidade }}</td>
                <td>{{ i.separada }}</td>
                <td>{{ i.entregue }}</td>
                @if (modo === 'separar' && f.solicitacao.situacao === 'em_separacao') {
                  <td class="acoes">
                    <button type="button" class="btn" (click)="sugerir(i)">Escolher lote</button>
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>

        @if (f.linhas.length > 0) {
          <h2>Lotes separados</h2>
          <ul>
            @for (l of f.linhas; track l.id) {
              <li>
                Lote {{ l.lote }} ({{
                  l.validade ? 'vence ' + (l.validade | date: 'dd/MM/yyyy') : 'sem validade'
                }}) · {{ l.quantidade }} em {{ l.endereco }}
                @if (l.justificativa_fefo) {
                  <span class="sub"> · justificativa: {{ l.justificativa_fefo }}</span>
                }
                @if (
                  modo === 'separar' &&
                  f.solicitacao.situacao === 'em_separacao' &&
                  l.situacao === 'reservada'
                ) {
                  <button type="button" class="btn" (click)="removerLinha(l)">
                    Tirar da separação
                  </button>
                }
              </li>
            }
          </ul>
        }

        @if (itemEscolhido(); as item) {
          <h2>Lotes disponíveis para {{ item.material }}</h2>
          <p class="sub">
            O primeiro da lista é o que vence antes. Escolher outro exige justificativa.
          </p>
          <il-campo
            rotulo="Quantidade a separar"
            tipo="number"
            [controle]="quantidade"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Justificativa (se não for o lote que vence primeiro)"
            tipo="textolongo"
            [controle]="justificativa"
          />
          @if (sugestoes().length === 0) {
            <p class="msg" role="status">Não há lote livre que possa ser usado.</p>
          } @else {
            <table class="tabela">
              <caption class="visually-hidden">
                Lotes disponíveis
              </caption>
              <thead>
                <tr>
                  <th scope="col">Lote</th>
                  <th scope="col">Validade</th>
                  <th scope="col">Endereço</th>
                  <th scope="col">Livre</th>
                  <th scope="col">Ações</th>
                </tr>
              </thead>
              <tbody>
                @for (s of sugestoes(); track s.loteId + s.enderecoId) {
                  <tr>
                    <td>{{ s.numeroInterno }} · {{ s.loteFabricante }}</td>
                    <td>{{ s.validade ? (s.validade | date: 'dd/MM/yyyy') : '—' }}</td>
                    <td>{{ s.endereco }}</td>
                    <td>{{ s.livre }}</td>
                    <td class="acoes">
                      <button
                        type="button"
                        class="btn"
                        [disabled]="trabalhando()"
                        (click)="separar(item, s)"
                      >
                        Separar deste lote
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        }

        @if (f.linha_do_tempo; as passos) {
          <h2>Histórico</h2>
          <ul>
            @for (p of passos; track $index) {
              <li>
                {{ p.em | date: 'dd/MM/yyyy HH:mm' }} · {{ p.passo }}
                @if (p.quem) {
                  · {{ p.quem }}
                }
                @if (p.motivo) {
                  · {{ p.motivo }}
                }
              </li>
            }
          </ul>
        }

        @if (acao(); as a) {
          @if (a === 'recusar' || a === 'cancelar' || a === 'cancelarSeparacao') {
            <il-campo rotulo="Motivo" tipo="textolongo" [controle]="motivo" [obrigatorio]="true" />
          }
          @if (a === 'aprovar' || a === 'entregar') {
            @if (a === 'entregar') {
              <il-campo
                rotulo="Justificativa da entrega parcial (só se faltar item)"
                tipo="textolongo"
                [controle]="justificativaEntrega"
              />
            }
            <il-campo
              [rotulo]="
                a === 'aprovar'
                  ? 'Sua senha (assinatura da aprovação)'
                  : 'Sua senha (assinatura da entrega)'
              "
              tipo="password"
              autocompletar="current-password"
              [controle]="senha"
              [obrigatorio]="true"
            />
          }
        }
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          @for (b of botoes(); track b.acao) {
            <button
              type="button"
              class="btn"
              [class.primary]="b.principal"
              [disabled]="trabalhando()"
              (click)="clicar(b.acao)"
            >
              {{ b.rotulo }}
            </button>
          }
          @if (acao()) {
            <button type="button" class="btn" (click)="acao.set(null)">Voltar</button>
          }
        </div>
      </il-janela>
    }

    @if (formulario()) {
      <il-janela
        [titulo]="editando() ? 'Alterar solicitação' : 'Nova solicitação'"
        (fechar)="formulario.set(false)"
      >
        <il-campo
          rotulo="Tipo"
          tipo="lista"
          [opcoes]="tipos"
          [controle]="fTipo"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Prioridade"
          tipo="lista"
          [opcoes]="prioridades"
          [controle]="fPrioridade"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Almoxarifado de origem"
          tipo="lista"
          [opcoes]="almoxarifados()"
          [controle]="fAlmoxarifado"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Centro de custo"
          tipo="lista"
          [opcoes]="centros()"
          [controle]="fCentro"
          [obrigatorio]="true"
        />
        <il-campo rotulo="Necessário em" tipo="date" [controle]="fData" />
        <il-campo
          rotulo="Referência (ordem de produção, por exemplo)"
          [controle]="fReferencia"
          [maximo]="60"
        />
        <il-campo rotulo="Observação" tipo="textolongo" [controle]="fObservacao" [maximo]="500" />
        <h2>Itens</h2>
        <ul>
          @for (i of fItens(); track i.material) {
            <li>
              {{ i.rotulo }} · {{ i.quantidade }}
              <button type="button" class="btn" (click)="tirarItem(i.material)">Tirar</button>
            </li>
          }
        </ul>
        <il-campo rotulo="Material" tipo="lista" [opcoes]="materiais()" [controle]="fMaterial" />
        <il-campo rotulo="Quantidade" tipo="number" [controle]="fQuantidade" />
        <button type="button" class="btn" (click)="incluirItem()">Incluir item</button>
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="salvar()">
            Salvar
          </button>
          <button type="button" class="btn" (click)="formulario.set(false)">Cancelar</button>
        </div>
      </il-janela>
    }
  `,
})
export class Solicitacoes implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);
  protected readonly modo = (inject(ActivatedRoute).snapshot.data['modo'] ??
    'pedir') as ModoDeSolicitacao;
  protected readonly titulo = TITULOS[this.modo];
  protected readonly tipos = TIPOS;
  protected readonly prioridades = PRIORIDADES;

  private readonly todas = signal<Linha[]>([]);
  protected readonly visiveis = computed(() => {
    const filtro = SITUACOES_DO_MODO[this.modo];
    return filtro ? this.todas().filter((l) => filtro.includes(l.situacao)) : this.todas();
  });
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly ficha = signal<Ficha | null>(null);
  protected readonly acao = signal<Acao | null>(null);
  protected readonly itemEscolhido = signal<ItemDaFicha | null>(null);
  protected readonly sugestoes = signal<Sugestao[]>([]);
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly justificativaEntrega = new FormControl('', { nonNullable: true });
  protected readonly quantidade = new FormControl('', { nonNullable: true });
  protected readonly justificativa = new FormControl('', { nonNullable: true });

  protected readonly formulario = signal(false);
  protected readonly editando = signal<Ficha | null>(null);
  protected readonly almoxarifados = signal<OpcaoDeLista[]>([]);
  protected readonly centros = signal<OpcaoDeLista[]>([]);
  protected readonly materiais = signal<OpcaoDeLista[]>([]);
  protected readonly fItens = signal<ItemPedido[]>([]);
  protected readonly fTipo = new FormControl('producao', { nonNullable: true });
  protected readonly fPrioridade = new FormControl('normal', { nonNullable: true });
  protected readonly fAlmoxarifado = new FormControl('', { nonNullable: true });
  protected readonly fCentro = new FormControl('', { nonNullable: true });
  protected readonly fData = new FormControl('', { nonNullable: true });
  protected readonly fReferencia = new FormControl('', { nonNullable: true });
  protected readonly fObservacao = new FormControl('', { nonNullable: true });
  protected readonly fMaterial = new FormControl('', { nonNullable: true });
  protected readonly fQuantidade = new FormControl('', { nonNullable: true });

  /** Botões da ficha: só aparecem os que fazem sentido para o modo e a situação (o banco confere de novo). */
  protected readonly botoes = computed<
    { acao: Acao | 'iniciar' | 'confirmar' | 'alterar'; rotulo: string; principal: boolean }[]
  >(() => {
    const f = this.ficha();
    const a = this.acao();
    if (!f) return [];
    const sit = f.solicitacao.situacao;
    if (a) {
      const rotulos: Record<Acao, string> = {
        aprovar: 'Aprovar e assinar',
        recusar: 'Recusar',
        cancelar: 'Cancelar a solicitação',
        entregar: 'Entregar e assinar',
        cancelarSeparacao: 'Cancelar a separação',
      };
      return [{ acao: a, rotulo: rotulos[a], principal: true }];
    }
    const dono = f.solicitacao.solicitante_id === this.sessao.estado()?.usuario_id;
    switch (this.modo) {
      case 'pedir':
        return [
          ...(sit === 'aberta' && dono && this.sessao.pode('estoque.solicitacao', 'alterar')
            ? [{ acao: 'alterar' as const, rotulo: 'Alterar', principal: false }]
            : []),
          ...((sit === 'aberta' || sit === 'aprovada') &&
          this.sessao.pode('estoque.solicitacao', 'alterar')
            ? [{ acao: 'cancelar' as const, rotulo: 'Cancelar solicitação', principal: false }]
            : []),
        ];
      case 'aprovar':
        return sit === 'aberta'
          ? [
              { acao: 'aprovar', rotulo: 'Aprovar', principal: true },
              { acao: 'recusar', rotulo: 'Recusar', principal: false },
            ]
          : [];
      case 'separar':
        return [
          ...(sit === 'aprovada'
            ? [{ acao: 'iniciar' as const, rotulo: 'Iniciar separação', principal: true }]
            : []),
          ...(sit === 'em_separacao'
            ? [{ acao: 'confirmar' as const, rotulo: 'Confirmar separação', principal: true }]
            : []),
          ...(sit === 'em_separacao' || sit === 'separada'
            ? [
                {
                  acao: 'cancelarSeparacao' as const,
                  rotulo: 'Cancelar separação',
                  principal: false,
                },
              ]
            : []),
        ];
      case 'atender':
        return sit === 'separada'
          ? [{ acao: 'entregar', rotulo: 'Entregar', principal: true }]
          : [];
    }
  });

  ngOnInit(): void {
    void this.carregar();
  }

  protected rotuloDaSituacao(s: string): string {
    return ROTULO_SITUACAO[s] ?? s;
  }
  protected rotuloDaPrioridade(p: string): string {
    return ROTULO_PRIORIDADE[p] ?? p;
  }
  protected rotuloDoAbrir(): string {
    return this.modo === 'pedir' ? 'Abrir' : 'Abrir e decidir';
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_solicitacoes', { p_limite: 200 });
      this.todas.set(
        linhas.map((l) => ({
          id: l.id ?? '',
          codigo: l.codigo ?? '',
          tipo: l.tipo ?? '',
          prioridade: l.prioridade ?? '',
          situacao: l.situacao ?? '',
          versao: l.versao ?? 1,
          almoxarifado: l.almoxarifado ?? '',
          centroCusto: l.centro_custo ?? '',
          necessarioEm: l.necessario_em,
          referencia: l.referencia ?? '',
          solicitante: l.solicitante ?? '',
          solicitanteId: l.solicitante_id ?? '',
          criadoEm: l.criado_em ?? '',
          itens: l.itens ?? 0,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  private async lerFicha(id: string): Promise<Ficha> {
    return (await this.banco.rpc('ficha_da_solicitacao', { p_id: id })) as unknown as Ficha;
  }

  protected async abrirFicha(s: Linha): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    try {
      this.reiniciarJanela();
      this.ficha.set(await this.lerFicha(s.id));
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  private reiniciarJanela(): void {
    this.acao.set(null);
    this.itemEscolhido.set(null);
    this.sugestoes.set([]);
    this.erroDaJanela.set(null);
    for (const c of [
      this.motivo,
      this.senha,
      this.justificativaEntrega,
      this.quantidade,
      this.justificativa,
    ])
      c.reset('');
  }

  protected fecharFicha(): void {
    this.ficha.set(null);
    this.reiniciarJanela();
  }

  private async atualizarFicha(id: string): Promise<void> {
    this.ficha.set(await this.lerFicha(id));
    await this.carregar();
  }

  protected async clicar(qual: string): Promise<void> {
    const f = this.ficha();
    if (!f || this.trabalhando()) return;
    const id = f.solicitacao.id;
    const versao = f.solicitacao.versao;
    // ações que pedem mais dados abrem os campos primeiro; a segunda vez que se clica, executam
    if (qual === 'alterar') return void this.abrirFormulario(f);
    const exigeCampos: string[] = [
      'aprovar',
      'recusar',
      'cancelar',
      'entregar',
      'cancelarSeparacao',
    ];
    if (exigeCampos.includes(qual) && this.acao() !== qual) {
      this.erroDaJanela.set(null);
      this.acao.set(qual as Acao);
      return;
    }
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      let aviso = '';
      if (qual === 'aprovar' || qual === 'entregar') {
        const [ass] = await this.banco.rpc('assinar_registro', {
          p_tabela: 'solicitacoes_material',
          p_registro_id: id,
          p_significado: qual === 'aprovar' ? 'aprovador' : 'autor',
          p_motivo:
            qual === 'aprovar' ? 'Aprovação de solicitação de material' : 'Entrega de material',
          p_senha: this.senha.value,
        });
        this.senha.reset('');
        if (!ass?.ok) throw new Error(ass?.mensagem ?? 'A assinatura não foi registrada.');
      }
      if (qual === 'aprovar') {
        await this.banco.rpc('aprovar_solicitacao', { p_id: id, p_versao: versao });
        aviso = 'Solicitação aprovada.';
      } else if (qual === 'recusar') {
        await this.banco.rpc('recusar_solicitacao', {
          p_id: id,
          p_versao: versao,
          p_motivo: this.motivo.value,
        });
        aviso = 'Solicitação recusada.';
      } else if (qual === 'cancelar') {
        await this.banco.rpc('cancelar_solicitacao', {
          p_id: id,
          p_versao: versao,
          p_motivo: this.motivo.value,
        });
        aviso = 'Solicitação cancelada.';
      } else if (qual === 'iniciar') {
        await this.banco.rpc('iniciar_separacao', { p_id: id, p_versao: versao });
        aviso = 'Separação iniciada.';
      } else if (qual === 'confirmar') {
        const sep = f.separacao?.id;
        if (!sep) throw new Error('Não há separação em andamento.');
        await this.banco.rpc('confirmar_separacao', { p_separacao: sep, p_versao: versao });
        aviso = 'Separação confirmada.';
      } else if (qual === 'cancelarSeparacao') {
        const sep = f.separacao?.id;
        if (!sep) throw new Error('Não há separação para cancelar.');
        await this.banco.rpc('cancelar_separacao', {
          p_separacao: sep,
          p_motivo: this.motivo.value,
        });
        aviso = 'Separação cancelada; a reserva foi liberada.';
      } else if (qual === 'entregar') {
        const codigo = await this.banco.rpc('entregar_solicitacao', {
          p_id: id,
          p_versao: versao,
          p_justificativa: this.justificativaEntrega.value.trim() || undefined,
        });
        aviso = `Material entregue. Movimento ${codigo}.`;
      }
      this.reiniciarJanela();
      await this.atualizarFicha(id);
      this.aviso.set(aviso);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async sugerir(item: ItemDaFicha): Promise<void> {
    this.erroDaJanela.set(null);
    try {
      const linhas = await this.banco.rpc('sugerir_lotes', { p_item: item.id });
      this.sugestoes.set(
        linhas.map((l) => ({
          loteId: l.lote_id ?? '',
          numeroInterno: l.numero_interno ?? '',
          loteFabricante: l.lote_fabricante ?? '',
          validade: l.validade,
          enderecoId: l.endereco_id ?? '',
          endereco: l.endereco ?? '',
          livre: l.livre ?? 0,
          ordem: l.ordem ?? 0,
        })),
      );
      this.quantidade.setValue(String(Math.max(item.pedida - item.separada, 0)));
      this.justificativa.reset('');
      this.itemEscolhido.set(item);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    }
  }

  protected async separar(item: ItemDaFicha, s: Sugestao): Promise<void> {
    const f = this.ficha();
    const sep = f?.separacao?.id;
    if (!f || !sep || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('separar_item', {
        p_separacao: sep,
        p_item: item.id,
        p_lote: s.loteId,
        p_endereco: s.enderecoId,
        p_quantidade: Number(this.quantidade.value.replace(',', '.')),
        p_justificativa: this.justificativa.value.trim() || undefined,
      });
      this.itemEscolhido.set(null);
      this.sugestoes.set([]);
      await this.atualizarFicha(f.solicitacao.id);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async removerLinha(l: LinhaSeparada): Promise<void> {
    const f = this.ficha();
    if (!f || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('remover_linha_da_separacao', { p_linha: l.id });
      await this.atualizarFicha(f.solicitacao.id);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- pedido (formulário) ----

  protected async abrirFormulario(f: Ficha | null): Promise<void> {
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    try {
      const [alms, ccs, mats] = await Promise.all([
        this.consulta.linhas('almoxarifados', 'id,codigo,nome', {
          onde: { situacao: 'ativo' },
          ordenarPor: 'codigo',
        }),
        this.consulta.linhas('centros_custo', 'id,codigo,descricao', {
          onde: { situacao: 'ativo' },
          ordenarPor: 'codigo',
        }),
        this.consulta.linhas('materiais', 'id,codigo,descricao', {
          onde: { situacao: 'ativo' },
          ordenarPor: 'codigo',
        }),
      ]);
      this.almoxarifados.set(
        alms.map((a) => ({
          valor: a['id'] as string,
          rotulo: `${a['codigo'] as string} · ${a['nome'] as string}`,
        })),
      );
      this.centros.set(
        ccs.map((c) => ({
          valor: c['id'] as string,
          rotulo: `${c['codigo'] as string} · ${c['descricao'] as string}`,
        })),
      );
      this.materiais.set(
        mats.map((m) => ({
          valor: m['id'] as string,
          rotulo: `${m['codigo'] as string} · ${m['descricao'] as string}`,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
      return;
    }
    this.editando.set(f);
    for (const c of [
      this.fData,
      this.fReferencia,
      this.fObservacao,
      this.fMaterial,
      this.fQuantidade,
      this.fAlmoxarifado,
      this.fCentro,
    ])
      c.reset('');
    this.fTipo.setValue(f?.solicitacao.tipo ?? 'producao');
    this.fPrioridade.setValue(f?.solicitacao.prioridade ?? 'normal');
    this.fItens.set([]);
    if (f) {
      this.fData.setValue(f.solicitacao.necessario_em ?? '');
      this.fReferencia.setValue(f.solicitacao.referencia ?? '');
      this.fObservacao.setValue(f.solicitacao.observacao ?? '');
      const alm = this.almoxarifados().find((o) =>
        o.rotulo.startsWith(`${f.solicitacao.almoxarifado} `),
      );
      const cc = this.centros().find((o) =>
        o.rotulo.startsWith(`${f.solicitacao.centro_custo.split(' - ')[0]} `),
      );
      this.fAlmoxarifado.setValue(alm?.valor ?? '');
      this.fCentro.setValue(cc?.valor ?? '');
      this.fItens.set(
        f.itens.map((i) => {
          const m = this.materiais().find((o) =>
            o.rotulo.startsWith(`${i.material.split(' - ')[0]} `),
          );
          return {
            material: m?.valor ?? '',
            rotulo: m?.rotulo ?? i.material,
            quantidade: i.pedida,
          };
        }),
      );
      this.fecharFicha();
    }
    this.formulario.set(true);
  }

  protected incluirItem(): void {
    const material = this.fMaterial.value;
    const qtd = Number(this.fQuantidade.value.replace(',', '.'));
    if (!material || !(qtd > 0)) {
      this.erroDaJanela.set('Escolha o material e informe uma quantidade maior que zero.');
      return;
    }
    if (this.fItens().some((i) => i.material === material)) {
      this.erroDaJanela.set('O mesmo material não pode repetir na solicitação.');
      return;
    }
    this.erroDaJanela.set(null);
    const rotulo = this.materiais().find((o) => o.valor === material)?.rotulo ?? material;
    this.fItens.update((l) => [...l, { material, rotulo, quantidade: qtd }]);
    this.fMaterial.reset('');
    this.fQuantidade.reset('');
  }

  protected tirarItem(material: string): void {
    this.fItens.update((l) => l.filter((i) => i.material !== material));
  }

  protected async salvar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    const f = this.editando();
    try {
      await this.banco.rpc('salvar_solicitacao', {
        p_id: f?.solicitacao.id ?? (null as unknown as string),
        p_versao: f?.solicitacao.versao ?? (null as unknown as number),
        p_tipo: this.fTipo.value,
        p_prioridade: this.fPrioridade.value,
        p_almoxarifado: this.fAlmoxarifado.value,
        p_centro_custo: this.fCentro.value,
        p_necessario_em: this.fData.value || (null as unknown as string),
        p_referencia: this.fReferencia.value,
        p_observacao: this.fObservacao.value,
        p_itens: this.fItens().map((i) => ({ material: i.material, quantidade: i.quantidade })),
      });
      this.formulario.set(false);
      this.aviso.set('Solicitação salva.');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }
}
