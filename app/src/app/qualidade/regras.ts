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

interface Regra {
  id: string;
  numero: string;
  versaoRegra: number;
  material: string;
  tipoAnalise: string;
  resumo: string;
  situacao: string;
  versao: number;
  cadastradoPor: string;
  paradoHoras: number;
}
interface Passo {
  em: string;
  de: string | null;
  para: string;
  motivo: string | null;
  assinada: boolean;
  quem: string;
}
type Detalhe = Record<string, string | number | boolean | null>;

const REGRAS: readonly OpcaoDeLista[] = [
  { valor: 'regras_amostragem', rotulo: 'Regras de amostragem' },
  { valor: 'regras_analise', rotulo: 'Regras de análise' },
];
const TIPOS_ANALISE: readonly OpcaoDeLista[] = [
  { valor: 'fisico_quimica', rotulo: 'Físico-química' },
  { valor: 'microbiologica', rotulo: 'Microbiológica' },
];
const CRITERIOS: readonly OpcaoDeLista[] = [
  { valor: 'raiz_n_mais_1', rotulo: 'Raiz de N + 1 (N = volumes do lote)' },
  { valor: 'quantidade_fixa', rotulo: 'Quantidade fixa' },
  { valor: 'todos_volumes', rotulo: 'Todos os volumes' },
];
const TIPOS_TOLERANCIA: readonly OpcaoDeLista[] = [
  { valor: 'percentual', rotulo: 'Percentual (%)' },
  { valor: 'absoluto', rotulo: 'Valor absoluto' },
];
const TIPOS_RESULTADO: readonly OpcaoDeLista[] = [
  { valor: 'faixa', rotulo: 'Faixa numérica (mínimo e máximo)' },
  { valor: 'conforme', rotulo: 'Conforme / não conforme' },
];
const SIM_NAO: readonly OpcaoDeLista[] = [
  { valor: 'nao', rotulo: 'Não' },
  { valor: 'sim', rotulo: 'Sim' },
];
const SITUACOES: readonly OpcaoDeLista[] = [
  { valor: 'rascunho', rotulo: 'Rascunho' },
  { valor: 'em_aprovacao', rotulo: 'Em aprovação' },
  { valor: 'vigente', rotulo: 'Vigente' },
  { valor: 'substituida', rotulo: 'Substituída' },
  { valor: 'descartada', rotulo: 'Descartada' },
];
const ROTULO_SITUACAO = new Map(SITUACOES.map((s) => [s.valor, s.rotulo]));
const ROTULO_TIPO = new Map(TIPOS_ANALISE.map((t) => [t.valor, t.rotulo]));

function numero(texto: string): number | null {
  const t = texto.trim().replace(',', '.');
  return t === '' || Number.isNaN(Number(t)) ? null : Number(t);
}

/**
 * Regras de amostragem e de análise (AR-REG-01). A tela coleta e mostra; o banco confere os limites,
 * a versão, a assinatura e a segunda pessoa em toda gravação.
 */
@Component({
  selector: 'il-regras',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Regras de amostragem e de análise</h1>
      @if (sessao.pode('qualidade.regras', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirForm(null)">Nova regra</button>
      }
      @if (sessao.pode('qualidade.regras', 'imprimir')) {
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
        Cada regra só vale depois de aprovada com assinatura por outra pessoa. Para mudar uma regra
        em vigor, crie uma nova versão: a anterior fica guardada.
      </p>
      <div class="barra">
        <il-campo rotulo="Tipo de regra" tipo="lista" [opcoes]="regras" [controle]="filtroTabela" />
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="filtroSituacao" />
        <il-campo rotulo="Buscar (número, material)" [controle]="busca" />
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
        <p class="msg" role="status">Nenhuma regra encontrada.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Regras
          </caption>
          <thead>
            <tr>
              <th scope="col">Número</th>
              <th scope="col">Versão</th>
              <th scope="col">Material</th>
              <th scope="col">Análise</th>
              <th scope="col">Regra</th>
              <th scope="col">Situação</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (r of linhas(); track r.id) {
              <tr>
                <td>{{ r.numero }}</td>
                <td>{{ r.versaoRegra }}</td>
                <td>{{ r.material }}</td>
                <td>{{ rotuloTipo(r.tipoAnalise) }}</td>
                <td>{{ r.resumo }}</td>
                <td>
                  <span class="pill" [class.warn]="r.situacao === 'em_aprovacao'">{{
                    rotuloSituacao(r.situacao)
                  }}</span>
                  @if (r.situacao === 'em_aprovacao' && r.paradoHoras > 0) {
                    <span class="sub">há {{ r.paradoHoras }} h</span>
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
          <span>{{ total() }} regra(s)</span>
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

    @if (formAberto()) {
      <il-janela
        [titulo]="editando() ? 'Editar regra em rascunho' : 'Nova regra'"
        (fechar)="formAberto.set(false)"
      >
        <il-campo
          rotulo="Material"
          tipo="lista"
          [opcoes]="materiais()"
          [controle]="material"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Tipo de análise"
          tipo="lista"
          [opcoes]="tiposAnalise"
          [controle]="tipoAnalise"
          [obrigatorio]="true"
        />
        @if (tabela() === 'regras_amostragem') {
          <il-campo
            rotulo="Critério de amostragem"
            tipo="lista"
            [opcoes]="criterios"
            [controle]="criterio"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Quantidade a amostrar"
            modo="decimal"
            [controle]="quantidade"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Unidade"
            tipo="lista"
            [opcoes]="unidades()"
            [controle]="unidade"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Tipo de tolerância"
            tipo="lista"
            [opcoes]="tiposTolerancia"
            [controle]="tipoTolerancia"
            [obrigatorio]="true"
          />
          <il-campo rotulo="Tolerância" modo="decimal" [controle]="tolerancia" />
          <il-campo
            rotulo="Modelo de checklist de verificação"
            tipo="lista"
            [opcoes]="checklists()"
            [controle]="checklist"
          />
          <il-campo rotulo="Método de amostragem" [controle]="metodo" [maximo]="200" />
          <il-campo rotulo="Utensílios" [controle]="utensilios" [maximo]="200" />
          <il-campo rotulo="Recipiente" [controle]="recipiente" [maximo]="200" />
          <il-campo rotulo="Identificação" [controle]="identificacao" [maximo]="200" />
          <il-campo rotulo="Precauções" [controle]="precaucoes" [maximo]="200" />
          <il-campo rotulo="Armazenamento" [controle]="armazenamento" [maximo]="200" />
          <il-campo rotulo="Limpeza" [controle]="limpeza" [maximo]="200" />
        } @else {
          <il-campo rotulo="Ensaio" [controle]="ensaio" [maximo]="120" [obrigatorio]="true" />
          <il-campo rotulo="Método" [controle]="metodo" [maximo]="200" />
          <il-campo
            rotulo="Tipo de resultado"
            tipo="lista"
            [opcoes]="tiposResultado"
            [controle]="tipoResultado"
            [obrigatorio]="true"
          />
          @if (tipoResultado.value === 'faixa') {
            <il-campo rotulo="Limite mínimo" modo="decimal" [controle]="minimo" />
            <il-campo rotulo="Limite máximo" modo="decimal" [controle]="maximo" />
            <il-campo
              rotulo="Unidade"
              tipo="lista"
              [opcoes]="unidades()"
              [controle]="unidade"
              [obrigatorio]="true"
            />
          }
          <il-campo
            rotulo="Exige o teor (valor medido)"
            tipo="lista"
            [opcoes]="simNao"
            [controle]="exigeTeor"
          />
        }
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button type="button" class="btn primary" [disabled]="trabalhando()" (click)="salvar()">
            Salvar rascunho
          </button>
          <button type="button" class="btn" (click)="formAberto.set(false)">Cancelar</button>
        </div>
      </il-janela>
    }

    @if (aberta(); as r) {
      <il-janela
        [titulo]="'Regra ' + r.numero + ' · versão ' + r.versaoRegra"
        (fechar)="aberta.set(null)"
      >
        <p class="sub">
          {{ r.material }} · {{ rotuloTipo(r.tipoAnalise) }} · {{ r.resumo }} ·
          <strong>{{ rotuloSituacao(r.situacao) }}</strong>
        </p>
        @if (detalhe(); as d) {
          <p class="sub">
            Cadastrada por {{ d['cadastrado_por_nome'] }}
            @if (d['aprovado_por_nome']) {
              · aprovada por {{ d['aprovado_por_nome'] }}
            }
            @if (d['metodo']) {
              · método: {{ d['metodo'] }}
            }
            @if (d['checklist_nome']) {
              · checklist: {{ d['checklist_nome'] }}
            }
          </p>
        }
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
          @if (r.situacao === 'rascunho' && sessao.pode('qualidade.regras', 'alterar')) {
            <div class="acoes">
              <button type="button" class="btn" (click)="abrirForm(r)">Editar</button>
              <button
                type="button"
                class="btn primary"
                [disabled]="trabalhando()"
                (click)="enviar()"
              >
                Enviar para aprovação
              </button>
            </div>
            <il-campo rotulo="Motivo (para descartar)" [controle]="motivo" />
            <div class="acoes">
              <button type="button" class="btn" [disabled]="trabalhando()" (click)="descartar()">
                Descartar rascunho
              </button>
            </div>
          }
          @if (
            r.situacao === 'em_aprovacao' && sessao.pode('qualidade.regras_aprovar', 'alterar')
          ) {
            <h2>Decisão do aprovador</h2>
            <il-campo
              rotulo="Sua senha (assinatura da aprovação)"
              tipo="password"
              autocompletar="current-password"
              [controle]="senha"
            />
            <il-campo rotulo="Motivo (para devolver)" [controle]="motivo" />
            <div class="acoes">
              <button
                type="button"
                class="btn primary"
                [disabled]="trabalhando()"
                (click)="aprovar()"
              >
                Assinar e aprovar
              </button>
              <button type="button" class="btn" [disabled]="trabalhando()" (click)="devolver()">
                Devolver ao rascunho
              </button>
            </div>
          }
          @if (r.situacao === 'vigente' && sessao.pode('qualidade.regras', 'incluir')) {
            <div class="acoes">
              <button type="button" class="btn" [disabled]="trabalhando()" (click)="novaVersao()">
                Criar nova versão
              </button>
            </div>
          }
        }
        @if (historico().length > 0) {
          <h2>Histórico</h2>
          <ul>
            @for (p of historico(); track $index) {
              <li>
                {{ p.em | date: 'dd/MM/yyyy HH:mm' }} · {{ p.quem }} ·
                {{ p.de ? rotuloSituacao(p.de) + ' → ' : '' }}{{ rotuloSituacao(p.para) }}
                @if (p.assinada) {
                  · assinada
                }
                @if (p.motivo) {
                  · {{ p.motivo }}
                }
              </li>
            }
          </ul>
        }
      </il-janela>
    }
  `,
})
export class Regras implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);

  protected readonly tamanho = TAMANHO;
  protected readonly regras = REGRAS;
  protected readonly situacoes = SITUACOES;
  protected readonly tiposAnalise = TIPOS_ANALISE;
  protected readonly criterios = CRITERIOS;
  protected readonly tiposTolerancia = TIPOS_TOLERANCIA;
  protected readonly tiposResultado = TIPOS_RESULTADO;
  protected readonly simNao = SIM_NAO;
  protected readonly linhas = signal<Regra[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly tabela = signal('regras_amostragem');
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly formAberto = signal(false);
  protected readonly editando = signal<Regra | null>(null);
  protected readonly aberta = signal<Regra | null>(null);
  protected readonly detalhe = signal<Detalhe | null>(null);
  protected readonly historico = signal<Passo[]>([]);
  protected readonly pedirCodigo = signal(false);
  protected readonly materiais = signal<OpcaoDeLista[]>([]);
  protected readonly unidades = signal<OpcaoDeLista[]>([]);
  protected readonly checklists = signal<OpcaoDeLista[]>([]);

  protected readonly filtroTabela = new FormControl('regras_amostragem', { nonNullable: true });
  protected readonly filtroSituacao = new FormControl('', { nonNullable: true });
  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly material = new FormControl('', { nonNullable: true });
  protected readonly tipoAnalise = new FormControl('fisico_quimica', { nonNullable: true });
  protected readonly criterio = new FormControl('raiz_n_mais_1', { nonNullable: true });
  protected readonly quantidade = new FormControl('', { nonNullable: true });
  protected readonly unidade = new FormControl('', { nonNullable: true });
  protected readonly tipoTolerancia = new FormControl('percentual', { nonNullable: true });
  protected readonly tolerancia = new FormControl('0', { nonNullable: true });
  protected readonly checklist = new FormControl('', { nonNullable: true });
  protected readonly metodo = new FormControl('', { nonNullable: true });
  protected readonly utensilios = new FormControl('', { nonNullable: true });
  protected readonly recipiente = new FormControl('', { nonNullable: true });
  protected readonly identificacao = new FormControl('', { nonNullable: true });
  protected readonly precaucoes = new FormControl('', { nonNullable: true });
  protected readonly armazenamento = new FormControl('', { nonNullable: true });
  protected readonly limpeza = new FormControl('', { nonNullable: true });
  protected readonly ensaio = new FormControl('', { nonNullable: true });
  protected readonly tipoResultado = new FormControl('faixa', { nonNullable: true });
  protected readonly minimo = new FormControl('', { nonNullable: true });
  protected readonly maximo = new FormControl('', { nonNullable: true });
  protected readonly exigeTeor = new FormControl('nao', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly codigo = new FormControl('', { nonNullable: true });
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.busca.valueChanges.subscribe(() => {
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => void this.carregar(0), 300);
    });
    this.filtroSituacao.valueChanges.subscribe(() => void this.carregar(0));
    this.filtroTabela.valueChanges.subscribe((v) => {
      this.tabela.set(v);
      void this.carregar(0);
    });
    void this.carregar(0);
  }

  protected rotuloSituacao(s: string): string {
    return ROTULO_SITUACAO.get(s) ?? s;
  }

  protected rotuloTipo(t: string): string {
    return ROTULO_TIPO.get(t) ?? t;
  }

  protected irParaPagina(pagina: number): void {
    void this.carregar(pagina);
  }

  private async carregar(pagina: number): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_regras', {
        p_tabela: this.tabela(),
        p_situacao: this.filtroSituacao.value || undefined,
        p_busca: this.busca.value.trim() || undefined,
        p_limite: TAMANHO,
        p_deslocamento: pagina * TAMANHO,
      });
      this.pagina.set(pagina);
      this.total.set(linhas[0]?.total ?? 0);
      this.linhas.set(
        linhas.map((l): Regra => ({
          id: l.id ?? '',
          numero: l.numero ?? '',
          versaoRegra: l.versao_regra ?? 1,
          material: l.material ?? '',
          tipoAnalise: l.tipo_analise ?? '',
          resumo: l.resumo ?? '',
          situacao: l.situacao ?? '',
          versao: l.versao ?? 0,
          cadastradoPor: l.cadastrado_por ?? '',
          paradoHoras: l.parado_horas ?? 0,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  // ---- Formulário
  private async carregarApoio(): Promise<void> {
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
    const uns = await this.consulta.linhas('unidades_medida', 'id,sigla', { ordenarPor: 'sigla' });
    this.unidades.set(uns.map((u) => ({ valor: u['id'] as string, rotulo: u['sigla'] as string })));
    const chk = await this.consulta.linhas('checklist_modelos', 'id,codigo,nome', {
      onde: { ativo: true },
      ordenarPor: 'codigo',
    });
    this.checklists.set([
      { valor: '', rotulo: '(sem checklist)' },
      ...chk.map((c) => ({
        valor: c['id'] as string,
        rotulo: `${c['codigo'] as string} · ${c['nome'] as string}`,
      })),
    ]);
  }

  protected async abrirForm(regra: Regra | null): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    try {
      await this.carregarApoio();
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
      return;
    }
    for (const c of [
      this.material,
      this.quantidade,
      this.unidade,
      this.checklist,
      this.metodo,
      this.utensilios,
      this.recipiente,
      this.identificacao,
      this.precaucoes,
      this.armazenamento,
      this.limpeza,
      this.ensaio,
      this.minimo,
      this.maximo,
    ])
      c.setValue('');
    this.tipoAnalise.setValue('fisico_quimica');
    this.criterio.setValue('raiz_n_mais_1');
    this.tipoTolerancia.setValue('percentual');
    this.tolerancia.setValue('0');
    this.tipoResultado.setValue('faixa');
    this.exigeTeor.setValue('nao');
    this.editando.set(regra);
    if (regra) {
      try {
        const d = (await this.banco.rpc('detalhe_da_regra', {
          p_tabela: this.tabela(),
          p_regra: regra.id,
        })) as unknown as Detalhe;
        const t = (v: string | number | boolean | null | undefined): string =>
          v == null ? '' : String(v);
        this.material.setValue(t(d['material_id']));
        this.tipoAnalise.setValue(t(d['tipo_analise']));
        this.unidade.setValue(t(d['unidade_id']));
        this.metodo.setValue(t(d['metodo']));
        if (this.tabela() === 'regras_amostragem') {
          this.criterio.setValue(t(d['criterio']));
          this.quantidade.setValue(t(d['quantidade']));
          this.tipoTolerancia.setValue(t(d['tipo_tolerancia']));
          this.tolerancia.setValue(t(d['tolerancia']));
          this.checklist.setValue(t(d['checklist_id']));
          this.utensilios.setValue(t(d['utensilios']));
          this.recipiente.setValue(t(d['recipiente']));
          this.identificacao.setValue(t(d['identificacao']));
          this.precaucoes.setValue(t(d['precaucoes']));
          this.armazenamento.setValue(t(d['armazenamento']));
          this.limpeza.setValue(t(d['limpeza']));
        } else {
          this.ensaio.setValue(t(d['ensaio']));
          this.tipoResultado.setValue(t(d['tipo_resultado']));
          this.minimo.setValue(t(d['minimo']));
          this.maximo.setValue(t(d['maximo']));
          this.exigeTeor.setValue(d['exige_teor'] ? 'sim' : 'nao');
        }
      } catch (e) {
        this.erro.set(mensagemDeErro(e));
        return;
      }
    }
    this.formAberto.set(true);
  }

  protected async salvar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    const atual = this.editando();
    const id = (atual?.id ?? null) as unknown as string;
    const versao = (atual?.versao ?? null) as unknown as number;
    const texto = (c: FormControl<string>): string | undefined => c.value.trim() || undefined;
    try {
      if (this.tabela() === 'regras_amostragem') {
        await this.banco.rpc('salvar_regra_amostragem', {
          p_id: id,
          p_versao: versao,
          p_material: this.material.value,
          p_tipo_analise: this.tipoAnalise.value,
          p_criterio: this.criterio.value,
          p_quantidade: numero(this.quantidade.value) as unknown as number,
          p_unidade: this.unidade.value,
          p_tolerancia: numero(this.tolerancia.value) as unknown as number,
          p_tipo_tolerancia: this.tipoTolerancia.value,
          p_checklist: (this.checklist.value || null) as unknown as string,
          p_utensilios: texto(this.utensilios),
          p_metodo: texto(this.metodo),
          p_recipiente: texto(this.recipiente),
          p_identificacao: texto(this.identificacao),
          p_precaucoes: texto(this.precaucoes),
          p_armazenamento: texto(this.armazenamento),
          p_limpeza: texto(this.limpeza),
        });
      } else {
        const faixa = this.tipoResultado.value === 'faixa';
        await this.banco.rpc('salvar_regra_analise', {
          p_id: id,
          p_versao: versao,
          p_material: this.material.value,
          p_tipo_analise: this.tipoAnalise.value,
          p_ensaio: this.ensaio.value,
          p_tipo_resultado: this.tipoResultado.value,
          p_minimo: (faixa ? numero(this.minimo.value) : null) as unknown as number,
          p_maximo: (faixa ? numero(this.maximo.value) : null) as unknown as number,
          p_unidade: ((faixa && this.unidade.value) || null) as unknown as string,
          p_exige_teor: this.exigeTeor.value === 'sim',
          p_metodo: texto(this.metodo),
        });
      }
      this.formAberto.set(false);
      this.aberta.set(null);
      this.aviso.set('Rascunho salvo. Envie para aprovação quando estiver pronto.');
      await this.carregar(this.pagina());
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Detalhe e caminho da regra
  protected async abrirDetalhe(r: Regra): Promise<void> {
    this.erro.set(null);
    this.aviso.set(null);
    this.erroDaJanela.set(null);
    this.pedirCodigo.set(false);
    for (const c of [this.senha, this.motivo, this.codigo]) c.reset('');
    try {
      await this.recarregarDetalhe(r);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  private async recarregarDetalhe(r: Regra): Promise<void> {
    const d = (await this.banco.rpc('detalhe_da_regra', {
      p_tabela: this.tabela(),
      p_regra: r.id,
    })) as unknown as Detalhe;
    this.detalhe.set(d);
    this.historico.set(
      this.sessao.pode('qualidade.regras', 'consultar_historico')
        ? (
            await this.banco.rpc('historico_da_regra', { p_tabela: this.tabela(), p_regra: r.id })
          ).map((h): Passo => ({
            em: h.em ?? '',
            de: h.de,
            para: h.para ?? '',
            motivo: h.motivo,
            assinada: !!h.assinada,
            quem: h.quem ?? '',
          }))
        : [],
    );
    this.aberta.set(r);
  }

  /** Executa um passo e recarrega a lista; a versão que a tela guarda vem da lista, nunca é inventada. */
  private async passo(
    mensagem: string,
    fazer: (r: Regra) => Promise<void>,
    fecharDepois = false,
  ): Promise<void> {
    const r = this.aberta();
    if (!r || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await fazer(r);
      this.aviso.set(mensagem);
      await this.carregar(this.pagina());
      const atual = this.linhas().find((x) => x.id === r.id);
      if (atual && !fecharDepois) {
        for (const c of [this.senha, this.motivo]) c.reset('');
        await this.recarregarDetalhe(atual);
      } else {
        this.aberta.set(null);
      }
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected enviar(): Promise<void> {
    return this.passo('Regra enviada para aprovação.', async (r) => {
      await this.banco.rpc('enviar_regra', {
        p_tabela: this.tabela(),
        p_regra: r.id,
        p_versao: r.versao,
      });
    });
  }

  protected descartar(): Promise<void> {
    return this.passo(
      'Rascunho descartado.',
      async (r) => {
        await this.banco.rpc('descartar_regra', {
          p_tabela: this.tabela(),
          p_regra: r.id,
          p_versao: r.versao,
          p_motivo: this.motivo.value,
        });
      },
      true,
    );
  }

  protected devolver(): Promise<void> {
    return this.passo('Regra devolvida ao rascunho.', async (r) => {
      await this.banco.rpc('devolver_regra', {
        p_tabela: this.tabela(),
        p_regra: r.id,
        p_versao: r.versao,
        p_motivo: this.motivo.value,
      });
    });
  }

  protected novaVersao(): Promise<void> {
    return this.passo(
      'Nova versão criada em rascunho. Edite e envie para aprovação.',
      async (r) => {
        await this.banco.rpc('nova_versao_regra', { p_tabela: this.tabela(), p_regra: r.id });
      },
      true,
    );
  }

  protected async aprovar(): Promise<void> {
    const r = this.aberta();
    if (!r || this.trabalhando()) return;
    this.erroDaJanela.set(null);
    const falha = await this.assinar(r);
    this.senha.reset('');
    if (falha) {
      this.erroDaJanela.set(falha);
      return;
    }
    await this.passo('Regra aprovada e em vigor.', async (x) => {
      await this.banco.rpc('aprovar_regra', {
        p_tabela: this.tabela(),
        p_regra: x.id,
        p_versao: x.versao,
      });
    });
  }

  /** Assina e devolve a mensagem de erro, ou null quando a assinatura foi registrada. */
  private async assinar(r: Regra): Promise<string | null> {
    this.trabalhando.set(true);
    try {
      const [ass] = await this.banco.rpc('assinar_registro', {
        p_tabela: this.tabela(),
        p_registro_id: r.id,
        p_significado: 'aprovador',
        p_motivo: 'Aprovação de regra de qualidade',
        p_senha: this.senha.value,
      });
      return ass?.ok ? null : (ass?.mensagem ?? 'A assinatura não foi registrada.');
    } catch (e) {
      const texto = mensagemDeErro(e);
      if (/duas etapas/i.test(texto)) this.pedirCodigo.set(true);
      return texto;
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
      const linhas = await this.banco.rpc('exportar_regras', {
        p_tabela: this.tabela(),
        p_situacao: this.filtroSituacao.value || undefined,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `regras-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'numero', rotulo: 'Número' },
            { chave: 'versao_regra', rotulo: 'Versão' },
            { chave: 'material', rotulo: 'Material' },
            { chave: 'tipo_analise', rotulo: 'Análise' },
            { chave: 'resumo', rotulo: 'Regra' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'cadastrado_em', rotulo: 'Cadastrada em' },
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
