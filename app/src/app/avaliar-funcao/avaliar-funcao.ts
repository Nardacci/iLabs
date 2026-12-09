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
import { BancoService, type LinhaDe } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';

const FUNCAO = 'avaliacao.funcoes';
const NOTAS: OpcaoDeLista[] = [1, 2, 3, 4, 5].map((n) => ({ valor: String(n), rotulo: String(n) }));
const TAREFA: OpcaoDeLista[] = [
  { valor: 'sim', rotulo: 'Sim' },
  { valor: 'com_ajuda', rotulo: 'Com ajuda' },
  { valor: 'nao', rotulo: 'Não' },
];
const RESULTADO: OpcaoDeLista[] = [
  { valor: 'atende', rotulo: 'Atende' },
  { valor: 'atende_em_parte', rotulo: 'Atende em parte' },
  { valor: 'nao_atende', rotulo: 'Não atende' },
];
const TIPO: OpcaoDeLista[] = [
  { valor: 'defeito', rotulo: 'Defeito' },
  { valor: 'melhoria', rotulo: 'Melhoria' },
  { valor: 'duvida', rotulo: 'Dúvida' },
];
const GRAVIDADE: OpcaoDeLista[] = [
  { valor: 'impede_uso', rotulo: 'Impede o uso' },
  { valor: 'atrapalha', rotulo: 'Atrapalha' },
  { valor: 'pequeno', rotulo: 'Pequeno' },
];
const rotuloDe = (opcoes: readonly OpcaoDeLista[], valor: string | null): string =>
  opcoes.find((o) => o.valor === valor)?.rotulo ?? '';

/**
 * Formulário B: o usuário avalia uma função (tela) que acabou de usar. A tela só coleta e mostra; quem recusa valores
 * fora da escala, defeito sem gravidade e qualquer alteração depois de enviado é o banco. A avaliação enviada não se altera.
 */
@Component({
  selector: 'il-avaliar-funcao',
  imports: [ReactiveFormsModule, Campo, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Avaliar uma função</h1>
    <p class="sub">
      Depois de usar uma tela, conte como foi. Leva menos de um minuto. A avaliação enviada não se
      altera: se precisar corrigir, envie outra.
    </p>
    @if (sucesso(); as texto) {
      <p class="msg ok" role="status">{{ texto }}</p>
    }
    @if (erro(); as texto) {
      <p class="msg bad" role="alert">{{ texto }}</p>
    }

    <section class="panel" aria-labelledby="av-resumo">
      <h2 id="av-resumo">Resumo da sua empresa</h2>
      <dl class="resumo">
        @for (i of resumo(); track i.rotulo) {
          <div>
            <dt>{{ i.rotulo }}</dt>
            <dd>{{ i.valor }}</dd>
          </div>
        }
      </dl>
    </section>

    @if (podeIncluir()) {
      <section class="panel" aria-labelledby="av-form">
        <h2 id="av-form">Nova avaliação</h2>
        <form [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          <il-campo
            rotulo="Módulo"
            [controle]="form.controls.modulo"
            [obrigatorio]="true"
            [maximo]="80"
          />
          <il-campo
            rotulo="Tela ou função"
            [controle]="form.controls.tela"
            [obrigatorio]="true"
            [maximo]="120"
          />
          <il-campo
            rotulo="Consegui fazer a tarefa?"
            tipo="lista"
            [opcoes]="tarefa"
            [controle]="form.controls.tarefa"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="O resultado foi o esperado pelo nosso procedimento?"
            tipo="lista"
            [opcoes]="resultado"
            [controle]="form.controls.resultado"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="As mensagens e os avisos foram claros? (1 a 5)"
            tipo="lista"
            [opcoes]="notas"
            [controle]="form.controls.mensagens_nota"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Faltou alguma informação ou passo que o nosso procedimento exige?"
            tipo="textolongo"
            [controle]="form.controls.faltou"
          />
          <il-campo
            rotulo="Nota geral desta função (1 a 5)"
            tipo="lista"
            [opcoes]="notas"
            [controle]="form.controls.nota_geral"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Isto é um defeito, uma melhoria ou uma dúvida?"
            tipo="lista"
            [opcoes]="tipo"
            [controle]="form.controls.tipo"
          />
          @if (ehDefeito()) {
            <il-campo
              rotulo="Gravidade do defeito"
              tipo="lista"
              [opcoes]="gravidade"
              [controle]="form.controls.gravidade"
              [obrigatorio]="true"
            />
          }
          <button class="btn primary" type="submit" [disabled]="enviando()">
            {{ enviando() ? 'Enviando…' : 'Enviar avaliação' }}
          </button>
        </form>
      </section>
    }

    <section class="panel" aria-labelledby="av-lista">
      <h2 id="av-lista">Últimas avaliações</h2>
      <div class="scroll-x">
        <table>
          <caption class="sr">
            Últimas avaliações de funções da sua empresa
          </caption>
          <thead>
            <tr>
              <th scope="col">Quando</th>
              <th scope="col">Módulo</th>
              <th scope="col">Tela</th>
              <th scope="col">Resultado</th>
              <th scope="col">Nota</th>
              <th scope="col">Tipo</th>
              <th scope="col">Gravidade</th>
            </tr>
          </thead>
          <tbody>
            @for (a of avaliacoes(); track a.id) {
              <tr>
                <td>{{ a.criado_em | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td>{{ a.modulo }}</td>
                <td>{{ a.tela }}</td>
                <td>{{ rotulo(resultado, a.resultado) }}</td>
                <td>{{ a.nota_geral }}</td>
                <td>{{ rotulo(tipo, a.tipo) }}</td>
                <td>{{ rotulo(gravidade, a.gravidade) }}</td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7">{{ carregando() ? 'Carregando…' : 'Nenhuma avaliação ainda.' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class AvaliarFuncao implements OnInit {
  private readonly consulta = inject(ConsultaService);
  private readonly banco = inject(BancoService);
  private readonly sessao = inject(SessaoService);

  protected readonly notas = NOTAS;
  protected readonly tarefa = TAREFA;
  protected readonly resultado = RESULTADO;
  protected readonly tipo = TIPO;
  protected readonly gravidade = GRAVIDADE;
  protected readonly rotulo = rotuloDe;

  protected readonly avaliacoes = signal<LinhaDe<'avaliacoes_funcao'>[]>([]);
  protected readonly indicadores = signal<Record<string, number | null>>({});
  protected readonly carregando = signal(true);
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);
  protected readonly podeIncluir = computed(() => this.sessao.pode(FUNCAO, 'incluir'));

  protected readonly form = new FormGroup({
    modulo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(80)],
    }),
    tela: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(120)],
    }),
    tarefa: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    resultado: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    mensagens_nota: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    faltou: new FormControl('', { nonNullable: true }),
    nota_geral: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    tipo: new FormControl('', { nonNullable: true }),
    gravidade: new FormControl('', { nonNullable: true }),
  });
  private readonly tipoEscolhido = signal('');
  protected readonly ehDefeito = computed(() => this.tipoEscolhido() === 'defeito');

  protected readonly resumo = computed(() => {
    const i = this.indicadores();
    const numero = (v: number | null | undefined, casas = 1): string =>
      v === null || v === undefined
        ? 'sem avaliações'
        : v.toLocaleString('pt-BR', { maximumFractionDigits: casas });
    const pct = (v: number | null | undefined): string =>
      v === null || v === undefined ? 'sem avaliações' : `${Math.round(v * 100)}%`;
    return [
      { rotulo: 'Funções avaliadas', valor: numero(i['funcoes_avaliadas'], 0) },
      { rotulo: 'Nota média (1 a 5)', valor: numero(i['nota_media_funcoes']) },
      { rotulo: 'Funções que atendem', valor: pct(i['funcoes_que_atendem']) },
      { rotulo: 'Tarefa concluída', valor: pct(i['conclusao_da_tarefa']) },
      { rotulo: 'Defeitos que impedem o uso', valor: numero(i['defeitos_que_impedem_o_uso'], 0) },
    ];
  });

  constructor() {
    this.form.controls.tipo.valueChanges.subscribe((v) => this.tipoEscolhido.set(v));
  }

  ngOnInit(): void {
    void this.carregar();
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    try {
      const [pagina, painel] = await Promise.all([
        this.consulta.listar({
          tabela: 'avaliacoes_funcao',
          colunasDeBusca: ['modulo', 'tela'],
          busca: '',
          pagina: 1,
          tamanho: 20,
          ordenarPor: 'criado_em',
          decrescente: true,
        }),
        this.banco.rpc('painel_avaliacoes'),
      ]);
      this.avaliacoes.set(pagina.linhas);
      this.indicadores.set(Object.fromEntries(painel.map((l) => [l.indicador ?? '', l.valor])));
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
      await this.consulta.incluir('avaliacoes_funcao', {
        modulo: v.modulo.trim(),
        tela: v.tela.trim(),
        tarefa: v.tarefa,
        resultado: v.resultado,
        mensagens_nota: Number(v.mensagens_nota),
        faltou: v.faltou.trim() || null,
        nota_geral: Number(v.nota_geral),
        tipo: v.tipo || null,
        gravidade: v.gravidade || null,
      });
      this.form.reset();
      this.sucesso.set('Avaliação enviada. Obrigado.');
      await this.carregar();
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
