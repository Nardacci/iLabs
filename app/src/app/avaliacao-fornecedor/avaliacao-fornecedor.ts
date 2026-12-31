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

const FUNCAO = 'avaliacao.fornecedor';
const NOTA: OpcaoDeLista[] = [
  { valor: '', rotulo: '(ainda não avaliada)' },
  { valor: 'atende', rotulo: 'Atende' },
  { valor: 'atende_em_parte', rotulo: 'Atende em parte' },
  { valor: 'nao_atende', rotulo: 'Não atende' },
  { valor: 'nao_se_aplica', rotulo: 'Não se aplica' },
];
const rotuloDe = (valor: string | null): string =>
  NOTA.find((o) => o.valor === (valor ?? ''))?.rotulo ?? '';

/** As 12 perguntas do formulário A, com o artigo da RDC 658/2022 que cada uma atende. Só texto de apresentação. */
const PERGUNTAS = [
  ['A1', 'O sistema é desenvolvido sob um sistema de qualidade? Há documento que prove?', '21'],
  ['A2', 'Os requisitos do sistema são rastreáveis até os testes?', '20'],
  ['A3', 'Há avaliação de risco do sistema e do ciclo de vida?', '8, 9'],
  [
    'A4',
    'Há evidência de testes, com limites de dados e de parâmetros e tratamento de erros?',
    '23',
  ],
  ['A5', 'O ambiente em que os testes foram feitos é descrito e adequado?', '23 §2'],
  ['A6', 'Há controle de mudança, com aviso do que mudou em cada versão?', '34'],
  ['A7', 'Há cópia de segurança e teste de restauração?', '30, 45'],
  ['A8', 'Há plano de continuidade e de saída do contrato (devolução dos dados)?', '44'],
  ['A9', 'Como os incidentes do sistema são tratados e comunicados ao cliente?', '40'],
  ['A10', 'Onde os dados ficam (nuvem) e quem tem acesso?', '11 a 14'],
  ['A11', 'A empresa aceita auditoria do cliente?', '12'],
  ['A12', 'Há suporte, com prazo de resposta definido?', '13'],
] as const;

function texto(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

/**
 * Formulário A: a Qualidade do cliente avalia o fornecedor do sistema, pergunta por pergunta (12 perguntas, com a
 * resposta do fornecedor, a prova e a avaliação). A tela só coleta e mostra; o banco recusa pergunta fora de A1 a A12,
 * recusa concluir com perguntas sem avaliação e não deixa mudar uma avaliação concluída.
 */
@Component({
  selector: 'il-avaliacao-fornecedor',
  imports: [ReactiveFormsModule, Campo, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Avaliação do fornecedor</h1>
    <p class="sub">
      O fornecedor responde e anexa a prova; a Qualidade avalia cada resposta. Quando as 12
      perguntas estiverem avaliadas, conclua: depois disso a avaliação não muda mais.
    </p>
    @if (sucesso(); as t) {
      <p class="msg ok" role="status">{{ t }}</p>
    }
    @if (erro(); as t) {
      <p class="msg bad" role="alert">{{ t }}</p>
    }

    @if (aberta(); as av) {
      <section class="panel" aria-labelledby="af-aberta">
        <h2 id="af-aberta">{{ av.fornecedor }}</h2>
        <form [formGroup]="itens" (ngSubmit)="salvar()" novalidate>
          @for (p of perguntas; track p[0]) {
            <fieldset class="pergunta">
              <legend>{{ p[0] }} · {{ p[1] }} (artigo {{ p[2] }})</legend>
              <il-campo
                rotulo="Resposta do fornecedor"
                tipo="textolongo"
                [controle]="resposta(p[0])"
              />
              <il-campo rotulo="Prova (documento ou referência)" [controle]="prova(p[0])" />
              <il-campo
                rotulo="Avaliação da Qualidade"
                tipo="lista"
                [opcoes]="nota"
                [controle]="avaliacao(p[0])"
              />
            </fieldset>
          }
          @if (av.situacao === 'em_andamento' && podeAlterar()) {
            <button class="btn primary" type="submit" [disabled]="enviando()">
              {{ enviando() ? 'Salvando…' : 'Salvar respostas' }}
            </button>
            <button class="btn" type="button" [disabled]="enviando()" (click)="concluir()">
              Concluir avaliação
            </button>
          }
          <button class="btn" type="button" (click)="fechar()">Voltar à lista</button>
        </form>
      </section>
    } @else {
      @if (podeIncluir()) {
        <section class="panel" aria-labelledby="af-nova">
          <h2 id="af-nova">Nova avaliação</h2>
          <form [formGroup]="nova" (ngSubmit)="criar()" novalidate>
            <il-campo
              rotulo="Fornecedor avaliado"
              [controle]="nova.controls.fornecedor"
              [obrigatorio]="true"
              [maximo]="160"
            />
            <button class="btn primary" type="submit" [disabled]="enviando()">
              Abrir avaliação
            </button>
          </form>
        </section>
      }
      <section class="panel" aria-labelledby="af-lista">
        <h2 id="af-lista">Avaliações</h2>
        <div class="scroll-x">
          <table>
            <caption class="sr">
              Avaliações de fornecedor
            </caption>
            <thead>
              <tr>
                <th scope="col">Fornecedor</th>
                <th scope="col">Situação</th>
                <th scope="col">Concluída em</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (a of avaliacoes(); track a.id) {
                <tr>
                  <td>{{ a.fornecedor }}</td>
                  <td>{{ a.situacao === 'concluida' ? 'Concluída' : 'Em andamento' }}</td>
                  <td>{{ a.concluida_em ? (a.concluida_em | date: 'dd/MM/yyyy HH:mm') : '' }}</td>
                  <td>
                    <button type="button" class="btn small" (click)="abrir(a)">
                      {{ a.situacao === 'concluida' ? 'Ver' : 'Abrir' }}
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="4">
                    {{ carregando() ? 'Carregando…' : 'Nenhuma avaliação registrada ainda.' }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }
  `,
})
export class AvaliacaoFornecedor implements OnInit {
  private readonly consulta = inject(ConsultaService);
  private readonly sessao = inject(SessaoService);

  protected readonly perguntas = PERGUNTAS;
  protected readonly nota = NOTA;
  protected readonly rotulo = rotuloDe;

  protected readonly avaliacoes = signal<LinhaDe<'avaliacoes_fornecedor'>[]>([]);
  protected readonly aberta = signal<LinhaDe<'avaliacoes_fornecedor'> | null>(null);
  protected readonly carregando = signal(true);
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);
  protected readonly podeIncluir = computed(() => this.sessao.pode(FUNCAO, 'incluir'));
  protected readonly podeAlterar = computed(() => this.sessao.pode(FUNCAO, 'alterar'));

  protected readonly nova = new FormGroup({
    fornecedor: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(160)],
    }),
  });
  protected readonly itens = new FormGroup(
    Object.fromEntries(
      PERGUNTAS.flatMap(([q]) => [
        [`${q}_resposta`, new FormControl('', { nonNullable: true })],
        [`${q}_prova`, new FormControl('', { nonNullable: true })],
        [`${q}_avaliacao`, new FormControl('', { nonNullable: true })],
      ]),
    ),
  );

  ngOnInit(): void {
    void this.carregar();
  }

  protected resposta(q: string): FormControl<string> {
    return this.itens.get(`${q}_resposta`) as FormControl<string>;
  }
  protected prova(q: string): FormControl<string> {
    return this.itens.get(`${q}_prova`) as FormControl<string>;
  }
  protected avaliacao(q: string): FormControl<string> {
    return this.itens.get(`${q}_avaliacao`) as FormControl<string>;
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    try {
      const pagina = await this.consulta.listar({
        tabela: 'avaliacoes_fornecedor',
        colunasDeBusca: ['fornecedor'],
        busca: '',
        pagina: 1,
        tamanho: 50,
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

  protected async abrir(a: LinhaDe<'avaliacoes_fornecedor'>): Promise<void> {
    this.erro.set(null);
    this.sucesso.set(null);
    try {
      const linhas = await this.consulta.linhas(
        'avaliacoes_fornecedor_itens',
        'pergunta,resposta_fornecedor,evidencia,avaliacao',
        { onde: { avaliacao_id: a.id } },
      );
      this.itens.reset();
      for (const l of linhas) {
        const q = texto(l['pergunta']);
        this.itens.get(`${q}_resposta`)?.setValue(texto(l['resposta_fornecedor']));
        this.itens.get(`${q}_prova`)?.setValue(texto(l['evidencia']));
        this.itens.get(`${q}_avaliacao`)?.setValue(texto(l['avaliacao']));
      }
      if (a.situacao === 'concluida' || !this.podeAlterar()) this.itens.disable();
      else this.itens.enable();
      this.aberta.set(a);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  protected fechar(): void {
    this.aberta.set(null);
    this.sucesso.set(null);
    this.erro.set(null);
    void this.carregar();
  }

  protected async criar(): Promise<void> {
    this.erro.set(null);
    this.sucesso.set(null);
    this.nova.markAllAsTouched();
    if (this.nova.invalid) return;
    this.enviando.set(true);
    try {
      await this.consulta.incluir('avaliacoes_fornecedor', {
        fornecedor: this.nova.controls.fornecedor.value.trim(),
      });
      this.nova.reset();
      this.sucesso.set('Avaliação aberta. Abra-a para responder as 12 perguntas.');
      await this.carregar();
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.enviando.set(false);
    }
  }

  private async gravarItens(av: LinhaDe<'avaliacoes_fornecedor'>): Promise<void> {
    const linhas = PERGUNTAS.map(([q]) => ({
      avaliacao_id: av.id,
      pergunta: q,
      resposta_fornecedor: this.resposta(q).value.trim() || null,
      evidencia: this.prova(q).value.trim() || null,
      avaliacao: this.avaliacao(q).value || null,
    })).filter(
      (l) => l.resposta_fornecedor !== null || l.evidencia !== null || l.avaliacao !== null,
    );
    if (linhas.length > 0)
      await this.consulta.gravarPorChave(
        'avaliacoes_fornecedor_itens',
        linhas,
        'avaliacao_id,pergunta',
      );
  }

  protected async salvar(): Promise<void> {
    const av = this.aberta();
    if (!av || this.enviando()) return;
    this.erro.set(null);
    this.sucesso.set(null);
    this.enviando.set(true);
    try {
      await this.gravarItens(av);
      this.sucesso.set('Respostas salvas.');
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.enviando.set(false);
    }
  }

  protected async concluir(): Promise<void> {
    const av = this.aberta();
    if (!av || this.enviando()) return;
    this.erro.set(null);
    this.sucesso.set(null);
    this.enviando.set(true);
    try {
      await this.gravarItens(av);
      await this.consulta.atualizar('avaliacoes_fornecedor', av.id, { situacao: 'concluida' });
      this.sucesso.set('Avaliação concluída. Ela não muda mais.');
      this.aberta.set(null);
      await this.carregar();
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
