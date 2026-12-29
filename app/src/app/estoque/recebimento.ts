import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { baixarArquivo, gerarCsv } from '../compartilhado/dados/csv';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

const TAMANHO = 20;

interface Recebimento {
  id: string;
  numero: string;
  situacao: string;
  versao: number;
  documento: string;
  fornecedor: string;
  placa: string;
  itens: number;
  paradoHoras: number;
}
interface ItemVisto {
  id: string;
  ordem: number;
  material: string;
  exigeAnalise: boolean;
  lote: string;
  validade: string | null;
  quantidade: number;
  quantidadeConferida: number | null;
  justificativa: string | null;
  loteInterno: string | null;
  endereco: string | null;
  solicitacao: string | null;
}
interface Passo {
  em: string;
  de: string | null;
  para: string;
  motivo: string | null;
  assinada: boolean;
  quem: string;
}
interface LinhaNova {
  material: FormControl<string>;
  fabricante: FormControl<string>;
  lote: FormControl<string>;
  validade: FormControl<string>;
  quantidade: FormControl<string>;
}
interface Conferencia {
  item: ItemVisto;
  quantidade: FormControl<string>;
  justificativa: FormControl<string>;
}
interface Enderecamento {
  item: ItemVisto;
  endereco: FormControl<string>;
}

const ROTULO: Record<string, string> = {
  registrado: 'Aguardando conferência',
  conferido: 'Aguardando autorização',
  autorizado: 'Aguardando endereçamento',
  enderecado: 'Endereçado',
  recusado: 'Recusado',
};
const SITUACOES: readonly OpcaoDeLista[] = Object.entries(ROTULO).map(([valor, rotulo]) => ({
  valor,
  rotulo,
}));

/**
 * Recebimento de material (AR-REC-01, fatia 3b). A tela coleta e mostra; o banco confere inspeção, qualificação,
 * validade, segregação de funções e assinatura em toda gravação.
 */
@Component({
  selector: 'il-recebimento',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Recebimento de material</h1>
      @if (sessao.pode('estoque.recebimento', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirNovo()">Novo recebimento</button>
      }
      @if (sessao.pode('estoque.recebimento', 'imprimir')) {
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
        O material só entra no estoque depois de inspecionar o veículo, conferir, autorizar (por
        pessoas diferentes) e endereçar. O lote é criado na autorização.
      </p>
      <div class="barra">
        <il-campo rotulo="Buscar (número, documento, fornecedor, lote)" [controle]="busca" />
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="filtroSituacao" />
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
        <p class="msg" role="status">Nenhum recebimento encontrado.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Recebimentos de material
          </caption>
          <thead>
            <tr>
              <th scope="col">Número</th>
              <th scope="col">Documento</th>
              <th scope="col">Fornecedor</th>
              <th scope="col">Placa</th>
              <th scope="col">Itens</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (r of linhas(); track r.id) {
              <tr>
                <td>{{ r.numero }}</td>
                <td>{{ r.documento }}</td>
                <td>{{ r.fornecedor }}</td>
                <td>{{ r.placa }}</td>
                <td>{{ r.itens }}</td>
                <td>
                  <span
                    class="pill"
                    [class.bad]="r.situacao === 'recusado'"
                    [class.warn]="r.paradoHoras > 0"
                    >{{ rotulo(r.situacao) }}</span
                  >
                  @if (r.paradoHoras > 0) {
                    <span class="sub">parado há {{ r.paradoHoras }} h</span>
                  }
                </td>
                <td class="acoes">
                  <button type="button" class="btn" (click)="abrirDetalhe(r)">Abrir</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        <div class="barra">
          <span>{{ total() }} recebimento(s)</span>
          <button
            type="button"
            class="btn"
            [disabled]="pagina() === 0"
            (click)="irParaPagina(pagina() - 1)"
          >
            Anterior
          </button>
          <button
            type="button"
            class="btn"
            [disabled]="(pagina() + 1) * tamanho >= total()"
            (click)="irParaPagina(pagina() + 1)"
          >
            Próxima
          </button>
        </div>
      }
    </section>

    @if (novo()) {
      <il-janela titulo="Novo recebimento" (fechar)="novo.set(false)">
        <il-campo
          rotulo="Fornecedor"
          tipo="lista"
          [opcoes]="fornecedores()"
          [controle]="fornecedor"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Transportadora"
          tipo="lista"
          [opcoes]="transportadoras()"
          [controle]="transportadora"
        />
        <il-campo
          rotulo="Inspeção do veículo (aprovada e recente)"
          tipo="lista"
          [opcoes]="inspecoes()"
          [controle]="inspecao"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Número do documento do fornecedor"
          [controle]="documento"
          [obrigatorio]="true"
          [maximo]="40"
        />
        <il-campo
          rotulo="Data do documento"
          tipo="date"
          [controle]="dataDocumento"
          [obrigatorio]="true"
        />
        <h2>Itens</h2>
        @for (l of itensNovos(); track l; let i = $index) {
          <fieldset class="barra">
            <legend>Item {{ i + 1 }}</legend>
            <il-campo
              rotulo="Material"
              tipo="lista"
              [opcoes]="materiais()"
              [controle]="l.material"
              [obrigatorio]="true"
            />
            <il-campo
              rotulo="Fabricante"
              tipo="lista"
              [opcoes]="fabricantes()"
              [controle]="l.fabricante"
            />
            <il-campo
              rotulo="Lote do fabricante"
              [controle]="l.lote"
              [obrigatorio]="true"
              [maximo]="40"
            />
            <il-campo rotulo="Validade" tipo="date" [controle]="l.validade" />
            <il-campo
              rotulo="Quantidade (unidade do material)"
              modo="decimal"
              [controle]="l.quantidade"
              [obrigatorio]="true"
            />
            @if (itensNovos().length > 1) {
              <button type="button" class="btn" (click)="removerItem(i)">
                Remover item {{ i + 1 }}
              </button>
            }
          </fieldset>
        }
        <button type="button" class="btn" (click)="adicionarItem()">Adicionar item</button>
        <il-campo rotulo="Observação" tipo="textolongo" [controle]="observacao" />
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
            Registrar recebimento
          </button>
          <button type="button" class="btn" (click)="novo.set(false)">Cancelar</button>
        </div>
      </il-janela>
    }

    @if (detalhe(); as d) {
      <il-janela
        [titulo]="'Recebimento ' + d.numero + ' · ' + rotulo(d.situacao)"
        (fechar)="detalhe.set(null)"
      >
        <p class="sub">{{ d.fornecedor }} · documento {{ d.documento }} · placa {{ d.placa }}</p>
        <table class="tabela">
          <caption class="visually-hidden">
            Itens do recebimento
          </caption>
          <thead>
            <tr>
              <th scope="col">Material</th>
              <th scope="col">Lote</th>
              <th scope="col">Validade</th>
              <th scope="col">Recebida</th>
              <th scope="col">Conferida</th>
              <th scope="col">Lote interno</th>
              <th scope="col">Endereço</th>
            </tr>
          </thead>
          <tbody>
            @for (i of itens(); track i.id) {
              <tr>
                <td>{{ i.material }}{{ i.exigeAnalise ? ' (exige análise)' : '' }}</td>
                <td>{{ i.lote }}</td>
                <td>{{ i.validade ? (i.validade | date: 'dd/MM/yyyy') : '—' }}</td>
                <td>{{ i.quantidade }}</td>
                <td>
                  {{ i.quantidadeConferida ?? '—' }}
                  @if (i.justificativa) {
                    <span class="sub">divergência: {{ i.justificativa }}</span>
                  }
                </td>
                <td>{{ i.loteInterno ?? '—' }}</td>
                <td>
                  {{ i.endereco ?? '—' }}
                  @if (i.solicitacao) {
                    <span class="sub">análise {{ i.solicitacao }}</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>

        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }

        @if (pedirCodigo()) {
          <il-campo
            rotulo="Código de 6 dígitos (verificação em duas etapas)"
            modo="numeric"
            [maximo]="6"
            [controle]="codigo"
          />
          <div class="acoes">
            <button
              type="button"
              class="btn primary"
              [disabled]="trabalhando()"
              (click)="confirmarCodigo()"
            >
              Confirmar código
            </button>
          </div>
        } @else {
          @if (
            d.situacao === 'registrado' && sessao.pode('estoque.recebimento_conferir', 'alterar')
          ) {
            <h2>Conferir</h2>
            @for (c of conferencias(); track c.item.id) {
              <fieldset class="barra">
                <legend>{{ c.item.material }} · lote {{ c.item.lote }}</legend>
                <il-campo
                  rotulo="Quantidade conferida"
                  modo="decimal"
                  [controle]="c.quantidade"
                  [obrigatorio]="true"
                />
                <il-campo rotulo="Justificativa da divergência" [controle]="c.justificativa" />
              </fieldset>
            }
            <il-campo
              rotulo="Sua senha (assinatura da conferência)"
              tipo="password"
              autocompletar="current-password"
              [controle]="senha"
              [obrigatorio]="true"
            />
            <button
              type="button"
              class="btn primary"
              [disabled]="trabalhando()"
              (click)="conferir()"
            >
              Assinar e conferir
            </button>
          }
          @if (
            d.situacao === 'conferido' && sessao.pode('estoque.recebimento_autorizar', 'alterar')
          ) {
            <h2>Autorizar</h2>
            <p class="sub">A autorização cria os lotes e vale como aprovação da entrada.</p>
            <il-campo
              rotulo="Sua senha (assinatura da autorização)"
              tipo="password"
              autocompletar="current-password"
              [controle]="senha"
              [obrigatorio]="true"
            />
            <button
              type="button"
              class="btn primary"
              [disabled]="trabalhando()"
              (click)="autorizar()"
            >
              Assinar e autorizar
            </button>
          }
          @if (
            d.situacao === 'autorizado' && sessao.pode('estoque.recebimento_enderecar', 'alterar')
          ) {
            <h2>Endereçar</h2>
            @for (e of enderecamentos(); track e.item.id) {
              <div class="barra">
                <il-campo
                  [rotulo]="'Endereço de ' + e.item.material + ' · lote ' + e.item.lote"
                  tipo="lista"
                  [opcoes]="enderecos()"
                  [controle]="e.endereco"
                />
                <button type="button" class="btn" [disabled]="trabalhando()" (click)="enderecar(e)">
                  Endereçar
                </button>
              </div>
            } @empty {
              <p class="sub">Todos os itens já têm endereço.</p>
            }
          }
          @if (
            (d.situacao === 'registrado' || d.situacao === 'conferido') &&
            sessao.pode('estoque.recebimento', 'alterar')
          ) {
            <h2>Recusar</h2>
            <il-campo rotulo="Motivo da recusa" tipo="textolongo" [controle]="motivo" />
            <button type="button" class="btn" [disabled]="trabalhando()" (click)="recusar()">
              Recusar recebimento
            </button>
          }
        }
        @if (sessao.pode('estoque.recebimento', 'consultar_historico')) {
          <h2>Histórico</h2>
          <ol class="linha-do-tempo">
            @for (p of historico(); track $index) {
              <li>
                <strong>{{ p.em | date: 'dd/MM/yyyy HH:mm' }}</strong> ·
                {{ p.de ? rotulo(p.de) + ' → ' : '' }}{{ rotulo(p.para) }} · {{ p.quem
                }}{{ p.assinada ? ' · assinada' : '' }}
                @if (p.motivo) {
                  <br /><span class="sub">{{ p.motivo }}</span>
                }
              </li>
            }
          </ol>
        }
        <div class="acoes">
          <button type="button" class="btn" (click)="detalhe.set(null)">Fechar</button>
        </div>
      </il-janela>
    }
  `,
})
export class RecebimentoDeMaterial implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);

  protected readonly tamanho = TAMANHO;
  protected readonly situacoes = SITUACOES;
  protected readonly linhas = signal<Recebimento[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly novo = signal(false);
  protected readonly detalhe = signal<Recebimento | null>(null);
  protected readonly itens = signal<ItemVisto[]>([]);
  protected readonly historico = signal<Passo[]>([]);
  protected readonly conferencias = signal<Conferencia[]>([]);
  protected readonly enderecamentos = signal<Enderecamento[]>([]);
  protected readonly pedirCodigo = signal(false);

  protected readonly fornecedores = signal<OpcaoDeLista[]>([]);
  protected readonly fabricantes = signal<OpcaoDeLista[]>([]);
  protected readonly transportadoras = signal<OpcaoDeLista[]>([]);
  protected readonly materiais = signal<OpcaoDeLista[]>([]);
  protected readonly inspecoes = signal<OpcaoDeLista[]>([]);
  protected readonly enderecos = signal<OpcaoDeLista[]>([]);
  protected readonly itensNovos = signal<LinhaNova[]>([]);

  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly filtroSituacao = new FormControl('', { nonNullable: true });
  protected readonly fornecedor = new FormControl('', { nonNullable: true });
  protected readonly transportadora = new FormControl('', { nonNullable: true });
  protected readonly inspecao = new FormControl('', { nonNullable: true });
  protected readonly documento = new FormControl('', { nonNullable: true });
  protected readonly dataDocumento = new FormControl('', { nonNullable: true });
  protected readonly observacao = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly codigo = new FormControl('', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.busca.valueChanges.subscribe(() => {
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => void this.carregar(0), 300);
    });
    this.filtroSituacao.valueChanges.subscribe(() => void this.carregar(0));
    void this.carregar(0);
  }

  protected rotulo(s: string): string {
    return ROTULO[s] ?? s;
  }

  protected irParaPagina(pagina: number): void {
    void this.carregar(pagina);
  }

  private async carregar(pagina: number): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_recebimentos', {
        p_situacao: this.filtroSituacao.value || undefined,
        p_busca: this.busca.value.trim() || undefined,
        p_limite: TAMANHO,
        p_deslocamento: pagina * TAMANHO,
      });
      this.pagina.set(pagina);
      this.total.set(linhas[0]?.total ?? 0);
      this.linhas.set(
        linhas.map((l): Recebimento => ({
          id: l.id ?? '',
          numero: l.numero ?? '',
          situacao: l.situacao ?? '',
          versao: l.versao ?? 0,
          documento: l.documento_numero ?? '',
          fornecedor: l.fornecedor ?? '',
          placa: l.placa ?? '',
          itens: l.itens ?? 0,
          paradoHoras: l.parado_horas ?? 0,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  // ---- Novo recebimento
  private novaLinha(): LinhaNova {
    const c = (): FormControl<string> => new FormControl('', { nonNullable: true });
    return { material: c(), fabricante: c(), lote: c(), validade: c(), quantidade: c() };
  }

  private async opcoes(tabela: 'pessoas_juridicas', papel: string): Promise<OpcaoDeLista[]> {
    const pj = await this.consulta.linhas(tabela, 'id,razao_social,tipos', {
      onde: { situacao: 'ativo' },
      ordenarPor: 'razao_social',
    });
    return pj
      .filter((l) => Array.isArray(l['tipos']) && (l['tipos'] as string[]).includes(papel))
      .map((l) => ({ valor: l['id'] as string, rotulo: l['razao_social'] as string }));
  }

  protected async abrirNovo(): Promise<void> {
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    for (const c of [
      this.fornecedor,
      this.transportadora,
      this.inspecao,
      this.documento,
      this.dataDocumento,
      this.observacao,
    ])
      c.setValue('');
    this.itensNovos.set([this.novaLinha()]);
    try {
      this.fornecedores.set(await this.opcoes('pessoas_juridicas', 'fornecedor'));
      this.fabricantes.set(await this.opcoes('pessoas_juridicas', 'fabricante'));
      this.transportadoras.set(await this.opcoes('pessoas_juridicas', 'transportadora'));
      const mats = await this.consulta.linhas('materiais', 'id,codigo,descricao', {
        onde: { situacao: 'ativo' },
        ordenarPor: 'codigo',
      });
      this.materiais.set(
        mats.map((m) => ({
          valor: m['id'] as string,
          rotulo: `${m['codigo'] as string} · ${m['descricao'] as string}`,
        })),
      );
      const insp = await this.banco.rpc('listar_inspecoes_veiculo', {
        p_parecer: 'aprovado',
        p_limite: 100,
      });
      this.inspecoes.set(
        insp
          .filter((i) => i.utilizavel === true)
          .map((i) => ({ valor: i.id ?? '', rotulo: `${i.placa ?? ''} · ${i.condutor ?? ''}` })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
      return;
    }
    this.novo.set(true);
  }

  protected adicionarItem(): void {
    this.itensNovos.update((l) => [...l, this.novaLinha()]);
  }

  protected removerItem(i: number): void {
    this.itensNovos.update((l) => l.filter((_, k) => k !== i));
  }

  protected async registrar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('registrar_recebimento', {
        p_fornecedor: this.fornecedor.value,
        p_transportadora: (this.transportadora.value || null) as unknown as string,
        p_inspecao: this.inspecao.value,
        p_documento_numero: this.documento.value,
        p_documento_data: this.dataDocumento.value,
        p_observacao: (this.observacao.value || null) as unknown as string,
        p_itens: this.itensNovos().map((l) => ({
          material_id: l.material.value,
          fabricante_id: l.fabricante.value || null,
          lote_fabricante: l.lote.value,
          validade: l.validade.value || null,
          quantidade: l.quantidade.value.replace(',', '.'),
        })),
      });
      this.novo.set(false);
      this.aviso.set('Recebimento registrado. Agora ele aguarda a conferência.');
      await this.carregar(0);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Detalhe e passos
  protected async abrirDetalhe(r: Recebimento): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    this.pedirCodigo.set(false);
    this.senha.reset('');
    this.motivo.reset('');
    try {
      await this.recarregarDetalhe(r);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  private async recarregarDetalhe(r: Recebimento): Promise<void> {
    const itens = await this.banco.rpc('itens_do_recebimento', { p_recebimento: r.id });
    const vistos = itens.map((i): ItemVisto => ({
      id: i.item_id ?? '',
      ordem: i.ordem ?? 0,
      material: `${i.material_codigo ?? ''} · ${i.material_descricao ?? ''}`,
      exigeAnalise: i.exige_analise === true,
      lote: i.lote_fabricante ?? '',
      validade: i.validade,
      quantidade: i.quantidade ?? 0,
      quantidadeConferida: i.quantidade_conferida,
      justificativa: i.justificativa_divergencia,
      loteInterno: i.lote_numero,
      endereco: i.endereco,
      solicitacao: i.solicitacao_analise,
    }));
    this.itens.set(vistos);
    this.conferencias.set(
      vistos.map((item) => ({
        item,
        quantidade: new FormControl(String(item.quantidade), { nonNullable: true }),
        justificativa: new FormControl('', { nonNullable: true }),
      })),
    );
    if (r.situacao === 'autorizado') await this.carregarEnderecos();
    this.enderecamentos.set(
      vistos
        .filter((item) => !item.endereco)
        .map((item) => ({ item, endereco: new FormControl('', { nonNullable: true }) })),
    );
    if (this.sessao.pode('estoque.recebimento', 'consultar_historico')) {
      const h = await this.banco.rpc('historico_do_recebimento', { p_recebimento: r.id });
      this.historico.set(
        h.map((p): Passo => ({
          em: p.em ?? '',
          de: p.de,
          para: p.para ?? '',
          motivo: p.motivo,
          assinada: p.assinada === true,
          quem: p.quem ?? '',
        })),
      );
    }
    this.detalhe.set(r);
  }

  private async carregarEnderecos(): Promise<void> {
    try {
      const ends = await this.consulta.linhas(
        'enderecos_almoxarifado',
        'id,codigo,almoxarifado_id',
        { onde: { ativo: true } },
      );
      const alms = await this.consulta.linhas('almoxarifados', 'id,codigo,tipo', {
        onde: { ativo: true },
      });
      const mapa = new Map(
        alms.map((a) => [a['id'] as string, `${a['codigo'] as string} (${a['tipo'] as string})`]),
      );
      this.enderecos.set(
        ends
          .filter((e) => mapa.has(e['almoxarifado_id'] as string))
          .map((e) => ({
            valor: e['id'] as string,
            rotulo: `${mapa.get(e['almoxarifado_id'] as string) ?? ''} / ${e['codigo'] as string}`,
          })),
      );
    } catch {
      this.enderecos.set([]);
    }
  }

  /** Assina com a senha (significado do passo) e, só se a assinatura valer, executa o passo no banco. */
  private async comAssinatura(
    significado: 'revisor' | 'aprovador',
    passo: () => Promise<void>,
    mensagem: string,
  ): Promise<void> {
    const r = this.detalhe();
    if (!r || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const [ass] = await this.banco.rpc('assinar_registro', {
        p_tabela: 'recebimentos',
        p_registro_id: r.id,
        p_significado: significado,
        p_motivo:
          significado === 'revisor' ? 'Conferência do recebimento' : 'Autorização do recebimento',
        p_senha: this.senha.value,
      });
      this.senha.reset('');
      if (!ass?.ok) {
        this.erroDaJanela.set(ass?.mensagem ?? 'A assinatura não foi registrada.');
        return;
      }
      await passo();
      await this.depoisDoPasso(r, mensagem);
    } catch (e) {
      this.senha.reset('');
      const texto = mensagemDeErro(e);
      if (/duas etapas/i.test(texto)) {
        this.pedirCodigo.set(true);
      } else this.erroDaJanela.set(texto);
    } finally {
      this.trabalhando.set(false);
    }
  }

  private async depoisDoPasso(r: Recebimento, mensagem: string): Promise<void> {
    this.aviso.set(mensagem);
    await this.carregar(this.pagina());
    const atual = this.linhas().find((x) => x.id === r.id);
    if (atual) await this.recarregarDetalhe(atual);
    else this.detalhe.set(null);
  }

  protected async confirmarCodigo(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    const ok = await this.sessao.confirmarSegundaEtapa(this.codigo.value);
    this.trabalhando.set(false);
    this.codigo.reset('');
    if (ok) {
      this.pedirCodigo.set(false);
      this.erroDaJanela.set('Código confirmado. Digite a senha e confirme de novo.');
    } else {
      this.erroDaJanela.set(
        'Código incorreto ou duas etapas não configuradas. Veja Minha segurança.',
      );
    }
  }

  protected conferir(): Promise<void> {
    const r = this.detalhe();
    if (!r) return Promise.resolve();
    return this.comAssinatura(
      'revisor',
      async () => {
        await this.banco.rpc('conferir_recebimento', {
          p_recebimento: r.id,
          p_versao: r.versao,
          p_conferencias: this.conferencias().map((c) => ({
            item_id: c.item.id,
            quantidade_conferida: c.quantidade.value.replace(',', '.'),
            justificativa: c.justificativa.value,
          })),
        });
      },
      'Conferência assinada. Agora o recebimento aguarda a autorização.',
    );
  }

  protected autorizar(): Promise<void> {
    const r = this.detalhe();
    if (!r) return Promise.resolve();
    return this.comAssinatura(
      'aprovador',
      async () => {
        await this.banco.rpc('autorizar_recebimento', { p_recebimento: r.id, p_versao: r.versao });
      },
      'Recebimento autorizado e lotes criados. Agora falta endereçar.',
    );
  }

  protected async enderecar(e: Enderecamento): Promise<void> {
    const r = this.detalhe();
    if (!r || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('enderecar_item_recebimento', {
        p_item: e.item.id,
        p_endereco: e.endereco.value,
      });
      await this.depoisDoPasso(r, 'Item endereçado.');
    } catch (erro) {
      this.erroDaJanela.set(mensagemDeErro(erro));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async recusar(): Promise<void> {
    const r = this.detalhe();
    if (!r || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('recusar_recebimento', {
        p_recebimento: r.id,
        p_versao: r.versao,
        p_motivo: this.motivo.value,
      });
      this.detalhe.set(null);
      this.aviso.set('Recebimento recusado.');
      await this.carregar(this.pagina());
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
      const linhas = await this.banco.rpc('exportar_recebimentos', {
        p_situacao: this.filtroSituacao.value || undefined,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `recebimentos-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'numero', rotulo: 'Número' },
            { chave: 'documento', rotulo: 'Documento' },
            { chave: 'data_documento', rotulo: 'Data do documento' },
            { chave: 'fornecedor', rotulo: 'Fornecedor' },
            { chave: 'placa', rotulo: 'Placa' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'itens', rotulo: 'Itens' },
            { chave: 'registrado_em', rotulo: 'Registrado em' },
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
