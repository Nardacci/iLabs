import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { type LinhaDe } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';

const FUNCAO = 'avaliacao.periodica';
const ADEQUADO: OpcaoDeLista[] = [
  { valor: 'atende', rotulo: 'Atende' },
  { valor: 'atende_em_parte', rotulo: 'Atende em parte' },
  { valor: 'nao_atende', rotulo: 'Não atende' },
];
const SIM_NAO: OpcaoDeLista[] = [
  { valor: 'sim', rotulo: 'Sim' },
  { valor: 'nao', rotulo: 'Não' },
];
const NOTAS_1_A_5: OpcaoDeLista[] = [1, 2, 3, 4, 5].map((n) => ({
  valor: String(n),
  rotulo: String(n),
}));
const NOTAS_0_A_10: OpcaoDeLista[] = Array.from({ length: 11 }, (_, n) => ({
  valor: String(n),
  rotulo: String(n),
}));
const rotuloDe = (opcoes: readonly OpcaoDeLista[], valor: string): string =>
  opcoes.find((o) => o.valor === valor)?.rotulo ?? valor;

/**
 * Formulário D: a avaliação periódica do sistema (RDC 658/2022, art. 35). A tela só coleta e mostra; o banco confere
 * os limites (resolvidos não passam do total, notas dentro da escala, "quais partes revalidar" obrigatório quando a
 * resposta é "sim") e a avaliação, depois de registrada, não se altera.
 */
@Component({
  selector: 'il-avaliacao-periodica',
  imports: [ReactiveFormsModule, Campo, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Avaliação periódica do sistema</h1>
    <p class="sub">
      A cada período, o responsável pelo sistema registra se ele continua adequado ao procedimento
      da empresa. Depois de registrada, a avaliação não se altera.
    </p>
    @if (sucesso(); as texto) {
      <p class="msg ok" role="status">{{ texto }}</p>
    }
    @if (erro(); as texto) {
      <p class="msg bad" role="alert">{{ texto }}</p>
    }

    @if (podeIncluir()) {
      <section class="panel" aria-labelledby="ap-form">
        <h2 id="ap-form">Registrar a avaliação</h2>
        <form [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          <il-campo
            rotulo="Período avaliado"
            dica="Exemplo: 2027-S1"
            [controle]="form.controls.periodo"
            [obrigatorio]="true"
            [maximo]="40"
          />
          <il-campo
            rotulo="O sistema continua adequado ao nosso procedimento?"
            tipo="lista"
            [opcoes]="adequado"
            [controle]="form.controls.adequado"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Incidentes no período"
            tipo="number"
            [controle]="form.controls.incidentes"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Incidentes resolvidos"
            tipo="number"
            dica="Não pode passar do total de incidentes."
            [controle]="form.controls.resolvidos"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Houve mudança no nosso processo que o sistema não acompanhou?"
            tipo="textolongo"
            [controle]="form.controls.mudanca"
          />
          <il-campo
            rotulo="Satisfação geral (1 a 5)"
            tipo="lista"
            [opcoes]="notas1a5"
            [controle]="form.controls.satisfacao"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="De 0 a 10, quanto recomendaria o iLabs a outra fábrica?"
            tipo="lista"
            [opcoes]="notas0a10"
            [controle]="form.controls.recomendacao"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Precisamos revalidar alguma parte?"
            tipo="lista"
            [opcoes]="simNao"
            [controle]="form.controls.revalidar"
            [obrigatorio]="true"
          />
          @if (revalidar()) {
            <il-campo
              rotulo="Quais partes?"
              tipo="textolongo"
              [controle]="form.controls.quais"
              [obrigatorio]="true"
            />
          }
          <button class="btn primary" type="submit" [disabled]="enviando()">
            {{ enviando() ? 'Registrando…' : 'Registrar avaliação' }}
          </button>
        </form>
      </section>
    }

    <section class="panel" aria-labelledby="ap-lista">
      <h2 id="ap-lista">Avaliações registradas</h2>
      <div class="scroll-x">
        <table>
          <caption class="sr">
            Avaliações periódicas do sistema
          </caption>
          <thead>
            <tr>
              <th scope="col">Período</th>
              <th scope="col">Registrada em</th>
              <th scope="col">Adequação</th>
              <th scope="col">Incidentes (resolvidos/total)</th>
              <th scope="col">Satisfação</th>
              <th scope="col">Recomendação</th>
              <th scope="col">Revalidar</th>
            </tr>
          </thead>
          <tbody>
            @for (a of avaliacoes(); track a.id) {
              <tr>
                <td>{{ a.periodo }}</td>
                <td>{{ a.criado_em | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td>{{ rotulo(adequado, a.adequado) }}</td>
                <td>{{ a.incidentes_resolvidos }}/{{ a.incidentes_no_periodo }}</td>
                <td>{{ a.satisfacao }}</td>
                <td>{{ a.recomendacao }}</td>
                <td>{{ a.revalidar ? a.revalidar_quais : 'Não' }}</td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7">
                  {{ carregando() ? 'Carregando…' : 'Nenhuma avaliação registrada ainda.' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class AvaliacaoPeriodica implements OnInit {
  private readonly consulta = inject(ConsultaService);
  private readonly sessao = inject(SessaoService);

  protected readonly adequado = ADEQUADO;
  protected readonly simNao = SIM_NAO;
  protected readonly notas1a5 = NOTAS_1_A_5;
  protected readonly notas0a10 = NOTAS_0_A_10;
  protected readonly rotulo = rotuloDe;

  protected readonly avaliacoes = signal<LinhaDe<'avaliacoes_periodicas'>[]>([]);
  protected readonly carregando = signal(true);
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);
  protected readonly podeIncluir = computed(() => this.sessao.pode(FUNCAO, 'incluir'));

  protected readonly form = new FormGroup({
    periodo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(40)],
    }),
    adequado: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    incidentes: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    resolvidos: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    mudanca: new FormControl('', { nonNullable: true }),
    satisfacao: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    recomendacao: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    revalidar: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    quais: new FormControl('', { nonNullable: true }),
  });
  private readonly revalidarEscolhido = signal('');
  protected readonly revalidar = computed(() => this.revalidarEscolhido() === 'sim');

  constructor() {
    this.form.controls.revalidar.valueChanges.subscribe((v) => this.revalidarEscolhido.set(v));
  }

  ngOnInit(): void {
    void this.carregar();
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    try {
      const pagina = await this.consulta.listar({
        tabela: 'avaliacoes_periodicas',
        colunasDeBusca: ['periodo'],
        busca: '',
        pagina: 1,
        tamanho: 20,
        ordenarPor: 'criado_em',
        decrescente: true,
      });
      this.avaliacoes.set(pagina.linhas);
    } catch (e) {
      this.erro.set(mensagemDeErro(e, 'Não foi possível carregar as avaliações.'));
    } finally {
      this.carregando.set(false);
    }
  }

  protected async enviar(): Promise<void> {
    this.erro.set(null);
    this.sucesso.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.enviando.set(true);
    try {
      await this.consulta.incluir('avaliacoes_periodicas', {
        periodo: v.periodo.trim(),
        adequado: v.adequado,
        incidentes_no_periodo: Number(v.incidentes),
        incidentes_resolvidos: Number(v.resolvidos),
        mudanca_nao_acompanhada: v.mudanca.trim() || null,
        satisfacao: Number(v.satisfacao),
        recomendacao: Number(v.recomendacao),
        revalidar: v.revalidar === 'sim',
        revalidar_quais: v.revalidar === 'sim' ? v.quais.trim() || null : null,
      });
      this.form.reset();
      this.sucesso.set('Avaliação registrada. Ela não se altera mais.');
      await this.carregar();
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
