import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import type { EntradasDoFormularioProprio } from '../../compartilhado/cadastro/descricao';
import { BancoService } from '../../compartilhado/dados/banco';
import { ConsultaService } from '../../compartilhado/dados/consulta';
import { FuncoesDeBorda } from '../../compartilhado/dados/funcoes-de-borda';
import { mensagemDeErro } from '../../compartilhado/dados/mensagem';
import { Campo, type OpcaoDeLista } from '../../compartilhado/ui/campo';
import { Janela } from '../../compartilhado/ui/janela';
import { mascaraCep, soDigitos } from '../profissional/mascaras';
import { PAPEIS_DA_PESSOA_JURIDICA } from '../pessoas-juridicas';

type Linha = Record<string, unknown>;
type GrupoDeTexto = FormGroup<Record<string, FormControl<string>>>;

/** A filial agora é pessoa jurídica própria (AR-PJF-01); o tipo "filial" só aparece se um endereço antigo o tiver. */
const TIPO_FILIAL_ANTIGO: OpcaoDeLista = { valor: 'filial', rotulo: 'Filial (antigo)' };
const TIPOS_DE_ENDERECO: readonly OpcaoDeLista[] = [
  { valor: 'matriz', rotulo: 'Matriz' },
  { valor: 'entrega', rotulo: 'Entrega' },
  { valor: 'cobranca', rotulo: 'Cobrança' },
];

const UFS = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
].map((s) => ({ valor: s, rotulo: s }));

const CAMPOS_DO_ENDERECO = [
  'tipo',
  'cep',
  'logradouro',
  'numero',
  'complemento',
  'bairro',
  'municipio',
  'uf',
] as const;
const CAMPOS_DO_CONTATO = ['nome', 'funcao', 'email', 'telefone'] as const;

const ROTULOS_DOS_DADOS: Record<string, string> = {
  razao_social: 'Razão social',
  nome_fantasia: 'Nome fantasia',
  cnpj: 'CNPJ',
  inscricao_estadual: 'Inscrição estadual',
  inscricao_municipal: 'Inscrição municipal',
  site: 'Site',
  matriz_id: 'Matriz',
};

function grupo(nomes: readonly string[], valores: Linha = {}): GrupoDeTexto {
  return new FormGroup(
    Object.fromEntries(
      nomes.map((n) => [n, new FormControl(texto(valores[n]), { nonNullable: true })]),
    ),
  );
}

function texto(v: unknown): string {
  if (typeof v === 'string') return v;
  return typeof v === 'number' || typeof v === 'boolean' ? String(v) : '';
}

/**
 * Formulário da pessoa jurídica (dados, papéis, endereços e contatos). Só coleta e apresenta: o CNPJ, os papéis, o
 * contato de fornecedor e transportadora, o motivo e o histórico são conferidos pelo banco em
 * `ilab.salvar_pessoa_juridica`, numa transação só.
 */
@Component({
  selector: 'il-formulario-pessoa-juridica',
  imports: [ReactiveFormsModule, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .bloco {
      margin-bottom: 22px;
    }
    .item {
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 12px 14px;
      margin-bottom: 12px;
    }
    .papeis {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 18px;
      border: 0;
      padding: 0;
      margin: 0 0 14px;
    }
    .item-topo {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
    }
  `,
  template: `
    <form [formGroup]="formulario" (ngSubmit)="pedirSalvar()" novalidate>
      @if (erro(); as texto) {
        <p class="msg bad" role="alert" tabindex="-1" id="erro-pessoa-juridica">{{ texto }}</p>
      }
      @if (editando()) {
        <p class="dica">
          Código <strong>{{ registro()?.['codigo'] }}</strong>
          @if (usos() !== null) {
            · usada em {{ usos() }} material(is)
          }
        </p>
      }

      <section class="bloco" aria-labelledby="pj-dados">
        <h3 id="pj-dados">Dados</h3>
        <fieldset class="papeis">
          <legend>Papéis (marque pelo menos um) *</legend>
          @for (p of papeisPossiveis; track p.valor) {
            <label class="check">
              <input
                type="checkbox"
                [checked]="papeis().has(p.valor)"
                (change)="alternarPapel(p.valor)"
              />
              {{ p.rotulo }}
            </label>
          }
        </fieldset>
        <div class="grade-campos">
          <il-campo
            class="largo"
            rotulo="Razão social"
            [obrigatorio]="true"
            [maximo]="150"
            [controle]="c('razao_social')"
          />
          <il-campo rotulo="Nome fantasia" [maximo]="150" [controle]="c('nome_fantasia')" />
          <il-campo
            rotulo="CNPJ"
            [obrigatorio]="true"
            [maximo]="18"
            dica="Pode digitar com pontos, barra e traço. Aceita o CNPJ com letras."
            [controle]="c('cnpj')"
          />
          <il-campo
            rotulo="Inscrição estadual"
            [maximo]="30"
            [controle]="c('inscricao_estadual')"
          />
          <il-campo
            rotulo="Inscrição municipal"
            [maximo]="30"
            [controle]="c('inscricao_municipal')"
          />
          <il-campo
            class="largo"
            rotulo="Matriz"
            tipo="lista"
            [opcoes]="matrizesPossiveis()"
            dica="Preencha só se esta pessoa jurídica for filial: o CNPJ deve ter a mesma raiz (8 primeiros caracteres) do da matriz."
            [controle]="c('matriz_id')"
          />
          <il-campo
            class="largo"
            rotulo="Site"
            [maximo]="200"
            dica="Por exemplo, www.empresa.com.br"
            [controle]="c('site')"
          />
        </div>
      </section>

      <section class="bloco" aria-labelledby="pj-enderecos">
        <h3 id="pj-enderecos">Endereços</h3>
        @for (e of enderecos.controls; track e; let i = $index) {
          <div class="item" [formGroup]="e" role="group" [attr.aria-label]="'Endereço ' + (i + 1)">
            <div class="item-topo">
              <strong>Endereço {{ i + 1 }}</strong>
              <button type="button" class="btn" (click)="tirarEndereco(i)">Retirar</button>
            </div>
            <div class="grade-campos">
              <il-campo
                rotulo="Tipo"
                tipo="lista"
                [opcoes]="tiposDeEndereco()"
                [obrigatorio]="true"
                [controle]="g(e, 'tipo')"
              />
              <il-campo
                rotulo="CEP"
                [obrigatorio]="true"
                dica="Preenche o endereço sozinho. Se não achar, digite à mão."
                [controle]="g(e, 'cep')"
              />
              <il-campo
                class="largo"
                rotulo="Logradouro"
                [obrigatorio]="true"
                [maximo]="150"
                [controle]="g(e, 'logradouro')"
              />
              <il-campo
                rotulo="Número"
                [obrigatorio]="true"
                [maximo]="20"
                [controle]="g(e, 'numero')"
              />
              <il-campo rotulo="Complemento" [maximo]="80" [controle]="g(e, 'complemento')" />
              <il-campo
                rotulo="Bairro"
                [obrigatorio]="true"
                [maximo]="80"
                [controle]="g(e, 'bairro')"
              />
              <il-campo
                rotulo="Município"
                [obrigatorio]="true"
                [maximo]="80"
                [controle]="g(e, 'municipio')"
              />
              <il-campo
                rotulo="UF"
                tipo="lista"
                [opcoes]="ufs"
                [obrigatorio]="true"
                [controle]="g(e, 'uf')"
              />
            </div>
          </div>
        }
        <button type="button" class="btn" (click)="acrescentarEndereco()">
          Acrescentar endereço
        </button>
      </section>

      <section class="bloco" aria-labelledby="pj-contatos">
        <h3 id="pj-contatos">Contatos</h3>
        @if (exigeContato()) {
          <p class="dica">Fornecedor e transportadora precisam de pelo menos um contato.</p>
        }
        @for (e of contatos.controls; track e; let i = $index) {
          <div class="item" [formGroup]="e" role="group" [attr.aria-label]="'Contato ' + (i + 1)">
            <div class="item-topo">
              <strong>Contato {{ i + 1 }}</strong>
              <button type="button" class="btn" (click)="tirarContato(i)">Retirar</button>
            </div>
            <div class="grade-campos">
              <il-campo
                rotulo="Nome"
                [obrigatorio]="true"
                [maximo]="120"
                [controle]="g(e, 'nome')"
              />
              <il-campo rotulo="Função" [maximo]="80" [controle]="g(e, 'funcao')" />
              <il-campo
                rotulo="E-mail"
                tipo="email"
                [maximo]="150"
                dica="Informe o e-mail ou o telefone."
                [controle]="g(e, 'email')"
              />
              <il-campo
                rotulo="Telefone com DDD"
                tipo="tel"
                dica="Só números, com DDD."
                [controle]="g(e, 'telefone')"
              />
            </div>
          </div>
        }
        <button type="button" class="btn" (click)="acrescentarContato()">
          Acrescentar contato
        </button>
      </section>

      <div class="acoes">
        <button type="submit" class="btn primary" [disabled]="trabalhando()">
          {{ trabalhando() ? 'Salvando…' : 'Salvar' }}
        </button>
        <button type="button" class="btn" (click)="aoCancelar()()">Cancelar</button>
      </div>
    </form>

    @if (confirmando()) {
      <il-janela titulo="Confirmar as alterações" (fechar)="fecharConfirmacao()">
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <form [formGroup]="formMotivo" (ngSubmit)="confirmar()" novalidate>
          <p>O que vai mudar neste cadastro:</p>
          <ul class="resumo-mudancas">
            @for (m of mudancas(); track m) {
              <li>{{ m }}</li>
            }
          </ul>
          <il-campo
            rotulo="Motivo da alteração (obrigatório)"
            tipo="textolongo"
            [obrigatorio]="true"
            dica="Pelo menos 5 caracteres. Fica registrado no histórico, com o antes e o depois."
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
  `,
})
export class FormularioPessoaJuridica implements OnInit {
  readonly registro = input<Linha | null>(null);
  readonly aoSalvar = input.required<EntradasDoFormularioProprio['aoSalvar']>();
  readonly aoCancelar = input.required<EntradasDoFormularioProprio['aoCancelar']>();

  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  private readonly borda = inject(FuncoesDeBorda);
  private readonly documento = inject(DOCUMENT);

  protected readonly papeisPossiveis = PAPEIS_DA_PESSOA_JURIDICA;
  protected readonly tiposDeEndereco = signal<readonly OpcaoDeLista[]>(TIPOS_DE_ENDERECO);
  protected readonly matrizesPossiveis = signal<readonly OpcaoDeLista[]>([
    { valor: '', rotulo: 'Nenhuma (é matriz ou independente)' },
  ]);
  protected readonly ufs = UFS;

  protected readonly formulario = new FormGroup({
    razao_social: new FormControl('', { nonNullable: true }),
    nome_fantasia: new FormControl('', { nonNullable: true }),
    cnpj: new FormControl('', { nonNullable: true }),
    inscricao_estadual: new FormControl('', { nonNullable: true }),
    inscricao_municipal: new FormControl('', { nonNullable: true }),
    site: new FormControl('', { nonNullable: true }),
    matriz_id: new FormControl('', { nonNullable: true }),
  });
  protected readonly enderecos = new FormArray<GrupoDeTexto>([]);
  protected readonly contatos = new FormArray<GrupoDeTexto>([]);
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly formMotivo = new FormGroup({ motivo: this.motivo });

  protected readonly papeis = signal<ReadonlySet<string>>(new Set());
  protected readonly erro = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly trabalhando = signal(false);
  protected readonly confirmando = signal(false);
  protected readonly usos = signal<number | null>(null);
  protected readonly editando = computed(() => this.registro() !== null);
  protected readonly exigeContato = computed(
    () => this.papeis().has('fornecedor') || this.papeis().has('transportadora'),
  );

  /** O que veio do banco ao abrir (para dizer o que mudou e para o "Nada mudou"). */
  private inicial = '';
  private readonly versao = signal(0);
  private readonly ultimoCep = new WeakMap<GrupoDeTexto, string>();

  protected readonly mudancas = computed(() => {
    this.versao();
    const lista: string[] = [];
    const ini = this.inicial ? (JSON.parse(this.inicial) as Linha) : {};
    const atual = this.fotografia() as unknown as Linha;
    for (const [campo, rotulo] of Object.entries(ROTULOS_DOS_DADOS)) {
      if (
        texto((ini['dados'] as Linha | undefined)?.[campo]) !==
        texto((atual['dados'] as Linha)[campo])
      ) {
        lista.push(`${rotulo} mudou`);
      }
    }
    if (JSON.stringify(ini['papeis']) !== JSON.stringify(atual['papeis']))
      lista.push('Papéis mudaram');
    if (JSON.stringify(ini['enderecos']) !== JSON.stringify(atual['enderecos'])) {
      lista.push('Endereços mudaram');
    }
    if (JSON.stringify(ini['contatos']) !== JSON.stringify(atual['contatos'])) {
      lista.push('Contatos mudaram');
    }
    return lista;
  });

  ngOnInit(): void {
    void this.carregar();
  }

  private async carregar(): Promise<void> {
    const r = this.registro();
    if (r) {
      for (const campo of Object.keys(
        this.formulario.controls,
      ) as (keyof typeof this.formulario.controls)[]) {
        this.formulario.controls[campo].setValue(texto(r[campo]));
      }
      this.papeis.set(new Set(Array.isArray(r['tipos']) ? (r['tipos'] as string[]) : []));
      const id = texto(r['id']);
      try {
        const [ends, conts] = await Promise.all([
          this.consulta.linhas(
            'pessoa_juridica_enderecos',
            [...CAMPOS_DO_ENDERECO, 'id'].join(','),
            { onde: { pessoa_juridica_id: id, ativo: true }, ordenarPor: 'criado_em' },
          ),
          this.consulta.linhas('pessoa_juridica_contatos', [...CAMPOS_DO_CONTATO, 'id'].join(','), {
            onde: { pessoa_juridica_id: id, ativo: true },
            ordenarPor: 'criado_em',
          }),
        ]);
        if (ends.some((e) => e['tipo'] === 'filial')) {
          this.tiposDeEndereco.set([...TIPOS_DE_ENDERECO, TIPO_FILIAL_ANTIGO]);
        }
        for (const e of ends) this.enderecos.push(this.novoEndereco(e));
        for (const c of conts) this.contatos.push(this.novoContato(c));
      } catch (e) {
        this.erro.set(mensagemDeErro(e));
      }
      try {
        this.usos.set(await this.banco.rpc('usos_pessoa_juridica', { p_id: id }));
      } catch {
        this.usos.set(null); // só informativo
      }
    } else {
      this.enderecos.push(this.novoEndereco({ tipo: 'matriz' }));
    }
    await this.carregarMatrizes(texto(r?.['id']));
    this.inicial = JSON.stringify(this.fotografia());
    this.formulario.valueChanges.subscribe(() => this.versao.update((v) => v + 1));
    this.enderecos.valueChanges.subscribe(() => this.versao.update((v) => v + 1));
    this.contatos.valueChanges.subscribe(() => this.versao.update((v) => v + 1));
  }

  /** As matrizes que se podem escolher: pessoas jurídicas ativas que não são filiais (o banco confere de novo). */
  private async carregarMatrizes(propriaId: string): Promise<void> {
    try {
      const linhas = await this.consulta.linhas(
        'pessoas_juridicas',
        'id,razao_social,cnpj,matriz_id,situacao',
        {
          onde: { situacao: 'ativo' },
          ordenarPor: 'razao_social',
        },
      );
      const opcoes: OpcaoDeLista[] = linhas
        .filter((l) => !l['matriz_id'] && texto(l['id']) !== propriaId)
        .map((l) => ({
          valor: texto(l['id']),
          rotulo: `${texto(l['razao_social'])} (${texto(l['cnpj'])})`,
        }));
      this.matrizesPossiveis.set([
        { valor: '', rotulo: 'Nenhuma (é matriz ou independente)' },
        ...opcoes,
      ]);
    } catch {
      // só conveniência: sem a lista a tela segue e o banco confere a gravação
    }
  }

  protected c(nome: keyof typeof this.formulario.controls): FormControl<string> {
    return this.formulario.controls[nome];
  }

  protected g(grupoDeCampos: GrupoDeTexto, nome: string): FormControl<string> {
    return grupoDeCampos.get(nome) as FormControl<string>;
  }

  protected alternarPapel(papel: string): void {
    const novo = new Set(this.papeis());
    if (novo.has(papel)) novo.delete(papel);
    else novo.add(papel);
    this.papeis.set(novo);
    this.versao.update((v) => v + 1);
  }

  // ---- endereços e contatos ----
  private novoEndereco(valores: Linha): GrupoDeTexto {
    const g = grupo(CAMPOS_DO_ENDERECO, valores);
    g.addControl('id', new FormControl(texto(valores['id']), { nonNullable: true }));
    const cep = g.get('cep') as FormControl<string>;
    cep.setValue(mascaraCep(cep.value), { emitEvent: false });
    cep.valueChanges.subscribe((v) => {
      const mascarado = mascaraCep(v);
      if (mascarado !== v) cep.setValue(mascarado, { emitEvent: false });
      const digitos = soDigitos(v);
      if (digitos.length === 8 && this.ultimoCep.get(g) !== digitos)
        void this.buscarCep(g, digitos);
      else if (digitos.length < 8) this.ultimoCep.delete(g);
    });
    return g;
  }

  private novoContato(valores: Linha): GrupoDeTexto {
    const g = grupo(CAMPOS_DO_CONTATO, valores);
    g.addControl('id', new FormControl(texto(valores['id']), { nonNullable: true }));
    return g;
  }

  protected acrescentarEndereco(): void {
    const tinhaMatriz = this.enderecos.controls.some((e) => e.controls['tipo']?.value === 'matriz');
    this.enderecos.push(this.novoEndereco({ tipo: tinhaMatriz ? 'filial' : 'matriz' }));
  }

  protected tirarEndereco(i: number): void {
    this.enderecos.removeAt(i);
  }

  protected acrescentarContato(): void {
    this.contatos.push(this.novoContato({}));
  }

  protected tirarContato(i: number): void {
    this.contatos.removeAt(i);
  }

  /** Preenche o endereço pelo CEP; se a consulta falhar ou não achar, a pessoa digita à mão. */
  private async buscarCep(g: GrupoDeTexto, cep: string): Promise<void> {
    this.ultimoCep.set(g, cep);
    const resposta = await this.borda.buscarCep(cep);
    const achado = resposta?.achado;
    if (!achado || soDigitos(g.controls['cep']?.value ?? '') !== cep) return;
    if (achado.logradouro) g.controls['logradouro']?.setValue(achado.logradouro);
    if (achado.bairro) g.controls['bairro']?.setValue(achado.bairro);
    if (achado.municipio) g.controls['municipio']?.setValue(achado.municipio);
    if (achado.uf) g.controls['uf']?.setValue(achado.uf);
    if (achado.complemento && !g.controls['complemento']?.value) {
      g.controls['complemento']?.setValue(achado.complemento);
    }
  }

  // ---- salvar ----
  private dados(): Record<string, string | string[] | null> {
    const v = (n: keyof typeof this.formulario.controls): string | null =>
      this.formulario.controls[n].value.trim() || null;
    return {
      cnpj: this.formulario.controls.cnpj.value.trim(),
      razao_social: this.formulario.controls.razao_social.value.trim(),
      nome_fantasia: v('nome_fantasia'),
      inscricao_estadual: v('inscricao_estadual'),
      inscricao_municipal: v('inscricao_municipal'),
      site: v('site'),
      matriz_id: v('matriz_id'),
      tipos: this.papeisEmOrdem(),
    };
  }

  private papeisEmOrdem(): string[] {
    return this.papeisPossiveis.map((p) => p.valor).filter((p) => this.papeis().has(p));
  }

  private itens(
    lista: FormArray<GrupoDeTexto>,
    campos: readonly string[],
  ): Record<string, string>[] {
    return lista.controls.map((g) => {
      const item: Record<string, string> = {};
      const id = g.controls['id']?.value ?? '';
      if (id) item['id'] = id;
      for (const campo of campos) item[campo] = (g.controls[campo]?.value ?? '').trim();
      return item;
    });
  }

  /** Uma fotografia do que está na tela, para comparar com o que veio do banco. */
  private fotografia(): {
    dados: Record<string, string | string[] | null>;
    papeis: string[];
    enderecos: Record<string, string>[];
    contatos: Record<string, string>[];
  } {
    return {
      dados: this.dados(),
      papeis: this.papeisEmOrdem(),
      enderecos: this.itens(this.enderecos, CAMPOS_DO_ENDERECO),
      contatos: this.itens(this.contatos, CAMPOS_DO_CONTATO),
    };
  }

  protected pedirSalvar(): void {
    if (this.trabalhando()) return;
    this.erro.set(null);
    if (this.editando()) {
      if (this.mudancas().length === 0) {
        this.mostrarErro('Nada mudou. Altere algum campo ou cancele.');
        return;
      }
      this.erroDaJanela.set(null);
      this.confirmando.set(true);
      return;
    }
    void this.gravar();
  }

  protected fecharConfirmacao(): void {
    this.confirmando.set(false);
  }

  protected confirmar(): void {
    this.motivo.markAsTouched();
    if (this.motivo.value.trim().length < 5) {
      this.erroDaJanela.set('Informe o motivo da alteração (pelo menos 5 caracteres).');
      return;
    }
    void this.gravar();
  }

  private async gravar(): Promise<void> {
    if (this.trabalhando()) return;
    const atual = this.registro();
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const id = await this.banco.rpc('salvar_pessoa_juridica', {
        p_id: (atual ? texto(atual['id']) : null) as unknown as string, // nulo = inclusão (o banco aceita)
        p_dados: this.dados(),
        p_enderecos: this.itens(this.enderecos, CAMPOS_DO_ENDERECO),
        p_contatos: this.itens(this.contatos, CAMPOS_DO_CONTATO),
        p_motivo: (atual ? this.motivo.value : null) as unknown as string,
      });
      this.confirmando.set(false);
      this.aoSalvar()({ id: texto(id), alteracao: atual !== null });
    } catch (e) {
      // o motivo digitado fica guardado; a recusa do banco aparece no alto, junto dos campos a corrigir
      this.confirmando.set(false);
      this.mostrarErro(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  private mostrarErro(mensagem: string): void {
    this.erro.set(mensagem);
    setTimeout(() => this.documento.getElementById('erro-pessoa-juridica')?.focus(), 0);
  }
}
