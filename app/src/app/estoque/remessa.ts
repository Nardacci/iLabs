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

export type ModoDeRemessa = 'remessas' | 'destinos';

interface Opcao {
  valor: string;
  rotulo: string;
}
interface LinhaDaLista {
  id: string;
  codigo: string;
  situacao: string;
  almoxarifado: string;
  destino: string;
  motivo: string;
  itens: number;
  montadoPor: string;
  montadoEm: string;
}
interface ItemDaFicha {
  id: string;
  lote: string;
  material: string;
  endereco: string;
  quantidade: number;
  justificativaFefo: string | null;
  situacao: string;
}
interface Ficha {
  remessa: {
    id: string;
    codigo: string;
    situacao: string;
    versao: number;
    motivo: string;
    local_entrega: string;
    documento: string | null;
    destino: string;
    transportadora: string | null;
    almoxarifado_id: string;
    liberado_por: string | null;
    movimento: string | null;
  };
  itens: ItemDaFicha[];
}
interface Destino {
  remessa: string;
  situacao: string;
  destino: string;
  cnpj: string;
  quantidade: number;
  liberadoEm: string;
  liberadoPor: string;
}
type Acao = 'nova' | 'item' | 'liberar' | 'cancelar' | 'estornar';

const MOTIVOS: Opcao[] = [
  { valor: 'venda', rotulo: 'Venda' },
  { valor: 'consignacao', rotulo: 'Consignação' },
  { valor: 'transferencia', rotulo: 'Transferência entre unidades' },
  { valor: 'amostra_gratis', rotulo: 'Amostra grátis' },
  { valor: 'doacao', rotulo: 'Doação' },
  { valor: 'outro', rotulo: 'Outro (descreva na observação)' },
];
const SITUACAO: Record<string, string> = {
  aberta: 'Aberta',
  liberada: 'Liberada',
  cancelada: 'Cancelada',
  estornada: 'Estornada',
  reservada: 'Reservado',
  removida: 'Removido',
};

/**
 * Remessa de material (AR-EST-06): montar, liberar com assinatura, cancelar e estornar, e a consulta dos destinos de um lote.
 * Lote disponível, saldo livre, validade, quem monta e quem libera, prazo do estorno e assinatura são conferidos pelo banco.
 */
@Component({
  selector: 'il-remessa',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>{{ titulo }}</h1>
      @if (modo === 'remessas' && sessao.pode('estoque.remessa', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirJanela('nova')">
          Nova remessa
        </button>
      }
      @if (modo === 'remessas' && sessao.pode('estoque.remessa', 'imprimir')) {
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

      @if (modo === 'destinos') {
        <il-campo rotulo="Número interno do lote" [controle]="numeroDoLote" />
        <div class="acoes">
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="consultarDestinos()"
          >
            Consultar destinos
          </button>
        </div>
        @if (destinos(); as lista) {
          @if (lista.length === 0) {
            <p class="msg" role="status">Este lote ainda não saiu em nenhuma remessa liberada.</p>
          } @else {
            <table class="tabela">
              <caption class="visually-hidden">
                Destinos do lote
              </caption>
              <thead>
                <tr>
                  <th scope="col">Remessa</th>
                  <th scope="col">Destino</th>
                  <th scope="col">Quantidade</th>
                  <th scope="col">Quando</th>
                  <th scope="col">Quem liberou</th>
                </tr>
              </thead>
              <tbody>
                @for (d of lista; track d.remessa) {
                  <tr>
                    <td>
                      {{ d.remessa }} <span class="pill">{{ rotulo(d.situacao) }}</span>
                    </td>
                    <td>
                      {{ d.destino }} <span class="sub">{{ d.cnpj }}</span>
                    </td>
                    <td>{{ d.quantidade }}</td>
                    <td>{{ d.liberadoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
                    <td>{{ d.liberadoPor }}</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        }
      } @else {
        @if (carregando()) {
          <p role="status">Carregando…</p>
        } @else if (remessas().length === 0) {
          <p class="msg" role="status">Nenhuma remessa.</p>
        } @else {
          <table class="tabela">
            <caption class="visually-hidden">
              Remessas
            </caption>
            <thead>
              <tr>
                <th scope="col">Remessa</th>
                <th scope="col">Situação</th>
                <th scope="col">Destino</th>
                <th scope="col">Itens</th>
                <th scope="col">Quem montou</th>
                <th scope="col">Quando</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (r of remessas(); track r.id) {
                <tr>
                  <td>
                    {{ r.codigo }} <span class="sub">{{ r.almoxarifado }}</span>
                  </td>
                  <td>
                    <span class="pill">{{ rotulo(r.situacao) }}</span>
                  </td>
                  <td>{{ r.destino }}</td>
                  <td>{{ r.itens }}</td>
                  <td>{{ r.montadoPor }}</td>
                  <td>{{ r.montadoEm | date: 'dd/MM/yyyy HH:mm' }}</td>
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

        @if (ficha(); as f) {
          <h2>{{ f.remessa.codigo }} · {{ rotulo(f.remessa.situacao) }}</h2>
          <p class="sub">
            Destino: {{ f.remessa.destino }} · Entrega: {{ f.remessa.local_entrega }}
            @if (f.remessa.transportadora) {
              · Transportadora: {{ f.remessa.transportadora }}
            }
            @if (f.remessa.documento) {
              · Documento: {{ f.remessa.documento }}
            }
            @if (f.remessa.movimento) {
              · Saída: {{ f.remessa.movimento }}
            }
          </p>
          <table class="tabela">
            <caption class="visually-hidden">
              Itens da remessa
            </caption>
            <thead>
              <tr>
                <th scope="col">Lote</th>
                <th scope="col">Endereço</th>
                <th scope="col">Quantidade</th>
                <th scope="col">Situação</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (it of f.itens; track it.id) {
                <tr>
                  <td>
                    {{ it.lote }} <span class="sub">{{ it.material }}</span>
                    @if (it.justificativaFefo) {
                      <span class="sub">Justificativa: {{ it.justificativaFefo }}</span>
                    }
                  </td>
                  <td>{{ it.endereco }}</td>
                  <td>{{ it.quantidade }}</td>
                  <td>
                    <span class="pill">{{ rotulo(it.situacao) }}</span>
                  </td>
                  <td class="acoes">
                    @if (
                      f.remessa.situacao === 'aberta' && sessao.pode('estoque.remessa', 'alterar')
                    ) {
                      <button type="button" class="btn" (click)="removerItem(it.id)">
                        Remover
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
          <div class="acoes">
            @if (f.remessa.situacao === 'aberta') {
              @if (sessao.pode('estoque.remessa', 'incluir')) {
                <button type="button" class="btn" (click)="abrirJanela('item')">
                  Incluir item
                </button>
              }
              @if (sessao.pode('estoque.remessa_liberar', 'alterar')) {
                <button type="button" class="btn primary" (click)="abrirJanela('liberar')">
                  Liberar remessa
                </button>
              }
              @if (sessao.pode('estoque.remessa', 'alterar')) {
                <button type="button" class="btn" (click)="abrirJanela('cancelar')">
                  Cancelar remessa
                </button>
              }
            }
            @if (
              f.remessa.situacao === 'liberada' &&
              sessao.pode('estoque.remessa_estornar', 'alterar')
            ) {
              <button type="button" class="btn" (click)="abrirJanela('estornar')">
                Estornar remessa
              </button>
            }
          </div>
        }
      }
    </section>

    @if (acao(); as a) {
      <il-janela [titulo]="tituloDaAcao(a)" (fechar)="fecharJanela()">
        @switch (a) {
          @case ('nova') {
            <il-campo
              rotulo="Almoxarifado de origem"
              tipo="lista"
              [opcoes]="almoxarifados()"
              [controle]="almoxarifado"
              [obrigatorio]="true"
            />
            <il-campo
              rotulo="Destino"
              tipo="lista"
              [opcoes]="destinosPossiveis()"
              [controle]="destino"
              [obrigatorio]="true"
            />
            <il-campo
              rotulo="Transportadora (opcional)"
              tipo="lista"
              [opcoes]="transportadoras()"
              [controle]="transportadora"
            />
            <il-campo
              rotulo="Motivo"
              tipo="lista"
              [opcoes]="motivos"
              [controle]="motivo"
              [obrigatorio]="true"
            />
            <il-campo rotulo="Local de entrega" [controle]="localEntrega" [obrigatorio]="true" />
            <il-campo rotulo="Número do documento de saída (opcional)" [controle]="documento" />
            <il-campo rotulo="Observação" tipo="textolongo" [controle]="texto" />
          }
          @case ('item') {
            <il-campo
              rotulo="Lote e endereço"
              tipo="lista"
              [opcoes]="saldos()"
              [controle]="saldo"
              [obrigatorio]="true"
            />
            <il-campo
              rotulo="Quantidade"
              tipo="number"
              [controle]="quantidade"
              [obrigatorio]="true"
            />
            <il-campo rotulo="Valor unitário (opcional)" tipo="number" [controle]="valor" />
            <il-campo
              rotulo="Justificativa (se o sistema pedir: há lote que vence antes)"
              tipo="textolongo"
              [controle]="texto"
            />
          }
          @case ('liberar') {
            <il-campo
              rotulo="Sua senha (assinatura da liberação)"
              tipo="password"
              autocompletar="current-password"
              [controle]="senha"
              [obrigatorio]="true"
            />
          }
          @case ('cancelar') {
            <il-campo rotulo="Motivo" tipo="textolongo" [controle]="texto" [obrigatorio]="true" />
          }
          @case ('estornar') {
            <il-campo rotulo="Motivo" tipo="textolongo" [controle]="texto" [obrigatorio]="true" />
            <il-campo
              rotulo="Sua senha (assinatura do estorno)"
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
export class RemessaDeMaterial implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);
  protected readonly modo = (inject(ActivatedRoute).snapshot.data['modo'] ??
    'remessas') as ModoDeRemessa;
  protected readonly titulo = this.modo === 'remessas' ? 'Remessa de material' : 'Destinos do lote';
  protected readonly motivos = MOTIVOS;

  protected readonly remessas = signal<LinhaDaLista[]>([]);
  protected readonly ficha = signal<Ficha | null>(null);
  protected readonly destinos = signal<Destino[] | null>(null);
  protected readonly almoxarifados = signal<Opcao[]>([]);
  protected readonly destinosPossiveis = signal<Opcao[]>([]);
  protected readonly transportadoras = signal<Opcao[]>([]);
  protected readonly saldos = signal<Opcao[]>([]);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly acao = signal<Acao | null>(null);
  protected readonly almoxarifado = new FormControl('', { nonNullable: true });
  protected readonly destino = new FormControl('', { nonNullable: true });
  protected readonly transportadora = new FormControl('', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly localEntrega = new FormControl('', { nonNullable: true });
  protected readonly documento = new FormControl('', { nonNullable: true });
  protected readonly texto = new FormControl('', { nonNullable: true });
  protected readonly saldo = new FormControl('', { nonNullable: true });
  protected readonly quantidade = new FormControl('', { nonNullable: true });
  protected readonly valor = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly numeroDoLote = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    if (this.modo === 'remessas') void this.carregar();
    else this.carregando.set(false);
  }

  protected rotulo(s: string): string {
    return SITUACAO[s] ?? s;
  }
  protected tituloDaAcao(a: Acao): string {
    return {
      nova: 'Nova remessa',
      item: 'Incluir item',
      liberar: 'Liberar remessa',
      cancelar: 'Cancelar remessa',
      estornar: 'Estornar remessa',
    }[a];
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_remessas', { p_limite: 100 });
      this.remessas.set(
        linhas.map((l) => ({
          id: l.id ?? '',
          codigo: l.codigo ?? '',
          situacao: l.situacao ?? '',
          almoxarifado: l.almoxarifado ?? '',
          destino: l.destino ?? '',
          motivo: l.motivo ?? '',
          itens: l.itens ?? 0,
          montadoPor: l.montado_por ?? '',
          montadoEm: l.montado_em ?? '',
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  private async carregarApoio(): Promise<void> {
    const alms = await this.consulta.linhas('almoxarifados', 'id,codigo,tipo', {
      onde: { ativo: true },
    });
    this.almoxarifados.set(
      alms.map((a) => ({
        valor: a['id'] as string,
        rotulo: `${a['codigo'] as string} (${a['tipo'] as string})`,
      })),
    );
    const pj = await this.consulta.linhas('pessoas_juridicas', 'id,razao_social,tipos', {
      onde: { situacao: 'ativo' },
      ordenarPor: 'razao_social',
    });
    this.destinosPossiveis.set(
      pj.map((x) => ({ valor: x['id'] as string, rotulo: x['razao_social'] as string })),
    );
    this.transportadoras.set(
      pj
        .filter(
          (x) => Array.isArray(x['tipos']) && (x['tipos'] as string[]).includes('transportadora'),
        )
        .map((x) => ({ valor: x['id'] as string, rotulo: x['razao_social'] as string })),
    );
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
    const f = (await this.banco.rpc('ficha_da_remessa', { p_id: id })) as unknown as {
      remessa: Ficha['remessa'];
      itens: {
        id: string;
        lote: string;
        material: string;
        endereco: string;
        quantidade: number;
        justificativa_fefo: string | null;
        situacao: string;
      }[];
    };
    this.ficha.set({
      remessa: f.remessa,
      itens: f.itens.map((x) => ({
        id: x.id,
        lote: x.lote,
        material: x.material,
        endereco: x.endereco,
        quantidade: x.quantidade,
        justificativaFefo: x.justificativa_fefo,
        situacao: x.situacao,
      })),
    });
  }

  protected async abrirJanela(a: Acao): Promise<void> {
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    for (const c of [
      this.almoxarifado,
      this.destino,
      this.transportadora,
      this.motivo,
      this.localEntrega,
      this.documento,
      this.texto,
      this.saldo,
      this.quantidade,
      this.valor,
      this.senha,
    ])
      c.reset('');
    try {
      if (a === 'nova') await this.carregarApoio();
      if (a === 'item') await this.carregarSaldos();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    }
    this.acao.set(a);
  }
  protected fecharJanela(): void {
    this.acao.set(null);
    this.erroDaJanela.set(null);
  }

  private async carregarSaldos(): Promise<void> {
    const f = this.ficha();
    if (!f) return;
    const linhas = await this.banco.rpc('listar_saldos', {
      p_almoxarifado: f.remessa.almoxarifado_id,
    });
    this.saldos.set(
      linhas
        .filter((l) => l.pode_usar && (l.livre ?? 0) > 0)
        .map((l) => ({
          valor: `${l.lote_id ?? ''}|${l.endereco_id ?? ''}`,
          rotulo: `${l.numero_interno ?? ''} · ${l.material_codigo ?? ''} · ${l.endereco ?? ''} (livre ${l.livre ?? 0})`,
        })),
    );
  }

  protected async removerItem(id: string): Promise<void> {
    await this.executar(async () => {
      await this.banco.rpc('remover_item_remessa', { p_item: id });
      return 'Item removido da remessa.';
    }, false);
  }

  protected async consultarDestinos(): Promise<void> {
    this.erro.set(null);
    this.trabalhando.set(true);
    try {
      const achados = await this.consulta.linhas('lotes', 'id,numero_interno', {
        onde: { numero_interno: this.numeroDoLote.value.trim() },
      });
      const lote = achados[0]?.['id'] as string | undefined;
      if (!lote) throw new Error('Lote não encontrado.');
      const linhas = await this.banco.rpc('destinos_do_lote', { p_lote: lote });
      this.destinos.set(
        linhas.map((d) => ({
          remessa: d.codigo ?? '',
          situacao: d.situacao ?? '',
          destino: d.destino ?? '',
          cnpj: d.cnpj ?? '',
          quantidade: d.quantidade ?? 0,
          liberadoEm: d.liberado_em ?? '',
          liberadoPor: d.liberado_por ?? '',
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
      if (a === 'nova') {
        const id = await this.banco.rpc('criar_remessa', {
          p_almoxarifado: this.almoxarifado.value,
          p_destino: this.destino.value,
          p_transportadora: (this.transportadora.value || null) as unknown as string,
          p_motivo: this.motivo.value,
          p_local_entrega: this.localEntrega.value,
          p_documento: this.documento.value || undefined,
          p_observacao: this.texto.value || undefined,
        });
        await this.lerFicha(id);
        return 'Remessa montada. Inclua os itens.';
      }
      if (!f) return '';
      if (a === 'item') {
        const [lote, endereco] = this.saldo.value.split('|');
        await this.banco.rpc('incluir_item_remessa', {
          p_remessa: f.remessa.id,
          p_lote: lote ?? '',
          p_endereco: endereco ?? '',
          p_quantidade: parseFloat(this.quantidade.value.replace(',', '.')),
          p_valor_unitario: this.valor.value
            ? parseFloat(this.valor.value.replace(',', '.'))
            : undefined,
          p_justificativa_fefo: this.texto.value || undefined,
        });
        return 'Item incluído. O saldo ficou reservado.';
      }
      if (a === 'cancelar') {
        await this.banco.rpc('cancelar_remessa', {
          p_id: f.remessa.id,
          p_versao: f.remessa.versao,
          p_motivo: this.texto.value,
        });
        return 'Remessa cancelada. As reservas foram liberadas.';
      }
      const significado = a === 'liberar' ? 'autor' : 'anulador';
      const [ass] = await this.banco.rpc('assinar_registro', {
        p_tabela: 'remessas',
        p_registro_id: f.remessa.id,
        p_significado: significado,
        p_motivo: a === 'liberar' ? 'Liberação de remessa' : 'Estorno de remessa',
        p_senha: this.senha.value,
      });
      this.senha.reset('');
      if (!ass?.ok) throw new Error(ass?.mensagem ?? 'A assinatura não foi registrada.');
      if (a === 'liberar') {
        const cod = await this.banco.rpc('liberar_remessa', {
          p_id: f.remessa.id,
          p_versao: f.remessa.versao,
        });
        return `Remessa liberada (${cod}). O saldo foi baixado.`;
      }
      const cod = await this.banco.rpc('estornar_remessa', {
        p_id: f.remessa.id,
        p_versao: f.remessa.versao,
        p_motivo: this.texto.value,
      });
      return `Remessa estornada (${cod}). O saldo voltou aos endereços.`;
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
      if (f) await this.lerFicha(f.remessa.id);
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
      const linhas = await this.banco.rpc('exportar_remessas', {});
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `remessas-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'remessa', rotulo: 'Remessa' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'destino', rotulo: 'Destino' },
            { chave: 'transportadora', rotulo: 'Transportadora' },
            { chave: 'motivo', rotulo: 'Motivo' },
            { chave: 'documento', rotulo: 'Documento' },
            { chave: 'lote', rotulo: 'Lote' },
            { chave: 'material', rotulo: 'Material' },
            { chave: 'endereco', rotulo: 'Endereço' },
            { chave: 'quantidade', rotulo: 'Quantidade' },
            { chave: 'valor_unitario', rotulo: 'Valor unitário' },
            { chave: 'liberado_em', rotulo: 'Liberado em' },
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
