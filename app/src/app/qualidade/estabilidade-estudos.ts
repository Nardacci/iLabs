import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { baixarArquivo, gerarCsv } from '../compartilhado/dados/csv';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

interface Estudo {
  id: string;
  numero: string;
  situacao: string;
  versao: number;
  lote: string;
  material: string;
  protocolo: string;
  tipoEstudo: string;
  inicio: string;
  tempos: number;
  concluidos: number;
  proxima: string | null;
}
interface Resultado {
  id: string;
  ordem: number;
  ensaio: string;
  tipo: string;
  minimo: number | null;
  maximo: number | null;
  numero: number | null;
  conforme: boolean | null;
  classificacao: string | null;
}
interface Tempo {
  id: string;
  ordem: number;
  dias: number;
  prevista: string;
  situacao: string;
  resultados: Resultado[];
}
interface Ficha {
  id: string;
  numero: string;
  situacao: string;
  versao: number;
  lote: string;
  material: string;
  protocolo: string;
  condicao: string;
  conclusao: string | null;
  resultadoFinal: string | null;
  tempos: Tempo[];
}
interface LoteOferta {
  loteId: string;
  protocoloId: string;
  rotulo: string;
}
type Acao = 'gerar' | 'concluir_tempo' | 'liberar' | 'interromper' | 'concluir_estudo';

const SITUACOES: readonly OpcaoDeLista[] = [
  { valor: 'em_andamento', rotulo: 'Em andamento' },
  { valor: 'retido', rotulo: 'Retido' },
  { valor: 'concluido', rotulo: 'Concluído' },
  { valor: 'interrompido', rotulo: 'Interrompido' },
];
const ROTULO_SITUACAO = new Map<string, string>([
  ...SITUACOES.map((o): [string, string] => [o.valor, o.rotulo]),
  ['pendente', 'Pendente'],
  ['conforme', 'Conforme'],
  ['fora_especificacao', 'Fora da especificação'],
]);
const TITULOS: Record<Acao, string> = {
  gerar: 'Gerar a coleta do tempo',
  concluir_tempo: 'Concluir o tempo',
  liberar: 'Liberar o estudo retido',
  interromper: 'Interromper o estudo',
  concluir_estudo: 'Concluir o estudo',
};
const PEDE_ASSINATURA: readonly Acao[] = [
  'concluir_tempo',
  'liberar',
  'interromper',
  'concluir_estudo',
];
const RESULTADOS_FINAIS: readonly OpcaoDeLista[] = [
  { valor: 'aprovado', rotulo: 'Aprovado' },
  { valor: 'reprovado', rotulo: 'Reprovado' },
];
const VALORES_CONFORME: readonly OpcaoDeLista[] = [
  { valor: 'conforme', rotulo: 'Conforme' },
  { valor: 'nao_conforme', rotulo: 'Não conforme' },
];

/**
 * Estudos de estabilidade (AR-ETB-01). O front só coleta e apresenta: a ordem dos tempos, a janela de coleta, a
 * classificação do resultado, a retenção, a segregação de funções e a assinatura são conferidas pelo banco.
 */
@Component({
  selector: 'il-estabilidade-estudos',
  imports: [ReactiveFormsModule, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Estudos de estabilidade</h1>
      @if (sessao.pode('qualidade.estabilidade', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirNovo()">Abrir estudo</button>
      }
      @if (sessao.pode('qualidade.estabilidade', 'imprimir')) {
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
    @if (aviso(); as msg) {
      <p class="msg ok" role="status">{{ msg }}</p>
    }
    @if (erro(); as msg) {
      <p class="msg bad" role="alert">{{ msg }}</p>
    }
    <section class="panel">
      <p class="sub">
        Cada estudo acompanha um lote liberado de produto acabado, nos tempos do protocolo vigente.
        Resultado fora da especificação retém o estudo até a investigação assinada.
      </p>
      <div class="filtros">
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="filtroSituacao" />
        <il-campo rotulo="Buscar" [controle]="busca" />
      </div>
      @if (linhas().length === 0) {
        <p class="msg" role="status">Nenhum estudo.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Estudos de estabilidade
          </caption>
          <thead>
            <tr>
              <th scope="col">Estudo</th>
              <th scope="col">Lote</th>
              <th scope="col">Material</th>
              <th scope="col">Protocolo</th>
              <th scope="col">Andamento</th>
              <th scope="col">Próximo tempo</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (e of linhas(); track e.id) {
              <tr>
                <td>{{ e.numero }}</td>
                <td>{{ e.lote }}</td>
                <td>{{ e.material }}</td>
                <td>{{ e.protocolo }}</td>
                <td>{{ e.concluidos }} de {{ e.tempos }}</td>
                <td>{{ e.proxima ?? '—' }}</td>
                <td>
                  <span class="pill">{{ rotulo(e.situacao) }}</span>
                </td>
                <td class="acoes">
                  <button type="button" class="btn" (click)="abrirFicha(e.id)">Abrir</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>

    @if (novoAberto()) {
      <il-janela titulo="Abrir estudo" (fechar)="novoAberto.set(false)">
        <il-campo
          rotulo="Lote liberado e protocolo"
          tipo="lista"
          [opcoes]="lotesOpcoes()"
          [controle]="loteEscolhido"
          [obrigatorio]="true"
        />
        <il-campo rotulo="Câmara" tipo="lista" [opcoes]="camaras()" [controle]="camara" />
        <il-campo
          rotulo="Quantidade reservada"
          tipo="number"
          [controle]="quantidade"
          [obrigatorio]="true"
        />
        <il-campo rotulo="Data de início" tipo="date" [controle]="inicio" [obrigatorio]="true" />
        @if (erroDaJanela(); as msg) {
          <p class="msg bad" role="alert">{{ msg }}</p>
        }
        <div class="acoes">
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="abrirEstudo()"
          >
            Abrir estudo
          </button>
          <button type="button" class="btn" (click)="novoAberto.set(false)">Cancelar</button>
        </div>
      </il-janela>
    }

    @if (ficha(); as f) {
      <il-janela [titulo]="'Estudo ' + f.numero" (fechar)="ficha.set(null)">
        <p class="sub">
          {{ f.material }} · lote {{ f.lote }} · protocolo {{ f.protocolo }} · {{ f.condicao }} ·
          <span class="pill">{{ rotulo(f.situacao) }}</span>
        </p>
        @if (f.resultadoFinal) {
          <p>Resultado final: {{ f.resultadoFinal }}. {{ f.conclusao }}</p>
        }
        @if (aviso(); as msg) {
          <p class="msg ok" role="status">{{ msg }}</p>
        }
        @if (erroDaJanela(); as msg) {
          <p class="msg bad" role="alert">{{ msg }}</p>
        }
        @for (t of f.tempos; track t.id) {
          <section class="panel">
            <h3>
              Tempo {{ t.ordem }} · {{ t.dias }} dias · previsto {{ t.prevista }} ·
              <span class="pill">{{ rotulo(t.situacao) }}</span>
            </h3>
            @if (t.resultados.length > 0) {
              <table class="tabela">
                <caption class="visually-hidden">
                  Resultados do tempo
                  {{
                    t.ordem
                  }}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Ensaio</th>
                    <th scope="col">Limite</th>
                    <th scope="col">Resultado</th>
                    <th scope="col">Avaliação</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of t.resultados; track r.id) {
                    <tr>
                      <td>{{ r.ensaio }}</td>
                      <td>{{ limite(r) }}</td>
                      <td>
                        @if (
                          t.situacao === 'em_andamento' &&
                          f.situacao === 'em_andamento' &&
                          sessao.pode('qualidade.estabilidade', 'alterar')
                        ) {
                          @if (r.tipo === 'faixa') {
                            <il-campo
                              [rotulo]="'Resultado de ' + r.ensaio"
                              [controle]="valor(r.id)"
                            />
                          } @else {
                            <il-campo
                              [rotulo]="'Resultado de ' + r.ensaio"
                              tipo="lista"
                              [opcoes]="valoresConforme"
                              [controle]="valor(r.id)"
                            />
                          }
                          <button
                            type="button"
                            class="btn"
                            [disabled]="trabalhando()"
                            (click)="gravarResultado(f, r)"
                          >
                            Gravar
                          </button>
                        } @else {
                          {{ textoDoResultado(r) }}
                        }
                      </td>
                      <td>
                        {{
                          r.classificacao === 'fora'
                            ? 'Fora'
                            : r.classificacao === 'dentro'
                              ? 'Dentro'
                              : '—'
                        }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            }
            <div class="acoes">
              @if (
                t.situacao === 'pendente' &&
                f.situacao === 'em_andamento' &&
                sessao.pode('qualidade.estabilidade', 'alterar')
              ) {
                <button type="button" class="btn" (click)="pedir('gerar', t)">Gerar coleta</button>
              }
              @if (
                t.situacao === 'em_andamento' &&
                f.situacao === 'em_andamento' &&
                sessao.pode('qualidade.estabilidade_aprovar', 'alterar')
              ) {
                <button type="button" class="btn primary" (click)="pedir('concluir_tempo', t)">
                  Concluir tempo
                </button>
              }
            </div>
          </section>
        }
        <div class="acoes">
          @if (
            f.situacao === 'retido' && sessao.pode('qualidade.estabilidade_aprovar', 'alterar')
          ) {
            <button type="button" class="btn primary" (click)="pedir('liberar', null)">
              Liberar estudo retido
            </button>
          }
          @if (
            (f.situacao === 'em_andamento' || f.situacao === 'retido') &&
            sessao.pode('qualidade.estabilidade', 'alterar')
          ) {
            <button type="button" class="btn" (click)="pedir('interromper', null)">
              Interromper estudo
            </button>
          }
          @if (
            f.situacao === 'em_andamento' &&
            sessao.pode('qualidade.estabilidade_aprovar', 'alterar')
          ) {
            <button type="button" class="btn primary" (click)="pedir('concluir_estudo', null)">
              Concluir estudo
            </button>
          }
        </div>
        @if (historico().length > 0) {
          <h3>Histórico</h3>
          <ul>
            @for (h of historico(); track $index) {
              <li>
                {{ h.em }} · {{ h.quem }} · {{ h.passo }}
                @if (h.motivo) {
                  · {{ h.motivo }}
                }
                @if (h.assinado) {
                  · assinado
                }
              </li>
            }
          </ul>
        }
      </il-janela>
    }

    @if (acao(); as a) {
      <il-janela [titulo]="titulo(a.tipo)" (fechar)="acao.set(null)">
        @if (a.tipo === 'gerar') {
          <il-campo
            rotulo="Justificativa do atraso (só se o tempo já passou da data prevista)"
            tipo="textolongo"
            [controle]="texto"
          />
        }
        @if (a.tipo === 'liberar') {
          <il-campo
            rotulo="Investigação do resultado fora da especificação"
            tipo="textolongo"
            [controle]="texto"
            [obrigatorio]="true"
          />
        }
        @if (a.tipo === 'interromper') {
          <il-campo
            rotulo="Motivo da interrupção"
            tipo="textolongo"
            [controle]="texto"
            [obrigatorio]="true"
          />
        }
        @if (a.tipo === 'concluir_estudo') {
          <il-campo
            rotulo="Resultado final"
            tipo="lista"
            [opcoes]="resultadosFinais"
            [controle]="resultadoFinal"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Temperatura medida (°C)"
            tipo="number"
            [controle]="temperatura"
            [obrigatorio]="true"
          />
          <il-campo rotulo="Conclusão" tipo="textolongo" [controle]="texto" [obrigatorio]="true" />
        }
        @if (erroDaJanela(); as msg) {
          <p class="msg bad" role="alert">{{ msg }}</p>
        }
        @if (pedeAssinatura(a.tipo)) {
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
            <il-campo
              rotulo="Sua senha (assinatura do aprovador)"
              tipo="password"
              autocompletar="current-password"
              [controle]="senha"
            />
            <div class="acoes">
              <button
                type="button"
                class="btn primary"
                [disabled]="trabalhando()"
                (click)="confirmar()"
              >
                Assinar e confirmar
              </button>
              <button type="button" class="btn" (click)="acao.set(null)">Cancelar</button>
            </div>
          }
        } @else {
          <div class="acoes">
            <button
              type="button"
              class="btn primary"
              [disabled]="trabalhando()"
              (click)="confirmar()"
            >
              Confirmar
            </button>
            <button type="button" class="btn" (click)="acao.set(null)">Cancelar</button>
          </div>
        }
      </il-janela>
    }
  `,
})
export class EstabilidadeEstudos implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);

  protected readonly situacoes = SITUACOES;
  protected readonly resultadosFinais = RESULTADOS_FINAIS;
  protected readonly valoresConforme = VALORES_CONFORME;
  protected readonly filtroSituacao = new FormControl('', { nonNullable: true });
  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly linhas = signal<Estudo[]>([]);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erro = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);

  protected readonly novoAberto = signal(false);
  protected readonly lotes = signal<LoteOferta[]>([]);
  protected readonly lotesOpcoes = signal<OpcaoDeLista[]>([]);
  protected readonly camaras = signal<OpcaoDeLista[]>([]);
  protected readonly loteEscolhido = new FormControl('', { nonNullable: true });
  protected readonly camara = new FormControl('', { nonNullable: true });
  protected readonly quantidade = new FormControl('', { nonNullable: true });
  protected readonly inicio = new FormControl('', { nonNullable: true });

  protected readonly ficha = signal<Ficha | null>(null);
  protected readonly historico = signal<
    { em: string; quem: string; passo: string; motivo: string | null; assinado: boolean }[]
  >([]);
  protected readonly acao = signal<{ tipo: Acao; tempo: Tempo | null } | null>(null);
  protected readonly pedirCodigo = signal(false);
  protected readonly texto = new FormControl('', { nonNullable: true });
  protected readonly resultadoFinal = new FormControl('', { nonNullable: true });
  protected readonly temperatura = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly codigo = new FormControl('', { nonNullable: true });
  private readonly valores = new Map<string, FormControl<string>>();
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.filtroSituacao.valueChanges.subscribe(() => void this.carregar());
    this.busca.valueChanges.subscribe(() => {
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => void this.carregar(), 300);
    });
    void this.carregar();
  }

  protected rotulo(s: string): string {
    return ROTULO_SITUACAO.get(s) ?? s;
  }
  protected titulo(a: Acao): string {
    return TITULOS[a];
  }
  protected pedeAssinatura(a: Acao): boolean {
    return PEDE_ASSINATURA.includes(a);
  }
  protected limite(r: Resultado): string {
    if (r.tipo === 'conforme') return 'Conforme';
    if (r.minimo !== null && r.maximo !== null) return `${r.minimo} a ${r.maximo}`;
    return r.minimo !== null ? `mínimo ${r.minimo}` : `máximo ${r.maximo}`;
  }
  protected textoDoResultado(r: Resultado): string {
    if (r.numero !== null) return String(r.numero);
    if (r.conforme === null) return '—';
    return r.conforme ? 'Conforme' : 'Não conforme';
  }
  protected valor(id: string): FormControl<string> {
    let c = this.valores.get(id);
    if (!c) {
      c = new FormControl('', { nonNullable: true });
      this.valores.set(id, c);
    }
    return c;
  }

  private async carregar(): Promise<void> {
    this.erro.set(null);
    try {
      const lista = await this.banco.rpc('listar_estudos', {
        p_situacao: this.filtroSituacao.value || undefined,
        p_busca: this.busca.value.trim() || undefined,
      });
      this.linhas.set(
        lista.map((e): Estudo => ({
          id: e.id ?? '',
          numero: e.numero ?? '',
          situacao: e.situacao ?? '',
          versao: e.versao ?? 0,
          lote: e.lote ?? '',
          material: e.material ?? '',
          protocolo: e.protocolo ?? '',
          tipoEstudo: e.tipo_estudo ?? '',
          inicio: e.data_inicio ?? '',
          tempos: e.tempos ?? 0,
          concluidos: e.concluidos ?? 0,
          proxima: e.proxima_data,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  // ---- Abrir estudo
  protected async abrirNovo(): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    for (const c of [this.loteEscolhido, this.camara, this.quantidade, this.inicio]) c.reset('');
    try {
      const l = await this.banco.rpc('lotes_para_estudo');
      this.lotes.set(
        l.map((x): LoteOferta => ({
          loteId: x.lote_id ?? '',
          protocoloId: x.protocolo_id ?? '',
          rotulo: `${x.lote ?? ''} · ${x.material ?? ''} · ${x.protocolo ?? ''}`,
        })),
      );
      this.lotesOpcoes.set(
        this.lotes().map((x) => ({ valor: `${x.loteId}|${x.protocoloId}`, rotulo: x.rotulo })),
      );
      const bens = await this.consulta.linhas('bens', 'id,codigo,descricao', {
        onde: { situacao: 'ativo' },
        ordenarPor: 'codigo',
      });
      this.camaras.set(
        bens.map((b) => ({
          valor: b['id'] as string,
          rotulo: `${b['codigo'] as string} · ${b['descricao'] as string}`,
        })),
      );
      this.novoAberto.set(true);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  protected async abrirEstudo(): Promise<void> {
    if (this.trabalhando()) return;
    const [lote, protocolo] = this.loteEscolhido.value.split('|');
    this.erroDaJanela.set(null);
    this.trabalhando.set(true);
    try {
      await this.banco.rpc('abrir_estudo', {
        p_protocolo: protocolo ?? '',
        p_lote: lote ?? '',
        p_camara: this.camara.value || (null as unknown as string),
        p_quantidade: Number(this.quantidade.value.replace(',', '.')),
        p_inicio: this.inicio.value,
      });
      this.novoAberto.set(false);
      this.aviso.set('Estudo aberto com os tempos do protocolo.');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Ficha
  protected async abrirFicha(id: string): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    try {
      await this.recarregarFicha(id);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  private async recarregarFicha(id: string): Promise<void> {
    const d = (await this.banco.rpc('detalhe_do_estudo', { p_estudo: id })) as unknown as {
      estudo: Record<string, string | number | null>;
      tempos: {
        id: string;
        ordem: number;
        dias: number;
        data_prevista: string;
        situacao: string;
        resultados: {
          id: string;
          ordem: number;
          ensaio: string;
          tipo_resultado: string;
          minimo: number | null;
          maximo: number | null;
          resultado_num: number | null;
          resultado_conforme: boolean | null;
          classificacao: string | null;
        }[];
      }[];
    };
    const e = d.estudo;
    this.ficha.set({
      id,
      numero: String(e['numero']),
      situacao: String(e['situacao']),
      versao: Number(e['versao']),
      lote: String(e['lote']),
      material: String(e['material']),
      protocolo: String(e['protocolo']),
      condicao: String(e['condicao']),
      conclusao: (e['conclusao'] as string | null) ?? null,
      resultadoFinal: (e['resultado_final'] as string | null) ?? null,
      tempos: d.tempos.map((t): Tempo => ({
        id: t.id,
        ordem: t.ordem,
        dias: t.dias,
        prevista: t.data_prevista,
        situacao: t.situacao,
        resultados: t.resultados.map((r): Resultado => ({
          id: r.id,
          ordem: r.ordem,
          ensaio: r.ensaio,
          tipo: r.tipo_resultado,
          minimo: r.minimo,
          maximo: r.maximo,
          numero: r.resultado_num,
          conforme: r.resultado_conforme,
          classificacao: r.classificacao,
        })),
      })),
    });
    this.historico.set(
      this.sessao.pode('qualidade.estabilidade', 'consultar_historico')
        ? (
            await this.banco.rpc('historico_da_estabilidade', {
              p_protocolo: null as unknown as string,
              p_estudo: id,
            })
          ).map((h) => ({
            em: h.em ?? '',
            quem: h.usuario ?? '',
            passo: h.passo ?? '',
            motivo: h.motivo,
            assinado: !!h.assinado,
          }))
        : [],
    );
  }

  protected async gravarResultado(f: Ficha, r: Resultado): Promise<void> {
    if (this.trabalhando()) return;
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    this.trabalhando.set(true);
    try {
      const cls = await this.banco.rpc('registrar_resultado_tempo', {
        p_estudo: f.id,
        p_resultado: r.id,
        p_valor: this.valor(r.id).value,
      });
      this.aviso.set(
        cls === 'fora'
          ? 'Resultado gravado: fora da especificação.'
          : 'Resultado gravado: dentro da especificação.',
      );
      await this.recarregarFicha(f.id);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Ações com confirmação
  protected pedir(tipo: Acao, tempo: Tempo | null): void {
    for (const c of [this.texto, this.resultadoFinal, this.temperatura, this.senha, this.codigo])
      c.reset('');
    this.pedirCodigo.set(false);
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    this.acao.set({ tipo, tempo });
  }

  private async assinar(id: string, motivo: string): Promise<string | null> {
    this.trabalhando.set(true);
    try {
      const [ass] = await this.banco.rpc('assinar_registro', {
        p_tabela: 'estudos_estabilidade',
        p_registro_id: id,
        p_significado: 'aprovador',
        p_motivo: motivo,
        p_senha: this.senha.value,
      });
      return ass?.ok ? null : (ass?.mensagem ?? 'A assinatura não foi registrada.');
    } catch (e) {
      const msg = mensagemDeErro(e);
      if (/duas etapas/i.test(msg)) this.pedirCodigo.set(true);
      return msg;
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async confirmar(): Promise<void> {
    const a = this.acao();
    const f = this.ficha();
    if (!a || !f || this.trabalhando()) return;
    this.erroDaJanela.set(null);
    if (this.pedeAssinatura(a.tipo)) {
      const falha = await this.assinar(f.id, TITULOS[a.tipo]);
      this.senha.reset('');
      if (falha) {
        this.erroDaJanela.set(falha);
        return;
      }
    }
    this.trabalhando.set(true);
    try {
      let mensagem = '';
      if (a.tipo === 'gerar' && a.tempo) {
        await this.banco.rpc('gerar_tempo', {
          p_estudo: f.id,
          p_versao: f.versao,
          p_tempo: a.tempo.id,
          p_justificativa: this.texto.value,
        });
        mensagem = 'Coleta gerada. Digite os resultados dos ensaios.';
      } else if (a.tipo === 'concluir_tempo' && a.tempo) {
        const r = await this.banco.rpc('concluir_tempo', {
          p_estudo: f.id,
          p_versao: f.versao,
          p_tempo: a.tempo.id,
        });
        mensagem =
          r === 'fora_especificacao'
            ? 'Tempo concluído com resultado fora da especificação: o estudo ficou retido.'
            : 'Tempo concluído e conforme.';
      } else if (a.tipo === 'liberar') {
        await this.banco.rpc('liberar_estudo', {
          p_estudo: f.id,
          p_versao: f.versao,
          p_investigacao: this.texto.value,
        });
        mensagem = 'Estudo liberado para seguir.';
      } else if (a.tipo === 'interromper') {
        await this.banco.rpc('interromper_estudo', {
          p_estudo: f.id,
          p_versao: f.versao,
          p_motivo: this.texto.value,
        });
        mensagem = 'Estudo interrompido.';
      } else {
        await this.banco.rpc('concluir_estudo', {
          p_estudo: f.id,
          p_versao: f.versao,
          p_resultado: this.resultadoFinal.value,
          p_temperatura: Number(this.temperatura.value.replace(',', '.')),
          p_conclusao: this.texto.value,
        });
        mensagem = 'Estudo concluído.';
      }
      this.acao.set(null);
      await this.recarregarFicha(f.id);
      this.aviso.set(mensagem);
      await this.carregar();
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
      const linhas = await this.banco.rpc('exportar_estudos', {
        p_situacao: this.filtroSituacao.value || undefined,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `estudos-estabilidade-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'estudo', rotulo: 'Estudo' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'lote', rotulo: 'Lote' },
            { chave: 'material', rotulo: 'Material' },
            { chave: 'protocolo', rotulo: 'Protocolo' },
            { chave: 'tipo_estudo', rotulo: 'Tipo' },
            { chave: 'data_inicio', rotulo: 'Início' },
            { chave: 'tempo', rotulo: 'Tempo' },
            { chave: 'dias', rotulo: 'Dias' },
            { chave: 'data_prevista', rotulo: 'Data prevista' },
            { chave: 'situacao_tempo', rotulo: 'Situação do tempo' },
            { chave: 'ensaio', rotulo: 'Ensaio' },
            { chave: 'resultado', rotulo: 'Resultado' },
            { chave: 'classificacao', rotulo: 'Avaliação' },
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
