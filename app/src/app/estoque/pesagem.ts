import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { baixarArquivo, gerarCsv } from '../compartilhado/dados/csv';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

export type ModoDePesagem = 'central' | 'lote';

interface Opcao {
  valor: string;
  rotulo: string;
}
interface ItemDaFila {
  itemId: string;
  solicitacao: string;
  material: string;
  lote: string;
  endereco: string;
  quantidade: number;
  unidade: string;
  pesagemId: string | null;
  pesagem: string | null;
  situacao: string | null;
}
interface Recente {
  id: string;
  codigo: string;
  situacao: string;
  material: string;
  lote: string;
  volumes: number;
  pesadoPor: string;
  pesadoEm: string;
}
interface Volume {
  id: string;
  numero: number;
  lacre: string;
  bruto: number;
  tara: number;
  liquido: number;
}
interface Ficha {
  pesagem: {
    id: string;
    codigo: string;
    situacao: string;
    versao: number;
    quantidade_separada: number;
    liquido_total: number | null;
    limite_pct: number | null;
    diferenca_pct: number | null;
    balanca: string;
    pesado_por: string | null;
    conferido_por: string | null;
    solicitacao: string;
    material: string;
    lote: string;
  };
  volumes: Volume[];
}
interface DoLote {
  pesagem: string;
  situacao: string;
  solicitacao: string;
  balanca: string;
  volumes: number;
  liquido: number | null;
  pesadoPor: string;
  conferidoPor: string;
  pesadoEm: string;
}
type Acao = 'abrir' | 'volume' | 'conferir' | 'anular';

const SITUACAO: Record<string, string> = {
  aberta: 'Em pesagem',
  aguardando_conferencia: 'Aguardando conferência',
  finalizada: 'Finalizada',
  anulada: 'Anulada',
  cancelada: 'Cancelada',
};

/**
 * Pesagem de material (AR-EST-07): pesar o que foi separado em volumes (lacre, bruto e tara), enviar para a conferência
 * de outra pessoa (que assina) e consultar as pesagens de um lote. O limite de diferença, quem pesa e quem confere, a
 * balança e a trava da entrega são conferidos pelo banco.
 */
@Component({
  selector: 'il-pesagem',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>{{ titulo }}</h1>
      @if (modo === 'central' && sessao.pode('estoque.pesagem', 'imprimir')) {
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
      @if (aviso(); as texto) {
        <p class="msg ok" role="status">{{ texto }}</p>
      }
      @if (erro(); as texto) {
        <p class="msg bad" role="alert">{{ texto }}</p>
      }

      @if (modo === 'lote') {
        <il-campo rotulo="Número interno do lote" [controle]="numeroDoLote" />
        <div class="acoes">
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="consultarLote()"
          >
            Consultar pesagens
          </button>
        </div>
        @if (doLote(); as lista) {
          @if (lista.length === 0) {
            <p class="msg" role="status">Este lote ainda não tem pesagens.</p>
          } @else {
            <table class="tabela">
              <caption class="visually-hidden">
                Pesagens do lote
              </caption>
              <thead>
                <tr>
                  <th scope="col">Pesagem</th>
                  <th scope="col">Solicitação</th>
                  <th scope="col">Balança</th>
                  <th scope="col">Volumes</th>
                  <th scope="col">Líquido</th>
                  <th scope="col">Pesou</th>
                  <th scope="col">Conferiu</th>
                  <th scope="col">Quando</th>
                </tr>
              </thead>
              <tbody>
                @for (p of lista; track p.pesagem) {
                  <tr>
                    <td>
                      {{ p.pesagem }} <span class="pill">{{ rotulo(p.situacao) }}</span>
                    </td>
                    <td>{{ p.solicitacao }}</td>
                    <td>{{ p.balanca }}</td>
                    <td>{{ p.volumes }}</td>
                    <td>{{ p.liquido ?? '—' }}</td>
                    <td>{{ p.pesadoPor }}</td>
                    <td>{{ p.conferidoPor }}</td>
                    <td>{{ p.pesadoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        }
      } @else {
        <h2>Para pesar</h2>
        @if (carregando()) {
          <p role="status">Carregando…</p>
        } @else if (fila().length === 0) {
          <p class="msg" role="status">Nenhum item separado está esperando pesagem.</p>
        } @else {
          <table class="tabela">
            <caption class="visually-hidden">
              Itens separados que exigem pesagem
            </caption>
            <thead>
              <tr>
                <th scope="col">Solicitação</th>
                <th scope="col">Material</th>
                <th scope="col">Lote</th>
                <th scope="col">Quantidade</th>
                <th scope="col">Pesagem</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (i of fila(); track i.itemId) {
                <tr>
                  <td>{{ i.solicitacao }}</td>
                  <td>{{ i.material }}</td>
                  <td>
                    {{ i.lote }} <span class="sub">{{ i.endereco }}</span>
                  </td>
                  <td>{{ i.quantidade }} {{ i.unidade }}</td>
                  <td>
                    @if (i.pesagem) {
                      {{ i.pesagem }} <span class="pill">{{ rotulo(i.situacao ?? '') }}</span>
                    } @else {
                      —
                    }
                  </td>
                  <td class="acoes">
                    @if (i.pesagemId; as id) {
                      <button type="button" class="btn" (click)="abrirFicha(id)">Abrir</button>
                    } @else if (sessao.pode('estoque.pesagem', 'incluir')) {
                      <button type="button" class="btn primary" (click)="abrirPara(i.itemId)">
                        Pesar
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }

        @if (ficha(); as f) {
          <h2>{{ f.pesagem.codigo }} · {{ rotulo(f.pesagem.situacao) }}</h2>
          <p class="sub">
            {{ f.pesagem.solicitacao }} · {{ f.pesagem.material }} · lote {{ f.pesagem.lote }} ·
            Balança: {{ f.pesagem.balanca }} · Separado: {{ f.pesagem.quantidade_separada }}
            @if (f.pesagem.liquido_total !== null) {
              · Líquido pesado: {{ f.pesagem.liquido_total }} (diferença
              {{ f.pesagem.diferenca_pct }}% de no máximo {{ f.pesagem.limite_pct }}%)
            }
            @if (f.pesagem.pesado_por) {
              · Pesou: {{ f.pesagem.pesado_por }}
            }
            @if (f.pesagem.conferido_por) {
              · Conferiu: {{ f.pesagem.conferido_por }}
            }
          </p>
          <table class="tabela">
            <caption class="visually-hidden">
              Volumes da pesagem
            </caption>
            <thead>
              <tr>
                <th scope="col">Volume</th>
                <th scope="col">Lacre</th>
                <th scope="col">Bruto</th>
                <th scope="col">Tara</th>
                <th scope="col">Líquido</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (v of f.volumes; track v.id) {
                <tr>
                  <td>{{ v.numero }}</td>
                  <td>{{ v.lacre }}</td>
                  <td>{{ v.bruto }}</td>
                  <td>{{ v.tara }}</td>
                  <td>{{ v.liquido }}</td>
                  <td class="acoes">
                    @if (
                      f.pesagem.situacao === 'aberta' && sessao.pode('estoque.pesagem', 'alterar')
                    ) {
                      <button type="button" class="btn" (click)="removerVolume(v.id)">
                        Remover
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
          <div class="acoes">
            @if (f.pesagem.situacao === 'aberta') {
              @if (sessao.pode('estoque.pesagem', 'incluir')) {
                <button type="button" class="btn" (click)="abrirJanela('volume')">
                  Lançar volume
                </button>
              }
              @if (sessao.pode('estoque.pesagem', 'alterar')) {
                <button
                  type="button"
                  class="btn primary"
                  [disabled]="trabalhando()"
                  (click)="enviar()"
                >
                  Enviar para conferência
                </button>
              }
            }
            @if (
              f.pesagem.situacao === 'aguardando_conferencia' &&
              sessao.pode('estoque.pesagem_conferir', 'alterar')
            ) {
              <button type="button" class="btn primary" (click)="abrirJanela('conferir')">
                Conferir e assinar
              </button>
            }
            @if (
              ['aberta', 'aguardando_conferencia', 'finalizada'].includes(f.pesagem.situacao) &&
              sessao.pode('estoque.pesagem_conferir', 'alterar')
            ) {
              <button type="button" class="btn" (click)="abrirJanela('anular')">
                Anular pesagem
              </button>
            }
          </div>
        }

        <h2>Pesagens recentes</h2>
        @if (recentes().length === 0) {
          <p class="msg" role="status">Nenhuma pesagem ainda.</p>
        } @else {
          <table class="tabela">
            <caption class="visually-hidden">
              Pesagens recentes
            </caption>
            <thead>
              <tr>
                <th scope="col">Pesagem</th>
                <th scope="col">Material</th>
                <th scope="col">Lote</th>
                <th scope="col">Volumes</th>
                <th scope="col">Pesou</th>
                <th scope="col">Quando</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (r of recentes(); track r.id) {
                <tr>
                  <td>
                    {{ r.codigo }} <span class="pill">{{ rotulo(r.situacao) }}</span>
                  </td>
                  <td>{{ r.material }}</td>
                  <td>{{ r.lote }}</td>
                  <td>{{ r.volumes }}</td>
                  <td>{{ r.pesadoPor }}</td>
                  <td>{{ r.pesadoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
                  <td class="acoes">
                    <button type="button" class="btn" (click)="abrirFicha(r.id)">
                      Abrir ficha
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      }
    </section>

    @if (acao(); as a) {
      <il-janela [titulo]="tituloDaAcao(a)" (fechar)="fecharJanela()">
        @switch (a) {
          @case ('abrir') {
            <il-campo
              rotulo="Balança"
              tipo="lista"
              [opcoes]="balancas()"
              [controle]="balanca"
              [obrigatorio]="true"
            />
          }
          @case ('volume') {
            <il-campo rotulo="Número do lacre" [controle]="lacre" [obrigatorio]="true" />
            <il-campo rotulo="Peso bruto" tipo="number" [controle]="bruto" [obrigatorio]="true" />
            <il-campo rotulo="Tara" tipo="number" [controle]="tara" [obrigatorio]="true" />
          }
          @case ('conferir') {
            <il-campo
              rotulo="Sua senha (assinatura da conferência)"
              tipo="password"
              autocompletar="current-password"
              [controle]="senha"
              [obrigatorio]="true"
            />
          }
          @case ('anular') {
            <il-campo rotulo="Motivo" tipo="textolongo" [controle]="texto" [obrigatorio]="true" />
          }
        }
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="confirmar()"
          >
            Confirmar
          </button>
          <button type="button" class="btn" (click)="fecharJanela()">Voltar</button>
        </div>
      </il-janela>
    }
  `,
})
export class PesagemDeMaterial implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);
  protected readonly modo = (inject(ActivatedRoute).snapshot.data['modo'] ??
    'central') as ModoDePesagem;
  protected readonly titulo = this.modo === 'central' ? 'Central de Pesagem' : 'Pesagens do lote';

  protected readonly fila = signal<ItemDaFila[]>([]);
  protected readonly recentes = signal<Recente[]>([]);
  protected readonly ficha = signal<Ficha | null>(null);
  protected readonly doLote = signal<DoLote[] | null>(null);
  protected readonly balancas = signal<Opcao[]>([]);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly acao = signal<Acao | null>(null);
  private itemEscolhido = '';
  protected readonly balanca = new FormControl('', { nonNullable: true });
  protected readonly lacre = new FormControl('', { nonNullable: true });
  protected readonly bruto = new FormControl('', { nonNullable: true });
  protected readonly tara = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly texto = new FormControl('', { nonNullable: true });
  protected readonly numeroDoLote = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    if (this.modo === 'central') void this.carregar();
    else this.carregando.set(false);
  }

  protected rotulo(s: string): string {
    return SITUACAO[s] ?? s;
  }
  protected tituloDaAcao(a: Acao): string {
    return {
      abrir: 'Pesar o item',
      volume: 'Lançar volume',
      conferir: 'Conferir pesagem',
      anular: 'Anular pesagem',
    }[a];
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const itens = await this.banco.rpc('fila_de_pesagem');
      this.fila.set(
        itens.map((i) => ({
          itemId: i.separacao_item_id ?? '',
          solicitacao: i.solicitacao ?? '',
          material: i.material ?? '',
          lote: i.lote ?? '',
          endereco: i.endereco ?? '',
          quantidade: i.quantidade ?? 0,
          unidade: i.unidade ?? '',
          pesagemId: i.pesagem_id ?? null,
          pesagem: i.pesagem ?? null,
          situacao: i.pesagem_situacao ?? null,
        })),
      );
      const feitas = await this.banco.rpc('listar_pesagens', { p_limite: 30 });
      this.recentes.set(
        feitas.map((p) => ({
          id: p.id ?? '',
          codigo: p.codigo ?? '',
          situacao: p.situacao ?? '',
          material: p.material ?? '',
          lote: p.lote ?? '',
          volumes: p.volumes ?? 0,
          pesadoPor: p.pesado_por ?? '',
          pesadoEm: p.pesado_em ?? '',
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected async abrirFicha(id: string): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    try {
      await this.lerFicha(id);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }
  private async lerFicha(id: string): Promise<void> {
    const f = (await this.banco.rpc('ficha_da_pesagem', { p_id: id })) as unknown as Ficha;
    this.ficha.set({ pesagem: f.pesagem, volumes: f.volumes });
  }

  protected async abrirPara(itemId: string): Promise<void> {
    this.itemEscolhido = itemId;
    await this.abrirJanela('abrir');
  }

  protected async abrirJanela(a: Acao): Promise<void> {
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    for (const c of [this.balanca, this.lacre, this.bruto, this.tara, this.senha, this.texto])
      c.reset('');
    try {
      if (a === 'abrir') await this.carregarBalancas();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    }
    this.acao.set(a);
  }
  protected fecharJanela(): void {
    this.acao.set(null);
    this.erroDaJanela.set(null);
  }

  private async carregarBalancas(): Promise<void> {
    const cats = await this.consulta.linhas('categorias_bem', 'id,nome', {
      onde: { e_balanca: true, situacao: 'ativo' },
    });
    const ids = new Set(cats.map((c) => c['id'] as string));
    const bens = await this.consulta.linhas('bens', 'id,codigo,descricao,categoria_id', {
      onde: { situacao: 'ativo' },
      ordenarPor: 'codigo',
    });
    this.balancas.set(
      bens
        .filter((b) => ids.has(b['categoria_id'] as string))
        .map((b) => ({
          valor: b['id'] as string,
          rotulo: `${b['codigo'] as string} · ${b['descricao'] as string}`,
        })),
    );
  }

  protected async removerVolume(id: string): Promise<void> {
    await this.executar(async () => {
      await this.banco.rpc('remover_volume_pesagem', { p_volume: id });
      return 'Volume removido.';
    }, false);
  }

  protected async enviar(): Promise<void> {
    const f = this.ficha();
    if (!f) return;
    await this.executar(async () => {
      const novo = await this.banco.rpc('finalizar_pesagem', {
        p_id: f.pesagem.id,
        p_versao: f.pesagem.versao,
      });
      return novo === 'aguardando_conferencia'
        ? 'Pesagem enviada. Agora outra pessoa precisa conferir e assinar.'
        : 'Pesagem finalizada.';
    }, false);
  }

  protected async consultarLote(): Promise<void> {
    this.erro.set(null);
    this.trabalhando.set(true);
    try {
      const achados = await this.consulta.linhas('lotes', 'id,numero_interno', {
        onde: { numero_interno: this.numeroDoLote.value.trim() },
      });
      const lote = achados[0]?.['id'] as string | undefined;
      if (!lote) throw new Error('Lote não encontrado.');
      const linhas = await this.banco.rpc('pesagens_do_lote', { p_lote: lote });
      this.doLote.set(
        linhas.map((p) => ({
          pesagem: p.codigo ?? '',
          situacao: p.situacao ?? '',
          solicitacao: p.solicitacao ?? '',
          balanca: p.balanca ?? '',
          volumes: p.volumes ?? 0,
          liquido: p.liquido_total ?? null,
          pesadoPor: p.pesado_por ?? '',
          conferidoPor: p.conferido_por ?? '',
          pesadoEm: p.pesado_em ?? '',
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async confirmar(): Promise<void> {
    const a = this.acao();
    if (!a || this.trabalhando()) return;
    const f = this.ficha();
    await this.executar(async () => {
      if (a === 'abrir') {
        const id = await this.banco.rpc('abrir_pesagem', {
          p_separacao_item: this.itemEscolhido,
          p_balanca: this.balanca.value,
        });
        await this.lerFicha(id);
        return 'Pesagem aberta. Lance os volumes.';
      }
      if (!f) return '';
      if (a === 'volume') {
        await this.banco.rpc('lancar_volume_pesagem', {
          p_pesagem: f.pesagem.id,
          p_lacre: this.lacre.value,
          p_bruto: parseFloat(this.bruto.value.replace(',', '.')),
          p_tara: parseFloat(this.tara.value.replace(',', '.')),
        });
        return 'Volume lançado. O líquido foi calculado.';
      }
      if (a === 'anular') {
        await this.banco.rpc('anular_pesagem', {
          p_id: f.pesagem.id,
          p_versao: f.pesagem.versao,
          p_motivo: this.texto.value,
        });
        return 'Pesagem anulada. O item pode ser pesado de novo.';
      }
      const [ass] = await this.banco.rpc('assinar_registro', {
        p_tabela: 'pesagens',
        p_registro_id: f.pesagem.id,
        p_significado: 'autor',
        p_motivo: 'Conferência de pesagem',
        p_senha: this.senha.value,
      });
      this.senha.reset('');
      if (!ass?.ok) throw new Error(ass?.mensagem ?? 'A assinatura não foi registrada.');
      await this.banco.rpc('conferir_pesagem', { p_id: f.pesagem.id, p_versao: f.pesagem.versao });
      return 'Pesagem conferida e finalizada.';
    }, true);
  }

  private async executar(fazer: () => Promise<string>, daJanela: boolean): Promise<void> {
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    this.erro.set(null);
    try {
      const msg = await fazer();
      this.acao.set(null);
      const f = this.ficha();
      if (f) await this.lerFicha(f.pesagem.id);
      await this.carregar();
      this.aviso.set(msg);
    } catch (e) {
      if (daJanela) this.erroDaJanela.set(mensagemDeErro(e));
      else this.erro.set(mensagemDeErro(e));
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
      const linhas = await this.banco.rpc('exportar_pesagens', {});
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `pesagens-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'pesagem', rotulo: 'Pesagem' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'solicitacao', rotulo: 'Solicitação' },
            { chave: 'material', rotulo: 'Material' },
            { chave: 'lote', rotulo: 'Lote' },
            { chave: 'balanca', rotulo: 'Balança' },
            { chave: 'volume', rotulo: 'Volume' },
            { chave: 'lacre', rotulo: 'Lacre' },
            { chave: 'bruto', rotulo: 'Bruto' },
            { chave: 'tara', rotulo: 'Tara' },
            { chave: 'liquido', rotulo: 'Líquido' },
            { chave: 'quantidade_separada', rotulo: 'Quantidade separada' },
            { chave: 'diferenca_pct', rotulo: 'Diferença (%)' },
            { chave: 'pesado_por', rotulo: 'Pesado por' },
            { chave: 'conferido_por', rotulo: 'Conferido por' },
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
