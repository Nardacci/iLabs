import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

interface Protocolo {
  id: string;
  numero: string;
  versaoProtocolo: number;
  material: string;
  materialId: string;
  tipoEstudo: string;
  condicao: string;
  tempos: number[];
  situacao: string;
  versao: number;
  autor: string;
}
interface EnsaioForm {
  nome: FormControl<string>;
  tipo: FormControl<string>;
  minimo: FormControl<string>;
  maximo: FormControl<string>;
  metodo: FormControl<string>;
}
interface EnsaioSalvo {
  ensaio?: string;
  tipo_resultado?: string;
  minimo?: number | null;
  maximo?: number | null;
  metodo?: string | null;
}
type Acao = 'aprovar' | 'devolver' | 'descartar' | 'nova_versao';

const TIPOS_DE_ESTUDO: readonly OpcaoDeLista[] = [
  { valor: 'acelerado', rotulo: 'Acelerado' },
  { valor: 'longa_duracao', rotulo: 'Longa duração' },
  { valor: 'acompanhamento', rotulo: 'Acompanhamento' },
  { valor: 'prateleira', rotulo: 'Prateleira' },
];
const TIPOS_DE_RESULTADO: readonly OpcaoDeLista[] = [
  { valor: 'faixa', rotulo: 'Faixa numérica (mínimo e máximo)' },
  { valor: 'conforme', rotulo: 'Conforme ou não conforme' },
];
const ROTULO_TIPO = new Map(TIPOS_DE_ESTUDO.map((o) => [o.valor, o.rotulo]));
const SITUACOES: readonly OpcaoDeLista[] = [
  { valor: 'rascunho', rotulo: 'Rascunho' },
  { valor: 'em_aprovacao', rotulo: 'Em aprovação' },
  { valor: 'vigente', rotulo: 'Vigente' },
  { valor: 'substituida', rotulo: 'Substituída' },
  { valor: 'descartada', rotulo: 'Descartada' },
];
const ROTULO_SITUACAO = new Map(SITUACOES.map((o) => [o.valor, o.rotulo]));
const TITULO_DA_ACAO: Record<Acao, string> = {
  aprovar: 'Aprovar o protocolo',
  devolver: 'Devolver para correção',
  descartar: 'Descartar o protocolo',
  nova_versao: 'Criar nova versão',
};

function novoEnsaio(e?: EnsaioSalvo): EnsaioForm {
  return {
    nome: new FormControl(e?.ensaio ?? '', { nonNullable: true }),
    tipo: new FormControl(e?.tipo_resultado ?? 'faixa', { nonNullable: true }),
    minimo: new FormControl(e?.minimo == null ? '' : String(e.minimo), { nonNullable: true }),
    maximo: new FormControl(e?.maximo == null ? '' : String(e.maximo), { nonNullable: true }),
    metodo: new FormControl(e?.metodo ?? '', { nonNullable: true }),
  };
}

/**
 * Protocolos de estabilidade do produto acabado (AR-ETB-01). O front só coleta e apresenta: tempos em ordem,
 * aprovação por outra pessoa, assinatura e vigência única são conferidos pelo banco em toda gravação.
 */
@Component({
  selector: 'il-estabilidade-protocolos',
  imports: [ReactiveFormsModule, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Protocolos de estabilidade</h1>
      @if (sessao.pode('qualidade.estabilidade', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirNovo()">Novo protocolo</button>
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
        O protocolo diz como o produto acabado é acompanhado ao longo do tempo: condição de
        armazenamento, ensaios e os tempos em dias. Só um protocolo vigente permite abrir estudo, e
        quem o escreveu não o aprova.
      </p>
      <div class="filtros">
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="filtroSituacao" />
      </div>
      @if (linhas().length === 0) {
        <p class="msg" role="status">Nenhum protocolo.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Protocolos de estabilidade
          </caption>
          <thead>
            <tr>
              <th scope="col">Protocolo</th>
              <th scope="col">Material</th>
              <th scope="col">Tipo de estudo</th>
              <th scope="col">Tempos (dias)</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (p of linhas(); track p.id) {
              <tr>
                <td>
                  {{ p.numero }} <span class="sub">versão {{ p.versaoProtocolo }}</span>
                </td>
                <td>
                  {{ p.material }} <span class="sub">{{ p.condicao }}</span>
                </td>
                <td>{{ rotuloTipo(p.tipoEstudo) }}</td>
                <td>{{ p.tempos.join(', ') }}</td>
                <td>
                  <span class="pill">{{ rotuloSituacao(p.situacao) }}</span>
                </td>
                <td class="acoes">
                  <button type="button" class="btn" (click)="ver(p)">Ver</button>
                  @if (
                    p.situacao === 'rascunho' && sessao.pode('qualidade.estabilidade', 'alterar')
                  ) {
                    <button type="button" class="btn" (click)="editar(p)">Editar</button>
                    <button type="button" class="btn" (click)="enviar(p)">
                      Enviar para aprovação
                    </button>
                    <button type="button" class="btn" (click)="pedir('descartar', p)">
                      Descartar
                    </button>
                  }
                  @if (
                    p.situacao === 'em_aprovacao' &&
                    sessao.pode('qualidade.estabilidade_aprovar', 'alterar')
                  ) {
                    <button type="button" class="btn primary" (click)="pedir('aprovar', p)">
                      Aprovar
                    </button>
                    <button type="button" class="btn" (click)="pedir('devolver', p)">
                      Devolver
                    </button>
                  }
                  @if (
                    p.situacao === 'vigente' && sessao.pode('qualidade.estabilidade', 'incluir')
                  ) {
                    <button type="button" class="btn" (click)="pedir('nova_versao', p)">
                      Nova versão
                    </button>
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
        [titulo]="editando() ? 'Editar protocolo' : 'Novo protocolo'"
        (fechar)="formAberto.set(false)"
      >
        <il-campo
          rotulo="Produto acabado"
          tipo="lista"
          [opcoes]="materiais()"
          [controle]="material"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Tipo de estudo"
          tipo="lista"
          [opcoes]="tiposDeEstudo"
          [controle]="tipoEstudo"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Condição de armazenamento"
          [controle]="condicao"
          [obrigatorio]="true"
          [maximo]="300"
        />
        <il-campo rotulo="Número de lotes do estudo" tipo="number" [controle]="numLotes" />
        <il-campo
          rotulo="Tempos em dias, separados por vírgula (ordem crescente)"
          [controle]="tempos"
          [obrigatorio]="true"
        />
        <il-campo rotulo="Critérios de aceitação" tipo="textolongo" [controle]="criterios" />
        <h3>Ensaios de cada tempo</h3>
        @for (e of ensaios(); track e; let i = $index) {
          <fieldset class="grupo">
            <legend>Ensaio {{ i + 1 }}</legend>
            <il-campo rotulo="Nome do ensaio" [controle]="e.nome" [obrigatorio]="true" />
            <il-campo
              rotulo="Tipo de resultado"
              tipo="lista"
              [opcoes]="tiposDeResultado"
              [controle]="e.tipo"
            />
            @if (e.tipo.value === 'faixa') {
              <il-campo rotulo="Mínimo" tipo="number" [controle]="e.minimo" />
              <il-campo rotulo="Máximo" tipo="number" [controle]="e.maximo" />
            }
            <il-campo rotulo="Método" [controle]="e.metodo" />
            @if (ensaios().length > 1) {
              <button type="button" class="btn" (click)="tirarEnsaio(i)">Tirar este ensaio</button>
            }
          </fieldset>
        }
        <div class="acoes">
          <button type="button" class="btn" (click)="maisUmEnsaio()">Incluir ensaio</button>
        </div>
        @if (erroDaJanela(); as msg) {
          <p class="msg bad" role="alert">{{ msg }}</p>
        }
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="salvar()">
            Salvar protocolo
          </button>
          <button type="button" class="btn" (click)="formAberto.set(false)">Cancelar</button>
        </div>
      </il-janela>
    }

    @if (vendo(); as p) {
      <il-janela
        [titulo]="'Protocolo ' + p.numero + ' versão ' + p.versaoProtocolo"
        (fechar)="vendo.set(null)"
      >
        <p class="sub">{{ p.material }} · {{ rotuloTipo(p.tipoEstudo) }} · {{ p.condicao }}</p>
        <p>Tempos: {{ p.tempos.join(', ') }} dias.</p>
        <table class="tabela">
          <caption class="visually-hidden">
            Ensaios do protocolo
          </caption>
          <thead>
            <tr>
              <th scope="col">Ensaio</th>
              <th scope="col">Limite</th>
              <th scope="col">Método</th>
            </tr>
          </thead>
          <tbody>
            @for (e of ensaiosVistos(); track $index) {
              <tr>
                <td>{{ e.ensaio }}</td>
                <td>{{ limite(e) }}</td>
                <td>{{ e.metodo ?? '—' }}</td>
              </tr>
            }
          </tbody>
        </table>
        @if (historico().length > 0) {
          <h3>Histórico</h3>
          <ul>
            @for (h of historico(); track $index) {
              <li>
                {{ h.em }} · {{ h.quem }} · {{ h.de ?? '—' }} → {{ h.para ?? '—' }}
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
      <il-janela [titulo]="tituloDaAcao(a.tipo)" (fechar)="acao.set(null)">
        <p class="sub">{{ a.protocolo.numero }} versão {{ a.protocolo.versaoProtocolo }}</p>
        @if (a.tipo !== 'aprovar') {
          <il-campo
            rotulo="Justificativa"
            tipo="textolongo"
            [controle]="motivo"
            [obrigatorio]="true"
          />
        }
        @if (erroDaJanela(); as msg) {
          <p class="msg bad" role="alert">{{ msg }}</p>
        }
        @if (a.tipo === 'aprovar') {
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
                Assinar e aprovar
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
export class EstabilidadeProtocolos implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);

  protected readonly situacoes = SITUACOES;
  protected readonly tiposDeEstudo = TIPOS_DE_ESTUDO;
  protected readonly tiposDeResultado = TIPOS_DE_RESULTADO;
  protected readonly filtroSituacao = new FormControl('', { nonNullable: true });
  protected readonly linhas = signal<Protocolo[]>([]);
  protected readonly materiais = signal<OpcaoDeLista[]>([]);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erro = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly trabalhando = signal(false);

  protected readonly formAberto = signal(false);
  protected readonly editando = signal<Protocolo | null>(null);
  protected readonly vendo = signal<Protocolo | null>(null);
  protected readonly ensaiosVistos = signal<EnsaioSalvo[]>([]);
  protected readonly historico = signal<
    {
      em: string;
      quem: string;
      de: string | null;
      para: string | null;
      motivo: string | null;
      assinado: boolean;
    }[]
  >([]);
  protected readonly acao = signal<{ tipo: Acao; protocolo: Protocolo } | null>(null);
  protected readonly pedirCodigo = signal(false);

  protected readonly material = new FormControl('', { nonNullable: true });
  protected readonly tipoEstudo = new FormControl('', { nonNullable: true });
  protected readonly condicao = new FormControl('', { nonNullable: true });
  protected readonly numLotes = new FormControl('1', { nonNullable: true });
  protected readonly tempos = new FormControl('', { nonNullable: true });
  protected readonly criterios = new FormControl('', { nonNullable: true });
  protected readonly ensaios = signal<EnsaioForm[]>([novoEnsaio()]);
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly codigo = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    this.filtroSituacao.valueChanges.subscribe(() => void this.carregar());
    void this.carregarMateriais();
    void this.carregar();
  }

  protected rotuloTipo(t: string): string {
    return ROTULO_TIPO.get(t) ?? t;
  }
  protected rotuloSituacao(s: string): string {
    return ROTULO_SITUACAO.get(s) ?? s;
  }
  protected tituloDaAcao(a: Acao): string {
    return TITULO_DA_ACAO[a];
  }
  protected limite(e: EnsaioSalvo): string {
    if (e.tipo_resultado === 'conforme') return 'Conforme';
    const min = e.minimo ?? null;
    const max = e.maximo ?? null;
    if (min !== null && max !== null) return `${min} a ${max}`;
    return min !== null ? `mínimo ${min}` : `máximo ${max}`;
  }

  private async carregarMateriais(): Promise<void> {
    try {
      const mats = await this.consulta.linhas('materiais', 'id,codigo,descricao', {
        onde: { situacao: 'ativo', tipo: 'produto_acabado' },
        ordenarPor: 'codigo',
      });
      this.materiais.set(
        mats.map((m) => ({
          valor: m['id'] as string,
          rotulo: `${m['codigo'] as string} · ${m['descricao'] as string}`,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  private async carregar(): Promise<void> {
    this.erro.set(null);
    try {
      const lista = await this.banco.rpc('listar_protocolos', {
        p_situacao: this.filtroSituacao.value || undefined,
      });
      this.linhas.set(
        lista.map((p): Protocolo => ({
          id: p.id ?? '',
          numero: p.numero ?? '',
          versaoProtocolo: p.versao_protocolo ?? 1,
          material: p.material ?? '',
          materialId: p.material_id ?? '',
          tipoEstudo: p.tipo_estudo ?? '',
          condicao: p.condicao ?? '',
          tempos: p.tempos_dias ?? [],
          situacao: p.situacao ?? '',
          versao: p.versao ?? 0,
          autor: p.cadastrado_por ?? '',
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  private limpar(): void {
    for (const c of [
      this.material,
      this.tipoEstudo,
      this.condicao,
      this.tempos,
      this.criterios,
      this.motivo,
      this.senha,
      this.codigo,
    ]) {
      c.reset('');
    }
    this.numLotes.reset('1');
    this.ensaios.set([novoEnsaio()]);
    this.pedirCodigo.set(false);
    this.erroDaJanela.set(null);
    this.erro.set(null);
    this.aviso.set(null);
  }

  protected abrirNovo(): void {
    this.limpar();
    this.editando.set(null);
    this.formAberto.set(true);
  }

  protected async editar(p: Protocolo): Promise<void> {
    this.limpar();
    try {
      const d = (await this.banco.rpc('detalhe_do_protocolo', { p_protocolo: p.id })) as {
        num_lotes?: number;
        criterios?: string | null;
        ensaios?: EnsaioSalvo[];
      };
      this.material.setValue(p.materialId);
      this.tipoEstudo.setValue(p.tipoEstudo);
      this.condicao.setValue(p.condicao);
      this.numLotes.setValue(String(d.num_lotes ?? 1));
      this.tempos.setValue(p.tempos.join(', '));
      this.criterios.setValue(d.criterios ?? '');
      this.ensaios.set(
        (d.ensaios ?? []).length > 0 ? (d.ensaios ?? []).map((e) => novoEnsaio(e)) : [novoEnsaio()],
      );
      this.editando.set(p);
      this.formAberto.set(true);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  protected maisUmEnsaio(): void {
    this.ensaios.update((l) => [...l, novoEnsaio()]);
  }
  protected tirarEnsaio(i: number): void {
    this.ensaios.update((l) => l.filter((_, k) => k !== i));
  }

  private numeroOuNulo(t: string): number | null {
    const x = t.trim().replace(',', '.');
    return x === '' ? null : Number(x);
  }

  protected async salvar(): Promise<void> {
    if (this.trabalhando()) return;
    this.erroDaJanela.set(null);
    const dias = this.tempos.value
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t !== '')
      .map((t) => Number(t));
    const ensaios = this.ensaios().map((e) => ({
      ensaio: e.nome.value.trim(),
      tipo_resultado: e.tipo.value,
      minimo: e.tipo.value === 'faixa' ? this.numeroOuNulo(e.minimo.value) : null,
      maximo: e.tipo.value === 'faixa' ? this.numeroOuNulo(e.maximo.value) : null,
      metodo: e.metodo.value.trim() || null,
    }));
    const p = this.editando();
    this.trabalhando.set(true);
    try {
      await this.banco.rpc('salvar_protocolo', {
        p_id: p?.id ?? (null as unknown as string),
        p_versao: p?.versao ?? (null as unknown as number),
        p_material: this.material.value,
        p_tipo_estudo: this.tipoEstudo.value,
        p_condicao: this.condicao.value,
        p_num_lotes: Number(this.numLotes.value),
        p_criterios: this.criterios.value,
        p_tempos: dias,
        p_ensaios: ensaios,
      });
      this.formAberto.set(false);
      this.aviso.set('Protocolo gravado como rascunho.');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async enviar(p: Protocolo): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    try {
      await this.banco.rpc('enviar_protocolo', { p_protocolo: p.id, p_versao: p.versao });
      this.aviso.set('Protocolo enviado para aprovação.');
      await this.carregar();
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  protected async ver(p: Protocolo): Promise<void> {
    this.erro.set(null);
    try {
      const d = (await this.banco.rpc('detalhe_do_protocolo', { p_protocolo: p.id })) as {
        ensaios?: EnsaioSalvo[];
      };
      this.ensaiosVistos.set(d.ensaios ?? []);
      this.historico.set(
        this.sessao.pode('qualidade.estabilidade', 'consultar_historico')
          ? (
              await this.banco.rpc('historico_da_estabilidade', {
                p_protocolo: p.id,
                p_estudo: null as unknown as string,
              })
            ).map((h) => ({
              em: h.em ?? '',
              quem: h.usuario ?? '',
              de: h.de,
              para: h.para,
              motivo: h.motivo,
              assinado: !!h.assinado,
            }))
          : [],
      );
      this.vendo.set(p);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  protected pedir(tipo: Acao, protocolo: Protocolo): void {
    this.limpar();
    this.acao.set({ tipo, protocolo });
  }

  private async assinar(id: string): Promise<string | null> {
    this.trabalhando.set(true);
    try {
      const [ass] = await this.banco.rpc('assinar_registro', {
        p_tabela: 'protocolos_estabilidade',
        p_registro_id: id,
        p_significado: 'aprovador',
        p_motivo: 'Aprovação do protocolo de estabilidade',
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
    if (!a || this.trabalhando()) return;
    this.erroDaJanela.set(null);
    const p = a.protocolo;
    if (a.tipo === 'aprovar') {
      const falha = await this.assinar(p.id);
      this.senha.reset('');
      if (falha) {
        this.erroDaJanela.set(falha);
        return;
      }
    }
    this.trabalhando.set(true);
    try {
      if (a.tipo === 'aprovar') {
        await this.banco.rpc('aprovar_protocolo', { p_protocolo: p.id, p_versao: p.versao });
        this.aviso.set('Protocolo aprovado e vigente.');
      } else if (a.tipo === 'devolver') {
        await this.banco.rpc('devolver_protocolo', {
          p_protocolo: p.id,
          p_versao: p.versao,
          p_motivo: this.motivo.value,
        });
        this.aviso.set('Protocolo devolvido para correção.');
      } else if (a.tipo === 'descartar') {
        await this.banco.rpc('descartar_protocolo', {
          p_protocolo: p.id,
          p_versao: p.versao,
          p_motivo: this.motivo.value,
        });
        this.aviso.set('Protocolo descartado.');
      } else {
        await this.banco.rpc('nova_versao_protocolo', {
          p_protocolo: p.id,
          p_versao: p.versao,
          p_motivo: this.motivo.value,
        });
        this.aviso.set('Nova versão criada como rascunho.');
      }
      this.acao.set(null);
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
}
