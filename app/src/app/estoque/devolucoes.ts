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

export type ModoDeDevolucao = 'sobra' | 'fornecedor' | 'destruicao';

interface Linha {
  id: string;
  codigo: string;
  tipo: string;
  situacao: string;
  versao: number;
  solicitacao: string;
  fornecedor: string;
  nota: string;
  itens: number;
  registradoPor: string;
  registradoEm: string;
}
interface Ficha {
  devolucao: {
    id: string;
    codigo: string;
    tipo: string;
    situacao: string;
    versao: number;
    justificativa: string;
    nota_devolucao: string | null;
    motivo_decisao: string | null;
    solicitacao: string | null;
    fornecedor: string | null;
    registrado_por_id: string;
    movimento: string | null;
    entrada: string | null;
  };
  itens: {
    id: string;
    lote: string;
    material: string;
    endereco: string | null;
    quantidade: number;
  }[];
  linha_do_tempo: { em: string; passo: string; quem?: string; motivo?: string }[] | null;
}
interface Sobra {
  loteId: string;
  lote: string;
  material: string;
  unidade: string;
  entregue: number;
  devolvido: number;
  pode: number;
  quantidade: FormControl<string>;
}
interface ItemDeFornecedor {
  lote: string;
  endereco: string;
  rotulo: string;
  quantidade: number;
}
type Acao = 'recusar' | 'cancelar' | 'concluir';

const TITULOS: Record<ModoDeDevolucao, string> = {
  sobra: 'Devolução da produção',
  fornecedor: 'Devolução ao fornecedor',
  destruicao: 'Destruição de reprovado',
};
const ROTULO_SITUACAO: Record<string, string> = {
  registrada: 'Registrada',
  aprovada: 'Aprovada',
  concluida: 'Concluída',
  recusada: 'Recusada',
  cancelada: 'Cancelada',
};

/**
 * Devolução da sobra da produção, devolução ao fornecedor e destruição de reprovado (AR-EST-03 e AR-EST-04). Uma tela com três modos (pela rota). Limites,
 * aprovação por outra pessoa e assinatura são conferidos pelo banco.
 */
@Component({
  selector: 'il-devolucoes',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>{{ titulo }}</h1>
      @if (sessao.pode('estoque.devolucao', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirNovo()">Nova devolução</button>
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
      } @else if (linhas().length === 0) {
        <p class="msg" role="status">Nenhuma devolução nesta lista.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            {{
              titulo
            }}
          </caption>
          <thead>
            <tr>
              <th scope="col">Devolução</th>
              <th scope="col">Situação</th>
              <th scope="col">Origem</th>
              <th scope="col">Quem registrou</th>
              <th scope="col">Quando</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (l of linhas(); track l.id) {
              <tr>
                <td>
                  {{ l.codigo }} <span class="sub">{{ l.itens }} item(ns)</span>
                </td>
                <td>
                  <span class="pill">{{ rotuloDaSituacao(l.situacao) }}</span>
                </td>
                <td>
                  @if (l.tipo === 'sobra') {
                    Solicitação {{ l.solicitacao }}
                  } @else if (l.tipo === 'destruicao') {
                    Termo {{ l.nota }}
                  } @else {
                    {{ l.fornecedor }} · nota {{ l.nota }}
                  }
                </td>
                <td>{{ l.registradoPor }}</td>
                <td>{{ l.registradoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td class="acoes">
                  <button type="button" class="btn" (click)="abrirFicha(l)">Abrir</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>

    @if (ficha(); as f) {
      <il-janela
        [titulo]="f.devolucao.codigo + ' · ' + rotuloDaSituacao(f.devolucao.situacao)"
        (fechar)="fecharFicha()"
      >
        <p class="sub">
          @if (f.devolucao.tipo === 'sobra') {
            Sobra da solicitação {{ f.devolucao.solicitacao }}
          } @else if (f.devolucao.tipo === 'destruicao') {
            Destruição · termo {{ f.devolucao.nota_devolucao }}
          } @else {
            Devolução ao fornecedor {{ f.devolucao.fornecedor }} · nota
            {{ f.devolucao.nota_devolucao }}
          }
        </p>
        <p class="sub">{{ f.devolucao.justificativa }}</p>
        @if (f.devolucao.motivo_decisao) {
          <p class="sub">Motivo: {{ f.devolucao.motivo_decisao }}</p>
        }
        @if (f.devolucao.movimento) {
          <p class="sub">Movimento: {{ f.devolucao.movimento }}</p>
        }
        @if (f.devolucao.entrada) {
          <p class="sub">Entrada de devolução: {{ f.devolucao.entrada }}</p>
        }
        <table class="tabela">
          <caption class="visually-hidden">
            Itens da devolução
          </caption>
          <thead>
            <tr>
              <th scope="col">Material</th>
              <th scope="col">Lote</th>
              <th scope="col">Endereço</th>
              <th scope="col">Quantidade</th>
            </tr>
          </thead>
          <tbody>
            @for (i of f.itens; track i.id) {
              <tr>
                <td>{{ i.material }}</td>
                <td>{{ i.lote }}</td>
                <td>{{ i.endereco ?? '—' }}</td>
                <td>{{ i.quantidade }}</td>
              </tr>
            }
          </tbody>
        </table>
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
          @if (a !== 'concluir') {
            <il-campo rotulo="Motivo" tipo="textolongo" [controle]="motivo" [obrigatorio]="true" />
          } @else {
            @if (f.devolucao.tipo === 'sobra') {
              <il-campo
                rotulo="Endereço de destino (só se a sobra voltar direto ao mesmo lote)"
                tipo="lista"
                [opcoes]="enderecos()"
                [controle]="destino"
              />
            }
            <il-campo
              rotulo="Sua senha (assinatura da conclusão)"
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

    @if (novo()) {
      <il-janela [titulo]="'Nova devolução: ' + titulo" (fechar)="novo.set(false)">
        @if (modo === 'sobra') {
          <il-campo
            rotulo="Solicitação atendida"
            tipo="lista"
            [opcoes]="solicitacoes()"
            [controle]="fSolicitacao"
            [obrigatorio]="true"
          />
          <button type="button" class="btn" (click)="carregarSobras()">Ver lotes entregues</button>
          @for (s of sobras(); track s.loteId) {
            <il-campo
              [rotulo]="
                s.material +
                ' · lote ' +
                s.lote +
                ' (entregue ' +
                s.entregue +
                ', já devolvido ' +
                s.devolvido +
                ', pode voltar ' +
                s.pode +
                ' ' +
                s.unidade +
                ')'
              "
              tipo="number"
              [controle]="s.quantidade"
            />
          }
        } @else {
          @if (modo === 'fornecedor') {
            <il-campo
              rotulo="Fornecedor"
              tipo="lista"
              [opcoes]="fornecedores()"
              [controle]="fFornecedor"
              [obrigatorio]="true"
            />
          }
          <il-campo
            [rotulo]="
              modo === 'destruicao'
                ? 'Número do termo de destruição'
                : 'Número da nota de devolução'
            "
            [controle]="fNota"
            [maximo]="40"
            [obrigatorio]="true"
          />
          <ul>
            @for (i of fItens(); track i.lote + i.endereco) {
              <li>
                {{ i.rotulo }} · {{ i.quantidade }}
                <button type="button" class="btn" (click)="tirarItem(i)">Tirar</button>
              </li>
            }
          </ul>
          <il-campo rotulo="Lote e endereço" tipo="lista" [opcoes]="saldos()" [controle]="fSaldo" />
          <il-campo rotulo="Quantidade" tipo="number" [controle]="fQuantidade" />
          <button type="button" class="btn" (click)="incluirItem()">Incluir lote</button>
        }
        <il-campo
          rotulo="Justificativa"
          tipo="textolongo"
          [controle]="fJustificativa"
          [obrigatorio]="true"
        />
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="registrar()"
          >
            Registrar
          </button>
          <button type="button" class="btn" (click)="novo.set(false)">Cancelar</button>
        </div>
      </il-janela>
    }
  `,
})
export class Devolucoes implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);
  protected readonly modo = (inject(ActivatedRoute).snapshot.data['modo'] ??
    'sobra') as ModoDeDevolucao;
  protected readonly titulo = TITULOS[this.modo];

  private readonly todas = signal<Linha[]>([]);
  protected readonly linhas = computed(() => this.todas().filter((l) => l.tipo === this.modo));
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly ficha = signal<Ficha | null>(null);
  protected readonly acao = signal<Acao | null>(null);
  protected readonly enderecos = signal<OpcaoDeLista[]>([]);
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly destino = new FormControl('', { nonNullable: true });

  protected readonly novo = signal(false);
  protected readonly solicitacoes = signal<OpcaoDeLista[]>([]);
  protected readonly fornecedores = signal<OpcaoDeLista[]>([]);
  protected readonly saldos = signal<OpcaoDeLista[]>([]);
  protected readonly sobras = signal<Sobra[]>([]);
  protected readonly fItens = signal<ItemDeFornecedor[]>([]);
  protected readonly fSolicitacao = new FormControl('', { nonNullable: true });
  protected readonly fFornecedor = new FormControl('', { nonNullable: true });
  protected readonly fNota = new FormControl('', { nonNullable: true });
  protected readonly fSaldo = new FormControl('', { nonNullable: true });
  protected readonly fQuantidade = new FormControl('', { nonNullable: true });
  protected readonly fJustificativa = new FormControl('', { nonNullable: true });

  protected readonly botoes = computed<
    { acao: Acao | 'aprovar'; rotulo: string; principal: boolean }[]
  >(() => {
    const f = this.ficha();
    const a = this.acao();
    if (!f) return [];
    if (a) {
      const rotulos: Record<Acao, string> = {
        recusar: 'Recusar',
        cancelar: 'Cancelar a devolução',
        concluir: 'Concluir e assinar',
      };
      return [{ acao: a, rotulo: rotulos[a], principal: true }];
    }
    const sit = f.devolucao.situacao;
    const aprova = this.sessao.pode('estoque.devolucao_aprovar', 'alterar');
    const mexe = this.sessao.pode('estoque.devolucao', 'alterar');
    return [
      ...(sit === 'registrada' && aprova
        ? [
            { acao: 'aprovar' as const, rotulo: 'Aprovar', principal: true },
            { acao: 'recusar' as const, rotulo: 'Recusar', principal: false },
          ]
        : []),
      ...(sit === 'aprovada' && mexe
        ? [{ acao: 'concluir' as const, rotulo: 'Concluir', principal: true }]
        : []),
      ...((sit === 'registrada' || sit === 'aprovada') && mexe
        ? [{ acao: 'cancelar' as const, rotulo: 'Cancelar devolução', principal: false }]
        : []),
    ];
  });

  ngOnInit(): void {
    void this.carregar();
  }

  protected rotuloDaSituacao(s: string): string {
    return ROTULO_SITUACAO[s] ?? s;
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_devolucoes', { p_limite: 200 });
      this.todas.set(
        linhas.map((l) => ({
          id: l.id ?? '',
          codigo: l.codigo ?? '',
          tipo: l.tipo ?? '',
          situacao: l.situacao ?? '',
          versao: l.versao ?? 1,
          solicitacao: l.solicitacao ?? '',
          fornecedor: l.fornecedor ?? '',
          nota: l.nota_devolucao ?? '',
          itens: l.itens ?? 0,
          registradoPor: l.registrado_por ?? '',
          registradoEm: l.registrado_em ?? '',
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  private async lerFicha(id: string): Promise<Ficha> {
    return (await this.banco.rpc('ficha_da_devolucao', { p_id: id })) as unknown as Ficha;
  }

  protected async abrirFicha(l: Linha): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    try {
      this.reiniciarJanela();
      this.ficha.set(await this.lerFicha(l.id));
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  private reiniciarJanela(): void {
    this.acao.set(null);
    this.erroDaJanela.set(null);
    for (const c of [this.motivo, this.senha, this.destino]) c.reset('');
  }

  protected fecharFicha(): void {
    this.ficha.set(null);
    this.reiniciarJanela();
  }

  protected async clicar(qual: string): Promise<void> {
    const f = this.ficha();
    if (!f || this.trabalhando()) return;
    const id = f.devolucao.id;
    const versao = f.devolucao.versao;
    if (
      (qual === 'recusar' || qual === 'cancelar' || qual === 'concluir') &&
      this.acao() !== qual
    ) {
      this.erroDaJanela.set(null);
      this.acao.set(qual);
      if (qual === 'concluir' && f.devolucao.tipo === 'sobra') await this.carregarEnderecos();
      return;
    }
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      let aviso = '';
      if (qual === 'aprovar') {
        await this.banco.rpc('aprovar_devolucao', { p_id: id, p_versao: versao });
        aviso = 'Devolução aprovada.';
      } else if (qual === 'recusar') {
        await this.banco.rpc('recusar_devolucao', {
          p_id: id,
          p_versao: versao,
          p_motivo: this.motivo.value,
        });
        aviso = 'Devolução recusada.';
      } else if (qual === 'cancelar') {
        await this.banco.rpc('cancelar_devolucao', {
          p_id: id,
          p_versao: versao,
          p_motivo: this.motivo.value,
        });
        aviso = 'Devolução cancelada.';
      } else if (qual === 'concluir') {
        const [ass] = await this.banco.rpc('assinar_registro', {
          p_tabela: 'devolucoes',
          p_registro_id: id,
          p_significado: 'autor',
          p_motivo: 'Conclusão de devolução',
          p_senha: this.senha.value,
        });
        this.senha.reset('');
        if (!ass?.ok) throw new Error(ass?.mensagem ?? 'A assinatura não foi registrada.');
        const destinos = this.destino.value
          ? f.itens.map((i) => ({ item: i.id, endereco: this.destino.value }))
          : [];
        const codigo = await this.banco.rpc('concluir_devolucao', {
          p_id: id,
          p_versao: versao,
          p_destinos: destinos,
        });
        aviso = `Devolução concluída (${codigo}).`;
      }
      this.reiniciarJanela();
      this.ficha.set(await this.lerFicha(id));
      await this.carregar();
      this.aviso.set(aviso);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  private async carregarEnderecos(): Promise<void> {
    try {
      const ends = await this.consulta.linhas('enderecos_almoxarifado', 'id,codigo_completo', {
        onde: { situacao: 'ativo' },
        ordenarPor: 'codigo_completo',
      });
      this.enderecos.set(
        ends.map((e) => ({ valor: e['id'] as string, rotulo: e['codigo_completo'] as string })),
      );
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    }
  }

  // ---- nova devolução ----

  protected async abrirNovo(): Promise<void> {
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    try {
      if (this.modo === 'sobra') {
        const l = await this.banco.rpc('listar_solicitacoes', {
          p_situacao: 'atendida',
          p_limite: 200,
        });
        this.solicitacoes.set(
          l.map((s) => ({
            valor: s.id ?? '',
            rotulo: `${s.codigo ?? ''} · ${s.referencia ?? ''}`,
          })),
        );
      } else {
        if (this.modo === 'fornecedor') {
          await this.carregarFornecedores();
        }
        const s = await this.banco.rpc('listar_saldos', { p_limite: 500 });
        this.saldos.set(
          s
            .filter((x) => this.modo !== 'destruicao' || x.situacao === 'reprovado')
            .map((x) => ({
              valor: `${x.lote_id ?? ''}|${x.endereco_id ?? ''}`,
              rotulo: `${x.material_codigo ?? ''} · lote ${x.numero_interno ?? ''} · ${x.endereco ?? ''} (livre ${x.livre ?? 0})`,
            })),
        );
      }
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
      return;
    }
    this.reiniciarNovo();
  }

  private async carregarFornecedores(): Promise<void> {
    const pj = await this.consulta.linhas('pessoas_juridicas', 'id,razao_social,tipos', {
      onde: { situacao: 'ativo' },
      ordenarPor: 'razao_social',
    });
    this.fornecedores.set(
      pj
        .filter((x) => Array.isArray(x['tipos']) && (x['tipos'] as string[]).includes('fornecedor'))
        .map((x) => ({ valor: x['id'] as string, rotulo: x['razao_social'] as string })),
    );
  }

  private reiniciarNovo(): void {
    for (const c of [
      this.fSolicitacao,
      this.fFornecedor,
      this.fNota,
      this.fSaldo,
      this.fQuantidade,
      this.fJustificativa,
    ])
      c.reset('');
    this.sobras.set([]);
    this.fItens.set([]);
    this.novo.set(true);
  }

  protected async carregarSobras(): Promise<void> {
    if (!this.fSolicitacao.value) return;
    this.erroDaJanela.set(null);
    try {
      const l = await this.banco.rpc('sobras_da_solicitacao', {
        p_solicitacao: this.fSolicitacao.value,
      });
      this.sobras.set(
        l.map((x) => ({
          loteId: x.lote_id ?? '',
          lote: x.numero_interno ?? '',
          material: x.material ?? '',
          unidade: x.unidade ?? '',
          entregue: x.entregue ?? 0,
          devolvido: x.devolvido ?? 0,
          pode: x.pode_devolver ?? 0,
          quantidade: new FormControl('', { nonNullable: true }),
        })),
      );
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    }
  }

  protected incluirItem(): void {
    const [lote, endereco] = this.fSaldo.value.split('|');
    const qtd = Number(this.fQuantidade.value.replace(',', '.'));
    if (!lote || !endereco || !(qtd > 0)) {
      this.erroDaJanela.set('Escolha o lote e informe uma quantidade maior que zero.');
      return;
    }
    this.erroDaJanela.set(null);
    const rotulo = this.saldos().find((o) => o.valor === this.fSaldo.value)?.rotulo ?? lote;
    this.fItens.update((l) => [...l, { lote, endereco, rotulo, quantidade: qtd }]);
    this.fSaldo.reset('');
    this.fQuantidade.reset('');
  }

  protected tirarItem(i: ItemDeFornecedor): void {
    this.fItens.update((l) => l.filter((x) => x !== i));
  }

  protected async registrar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const itens =
        this.modo === 'sobra'
          ? this.sobras()
              .filter((s) => Number(s.quantidade.value.replace(',', '.')) > 0)
              .map((s) => ({
                lote: s.loteId,
                quantidade: Number(s.quantidade.value.replace(',', '.')),
              }))
          : this.fItens().map((i) => ({
              lote: i.lote,
              endereco: i.endereco,
              quantidade: i.quantidade,
            }));
      await this.banco.rpc('registrar_devolucao', {
        p_tipo: this.modo,
        p_solicitacao:
          this.modo === 'sobra' ? this.fSolicitacao.value : (null as unknown as string),
        p_fornecedor:
          this.modo === 'fornecedor' ? this.fFornecedor.value : (null as unknown as string),
        p_nota: this.modo === 'sobra' ? (null as unknown as string) : this.fNota.value,
        p_justificativa: this.fJustificativa.value,
        p_itens: itens,
      });
      this.novo.set(false);
      this.aviso.set('Devolução registrada.');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }
}
