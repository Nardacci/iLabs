import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { baixarArquivo, gerarCsv } from '../compartilhado/dados/csv';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

type Aba = 'identidade' | 'estoque' | 'seguranca';

interface Parametro {
  chave: string;
  aba: string;
  grupo: string;
  rotulo: string;
  ajuda: string;
  tipo: string;
  minimo: number | null;
  maximo: number | null;
  tamanhoMax: number | null;
  obrigatorio: boolean;
  padrao: string | null;
  usadoPor: string | null;
  valor: string | null;
  definido: boolean;
  diferenteDoPadrao: boolean;
  afrouxou: boolean;
}

interface Historico {
  em: string;
  quem: string;
  antes: string | null;
  depois: string | null;
  afrouxou: boolean;
  motivo: string | null;
}

/** Um campo da aba Segurança. Faixas só para ajudar quem digita; o banco confere de novo. */
interface CampoDeSeguranca {
  chave: string;
  rotulo: string;
  tipo: 'inteiro' | 'simnao';
  dica: string;
  opcional?: boolean;
}

const CAMPOS_DE_SEGURANCA: readonly CampoDeSeguranca[] = [
  {
    chave: 'senha_minimo',
    rotulo: 'Tamanho mínimo da senha',
    tipo: 'inteiro',
    dica: 'De 12 a 128 caracteres.',
  },
  {
    chave: 'senha_validade_dias',
    rotulo: 'Validade da senha (dias)',
    tipo: 'inteiro',
    dica: 'Vazio = a senha não vence.',
    opcional: true,
  },
  {
    chave: 'inatividade_minutos',
    rotulo: 'Sair depois de (minutos parado)',
    tipo: 'inteiro',
    dica: 'De 1 a 120 minutos.',
  },
  {
    chave: 'tentativas_max',
    rotulo: 'Tentativas de senha antes de bloquear',
    tipo: 'inteiro',
    dica: 'De 3 a 20.',
  },
  {
    chave: 'janela_minutos',
    rotulo: 'Janela das tentativas (minutos)',
    tipo: 'inteiro',
    dica: 'De 1 a 1440.',
  },
  {
    chave: 'bloqueio_minutos',
    rotulo: 'Tempo de bloqueio (minutos)',
    tipo: 'inteiro',
    dica: 'De 1 a 1440.',
  },
  {
    chave: 'convite_validade_horas',
    rotulo: 'Validade do convite (horas)',
    tipo: 'inteiro',
    dica: 'De 1 a 720 horas.',
  },
  {
    chave: 'dupla_etapa_aprova',
    rotulo: 'Dupla verificação (2FA) obrigatória para quem aprova',
    tipo: 'simnao',
    dica: 'Quem aprova ou assina precisa confirmar a identidade em duas etapas.',
  },
  {
    chave: 'dupla_etapa_admin',
    rotulo: 'Dupla verificação (2FA) obrigatória para administradores',
    tipo: 'simnao',
    dica: 'A validar com a empresa antes de ligar.',
  },
];

const SIM_NAO: readonly OpcaoDeLista[] = [
  { valor: 'true', rotulo: 'Sim' },
  { valor: 'false', rotulo: 'Não' },
];

const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'
  .split(' ')
  .map((u): OpcaoDeLista => ({ valor: u, rotulo: u }));

function texto(valor: string | number | boolean | null | undefined): string {
  return valor === null || valor === undefined ? '' : String(valor);
}

function simNao(valor: string | null): string {
  return valor === 'true' ? 'Sim' : valor === 'false' ? 'Não' : (valor ?? 'não definido');
}

/**
 * Configuração da Plataforma: parâmetros da empresa (identidade e regras do Estoque) e política de segurança.
 * A tela só apresenta e coleta: tipo, faixa, obrigatoriedade, padrão e "diferente do padrão" são decididos
 * e conferidos pelo banco em toda gravação (AR-CFG-01).
 */
@Component({
  selector: 'il-configuracao',
  imports: [ReactiveFormsModule, Campo, Janela, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Configuração da Plataforma</h1>
      @if (podeImprimir()) {
        <button
          type="button"
          class="btn nao-imprimir"
          [disabled]="exportando()"
          (click)="exportar()"
        >
          {{ exportando() ? 'Exportando…' : 'Exportar (CSV)' }}
        </button>
      }
    </div>
    <p>
      O que a norma deixa para a empresa decidir fica aqui. Valores que a empresa precisa definir
      aparecem como
      <strong>não definido</strong> até serem preenchidos; a função que depende deles fica bloqueada
      até lá.
    </p>

    <div role="tablist" aria-label="Grupos da configuração" class="barra">
      @for (a of abas(); track a.chave) {
        <button
          type="button"
          role="tab"
          class="btn"
          [attr.aria-selected]="aba() === a.chave"
          [class.primary]="aba() === a.chave"
          (click)="trocar(a.chave)"
        >
          {{ a.rotulo }}
        </button>
      }
    </div>

    <section class="panel" role="tabpanel" [attr.aria-label]="rotuloDaAba()">
      @if (erro(); as texto) {
        <p class="msg bad" role="alert">{{ texto }}</p>
      }
      @if (aviso(); as texto) {
        <p class="msg ok" role="status">{{ texto }}</p>
      }
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (aba() === 'seguranca') {
        <form [formGroup]="formSeguranca" (ngSubmit)="pedirConfirmacao()" novalidate>
          @for (c of camposDeSeguranca; track c.chave) {
            <il-campo
              [rotulo]="c.rotulo"
              [tipo]="c.tipo === 'simnao' ? 'lista' : 'text'"
              [opcoes]="simNaoOpcoes"
              [dica]="c.dica"
              [modo]="c.tipo === 'inteiro' ? 'numeric' : undefined"
              [controle]="controleDeSeguranca(c.chave)"
            />
          }
          @if (podeAlterarSeguranca()) {
            <div class="acoes">
              <button type="submit" class="btn primary" [disabled]="trabalhando()">Salvar</button>
            </div>
          } @else {
            <p class="msg warn">Você pode ver, mas não alterar a política de segurança.</p>
          }
        </form>
      } @else {
        <form [formGroup]="form" (ngSubmit)="pedirConfirmacao()" novalidate>
          @for (g of gruposDaAba(); track g.nome) {
            <h2>{{ g.nome }}</h2>
            @for (p of g.itens; track p.chave) {
              <div class="parametro">
                <il-campo
                  [rotulo]="p.rotulo"
                  [tipo]="p.tipo === 'simnao' || p.tipo === 'uf' ? 'lista' : 'text'"
                  [opcoes]="p.tipo === 'uf' ? ufs : simNaoOpcoes"
                  [obrigatorio]="p.obrigatorio"
                  [dica]="p.ajuda"
                  [modo]="
                    p.tipo === 'inteiro' ? 'numeric' : p.tipo === 'decimal' ? 'decimal' : undefined
                  "
                  [controle]="controle(p.chave)"
                />
                <p class="sub">
                  @if (!p.definido) {
                    <span class="pill bad">não definido</span>
                  } @else if (p.afrouxou) {
                    <span class="pill warn">afrouxou o padrão</span>
                  } @else if (p.diferenteDoPadrao) {
                    <span class="pill warn">diferente do padrão</span>
                  }
                  @if (p.padrao !== null) {
                    Padrão: {{ p.tipo === 'simnao' ? sim(p.padrao) : p.padrao }}.
                  }
                  @if (p.usadoPor) {
                    Usado por: {{ p.usadoPor }}.
                  }
                  @if (podeHistorico()) {
                    <button type="button" class="btn" (click)="verHistorico(p)">Histórico</button>
                  }
                </p>
              </div>
            }
          }
          @if (podeAlterar()) {
            <div class="acoes">
              <button type="submit" class="btn primary" [disabled]="trabalhando()">Salvar</button>
            </div>
          } @else {
            <p class="msg warn">Você pode ver, mas não alterar a configuração.</p>
          }
        </form>
      }
    </section>

    @if (confirmando()) {
      <il-janela titulo="Confirmar as alterações" (fechar)="fecharConfirmacao()">
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <form [formGroup]="formMotivo" (ngSubmit)="confirmar()" novalidate>
          <p>O que vai mudar:</p>
          <ul class="resumo-mudancas">
            @for (m of mudancas(); track m) {
              <li>{{ m }}</li>
            }
          </ul>
          <il-campo
            rotulo="Motivo da alteração (obrigatório)"
            tipo="textolongo"
            [obrigatorio]="true"
            dica="Pelo menos 5 caracteres. Fica registrado na auditoria, com o antes e o depois."
            [controle]="motivo"
          />
          <div class="acoes">
            <button type="submit" class="btn primary" [disabled]="trabalhando()">
              Confirmar e salvar
            </button>
            <button type="button" class="btn" (click)="fecharConfirmacao()">Voltar</button>
          </div>
        </form>
      </il-janela>
    }

    @if (historico(); as h) {
      <il-janela [titulo]="'Histórico: ' + h.rotulo" (fechar)="historico.set(null)">
        @if (h.linhas.length === 0) {
          <p>Ainda não houve mudança neste parâmetro.</p>
        } @else {
          <div class="scroll-x">
            <table>
              <caption class="sr">
                Histórico do parâmetro
              </caption>
              <thead>
                <tr>
                  <th scope="col">Quando</th>
                  <th scope="col">Quem</th>
                  <th scope="col">De</th>
                  <th scope="col">Para</th>
                  <th scope="col">Motivo</th>
                </tr>
              </thead>
              <tbody>
                @for (l of h.linhas; track l.em + l.depois) {
                  <tr>
                    <td>{{ l.em | date: 'dd/MM/yyyy HH:mm' }}</td>
                    <td>{{ l.quem }}</td>
                    <td>{{ h.simNao ? sim(l.antes) : (l.antes ?? 'não definido') }}</td>
                    <td>
                      {{ h.simNao ? sim(l.depois) : (l.depois ?? 'não definido') }}
                      @if (l.afrouxou) {
                        <span class="pill warn">afrouxou</span>
                      }
                    </td>
                    <td>{{ l.motivo }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </il-janela>
    }
  `,
})
export class Configuracao implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  private readonly sessao = inject(SessaoService);

  protected readonly camposDeSeguranca = CAMPOS_DE_SEGURANCA;
  protected readonly simNaoOpcoes = SIM_NAO;
  protected readonly ufs = UFS;

  protected readonly aba = signal<Aba>('identidade');
  protected readonly parametros = signal<Parametro[]>([]);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly confirmando = signal(false);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly mudancas = signal<string[]>([]);
  protected readonly historico = signal<{
    rotulo: string;
    simNao: boolean;
    linhas: Historico[];
  } | null>(null);

  protected readonly form = new FormGroup<Record<string, FormControl<string>>>({});
  protected readonly formSeguranca = new FormGroup<Record<string, FormControl<string>>>({});
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly formMotivo = new FormGroup({ motivo: this.motivo });

  /** O que a tela mostrou ao abrir: serve para achar o que mudou e para o banco avisar de edição concorrente. */
  private inicial: Record<string, string> = {};
  private inicialSeguranca: Record<string, string> = {};
  private lidoEm: string | null = null;

  protected readonly podeAlterar = computed(() =>
    this.sessao.pode('cadastros.parametros', 'alterar'),
  );
  protected readonly podeImprimir = computed(() =>
    this.sessao.pode('cadastros.parametros', 'imprimir'),
  );
  protected readonly podeHistorico = computed(() =>
    this.sessao.pode('cadastros.parametros', 'consultar_historico'),
  );
  protected readonly podeVerSeguranca = computed(() =>
    this.sessao.pode('acesso.politica_seguranca', 'consultar'),
  );
  protected readonly podeAlterarSeguranca = computed(() =>
    this.sessao.pode('acesso.politica_seguranca', 'alterar'),
  );

  protected readonly abas = computed(() => {
    const lista: { chave: Aba; rotulo: string }[] = [
      { chave: 'identidade', rotulo: 'Identidade' },
      { chave: 'estoque', rotulo: 'Estoque e qualidade' },
    ];
    if (this.podeVerSeguranca()) lista.push({ chave: 'seguranca', rotulo: 'Segurança' });
    return lista;
  });
  protected readonly rotuloDaAba = computed(
    () => this.abas().find((a) => a.chave === this.aba())?.rotulo ?? '',
  );
  protected readonly gruposDaAba = computed(() => {
    const grupos = new Map<string, Parametro[]>();
    for (const p of this.parametros().filter((x) => x.aba === this.aba())) {
      grupos.set(p.grupo, [...(grupos.get(p.grupo) ?? []), p]);
    }
    return [...grupos].map(([nome, itens]) => ({ nome, itens }));
  });

  ngOnInit(): void {
    void this.carregar();
  }

  protected sim(valor: string | null): string {
    return simNao(valor);
  }

  protected controle(chave: string): FormControl<string> {
    return this.form.get(chave) as FormControl<string>;
  }

  protected controleDeSeguranca(chave: string): FormControl<string> {
    return this.formSeguranca.get(chave) as FormControl<string>;
  }

  protected trocar(aba: Aba): void {
    this.aba.set(aba);
    this.erro.set(null);
    this.aviso.set(null);
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    try {
      const linhas = await this.banco.rpc('listar_parametros');
      this.lidoEm = new Date().toISOString();
      const lista = linhas.map((l): Parametro => ({
        chave: texto(l.chave),
        aba: texto(l.aba),
        grupo: texto(l.grupo),
        rotulo: texto(l.rotulo),
        ajuda: texto(l.ajuda),
        tipo: texto(l.tipo),
        minimo: l.minimo,
        maximo: l.maximo,
        tamanhoMax: l.tamanho_max,
        obrigatorio: l.obrigatorio === true,
        padrao: l.padrao,
        usadoPor: l.usado_por,
        valor: l.valor,
        definido: l.definido === true,
        diferenteDoPadrao: l.diferente_do_padrao === true,
        afrouxou: l.afrouxou === true,
      }));
      for (const nome of Object.keys(this.form.controls))
        (this.form as FormGroup).removeControl(nome);
      this.inicial = {};
      for (const p of lista) {
        const valor = p.valor ?? p.padrao ?? '';
        this.inicial[p.chave] = valor;
        this.form.addControl(p.chave, new FormControl(valor, { nonNullable: true }));
      }
      this.parametros.set(lista);
      await this.carregarSeguranca();
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  private async carregarSeguranca(): Promise<void> {
    if (!this.podeVerSeguranca()) return;
    const [linha] = await this.consulta.linhas('politica_seguranca', '*');
    for (const nome of Object.keys(this.formSeguranca.controls))
      (this.formSeguranca as FormGroup).removeControl(nome);
    this.inicialSeguranca = {};
    for (const c of CAMPOS_DE_SEGURANCA) {
      const bruto = linha?.[c.chave] as string | number | boolean | null | undefined;
      const valor = texto(bruto);
      this.inicialSeguranca[c.chave] = valor;
      this.formSeguranca.addControl(c.chave, new FormControl(valor, { nonNullable: true }));
    }
  }

  /** Só o que o usuário mexeu entra na gravação; o banco confere tipo, faixa e motivo. */
  private alteradas(): {
    chave: string;
    rotulo: string;
    antes: string;
    depois: string;
    simnao: boolean;
  }[] {
    if (this.aba() === 'seguranca') {
      return CAMPOS_DE_SEGURANCA.flatMap((c) => {
        const antes = this.inicialSeguranca[c.chave] ?? '';
        const depois = this.controleDeSeguranca(c.chave).value.trim();
        return antes === depois
          ? []
          : [{ chave: c.chave, rotulo: c.rotulo, antes, depois, simnao: c.tipo === 'simnao' }];
      });
    }
    return this.parametros()
      .filter((p) => p.aba === this.aba())
      .flatMap((p) => {
        const antes = this.inicial[p.chave] ?? '';
        const depois = this.controle(p.chave).value.trim();
        return antes === depois
          ? []
          : [{ chave: p.chave, rotulo: p.rotulo, antes, depois, simnao: p.tipo === 'simnao' }];
      });
  }

  protected pedirConfirmacao(): void {
    this.erro.set(null);
    this.aviso.set(null);
    const lista = this.alteradas();
    if (lista.length === 0) {
      this.erro.set('Nada mudou.');
      return;
    }
    const mostrar = (valor: string, simnao: boolean): string =>
      valor === '' ? 'vazio' : simnao ? simNao(valor) : valor;
    this.mudancas.set(
      lista.map(
        (m) => `${m.rotulo}: ${mostrar(m.antes, m.simnao)} → ${mostrar(m.depois, m.simnao)}`,
      ),
    );
    this.erroDaJanela.set(null);
    this.confirmando.set(true);
  }

  protected fecharConfirmacao(): void {
    this.confirmando.set(false);
  }

  protected async confirmar(): Promise<void> {
    this.motivo.markAsTouched();
    if (this.motivo.value.trim().length < 5) {
      this.erroDaJanela.set('Informe o motivo da alteração (pelo menos 5 caracteres).');
      return;
    }
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    const lista = this.alteradas();
    try {
      if (this.aba() === 'seguranca') {
        const valores: Record<string, string | boolean | number | null> = {};
        for (const m of lista) {
          valores[m.chave] = m.simnao
            ? m.depois === 'true'
            : m.depois === ''
              ? null
              : Number(m.depois);
        }
        await this.banco.rpc('alterar_politica_seguranca', {
          p_alteracoes: valores,
          p_motivo: this.motivo.value,
        });
        this.aviso.set(`Política de segurança salva. ${lista.length} item(ns) alterado(s).`);
      } else {
        const valores: Record<string, string | null> = {};
        for (const m of lista) valores[m.chave] = m.depois === '' ? null : m.depois;
        const n = await this.banco.rpc('salvar_parametros', {
          p_valores: valores,
          p_motivo: this.motivo.value,
          p_lido_em: this.lidoEm ?? undefined,
        });
        this.aviso.set(`Configuração salva. ${n} parâmetro(s) alterado(s).`);
      }
      this.confirmando.set(false);
      this.motivo.reset('');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async verHistorico(p: Parametro): Promise<void> {
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('historico_do_parametro', { p_chave: p.chave });
      this.historico.set({
        rotulo: p.rotulo,
        simNao: p.tipo === 'simnao',
        linhas: linhas.map((l) => ({
          em: texto(l.em),
          quem: texto(l.quem),
          antes: l.antes,
          depois: l.depois,
          afrouxou: l.afrouxou === true,
          motivo: l.motivo,
        })),
      });
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  protected async exportar(): Promise<void> {
    if (this.exportando()) return;
    this.exportando.set(true);
    this.erro.set(null);
    this.aviso.set(null);
    try {
      const linhas = await this.banco.rpc('exportar_parametros');
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `configuracao-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'aba', rotulo: 'Aba' },
            { chave: 'grupo', rotulo: 'Grupo' },
            { chave: 'parametro', rotulo: 'Parâmetro' },
            { chave: 'valor', rotulo: 'Valor' },
            { chave: 'padrao', rotulo: 'Padrão' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'usado_por', rotulo: 'Usado por' },
          ],
          linhas,
        ),
      );
      this.aviso.set(
        `Configuração exportada (${linhas.length} linha(s)) e registrada na auditoria.`,
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.exportando.set(false);
    }
  }
}
