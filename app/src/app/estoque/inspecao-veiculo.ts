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

interface Inspecao {
  id: string;
  quando: string;
  placa: string;
  condutor: string;
  transportadora: string | null;
  modelo: string;
  parecer: string;
  vinculada: boolean;
  utilizavel: boolean;
  motivo: string | null;
}
interface PerguntaDoModelo {
  id: string;
  texto: string;
  obrigatoria: boolean;
}
interface ModeloAtivo {
  id: string;
  nome: string;
  perguntas: PerguntaDoModelo[];
}
interface RespostaVista {
  ordem: number;
  pergunta: string;
  obrigatoria: boolean;
  resposta: string;
  observacao: string | null;
}
interface Resposta {
  pergunta: PerguntaDoModelo;
  valor: FormControl<string>;
  observacao: FormControl<string>;
}

const ROTULO_RESPOSTA: Record<string, string> = {
  conforme: 'Conforme',
  nao_conforme: 'Não conforme',
  nao_se_aplica: 'Não se aplica',
};
const RESPOSTAS: readonly OpcaoDeLista[] = Object.entries(ROTULO_RESPOSTA).map(
  ([valor, rotulo]) => ({
    valor,
    rotulo,
  }),
);
const PARECERES: readonly OpcaoDeLista[] = [
  { valor: 'aprovado', rotulo: 'Aprovado' },
  { valor: 'reprovado', rotulo: 'Reprovado' },
];

/** Inspeção do veículo (AR-REC-01): a tela coleta as respostas; o parecer é calculado e conferido pelo banco. */
@Component({
  selector: 'il-inspecao-veiculo',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Inspeção do veículo</h1>
      @if (sessao.pode('estoque.inspecao_veiculo', 'incluir')) {
        <button type="button" class="btn primary" (click)="abrirNova()">Nova inspeção</button>
      }
      @if (sessao.pode('estoque.inspecao_veiculo', 'imprimir')) {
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
        Sem inspeção aprovada e recente o material não pode ser recebido. A inspeção não se altera:
        se algo mudou, faça outra.
      </p>
      <div class="barra">
        <il-campo rotulo="Buscar (placa, condutor, transportadora)" [controle]="busca" />
        <il-campo rotulo="Parecer" tipo="lista" [opcoes]="pareceres" [controle]="filtroParecer" />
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
        <p class="msg" role="status">Nenhuma inspeção encontrada.</p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Inspeções do veículo
          </caption>
          <thead>
            <tr>
              <th scope="col">Data e hora</th>
              <th scope="col">Placa</th>
              <th scope="col">Condutor</th>
              <th scope="col">Transportadora</th>
              <th scope="col">Parecer</th>
              <th scope="col">Uso</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (i of linhas(); track i.id) {
              <tr>
                <td>{{ i.quando | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td>{{ i.placa }}</td>
                <td>{{ i.condutor }}</td>
                <td>{{ i.transportadora ?? '—' }}</td>
                <td>
                  <span class="pill" [class.bad]="i.parecer === 'reprovado'">{{
                    i.parecer === 'aprovado' ? 'Aprovado' : 'Reprovado'
                  }}</span>
                </td>
                <td>{{ i.utilizavel ? 'Pode ser usada' : (i.motivo ?? '—') }}</td>
                <td class="acoes">
                  <button type="button" class="btn" (click)="verRespostas(i)">Respostas</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        <div class="barra">
          <span>{{ total() }} inspeção(ões)</span>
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

    @if (nova()) {
      <il-janela titulo="Nova inspeção do veículo" (fechar)="nova.set(false)">
        <il-campo
          rotulo="Modelo de checklist"
          tipo="lista"
          [opcoes]="opcoesDeModelo()"
          [controle]="modeloEscolhido"
          [obrigatorio]="true"
        />
        <il-campo
          rotulo="Placa"
          [controle]="placa"
          [obrigatorio]="true"
          [maximo]="8"
          dica="Ex.: ABC1D23"
        />
        <il-campo rotulo="Condutor" [controle]="condutor" [obrigatorio]="true" [maximo]="100" />
        <il-campo rotulo="Documento do condutor" [controle]="documento" [maximo]="30" />
        <il-campo
          rotulo="Transportadora"
          tipo="lista"
          [opcoes]="transportadoras()"
          [controle]="transportadora"
        />
        @for (r of respostas(); track r.pergunta.id) {
          <fieldset class="barra">
            <legend>
              {{ r.pergunta.texto }}
              @if (r.pergunta.obrigatoria) {
                <span aria-hidden="true"> *</span>
              }
            </legend>
            <il-campo
              rotulo="Resposta"
              tipo="lista"
              [opcoes]="opcoesDeResposta"
              [controle]="r.valor"
            />
            <il-campo rotulo="Observação" [controle]="r.observacao" [maximo]="300" />
          </fieldset>
        }
        <il-campo rotulo="Observação geral" tipo="textolongo" [controle]="observacaoGeral" />
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="registrar()"
          >
            Registrar inspeção
          </button>
          <button type="button" class="btn" (click)="nova.set(false)">Cancelar</button>
        </div>
      </il-janela>
    }

    @if (vendo(); as v) {
      <il-janela
        [titulo]="'Respostas da inspeção de ' + v.inspecao.placa"
        (fechar)="vendo.set(null)"
      >
        <table class="tabela">
          <caption class="visually-hidden">
            Respostas da inspeção
          </caption>
          <thead>
            <tr>
              <th scope="col">Pergunta</th>
              <th scope="col">Resposta</th>
              <th scope="col">Observação</th>
            </tr>
          </thead>
          <tbody>
            @for (r of v.respostas; track r.ordem) {
              <tr>
                <td>{{ r.pergunta }}{{ r.obrigatoria ? ' *' : '' }}</td>
                <td>{{ rotuloDaResposta(r.resposta) }}</td>
                <td>{{ r.observacao ?? '—' }}</td>
              </tr>
            }
          </tbody>
        </table>
        <div class="acoes">
          <button type="button" class="btn" (click)="vendo.set(null)">Fechar</button>
        </div>
      </il-janela>
    }
  `,
})
export class InspecaoVeiculo implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);

  protected readonly tamanho = TAMANHO;
  protected readonly pareceres = PARECERES;
  protected readonly opcoesDeResposta = RESPOSTAS;
  protected readonly linhas = signal<Inspecao[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly carregando = signal(true);
  protected readonly trabalhando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly nova = signal(false);
  protected readonly vendo = signal<{ inspecao: Inspecao; respostas: RespostaVista[] } | null>(
    null,
  );
  protected readonly modelos = signal<ModeloAtivo[]>([]);
  protected readonly opcoesDeModelo = signal<OpcaoDeLista[]>([]);
  protected readonly transportadoras = signal<OpcaoDeLista[]>([]);
  protected readonly respostas = signal<Resposta[]>([]);

  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly filtroParecer = new FormControl('', { nonNullable: true });
  protected readonly modeloEscolhido = new FormControl('', { nonNullable: true });
  protected readonly placa = new FormControl('', { nonNullable: true });
  protected readonly condutor = new FormControl('', { nonNullable: true });
  protected readonly documento = new FormControl('', { nonNullable: true });
  protected readonly transportadora = new FormControl('', { nonNullable: true });
  protected readonly observacaoGeral = new FormControl('', { nonNullable: true });
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.busca.valueChanges.subscribe(() => {
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => void this.carregar(0), 300);
    });
    this.filtroParecer.valueChanges.subscribe(() => void this.carregar(0));
    this.modeloEscolhido.valueChanges.subscribe((id) => this.montarRespostas(id));
    void this.carregar(0);
  }

  protected rotuloDaResposta(r: string): string {
    return ROTULO_RESPOSTA[r] ?? r;
  }

  protected irParaPagina(pagina: number): void {
    void this.carregar(pagina);
  }

  private async carregar(pagina: number): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_inspecoes_veiculo', {
        p_parecer: this.filtroParecer.value || undefined,
        p_busca: this.busca.value.trim() || undefined,
        p_limite: TAMANHO,
        p_deslocamento: pagina * TAMANHO,
      });
      this.pagina.set(pagina);
      this.total.set(linhas[0]?.total ?? 0);
      this.linhas.set(
        linhas.map((l): Inspecao => ({
          id: l.id ?? '',
          quando: l.inspecionado_em ?? '',
          placa: l.placa ?? '',
          condutor: l.condutor ?? '',
          transportadora: l.transportadora,
          modelo: l.modelo ?? '',
          parecer: l.parecer ?? '',
          vinculada: l.vinculada === true,
          utilizavel: l.utilizavel === true,
          motivo: l.motivo,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected async abrirNova(): Promise<void> {
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    this.modeloEscolhido.setValue('', { emitEvent: false });
    for (const c of [
      this.placa,
      this.condutor,
      this.documento,
      this.transportadora,
      this.observacaoGeral,
    ])
      c.setValue('');
    this.respostas.set([]);
    try {
      const linhas = await this.banco.rpc('listar_checklist_modelos', { p_somente_ativos: true });
      const modelos = linhas.map((l): ModeloAtivo => ({
        id: l.id ?? '',
        nome: l.nome ?? '',
        perguntas: Array.isArray(l.perguntas)
          ? (l.perguntas as unknown as PerguntaDoModelo[]).map((p) => ({
              id: p.id,
              texto: p.texto,
              obrigatoria: p.obrigatoria,
            }))
          : [],
      }));
      this.modelos.set(modelos);
      this.opcoesDeModelo.set(modelos.map((m) => ({ valor: m.id, rotulo: m.nome })));
      if (modelos.length === 1) this.modeloEscolhido.setValue(modelos[0]?.id ?? '');
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
      return;
    }
    try {
      const pj = await this.consulta.linhas('pessoas_juridicas', 'id,razao_social,tipos', {
        onde: { situacao: 'ativo' },
        ordenarPor: 'razao_social',
      });
      this.transportadoras.set(
        pj
          .filter(
            (l) => Array.isArray(l['tipos']) && (l['tipos'] as string[]).includes('transportadora'),
          )
          .map((l) => ({ valor: l['id'] as string, rotulo: l['razao_social'] as string })),
      );
    } catch {
      this.transportadoras.set([]);
    }
    this.nova.set(true);
  }

  private montarRespostas(modeloId: string): void {
    const m = this.modelos().find((x) => x.id === modeloId);
    this.respostas.set(
      (m?.perguntas ?? []).map((pergunta) => ({
        pergunta,
        valor: new FormControl('', { nonNullable: true }),
        observacao: new FormControl('', { nonNullable: true }),
      })),
    );
  }

  protected async registrar(): Promise<void> {
    if (this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const [resultado] = await this.banco.rpc('registrar_inspecao_veiculo', {
        p_modelo: this.modeloEscolhido.value,
        p_placa: this.placa.value,
        p_condutor: this.condutor.value,
        p_documento: (this.documento.value || null) as unknown as string,
        p_transportadora: (this.transportadora.value || null) as unknown as string,
        p_respostas: this.respostas().map((r) => ({
          pergunta_id: r.pergunta.id,
          resposta: r.valor.value,
          observacao: r.observacao.value || null,
        })),
        p_observacao: this.observacaoGeral.value || undefined,
      });
      this.nova.set(false);
      this.aviso.set(
        resultado?.parecer === 'aprovado'
          ? 'Inspeção registrada: APROVADA. O veículo pode ser usado no recebimento.'
          : 'Inspeção registrada: REPROVADA. O material deste veículo não pode ser recebido.',
      );
      await this.carregar(0);
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async verRespostas(i: Inspecao): Promise<void> {
    this.erro.set(null);
    try {
      const respostas = await this.banco.rpc('respostas_da_inspecao', { p_inspecao: i.id });
      this.vendo.set({
        inspecao: i,
        respostas: respostas.map((r): RespostaVista => ({
          ordem: r.ordem ?? 0,
          pergunta: r.pergunta ?? '',
          obrigatoria: r.obrigatoria === true,
          resposta: r.resposta ?? '',
          observacao: r.observacao,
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
      const linhas = await this.banco.rpc('exportar_inspecoes_veiculo', {
        p_parecer: this.filtroParecer.value || undefined,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `inspecoes-veiculo-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'data_hora', rotulo: 'Data e hora' },
            { chave: 'placa', rotulo: 'Placa' },
            { chave: 'condutor', rotulo: 'Condutor' },
            { chave: 'transportadora', rotulo: 'Transportadora' },
            { chave: 'modelo', rotulo: 'Modelo' },
            { chave: 'parecer', rotulo: 'Parecer' },
            { chave: 'ligada_a_recebimento', rotulo: 'Ligada a recebimento' },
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
