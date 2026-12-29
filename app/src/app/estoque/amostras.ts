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

interface Amostra {
  id: string;
  numero: string;
  lote: string;
  material: string;
  tipo: string;
  categoria: string;
  saldo: number;
  unidade: string;
  endereco: string;
  dataLimite: string;
  diasRestantes: number;
  situacao: string;
  versao: number;
  pendentes: number;
}
interface Pedido {
  id: string;
  quantidade: number;
  motivo: string;
  justificativa: string;
  situacao: string;
  pedidoPor: string;
  decididoPor: string | null;
  motivoRecusa: string | null;
}
interface Movimento {
  em: string;
  tipo: string;
  quantidade: number;
  motivo: string | null;
  antecipada: boolean;
  assinada: boolean;
  quem: string;
  autorizadoPor: string | null;
}
interface Motivo {
  id: string;
  codigo: string;
  nome: string;
  ativo: boolean;
}

const TIPOS: readonly OpcaoDeLista[] = [
  { valor: 'retencao', rotulo: 'Retenção' },
  { valor: 'referencia', rotulo: 'Referência' },
];
const CATEGORIAS: readonly OpcaoDeLista[] = [
  { valor: 'produto_acabado', rotulo: 'Produto acabado (1 ano depois da validade)' },
  { valor: 'grande_volume', rotulo: 'Solução de grande volume ou hemodiálise (30 dias)' },
  { valor: 'materia_prima', rotulo: 'Matéria-prima (até a validade dela)' },
];
const SITUACOES: readonly OpcaoDeLista[] = [
  { valor: 'guardada', rotulo: 'Guardada' },
  { valor: 'encerrada', rotulo: 'Encerrada' },
];
const ROTULO_TIPO = new Map(TIPOS.map((t) => [t.valor, t.rotulo]));

/**
 * Amostras de retenção e referência (AR-AMO-01). A tela coleta e mostra; o banco calcula a data limite,
 * confere o prazo, a assinatura e a segunda pessoa em toda gravação.
 */
@Component({
  selector: 'il-amostras',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Amostras de retenção e referência</h1>
      @if (sessao.pode('estoque.amostras', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirNova()">Guardar amostra</button>
      }
      @if (sessao.pode('estoque.motivos_saida_amostra', 'consultar')) {
        <button type="button" class="btn" (click)="abrirMotivos()">Motivos de saída</button>
      }
      @if (sessao.pode('estoque.amostras', 'imprimir')) {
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
        Amostras que a Qualidade guarda de cada lote aprovado. Elas não contam como estoque e só
        saem depois do prazo de guarda; antes dele, só com justificativa e a assinatura de outra
        pessoa.
      </p>
      <div class="barra">
        <il-campo rotulo="Buscar (número, lote, material)" [controle]="busca" />
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="filtroSituacao" />
        <il-campo rotulo="Tipo" tipo="lista" [opcoes]="tipos" [controle]="filtroTipo" />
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
        <p class="msg" role="status">Nenhuma amostra encontrada.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Amostras guardadas
          </caption>
          <thead>
            <tr>
              <th scope="col">Número</th>
              <th scope="col">Lote</th>
              <th scope="col">Material</th>
              <th scope="col">Tipo</th>
              <th scope="col">Saldo</th>
              <th scope="col">Guardar até</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (a of linhas(); track a.id) {
              <tr>
                <td>{{ a.numero }}</td>
                <td>{{ a.lote }}</td>
                <td>{{ a.material }}</td>
                <td>{{ rotuloTipo(a.tipo) }}</td>
                <td>{{ a.saldo }} {{ a.unidade }}</td>
                <td>
                  {{ a.dataLimite | date: 'dd/MM/yyyy' }}
                  @if (a.situacao === 'guardada') {
                    <span class="sub">{{ restante(a) }}</span>
                  }
                </td>
                <td>
                  <span
                    class="pill"
                    [class.warn]="a.situacao === 'guardada' && a.diasRestantes <= 30"
                    >{{ a.situacao === 'guardada' ? 'Guardada' : 'Encerrada' }}</span
                  >
                  @if (a.pendentes > 0) {
                    <span class="sub">{{ a.pendentes }} pedido(s) de saída</span>
                  }
                </td>
                <td class="acoes">
                  <button type="button" class="btn" (click)="abrirDetalhe(a)">Abrir</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        <div class="barra">
          <span>{{ total() }} amostra(s)</span>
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

    @if (nova()) {
      <il-janela titulo="Guardar amostra" (fechar)="nova.set(false)">
        <il-campo
          rotulo="Lote aprovado"
          tipo="lista"
          [opcoes]="lotes()"
          [controle]="lote"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Tipo de amostra"
          tipo="lista"
          [opcoes]="tipos"
          [controle]="tipo"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Prazo de guarda"
          tipo="lista"
          [opcoes]="categorias"
          [controle]="categoria"
          [obrigatorio]="true"
        />
        <il-campo rotulo="Quantidade" modo="decimal" [controle]="quantidade" [obrigatorio]="true" />
        <il-campo
          rotulo="Endereço"
          tipo="lista"
          [opcoes]="enderecos()"
          [controle]="endereco"
          [obrigatorio]="true"
        />
        <il-campo rotulo="Observação" [controle]="observacao" [maximo]="200" />
        <p class="sub">
          A data limite de guarda é calculada pelo sistema; ela não pode ser digitada.
        </p>
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="guardar()">
            Guardar amostra
          </button>
          <button type="button" class="btn" (click)="nova.set(false)">Cancelar</button>
        </div>
      </il-janela>
    }

    @if (detalhe(); as d) {
      <il-janela [titulo]="'Amostra ' + d.numero" (fechar)="detalhe.set(null)">
        <p class="sub">
          {{ rotuloTipo(d.tipo) }} · lote {{ d.lote }} · {{ d.material }} · endereço
          {{ d.endereco }} · saldo {{ d.saldo }} {{ d.unidade }} · guardar até
          {{ d.dataLimite | date: 'dd/MM/yyyy' }}
        </p>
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
          @if (pedidos().length > 0) {
            <h2>Pedidos de saída antes do prazo</h2>
            <ul>
              @for (p of pedidos(); track p.id) {
                <li>
                  {{ p.quantidade }} · {{ p.motivo }} · {{ p.pedidoPor }} · {{ p.justificativa }} ·
                  <strong>{{ rotuloPedido(p.situacao) }}</strong
                  >{{ p.decididoPor ? ' por ' + p.decididoPor : ''
                  }}{{ p.motivoRecusa ? ' (' + p.motivoRecusa + ')' : '' }}
                  @if (
                    p.situacao === 'pendente' &&
                    sessao.pode('estoque.amostras_autorizar', 'alterar')
                  ) {
                    <button
                      type="button"
                      class="btn"
                      [disabled]="trabalhando()"
                      (click)="autorizarPedido(p)"
                    >
                      Assinar e autorizar
                    </button>
                    <button
                      type="button"
                      class="btn"
                      [disabled]="trabalhando()"
                      (click)="recusarPedido(p)"
                    >
                      Recusar
                    </button>
                  }
                </li>
              }
            </ul>
            @if (
              pedidos().some((p) => p.situacao === 'pendente') &&
              sessao.pode('estoque.amostras_autorizar', 'alterar')
            ) {
              <il-campo
                rotulo="Sua senha (assinatura da autorização)"
                tipo="password"
                autocompletar="current-password"
                [controle]="senha"
              />
              <il-campo rotulo="Motivo da recusa (se for recusar)" [controle]="motivoRecusa" />
            }
          }
          @if (d.situacao === 'guardada' && sessao.pode('estoque.amostras', 'alterar')) {
            <h2>{{ d.diasRestantes < 0 ? 'Dar saída' : 'Pedir saída antes do prazo' }}</h2>
            <il-campo
              rotulo="Quantidade"
              modo="decimal"
              [controle]="qtdSaida"
              [obrigatorio]="true"
            />
            <il-campo
              rotulo="Motivo"
              tipo="lista"
              [opcoes]="motivosAtivos()"
              [controle]="motivoSaida"
              [obrigatorio]="true"
            />
            @if (d.diasRestantes < 0) {
              <il-campo
                rotulo="Sua senha (assinatura da saída)"
                tipo="password"
                autocompletar="current-password"
                [controle]="senhaSaida"
                [obrigatorio]="true"
              />
              <button
                type="button"
                class="btn primary"
                [disabled]="trabalhando()"
                (click)="darSaida()"
              >
                Assinar e dar saída
              </button>
            } @else {
              <il-campo
                rotulo="Justificativa"
                tipo="textolongo"
                [controle]="justificativa"
                [obrigatorio]="true"
              />
              <p class="sub">
                Outra pessoa da Qualidade precisa assinar a autorização para a amostra sair.
              </p>
              <button
                type="button"
                class="btn primary"
                [disabled]="trabalhando()"
                (click)="pedirSaida()"
              >
                Pedir saída antecipada
              </button>
            }
          }
        }
        @if (sessao.pode('estoque.amostras', 'consultar_historico')) {
          <h2>Histórico</h2>
          <ol class="linha-do-tempo">
            @for (m of historico(); track $index) {
              <li>
                <strong>{{ m.em | date: 'dd/MM/yyyy HH:mm' }}</strong> ·
                {{ m.tipo === 'entrada' ? 'Guardada' : 'Saída' }} · {{ m.quantidade
                }}{{ m.motivo ? ' · ' + m.motivo : '' }} · {{ m.quem
                }}{{ m.antecipada ? ' · antes do prazo, autorizada por ' + m.autorizadoPor : ''
                }}{{ m.assinada ? ' · assinada' : '' }}
              </li>
            }
          </ol>
        }
        <div class="acoes">
          <button type="button" class="btn" (click)="detalhe.set(null)">Fechar</button>
        </div>
      </il-janela>
    }

    @if (verMotivos()) {
      <il-janela titulo="Motivos de saída de amostra" (fechar)="verMotivos.set(false)">
        <table class="tabela">
          <caption class="visually-hidden">
            Motivos de saída
          </caption>
          <thead>
            <tr>
              <th scope="col">Código</th>
              <th scope="col">Nome</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (m of motivos(); track m.id) {
              <tr>
                <td>{{ m.codigo }}</td>
                <td>{{ m.nome }}</td>
                <td>{{ m.ativo ? 'Ativo' : 'Inativo' }}</td>
                <td class="acoes">
                  @if (sessao.pode('estoque.motivos_saida_amostra', 'alterar')) {
                    <button type="button" class="btn" (click)="alternarMotivo(m)">
                      {{ m.ativo ? 'Inativar' : 'Reativar' }}
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="4">Nenhum motivo cadastrado.</td>
              </tr>
            }
          </tbody>
        </table>
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        @if (sessao.pode('estoque.motivos_saida_amostra', 'incluir')) {
          <h2>Novo motivo</h2>
          <il-campo rotulo="Código" [controle]="novoCodigo" [obrigatorio]="true" [maximo]="20" />
          <il-campo rotulo="Nome" [controle]="novoNome" [obrigatorio]="true" [maximo]="80" />
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="criarMotivo()"
          >
            Cadastrar motivo
          </button>
        }
        <div class="acoes">
          <button type="button" class="btn" (click)="verMotivos.set(false)">Fechar</button>
        </div>
      </il-janela>
    }
  `,
})
export class Amostras implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);

  protected readonly tamanho = TAMANHO;
  protected readonly tipos = TIPOS;
  protected readonly categorias = CATEGORIAS;
  protected readonly situacoes = SITUACOES;
  protected readonly linhas = signal<Amostra[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly nova = signal(false);
  protected readonly verMotivos = signal(false);
  protected readonly detalhe = signal<Amostra | null>(null);
  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly historico = signal<Movimento[]>([]);
  protected readonly pedirCodigo = signal(false);
  protected readonly motivos = signal<Motivo[]>([]);
  protected readonly lotes = signal<OpcaoDeLista[]>([]);
  protected readonly enderecos = signal<OpcaoDeLista[]>([]);

  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly filtroSituacao = new FormControl('guardada', { nonNullable: true });
  protected readonly filtroTipo = new FormControl('', { nonNullable: true });
  protected readonly lote = new FormControl('', { nonNullable: true });
  protected readonly tipo = new FormControl('retencao', { nonNullable: true });
  protected readonly categoria = new FormControl('materia_prima', { nonNullable: true });
  protected readonly quantidade = new FormControl('', { nonNullable: true });
  protected readonly endereco = new FormControl('', { nonNullable: true });
  protected readonly observacao = new FormControl('', { nonNullable: true });
  protected readonly qtdSaida = new FormControl('', { nonNullable: true });
  protected readonly motivoSaida = new FormControl('', { nonNullable: true });
  protected readonly justificativa = new FormControl('', { nonNullable: true });
  protected readonly senhaSaida = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly motivoRecusa = new FormControl('', { nonNullable: true });
  protected readonly codigo = new FormControl('', { nonNullable: true });
  protected readonly novoCodigo = new FormControl('', { nonNullable: true });
  protected readonly novoNome = new FormControl('', { nonNullable: true });
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.busca.valueChanges.subscribe(() => {
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => void this.carregar(0), 300);
    });
    this.filtroSituacao.valueChanges.subscribe(() => void this.carregar(0));
    this.filtroTipo.valueChanges.subscribe(() => void this.carregar(0));
    void this.carregar(0);
  }

  protected rotuloTipo(t: string): string {
    return ROTULO_TIPO.get(t) ?? t;
  }

  protected rotuloPedido(s: string): string {
    return s === 'pendente'
      ? 'aguardando autorização'
      : s === 'autorizado'
        ? 'autorizado'
        : 'recusado';
  }

  protected restante(a: Amostra): string {
    if (a.diasRestantes < 0) return 'prazo terminado';
    return a.diasRestantes === 0 ? 'termina hoje' : `faltam ${a.diasRestantes} dia(s)`;
  }

  protected motivosAtivos(): OpcaoDeLista[] {
    return this.motivos()
      .filter((m) => m.ativo)
      .map((m) => ({ valor: m.id, rotulo: `${m.codigo} · ${m.nome}` }));
  }

  protected irParaPagina(pagina: number): void {
    void this.carregar(pagina);
  }

  private async carregar(pagina: number): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_amostras', {
        p_situacao: this.filtroSituacao.value || undefined,
        p_tipo: this.filtroTipo.value || undefined,
        p_busca: this.busca.value.trim() || undefined,
        p_limite: TAMANHO,
        p_deslocamento: pagina * TAMANHO,
      });
      this.pagina.set(pagina);
      this.total.set(linhas[0]?.total ?? 0);
      this.linhas.set(
        linhas.map((l): Amostra => ({
          id: l.id ?? '',
          numero: l.numero ?? '',
          lote: l.lote_numero ?? '',
          material: l.material ?? '',
          tipo: l.tipo ?? '',
          categoria: l.categoria ?? '',
          saldo: l.saldo ?? 0,
          unidade: l.unidade ?? '',
          endereco: l.endereco ?? '',
          dataLimite: l.data_limite ?? '',
          diasRestantes: l.dias_restantes ?? 0,
          situacao: l.situacao ?? '',
          versao: l.versao ?? 0,
          pendentes: l.pedidos_pendentes ?? 0,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  // ---- Motivos de saída
  private async carregarMotivos(): Promise<void> {
    const m = await this.banco.rpc('listar_motivos_saida_amostra', { p_somente_ativos: false });
    this.motivos.set(
      m.map((x): Motivo => ({
        id: x.id ?? '',
        codigo: x.codigo ?? '',
        nome: x.nome ?? '',
        ativo: x.ativo === true,
      })),
    );
  }

  protected async abrirMotivos(): Promise<void> {
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    try {
      await this.carregarMotivos();
      this.verMotivos.set(true);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  protected async criarMotivo(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('salvar_motivo_saida_amostra', {
        p_id: null as unknown as string,
        p_codigo: this.novoCodigo.value,
        p_nome: this.novoNome.value,
        p_ativo: true,
      });
      this.novoCodigo.reset('');
      this.novoNome.reset('');
      await this.carregarMotivos();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async alternarMotivo(m: Motivo): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('salvar_motivo_saida_amostra', {
        p_id: m.id,
        p_codigo: m.codigo,
        p_nome: m.nome,
        p_ativo: !m.ativo,
        p_motivo: m.ativo ? 'Motivo inativado pela tela' : 'Motivo reativado pela tela',
      });
      await this.carregarMotivos();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Guardar
  protected async abrirNova(): Promise<void> {
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    this.tipo.setValue('retencao');
    this.categoria.setValue('materia_prima');
    for (const c of [this.lote, this.quantidade, this.endereco, this.observacao]) c.setValue('');
    try {
      const lotes = await this.consulta.linhas(
        'lotes',
        'id,numero_interno,lote_fabricante,situacao',
        {
          onde: { situacao: 'aprovado' },
          ordenarPor: 'numero_interno',
        },
      );
      this.lotes.set(
        lotes.map((l) => ({
          valor: l['id'] as string,
          rotulo: `${l['numero_interno'] as string} · ${l['lote_fabricante'] as string}`,
        })),
      );
      const alms = await this.consulta.linhas('almoxarifados', 'id,codigo,tipo', {
        onde: { ativo: true },
      });
      const mapa = new Map(
        alms
          .filter((a) => a['tipo'] === 'amostra' || a['tipo'] === 'geral')
          .map((a) => [a['id'] as string, a['codigo'] as string]),
      );
      const ends = await this.consulta.linhas(
        'enderecos_almoxarifado',
        'id,codigo,almoxarifado_id',
        { onde: { ativo: true } },
      );
      this.enderecos.set(
        ends
          .filter((e) => mapa.has(e['almoxarifado_id'] as string))
          .map((e) => ({
            valor: e['id'] as string,
            rotulo: `${mapa.get(e['almoxarifado_id'] as string) ?? ''} / ${e['codigo'] as string}`,
          })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
      return;
    }
    this.nova.set(true);
  }

  protected async guardar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('guardar_amostra', {
        p_lote: this.lote.value,
        p_tipo: this.tipo.value,
        p_categoria: this.categoria.value,
        p_quantidade: Number(this.quantidade.value.replace(',', '.')),
        p_endereco: this.endereco.value,
        p_observacao: this.observacao.value || undefined,
      });
      this.nova.set(false);
      this.aviso.set('Amostra guardada. A data limite foi calculada pelo sistema.');
      await this.carregar(0);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Detalhe e saídas
  protected async abrirDetalhe(a: Amostra): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    this.pedirCodigo.set(false);
    for (const c of [
      this.qtdSaida,
      this.motivoSaida,
      this.justificativa,
      this.senhaSaida,
      this.senha,
      this.motivoRecusa,
    ])
      c.reset('');
    try {
      if (this.sessao.pode('estoque.amostras', 'alterar')) await this.carregarMotivos();
      await this.recarregarDetalhe(a);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  private async recarregarDetalhe(a: Amostra): Promise<void> {
    const p = await this.banco.rpc('pedidos_da_amostra', { p_amostra: a.id });
    this.pedidos.set(
      p.map((x): Pedido => ({
        id: x.id ?? '',
        quantidade: x.quantidade ?? 0,
        motivo: x.motivo ?? '',
        justificativa: x.justificativa ?? '',
        situacao: x.situacao ?? '',
        pedidoPor: x.pedido_por ?? '',
        decididoPor: x.decidido_por,
        motivoRecusa: x.motivo_recusa,
      })),
    );
    if (this.sessao.pode('estoque.amostras', 'consultar_historico')) {
      const h = await this.banco.rpc('historico_da_amostra', { p_amostra: a.id });
      this.historico.set(
        h.map((x): Movimento => ({
          em: x.em ?? '',
          tipo: x.tipo ?? '',
          quantidade: x.quantidade ?? 0,
          motivo: x.motivo,
          antecipada: x.antecipada === true,
          assinada: x.assinada === true,
          quem: x.quem ?? '',
          autorizadoPor: x.autorizado_por,
        })),
      );
    }
    this.detalhe.set(a);
  }

  private async depoisDoPasso(a: Amostra, mensagem: string): Promise<void> {
    this.aviso.set(mensagem);
    await this.carregar(this.pagina());
    const atual = this.linhas().find((x) => x.id === a.id);
    if (atual) {
      for (const c of [
        this.qtdSaida,
        this.motivoSaida,
        this.justificativa,
        this.senhaSaida,
        this.senha,
        this.motivoRecusa,
      ])
        c.reset('');
      await this.recarregarDetalhe(atual);
    } else {
      this.detalhe.set(null);
    }
  }

  /** Assina e devolve a mensagem de erro, ou null quando a assinatura foi registrada. */
  private async assinar(
    tabela: string,
    id: string,
    significado: string,
    senha: string,
  ): Promise<string | null> {
    try {
      const [ass] = await this.banco.rpc('assinar_registro', {
        p_tabela: tabela,
        p_registro_id: id,
        p_significado: significado,
        p_motivo: 'Assinatura de movimentação de amostra',
        p_senha: senha,
      });
      return ass?.ok ? null : (ass?.mensagem ?? 'A assinatura não foi registrada.');
    } catch (e) {
      const texto = mensagemDeErro(e);
      if (/duas etapas/i.test(texto)) this.pedirCodigo.set(true);
      return texto;
    }
  }

  protected async darSaida(): Promise<void> {
    const a = this.detalhe();
    if (!a || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    const falha = await this.assinar('amostras', a.id, 'autor', this.senhaSaida.value);
    this.senhaSaida.reset('');
    if (falha) {
      this.erroDaJanela.set(falha);
      this.trabalhando.set(false);
      return;
    }
    try {
      await this.banco.rpc('dar_saida_amostra', {
        p_amostra: a.id,
        p_versao: a.versao,
        p_quantidade: Number(this.qtdSaida.value.replace(',', '.')),
        p_motivo: this.motivoSaida.value,
      });
      await this.depoisDoPasso(a, 'Saída registrada.');
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async pedirSaida(): Promise<void> {
    const a = this.detalhe();
    if (!a || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('pedir_saida_antecipada', {
        p_amostra: a.id,
        p_versao: a.versao,
        p_quantidade: Number(this.qtdSaida.value.replace(',', '.')),
        p_motivo: this.motivoSaida.value,
        p_justificativa: this.justificativa.value,
      });
      await this.depoisDoPasso(
        a,
        'Pedido registrado. Agora outra pessoa da Qualidade precisa autorizar.',
      );
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async autorizarPedido(p: Pedido): Promise<void> {
    const a = this.detalhe();
    if (!a || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    const falha = await this.assinar('amostra_pedidos', p.id, 'aprovador', this.senha.value);
    this.senha.reset('');
    if (falha) {
      this.erroDaJanela.set(falha);
      this.trabalhando.set(false);
      return;
    }
    try {
      await this.banco.rpc('autorizar_saida_antecipada', { p_pedido: p.id });
      await this.depoisDoPasso(a, 'Saída antecipada autorizada e registrada.');
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async recusarPedido(p: Pedido): Promise<void> {
    const a = this.detalhe();
    if (!a || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('recusar_saida_antecipada', {
        p_pedido: p.id,
        p_motivo: this.motivoRecusa.value,
      });
      await this.depoisDoPasso(a, 'Pedido recusado.');
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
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

  protected async exportar(): Promise<void> {
    if (this.exportando()) return;
    this.exportando.set(true);
    this.erro.set(null);
    this.aviso.set(null);
    try {
      const linhas = await this.banco.rpc('exportar_amostras', {
        p_situacao: this.filtroSituacao.value || undefined,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `amostras-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'numero', rotulo: 'Número' },
            { chave: 'lote', rotulo: 'Lote' },
            { chave: 'material', rotulo: 'Material' },
            { chave: 'tipo', rotulo: 'Tipo' },
            { chave: 'saldo', rotulo: 'Saldo' },
            { chave: 'endereco', rotulo: 'Endereço' },
            { chave: 'data_limite', rotulo: 'Guardar até' },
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
