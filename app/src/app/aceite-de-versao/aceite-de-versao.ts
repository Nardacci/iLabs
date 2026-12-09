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
import { RouterLink } from '@angular/router';
import { type LinhaDe } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';

const FUNCAO = 'avaliacao.aceite_versao';
const SIM_NAO: OpcaoDeLista[] = [
  { valor: 'sim', rotulo: 'Sim' },
  { valor: 'nao', rotulo: 'Não' },
];
const TESTES: OpcaoDeLista[] = [
  { valor: 'atende', rotulo: 'Atende' },
  { valor: 'atende_em_parte', rotulo: 'Atende em parte' },
  { valor: 'nao_atende', rotulo: 'Não atende' },
];
const DECISAO: OpcaoDeLista[] = [
  { valor: 'aceita', rotulo: 'Aceita' },
  { valor: 'aceita_com_restricao', rotulo: 'Aceita com restrição' },
  { valor: 'nao_aceita', rotulo: 'Não aceita' },
];
const rotuloDe = (opcoes: readonly OpcaoDeLista[], valor: string): string =>
  opcoes.find((o) => o.valor === valor)?.rotulo ?? valor;

interface Assinado {
  registro_id: string;
  significado: string;
  assinado_em: string;
}

/**
 * Formulário C: a Qualidade do cliente registra a decisão sobre uma versão nova. A tela só coleta e mostra; o banco
 * recusa aceitar com defeito que impede o uso, sem ter lido o que mudou ou sem sucesso nos testes repetidos. A decisão
 * só vale com a assinatura de aprovador de OUTRA pessoa: a assinatura é a da tela de assinatura eletrônica (senha de
 * novo, segundo fator e segregação de funções conferidos pelo banco).
 */
@Component({
  selector: 'il-aceite-de-versao',
  imports: [ReactiveFormsModule, Campo, DatePipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Aceite de versão</h1>
    <p class="sub">
      Antes de usar uma versão nova do iLabs, registre a decisão. Depois de registrada, ela não se
      altera e precisa da assinatura de aprovador de outra pessoa (quem registrou não assina).
    </p>
    @if (sucesso(); as texto) {
      <p class="msg ok" role="status">{{ texto }}</p>
    }
    @if (erro(); as texto) {
      <p class="msg bad" role="alert">{{ texto }}</p>
    }

    @if (podeIncluir()) {
      <section class="panel" aria-labelledby="ac-form">
        <h2 id="ac-form">Registrar a decisão</h2>
        <form [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          <il-campo
            rotulo="Versão"
            dica="Exemplo: 1.4"
            [controle]="form.controls.versao"
            [obrigatorio]="true"
            [maximo]="30"
          />
          <il-campo
            rotulo="Li o que mudou nesta versão?"
            tipo="lista"
            [opcoes]="simNao"
            [controle]="form.controls.li"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Os testes das funções afetadas foram repetidos?"
            tipo="lista"
            [opcoes]="testes"
            [controle]="form.controls.testes"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Algum teste que passava na versão anterior falhou? (regressão)"
            tipo="lista"
            [opcoes]="simNao"
            [controle]="form.controls.regressao"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Há defeito aberto que impede o uso?"
            tipo="lista"
            [opcoes]="simNao"
            [controle]="form.controls.defeito"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Decisão"
            tipo="lista"
            [opcoes]="decisao"
            [controle]="form.controls.decisao"
            [obrigatorio]="true"
          />
          @if (comRestricao()) {
            <il-campo
              rotulo="Qual é a restrição?"
              tipo="textolongo"
              [controle]="form.controls.restricao"
              [obrigatorio]="true"
            />
          }
          <button class="btn primary" type="submit" [disabled]="enviando()">
            {{ enviando() ? 'Registrando…' : 'Registrar decisão' }}
          </button>
        </form>
      </section>
    }

    <section class="panel" aria-labelledby="ac-lista">
      <h2 id="ac-lista">Decisões registradas</h2>
      <div class="scroll-x">
        <table>
          <caption class="sr">
            Decisões sobre versões e situação da assinatura
          </caption>
          <thead>
            <tr>
              <th scope="col">Versão</th>
              <th scope="col">Registrada em</th>
              <th scope="col">Decisão</th>
              <th scope="col">Regressão</th>
              <th scope="col">Assinatura</th>
            </tr>
          </thead>
          <tbody>
            @for (a of aceites(); track a.id) {
              <tr>
                <td>{{ a.versao }}</td>
                <td>{{ a.criado_em | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td>{{ rotulo(decisao, a.decisao) }}</td>
                <td>{{ a.regressao ? 'Sim' : 'Não' }}</td>
                <td>
                  @if (assinadoEm(a.id); as quando) {
                    Aprovada em {{ quando | date: 'dd/MM/yyyy HH:mm' }}
                  } @else {
                    Aguarda a assinatura de aprovador
                    @if (podeAssinar()) {
                      <a
                        class="btn small"
                        routerLink="/assinatura"
                        [queryParams]="{
                          tabela: 'aceites_versao',
                          registro: a.id,
                          significado: 'aprovador',
                        }"
                        >Assinar</a
                      >
                    }
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5">
                  {{ carregando() ? 'Carregando…' : 'Nenhuma decisão registrada ainda.' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class AceiteDeVersao implements OnInit {
  private readonly consulta = inject(ConsultaService);
  private readonly sessao = inject(SessaoService);

  protected readonly simNao = SIM_NAO;
  protected readonly testes = TESTES;
  protected readonly decisao = DECISAO;
  protected readonly rotulo = rotuloDe;

  protected readonly aceites = signal<LinhaDe<'aceites_versao'>[]>([]);
  protected readonly assinaturas = signal<Assinado[]>([]);
  protected readonly carregando = signal(true);
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);
  protected readonly podeIncluir = computed(() => this.sessao.pode(FUNCAO, 'incluir'));
  protected readonly podeAssinar = computed(() =>
    this.sessao.pode('assinatura.aprovador', 'incluir'),
  );

  protected readonly form = new FormGroup({
    versao: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(30)],
    }),
    li: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    testes: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    regressao: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    defeito: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    decisao: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    restricao: new FormControl('', { nonNullable: true }),
  });
  private readonly decisaoEscolhida = signal('');
  protected readonly comRestricao = computed(
    () => this.decisaoEscolhida() === 'aceita_com_restricao',
  );

  constructor() {
    this.form.controls.decisao.valueChanges.subscribe((v) => this.decisaoEscolhida.set(v));
  }

  ngOnInit(): void {
    void this.carregar();
  }

  protected assinadoEm(id: string): string | null {
    return (
      this.assinaturas().find((a) => a.registro_id === id && a.significado === 'aprovador')
        ?.assinado_em ?? null
    );
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    try {
      const pagina = await this.consulta.listar({
        tabela: 'aceites_versao',
        colunasDeBusca: ['versao'],
        busca: '',
        pagina: 1,
        tamanho: 20,
        ordenarPor: 'criado_em',
        decrescente: true,
      });
      this.aceites.set(pagina.linhas);
      const assinadas = await this.consulta.linhas(
        'assinaturas',
        'registro_id, significado, assinado_em',
        {
          onde: { tabela: 'aceites_versao' },
        },
      );
      this.assinaturas.set(assinadas as unknown as Assinado[]);
    } catch (e) {
      this.erro.set(mensagemDeErro(e, 'Não foi possível carregar as decisões.'));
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
      await this.consulta.incluir('aceites_versao', {
        versao: v.versao.trim(),
        li_o_que_mudou: v.li === 'sim',
        testes_repetidos: v.testes,
        regressao: v.regressao === 'sim',
        defeito_impede_uso_aberto: v.defeito === 'sim',
        decisao: v.decisao,
        restricao: v.restricao.trim() || null,
      });
      this.form.reset();
      this.sucesso.set('Decisão registrada. Falta a assinatura de aprovador de outra pessoa.');
      await this.carregar();
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
