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

export type ModoDeInventario = 'inventarios' | 'contagem' | 'apuracao';

interface Inventario {
  id: string;
  codigo: string;
  situacao: string;
  versao: number;
  almoxarifado: string;
  motivo: string;
  itens: number;
  pendentes: number;
  abertoPor: string;
  abertoEm: string;
}
interface ItemDaContagem {
  id: string;
  lote: string;
  material: string;
  unidade: string;
  endereco: string;
  numero: number;
  estado: string;
  podeContar: boolean;
}
interface ItemDaFicha {
  id: string;
  lote: string;
  material: string;
  endereco: string;
  situacao: string;
  saldo: string | null;
  contado: string | null;
  justificativa: string | null;
}
interface Ficha {
  inventario: {
    id: string;
    codigo: string;
    situacao: string;
    versao: number;
    pendentes: number;
    aprovado_qualidade: boolean;
    divergencia_pct: number | null;
  };
  itens: ItemDaFicha[];
}
type Acao = 'abrir' | 'cancelar' | 'justificar' | 'reabrir' | 'apurar';

const TITULOS: Record<ModoDeInventario, string> = {
  inventarios: 'Inventário',
  contagem: 'Contagem do inventário',
  apuracao: 'Justificativa e apuração do inventário',
};
const SITUACAO: Record<string, string> = {
  aberto: 'Aberto',
  processado: 'Processado',
  cancelado: 'Cancelado',
};
const ESTADO_ITEM: Record<string, string> = {
  pendente: 'A contar',
  divergente: 'A recontar',
  a_justificar: 'A justificar',
  fechado: 'Sem divergência',
  justificado: 'Justificado',
};

/**
 * Inventário do estoque (AR-EST-05). Três telas: abrir e acompanhar, contar (às cegas) e justificar/apurar. Quem pode,
 * a trava dos endereços, a segregação de funções, o limite de divergência e a assinatura são conferidos pelo banco.
 */
@Component({
  selector: 'il-inventario',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>{{ titulo }}</h1>
      @if (modo === 'inventarios' && sessao.pode('estoque.inventario', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirJanela('abrir')">
          Abrir inventário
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
      } @else if (inventarios().length === 0) {
        <p class="msg" role="status">Nenhum inventário.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Inventários
          </caption>
          <thead>
            <tr>
              <th scope="col">Inventário</th>
              <th scope="col">Situação</th>
              <th scope="col">Almoxarifado</th>
              <th scope="col">Itens</th>
              <th scope="col">Quem abriu</th>
              <th scope="col">Quando</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (i of inventarios(); track i.id) {
              <tr>
                <td>
                  {{ i.codigo }} <span class="sub">{{ i.motivo }}</span>
                </td>
                <td>
                  <span class="pill">{{ rotuloSituacao(i.situacao) }}</span>
                </td>
                <td>{{ i.almoxarifado }}</td>
                <td>
                  {{ i.itens }} <span class="sub">{{ i.pendentes }} pendentes</span>
                </td>
                <td>{{ i.abertoPor }}</td>
                <td>{{ i.abertoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td class="acoes">
                  @if (i.situacao === 'aberto' && modo === 'contagem') {
                    <button type="button" class="btn" (click)="abrirContagem(i)">Contar</button>
                  }
                  @if (modo === 'apuracao') {
                    <button type="button" class="btn" (click)="abrirFicha(i)">Abrir ficha</button>
                  }
                  @if (
                    i.situacao === 'aberto' &&
                    modo === 'inventarios' &&
                    sessao.pode('estoque.inventario_apurar', 'alterar')
                  ) {
                    <button type="button" class="btn" (click)="abrirJanela('cancelar', i)">
                      Cancelar inventário
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }

      @if (contagem(); as c) {
        <h2>Contagem do {{ c.inventario.codigo }}</h2>
        <p class="sub">Conte o que está na prateleira. O saldo do sistema não aparece.</p>
        <table class="tabela">
          <caption class="visually-hidden">
            Itens a contar
          </caption>
          <thead>
            <tr>
              <th scope="col">Endereço</th>
              <th scope="col">Lote</th>
              <th scope="col">Material</th>
              <th scope="col">Situação</th>
              <th scope="col">Quantidade contada</th>
            </tr>
          </thead>
          <tbody>
            @for (it of c.itens; track it.id) {
              <tr>
                <td>{{ it.endereco }}</td>
                <td>{{ it.lote }}</td>
                <td>
                  {{ it.material }} <span class="sub">{{ it.unidade }}</span>
                </td>
                <td>
                  <span class="pill">{{
                    it.podeContar ? 'Contagem ' + it.numero : 'Concluído'
                  }}</span>
                </td>
                <td class="acoes">
                  @if (it.podeContar) {
                    <button type="button" class="btn" (click)="abrirContarItem(it)">Contar</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }

      @if (ficha(); as f) {
        <h2>Ficha do {{ f.inventario.codigo }}</h2>
        @if (sessao.pode('estoque.inventario_apurar', 'imprimir')) {
          <button
            type="button"
            class="btn nao-imprimir"
            [disabled]="exportando()"
            (click)="exportar(f.inventario.id, f.inventario.codigo)"
          >
            Exportar inventário
          </button>
        }
        @if (f.inventario.divergencia_pct !== null) {
          <p class="sub">
            Divergência: {{ f.inventario.divergencia_pct }}% ·
            {{ f.inventario.pendentes }} pendentes{{
              f.inventario.aprovado_qualidade ? ' · aprovada pela Qualidade' : ''
            }}
          </p>
        }
        <table class="tabela">
          <caption class="visually-hidden">
            Itens do inventário
          </caption>
          <thead>
            <tr>
              <th scope="col">Endereço</th>
              <th scope="col">Lote</th>
              <th scope="col">Saldo do sistema</th>
              <th scope="col">Contado</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (it of f.itens; track it.id) {
              <tr>
                <td>{{ it.endereco }}</td>
                <td>
                  {{ it.lote }} <span class="sub">{{ it.material }}</span>
                </td>
                <td>{{ it.saldo ?? '—' }}</td>
                <td>
                  {{ it.contado ?? '—' }}
                  @if (it.justificativa) {
                    <span class="sub">{{ it.justificativa }}</span>
                  }
                </td>
                <td>
                  <span class="pill">{{ rotuloItem(it.situacao) }}</span>
                </td>
                <td class="acoes">
                  @if (
                    f.inventario.situacao === 'aberto' &&
                    it.situacao === 'a_justificar' &&
                    sessao.pode('estoque.inventario_justificar', 'incluir')
                  ) {
                    <button type="button" class="btn" (click)="abrirJanela('justificar', null, it)">
                      Justificar
                    </button>
                  }
                  @if (
                    f.inventario.situacao === 'aberto' &&
                    it.situacao !== 'pendente' &&
                    sessao.pode('estoque.inventario_apurar', 'alterar')
                  ) {
                    <button type="button" class="btn" (click)="abrirJanela('reabrir', null, it)">
                      Reabrir contagem
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
        @if (f.inventario.situacao === 'aberto') {
          <div class="acoes">
            @if (sessao.pode('estoque.inventario_aprovar', 'alterar')) {
              <button type="button" class="btn" [disabled]="trabalhando()" (click)="aprovar()">
                Aprovar divergência (Qualidade)
              </button>
            }
            @if (sessao.pode('estoque.inventario_apurar', 'alterar')) {
              <button type="button" class="btn primary" (click)="abrirJanela('apurar')">
                Apurar inventário
              </button>
            }
          </div>
        }
      }
    </section>

    @if (acao(); as a) {
      <il-janela [titulo]="tituloDaAcao(a)" (fechar)="fecharJanela()">
        @if (a === 'abrir') {
          <il-campo
            rotulo="Almoxarifado"
            tipo="lista"
            [opcoes]="almoxarifados()"
            [controle]="almoxarifado"
            [obrigatorio]="true"
          />
        }
        @if (a === 'apurar') {
          <il-campo
            rotulo="Sua senha (assinatura da apuração)"
            tipo="password"
            autocompletar="current-password"
            [controle]="senha"
            [obrigatorio]="true"
          />
        } @else {
          <il-campo
            [rotulo]="a === 'justificar' ? 'Justificativa da divergência' : 'Motivo'"
            tipo="textolongo"
            [controle]="texto"
            [obrigatorio]="true"
          />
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

    @if (contando(); as it) {
      <il-janela
        [titulo]="'Contar ' + it.lote + ' em ' + it.endereco"
        (fechar)="contando.set(null)"
      >
        <il-campo
          [rotulo]="'Quantidade encontrada (' + it.unidade + ')'"
          tipo="number"
          [controle]="quantidade"
          [obrigatorio]="true"
        />
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="contar()">
            Registrar contagem
          </button>
          <button type="button" class="btn" (click)="contando.set(null)">Voltar</button>
        </div>
      </il-janela>
    }
  `,
})
export class InventarioDoEstoque implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);
  protected readonly modo = (inject(ActivatedRoute).snapshot.data['modo'] ??
    'inventarios') as ModoDeInventario;
  protected readonly titulo = TITULOS[this.modo];

  protected readonly inventarios = signal<Inventario[]>([]);
  protected readonly almoxarifados = signal<{ valor: string; rotulo: string }[]>([]);
  protected readonly contagem = signal<{
    inventario: Inventario;
    itens: ItemDaContagem[];
  } | null>(null);
  protected readonly ficha = signal<Ficha | null>(null);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly acao = signal<Acao | null>(null);
  protected readonly contando = signal<ItemDaContagem | null>(null);
  private alvoInventario: Inventario | null = null;
  private alvoItem: ItemDaFicha | null = null;
  protected readonly almoxarifado = new FormControl('', { nonNullable: true });
  protected readonly texto = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly quantidade = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    void this.carregar();
  }

  protected rotuloSituacao(s: string): string {
    return SITUACAO[s] ?? s;
  }
  protected rotuloItem(s: string): string {
    return ESTADO_ITEM[s] ?? s;
  }
  protected tituloDaAcao(a: Acao): string {
    return {
      abrir: 'Abrir inventário',
      cancelar: 'Cancelar inventário',
      justificar: 'Justificar divergência',
      reabrir: 'Reabrir contagem',
      apurar: 'Apurar inventário',
    }[a];
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_inventarios', {
        p_situacao: this.modo === 'inventarios' ? undefined : 'aberto',
        p_limite: 100,
      });
      this.inventarios.set(
        linhas.map((l) => ({
          id: l.id ?? '',
          codigo: l.codigo ?? '',
          situacao: l.situacao ?? '',
          versao: l.versao ?? 1,
          almoxarifado: l.almoxarifado ?? '',
          motivo: l.motivo ?? '',
          itens: l.itens ?? 0,
          pendentes: l.pendentes ?? 0,
          abertoPor: l.aberto_por ?? '',
          abertoEm: l.aberto_em ?? '',
        })),
      );
      if (this.modo === 'inventarios') {
        const alms = await this.consulta.linhas('almoxarifados', 'id,codigo,tipo', {
          onde: { ativo: true },
        });
        this.almoxarifados.set(
          alms.map((a) => ({
            valor: a['id'] as string,
            rotulo: `${a['codigo'] as string} (${a['tipo'] as string})`,
          })),
        );
      }
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected abrirJanela(
    a: Acao,
    inv: Inventario | null = null,
    item: ItemDaFicha | null = null,
  ): void {
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    for (const c of [this.almoxarifado, this.texto, this.senha]) c.reset('');
    this.alvoInventario = inv;
    this.alvoItem = item;
    this.acao.set(a);
  }
  protected fecharJanela(): void {
    this.acao.set(null);
    this.erroDaJanela.set(null);
  }

  protected async abrirContagem(i: Inventario): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    try {
      await this.lerContagem(i);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }
  private async lerContagem(i: Inventario): Promise<void> {
    const itens = await this.banco.rpc('itens_para_contar', { p_inventario: i.id });
    this.contagem.set({
      inventario: i,
      itens: itens.map((x) => ({
        id: x.item_id ?? '',
        lote: x.lote ?? '',
        material: x.material ?? '',
        unidade: x.unidade ?? '',
        endereco: x.endereco ?? '',
        numero: x.contagem_numero ?? 1,
        estado: x.estado ?? '',
        podeContar: x.pode_contar ?? false,
      })),
    });
  }
  protected abrirContarItem(it: ItemDaContagem): void {
    this.erroDaJanela.set(null);
    this.quantidade.reset('');
    this.contando.set(it);
  }
  protected async contar(): Promise<void> {
    const it = this.contando();
    const c = this.contagem();
    if (!it || !c || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const r = await this.banco.rpc('contar_item', {
        p_item: it.id,
        p_quantidade: parseFloat(this.quantidade.value.replace(',', '.')),
      });
      this.contando.set(null);
      this.aviso.set(
        r === 'concluido'
          ? 'Contagem registrada. Item concluído.'
          : r === 'recontar'
            ? 'Contagem registrada. Peça a outra pessoa para contar de novo.'
            : 'Contagem registrada. O item vai para justificativa.',
      );
      await this.lerContagem(c.inventario);
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async abrirFicha(i: Inventario): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    try {
      await this.lerFicha(i.id);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }
  private async lerFicha(id: string): Promise<void> {
    const f = (await this.banco.rpc('ficha_do_inventario', { p_id: id })) as unknown as {
      inventario: Ficha['inventario'];
      itens: {
        id: string;
        lote: string;
        material: string;
        endereco: string;
        situacao: string;
        saldo_sistema: string | null;
        quantidade_final: string | null;
        justificativa: string | null;
      }[];
    };
    this.ficha.set({
      inventario: f.inventario,
      itens: f.itens.map((x) => ({
        id: x.id,
        lote: x.lote,
        material: x.material,
        endereco: x.endereco,
        situacao: x.situacao,
        saldo: x.saldo_sistema,
        contado: x.quantidade_final,
        justificativa: x.justificativa,
      })),
    });
  }

  protected async aprovar(): Promise<void> {
    const f = this.ficha();
    if (!f || this.trabalhando()) return;
    await this.executar(async () => {
      await this.banco.rpc('aprovar_divergencia_inventario', {
        p_id: f.inventario.id,
        p_versao: f.inventario.versao,
      });
      return 'Divergência aprovada pela Qualidade.';
    }, false);
  }

  protected async confirmar(): Promise<void> {
    const a = this.acao();
    if (!a || this.trabalhando()) return;
    const f = this.ficha();
    await this.executar(async () => {
      if (a === 'abrir') {
        await this.banco.rpc('abrir_inventario', {
          p_almoxarifado: this.almoxarifado.value,
          p_enderecos: null as unknown as string[],
          p_motivo: this.texto.value,
        });
        return 'Inventário aberto. Os endereços ficaram travados.';
      }
      if (a === 'cancelar' && this.alvoInventario) {
        await this.banco.rpc('cancelar_inventario', {
          p_id: this.alvoInventario.id,
          p_versao: this.alvoInventario.versao,
          p_motivo: this.texto.value,
        });
        return 'Inventário cancelado. Os endereços foram liberados.';
      }
      if (a === 'justificar' && this.alvoItem) {
        await this.banco.rpc('justificar_item', {
          p_item: this.alvoItem.id,
          p_justificativa: this.texto.value,
        });
        return 'Justificativa registrada.';
      }
      if (a === 'reabrir' && this.alvoItem) {
        await this.banco.rpc('reabrir_item_inventario', {
          p_item: this.alvoItem.id,
          p_motivo: this.texto.value,
        });
        return 'Contagem reaberta.';
      }
      if (a === 'apurar' && f) {
        const [ass] = await this.banco.rpc('assinar_registro', {
          p_tabela: 'inventarios',
          p_registro_id: f.inventario.id,
          p_significado: 'autor',
          p_motivo: 'Apuração de inventário',
          p_senha: this.senha.value,
        });
        this.senha.reset('');
        if (!ass?.ok) throw new Error(ass?.mensagem ?? 'A assinatura não foi registrada.');
        const cod = await this.banco.rpc('apurar_inventario', {
          p_id: f.inventario.id,
          p_versao: f.inventario.versao,
        });
        return `Inventário apurado (${cod}).`;
      }
      return '';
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
      if (f) await this.lerFicha(f.inventario.id);
      await this.carregar();
      this.aviso.set(msg);
    } catch (e) {
      if (daJanela) this.erroDaJanela.set(mensagemDeErro(e));
      else this.erro.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async exportar(id: string, codigo: string): Promise<void> {
    if (this.exportando()) return;
    this.exportando.set(true);
    this.erro.set(null);
    this.aviso.set(null);
    try {
      const linhas = await this.banco.rpc('exportar_inventario', { p_id: id });
      baixarArquivo(
        `${codigo}.csv`,
        gerarCsv(
          [
            { chave: 'lote', rotulo: 'Lote' },
            { chave: 'material', rotulo: 'Material' },
            { chave: 'endereco', rotulo: 'Endereço' },
            { chave: 'saldo_sistema', rotulo: 'Saldo do sistema' },
            { chave: 'quantidade_contada', rotulo: 'Quantidade contada' },
            { chave: 'diferenca', rotulo: 'Diferença' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'justificativa', rotulo: 'Justificativa' },
          ],
          linhas,
        ),
      );
      this.aviso.set(`Inventário exportado (${linhas.length} linha(s)) e registrado na auditoria.`);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.exportando.set(false);
    }
  }
}
