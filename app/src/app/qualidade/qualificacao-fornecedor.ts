import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BancoService } from '../compartilhado/dados/banco';
import { baixarArquivo, gerarCsv } from '../compartilhado/dados/csv';
import { mensagemDeErro } from '../compartilhado/dados/mensagem';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Campo, type OpcaoDeLista } from '../compartilhado/ui/campo';
import { Janela } from '../compartilhado/ui/janela';

const TAMANHO = 20;

interface Vinculo {
  vinculoId: string;
  qualificacaoId: string | null;
  material: string;
  exigeQualificacao: boolean;
  pessoa: string;
  papel: string;
  situacao: string;
  validade: string | null;
  restricoes: string | null;
  avaliacaoPendente: boolean;
  avaliacaoNumero: number;
  avaliadoPor: string | null;
}

interface Passo {
  em: string;
  tipo: string;
  situacao: string;
  validade: string | null;
  restricoes: string | null;
  texto: string | null;
  assinada: boolean;
  quem: string;
}

const ROTULO_SITUACAO: Record<string, string> = {
  sem_qualificacao: 'Sem qualificação',
  em_avaliacao: 'Em avaliação',
  qualificado: 'Qualificado',
  condicional: 'Condicional',
  desqualificado: 'Desqualificado',
  vencida: 'Vencida',
};
const SITUACOES: readonly OpcaoDeLista[] = Object.entries(ROTULO_SITUACAO).map(
  ([valor, rotulo]) => ({ valor, rotulo }),
);
const DECISOES: readonly OpcaoDeLista[] = [
  { valor: 'qualificado', rotulo: 'Qualificado' },
  { valor: 'condicional', rotulo: 'Qualificado com restrições (condicional)' },
  { valor: 'desqualificado', rotulo: 'Desqualificado' },
];

/**
 * Qualificação de fornecedor (AR-QUA-01). O banco guarda a situação, confere a segregação (quem avaliou não decide)
 * e a assinatura; a tela coleta a avaliação, a decisão e a senha, e mostra o histórico.
 */
@Component({
  selector: 'il-qualificacao-fornecedor',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Qualificação de fornecedor</h1>
      @if (sessao.pode('qualidade.qualificacao_fornecedor', 'imprimir')) {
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
        Cada linha é um material e um fornecedor (ou fabricante). Só material que exige análise
        precisa de fornecedor qualificado para receber.
      </p>
      <div class="barra">
        <il-campo rotulo="Buscar (material, fornecedor)" [controle]="busca" />
        <il-campo rotulo="Situação" tipo="lista" [opcoes]="situacoes" [controle]="filtroSituacao" />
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
        <p class="msg" role="status">
          Nenhum vínculo encontrado. Cadastre o fornecedor no material (aba Fornecedores).
        </p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Qualificação de fornecedor por material
          </caption>
          <thead>
            <tr>
              <th scope="col">Material</th>
              <th scope="col">Fornecedor</th>
              <th scope="col">Situação</th>
              <th scope="col">Validade</th>
              <th scope="col">Restrições</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (l of linhas(); track l.vinculoId) {
              <tr>
                <td>
                  {{ l.material }}
                  @if (!l.exigeQualificacao) {
                    <span class="sub">(não exige qualificação)</span>
                  }
                </td>
                <td>
                  {{ l.pessoa }} · {{ l.papel === 'fabricante' ? 'Fabricante' : 'Fornecedor' }}
                </td>
                <td>
                  <span
                    class="pill"
                    [class.bad]="l.situacao === 'desqualificado' || l.situacao === 'vencida'"
                    [class.warn]="l.situacao === 'condicional' || l.situacao === 'em_avaliacao'"
                  >
                    {{ rotuloDaSituacao(l.situacao) }}
                  </span>
                  @if (l.avaliacaoPendente) {
                    <span class="sub">aguarda decisão</span>
                  }
                </td>
                <td>{{ l.validade ? (l.validade | date: 'dd/MM/yyyy') : '—' }}</td>
                <td>{{ l.restricoes ?? '—' }}</td>
                <td class="acoes">
                  @if (sessao.pode('qualidade.qualificacao_fornecedor', 'incluir')) {
                    <button type="button" class="btn" (click)="abrirAvaliacao(l)">Avaliar</button>
                  }
                  @if (
                    l.avaliacaoPendente &&
                    sessao.pode('qualidade.qualificacao_fornecedor', 'alterar')
                  ) {
                    <button type="button" class="btn" (click)="abrirDecisao(l)">Decidir</button>
                  }
                  @if (
                    l.qualificacaoId &&
                    sessao.pode('qualidade.qualificacao_fornecedor', 'consultar_historico')
                  ) {
                    <button type="button" class="btn" (click)="abrirHistorico(l)">Histórico</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
        <div class="barra">
          <span>{{ total() }} vínculo(s)</span>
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

    @if (avaliando(); as a) {
      <il-janela
        [titulo]="'Avaliar ' + a.pessoa + ' para ' + a.material"
        (fechar)="avaliando.set(null)"
      >
        <il-campo
          rotulo="Resumo da avaliação"
          tipo="textolongo"
          [controle]="resumo"
          [obrigatorio]="true"
        />
        <il-campo rotulo="Documentos analisados (referência)" [controle]="documentos" />
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="confirmarAvaliacao()"
          >
            Registrar avaliação
          </button>
          <button type="button" class="btn" (click)="avaliando.set(null)">Cancelar</button>
        </div>
      </il-janela>
    }

    @if (decidindo(); as d) {
      <il-janela
        [titulo]="'Decidir: ' + d.pessoa + ' para ' + d.material"
        (fechar)="decidindo.set(null)"
      >
        <p class="sub">Avaliado por {{ d.avaliadoPor ?? '—' }}. Quem avaliou não pode decidir.</p>
        @if (pedirCodigo()) {
          <il-campo
            rotulo="Código de 6 dígitos (verificação em duas etapas)"
            modo="numeric"
            [maximo]="6"
            [controle]="codigo"
          />
          @if (erroDaJanela(); as texto) {
            <p class="msg bad" role="alert">{{ texto }}</p>
          }
          <div class="acoes">
            <button
              type="button"
              class="btn primary"
              [disabled]="trabalhando()"
              (click)="confirmarCodigo()"
            >
              Confirmar código
            </button>
            <button type="button" class="btn" (click)="decidindo.set(null)">Cancelar</button>
          </div>
        } @else {
          <il-campo
            rotulo="Decisão"
            tipo="lista"
            [opcoes]="decisoes"
            [controle]="decisao"
            [obrigatorio]="true"
          />
          @if (decisao.value !== 'desqualificado') {
            <il-campo rotulo="Validade" tipo="date" [controle]="validade" [obrigatorio]="true" />
          }
          @if (decisao.value === 'condicional') {
            <il-campo
              rotulo="Restrições"
              tipo="textolongo"
              [controle]="restricoes"
              [obrigatorio]="true"
            />
          }
          <il-campo
            rotulo="Justificativa"
            tipo="textolongo"
            [controle]="justificativa"
            [obrigatorio]="true"
          />
          <il-campo
            rotulo="Sua senha (assinatura)"
            tipo="password"
            autocompletar="current-password"
            [controle]="senha"
            [obrigatorio]="true"
          />
          @if (erroDaJanela(); as texto) {
            <p class="msg bad" role="alert">{{ texto }}</p>
          }
          <div class="acoes">
            <button
              type="button"
              class="btn primary"
              [disabled]="trabalhando()"
              (click)="confirmarDecisao()"
            >
              Assinar e confirmar
            </button>
            <button type="button" class="btn" (click)="decidindo.set(null)">Cancelar</button>
          </div>
        }
      </il-janela>
    }

    @if (historico(); as h) {
      <il-janela
        [titulo]="'Histórico: ' + h.vinculo.pessoa + ' para ' + h.vinculo.material"
        (fechar)="historico.set(null)"
      >
        <ol class="linha-do-tempo">
          @for (p of h.passos; track $index) {
            <li>
              <strong>{{ p.em | date: 'dd/MM/yyyy HH:mm' }}</strong>
              · {{ p.tipo === 'avaliacao' ? 'Avaliação' : 'Decisão' }} ·
              {{ rotuloDaSituacao(p.situacao) }}
              @if (p.validade) {
                · validade {{ p.validade | date: 'dd/MM/yyyy' }}
              }
              · {{ p.quem }}
              @if (p.assinada) {
                · assinada
              }
              @if (p.restricoes) {
                <br /><span class="sub">Restrições: {{ p.restricoes }}</span>
              }
              @if (p.texto) {
                <br /><span class="sub">{{ p.texto }}</span>
              }
            </li>
          }
        </ol>
        <div class="acoes">
          <button type="button" class="btn" (click)="historico.set(null)">Fechar</button>
        </div>
      </il-janela>
    }
  `,
})
export class QualificacaoFornecedor implements OnInit {
  private readonly banco = inject(BancoService);
  protected readonly sessao = inject(SessaoService);

  protected readonly tamanho = TAMANHO;
  protected readonly situacoes = SITUACOES;
  protected readonly decisoes = DECISOES;
  protected readonly linhas = signal<Vinculo[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly avaliando = signal<Vinculo | null>(null);
  protected readonly decidindo = signal<Vinculo | null>(null);
  protected readonly historico = signal<{ vinculo: Vinculo; passos: Passo[] } | null>(null);
  protected readonly pedirCodigo = signal(false);

  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly filtroSituacao = new FormControl('', { nonNullable: true });
  protected readonly resumo = new FormControl('', { nonNullable: true });
  protected readonly documentos = new FormControl('', { nonNullable: true });
  protected readonly decisao = new FormControl('qualificado', { nonNullable: true });
  protected readonly validade = new FormControl('', { nonNullable: true });
  protected readonly restricoes = new FormControl('', { nonNullable: true });
  protected readonly justificativa = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  protected readonly codigo = new FormControl('', { nonNullable: true });
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.busca.valueChanges.subscribe(() => {
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => void this.carregar(0), 300);
    });
    this.filtroSituacao.valueChanges.subscribe(() => void this.carregar(0));
    void this.carregar(0);
  }

  protected rotuloDaSituacao(s: string): string {
    return ROTULO_SITUACAO[s] ?? s;
  }

  protected irParaPagina(pagina: number): void {
    void this.carregar(pagina);
  }

  private async carregar(pagina: number): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_qualificacoes', {
        p_situacao: this.filtroSituacao.value || undefined,
        p_busca: this.busca.value.trim() || undefined,
        p_limite: TAMANHO,
        p_deslocamento: pagina * TAMANHO,
      });
      this.pagina.set(pagina);
      this.total.set(linhas[0]?.total ?? 0);
      this.linhas.set(
        linhas.map((l): Vinculo => ({
          vinculoId: l.vinculo_id ?? '',
          qualificacaoId: l.qualificacao_id,
          material: `${l.material_codigo ?? ''} · ${l.material_descricao ?? ''}`,
          exigeQualificacao: l.exige_qualificacao === true,
          pessoa: l.pessoa_nome ?? '',
          papel: l.papel ?? '',
          situacao: l.situacao ?? '',
          validade: l.validade,
          restricoes: l.restricoes,
          avaliacaoPendente: l.avaliacao_pendente === true,
          avaliacaoNumero: l.avaliacao_numero ?? 0,
          avaliadoPor: l.avaliado_por,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  // ---- Avaliar
  protected abrirAvaliacao(v: Vinculo): void {
    this.resumo.reset('');
    this.documentos.reset('');
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    this.avaliando.set(v);
  }

  protected async confirmarAvaliacao(): Promise<void> {
    const v = this.avaliando();
    if (!v || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      await this.banco.rpc('avaliar_fornecedor', {
        p_vinculo: v.vinculoId,
        p_resumo: this.resumo.value,
        p_documentos: this.documentos.value || undefined,
      });
      this.avaliando.set(null);
      this.aviso.set('Avaliação registrada.');
      await this.carregar(this.pagina());
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Decidir (assina e decide)
  protected async abrirDecisao(v: Vinculo): Promise<void> {
    this.decisao.reset('qualificado');
    this.validade.reset('');
    this.restricoes.reset('');
    this.justificativa.reset('');
    this.senha.reset('');
    this.codigo.reset('');
    this.pedirCodigo.set(false);
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    this.decidindo.set(v);
    try {
      const meses = Number(
        await this.banco.rpc('valor_do_parametro', {
          p_chave: 'validade_padrao_qualificacao_meses',
        }),
      );
      if (Number.isFinite(meses) && meses > 0) {
        const d = new Date();
        d.setMonth(d.getMonth() + meses);
        this.validade.setValue(d.toISOString().slice(0, 10));
      }
    } catch {
      /* sem sugestão: a pessoa informa */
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

  protected async confirmarDecisao(): Promise<void> {
    const v = this.decidindo();
    if (!v?.qualificacaoId || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    const desqualificar = this.decisao.value === 'desqualificado';
    try {
      const [assinatura] = await this.banco.rpc('assinar_registro', {
        p_tabela: 'qualificacoes_fornecedor',
        p_registro_id: v.qualificacaoId,
        p_significado: desqualificar ? 'reprovador' : 'aprovador',
        p_motivo:
          this.justificativa.value.trim().length >= 5
            ? this.justificativa.value.trim()
            : 'Decisão de qualificação',
        p_senha: this.senha.value,
      });
      this.senha.reset('');
      if (!assinatura?.ok) {
        this.erroDaJanela.set(assinatura?.mensagem ?? 'A assinatura não foi registrada.');
        return;
      }
      await this.banco.rpc('decidir_qualificacao', {
        p_qualificacao: v.qualificacaoId,
        p_decisao: this.decisao.value,
        p_validade: desqualificar ? undefined : this.validade.value || undefined,
        p_restricoes: this.decisao.value === 'condicional' ? this.restricoes.value : undefined,
        p_justificativa: this.justificativa.value,
        p_avaliacao_esperada: v.avaliacaoNumero,
      });
      this.decidindo.set(null);
      this.aviso.set('Decisão registrada e assinada.');
      await this.carregar(this.pagina());
    } catch (e) {
      this.senha.reset('');
      const mensagem = mensagemDeErro(e);
      if (/duas etapas/i.test(mensagem)) this.pedirCodigo.set(true);
      else this.erroDaJanela.set(mensagem);
    } finally {
      this.trabalhando.set(false);
    }
  }

  // ---- Histórico e exportação
  protected async abrirHistorico(v: Vinculo): Promise<void> {
    if (!v.qualificacaoId) return;
    this.erro.set(null);
    try {
      const passos = await this.banco.rpc('historico_da_qualificacao', {
        p_qualificacao: v.qualificacaoId,
      });
      this.historico.set({
        vinculo: v,
        passos: passos.map((p): Passo => ({
          em: p.em ?? '',
          tipo: p.tipo ?? '',
          situacao: p.situacao ?? '',
          validade: p.validade,
          restricoes: p.restricoes,
          texto: p.texto,
          assinada: p.assinada === true,
          quem: p.quem ?? '',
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
      const linhas = await this.banco.rpc('exportar_qualificacoes', {
        p_situacao: this.filtroSituacao.value || undefined,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `qualificacao-fornecedor-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'material_codigo', rotulo: 'Código do material' },
            { chave: 'material_descricao', rotulo: 'Material' },
            { chave: 'fornecedor', rotulo: 'Fornecedor' },
            { chave: 'papel', rotulo: 'Papel' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'validade', rotulo: 'Validade' },
            { chave: 'restricoes', rotulo: 'Restrições' },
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
