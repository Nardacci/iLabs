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

interface Saldo {
  chave: string;
  loteId: string;
  numeroInterno: string;
  loteFabricante: string;
  material: string;
  situacao: string;
  validade: string | null;
  almoxarifado: string;
  enderecoId: string;
  endereco: string;
  quantidade: number;
  unidade: string;
  podeUsar: boolean;
  reservado: number;
}
interface Movimento {
  codigo: string;
  em: string;
  tipo: string;
  motivo: string;
  endereco: string;
  sentido: string;
  quantidade: number;
  quem: string;
  observacao: string;
  estornado: boolean;
}
interface Motivo {
  id: string;
  nome: string;
  natureza: string;
}

const ROTULO_SITUACAO: Record<string, string> = {
  quarentena: 'Quarentena',
  em_analise: 'Em análise',
  aprovado: 'Aprovado',
  reprovado: 'Reprovado',
  retido: 'Retido',
};
const ROTULO_TIPO: Record<string, string> = {
  entrada: 'Entrada',
  transferencia: 'Transferência',
  saida: 'Saída',
  estorno: 'Estorno',
};

/**
 * Disponibilidade de estoque (AR-EST-01): quanto há de cada lote em cada endereço. O saldo só muda por movimento;
 * o banco confere a situação do lote, o tipo do endereço, a validade, a assinatura e o saldo em toda gravação.
 * A tela só mostra, coleta e envia.
 */
@Component({
  selector: 'il-disponibilidade',
  imports: [ReactiveFormsModule, DatePipe, Campo, Janela],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      <h1>Disponibilidade de estoque</h1>
      @if (sessao.pode('estoque.disponibilidade', 'imprimir')) {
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
      <div class="barra">
        <il-campo rotulo="Buscar (material, lote)" [controle]="busca" />
      </div>
      @if (aviso(); as texto) {
        <p class="msg ok" role="status">{{ texto }}</p>
      }
      @if (erro(); as texto) {
        <p class="msg bad" role="alert">{{ texto }}</p>
      }
      @if (carregando()) {
        <p role="status">Carregando…</p>
      } @else if (saldos().length === 0) {
        <p class="msg" role="status">
          Nenhum saldo encontrado. O saldo nasce no endereçamento do recebimento ou da entrada.
        </p>
      } @else {
        <table class="tabela">
          <caption class="visually-hidden">
            Disponibilidade de estoque
          </caption>
          <thead>
            <tr>
              <th scope="col">Material</th>
              <th scope="col">Lote</th>
              <th scope="col">Situação</th>
              <th scope="col">Validade</th>
              <th scope="col">Endereço</th>
              <th scope="col">Quantidade</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (s of saldos(); track s.chave) {
              <tr>
                <td>{{ s.material }}</td>
                <td>{{ s.numeroInterno }} · {{ s.loteFabricante }}</td>
                <td>
                  <span class="pill" [class.bad]="!s.podeUsar">{{
                    rotuloDaSituacao(s.situacao)
                  }}</span>
                  <span class="visually-hidden">{{
                    s.podeUsar ? ' (pode ser usado)' : ' (não pode ser usado)'
                  }}</span>
                </td>
                <td>{{ s.validade ? (s.validade | date: 'dd/MM/yyyy') : '—' }}</td>
                <td>{{ s.almoxarifado }} / {{ s.endereco }}</td>
                <td>
                  {{ s.quantidade }} {{ s.unidade }}
                  @if (s.reservado > 0) {
                    <br /><span class="sub"
                      >{{ s.reservado }} reservados, {{ s.quantidade - s.reservado }} livres</span
                    >
                  }
                </td>
                <td class="acoes">
                  @if (sessao.pode('estoque.movimentacao', 'consultar_historico')) {
                    <button type="button" class="btn" (click)="abrirHistorico(s)">Histórico</button>
                  }
                  @if (sessao.pode('estoque.movimentacao', 'incluir')) {
                    <button type="button" class="btn" (click)="abrirTransferencia(s)">
                      Transferir
                    </button>
                    <button type="button" class="btn" (click)="abrirSaida(s)">Dar saída</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>

    @if (historico(); as h) {
      <il-janela
        [titulo]="'Movimentos do lote ' + h.saldo.numeroInterno"
        (fechar)="historico.set(null)"
      >
        @if (h.movimentos.length === 0) {
          <p>Sem movimentos.</p>
        } @else {
          <ol class="linha-do-tempo">
            @for (m of h.movimentos; track $index) {
              <li>
                <strong>{{ m.em | date: 'dd/MM/yyyy HH:mm' }}</strong>
                · {{ m.codigo }} · {{ rotuloDoTipo(m.tipo)
                }}{{ m.estornado ? ' (estornado)' : '' }} ·
                {{ m.sentido === 'entrada' ? 'entrou' : 'saiu' }} {{ m.quantidade }} em
                {{ m.endereco }} · {{ m.quem }}
                @if (m.motivo || m.observacao) {
                  <br />
                  <span class="sub"
                    >{{ m.motivo }}{{ m.observacao ? ' · ' + m.observacao : '' }}</span
                  >
                }
              </li>
            }
          </ol>
        }
        <div class="acoes">
          <button type="button" class="btn" (click)="historico.set(null)">Fechar</button>
        </div>
      </il-janela>
    }

    @if (acao(); as a) {
      <il-janela
        [titulo]="
          (a.tipo === 'transferir' ? 'Transferir o lote ' : 'Dar saída do lote ') +
          a.saldo.numeroInterno
        "
        (fechar)="acao.set(null)"
      >
        <p class="sub">
          {{ a.saldo.material }} · em {{ a.saldo.almoxarifado }} / {{ a.saldo.endereco }} há
          {{ a.saldo.quantidade }} {{ a.saldo.unidade }}.
        </p>
        @if (a.tipo === 'transferir') {
          <il-campo
            rotulo="Endereço de destino"
            tipo="lista"
            [opcoes]="destinos()"
            [controle]="destino"
            [obrigatorio]="true"
          />
        }
        <il-campo
          rotulo="Quantidade"
          [controle]="quantidade"
          [obrigatorio]="true"
          dica="Até o saldo do endereço."
        />
        <il-campo
          rotulo="Motivo"
          tipo="lista"
          [opcoes]="motivosDaAcao()"
          [controle]="motivo"
          [obrigatorio]="true"
        />
        <il-campo rotulo="Observação" [controle]="observacao" />
        @if (exigeAssinatura()) {
          <p class="sub">
            Descarte, devolução e outras saídas exigem a sua assinatura (aprovador) sobre o lote.
          </p>
          <il-campo
            rotulo="Sua senha (assinatura)"
            tipo="password"
            autocompletar="current-password"
            [controle]="senha"
            [obrigatorio]="true"
          />
        }
        @if (erroDaJanela(); as texto) {
          <p class="msg bad" role="alert">{{ texto }}</p>
        }
        <div class="acoes">
          <button
            type="button"
            class="btn primary"
            [disabled]="trabalhando()"
            (click)="confirmar()"
          >
            {{ a.tipo === 'transferir' ? 'Transferir' : 'Registrar saída' }}
          </button>
          <button type="button" class="btn" (click)="acao.set(null)">Cancelar</button>
        </div>
      </il-janela>
    }
  `,
})
export class Disponibilidade implements OnInit {
  private readonly banco = inject(BancoService);
  private readonly consulta = inject(ConsultaService);
  protected readonly sessao = inject(SessaoService);

  protected readonly saldos = signal<Saldo[]>([]);
  protected readonly carregando = signal(true);
  protected readonly exportando = signal(false);
  protected readonly trabalhando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly erroDaJanela = signal<string | null>(null);
  protected readonly historico = signal<{ saldo: Saldo; movimentos: Movimento[] } | null>(null);
  protected readonly acao = signal<{ tipo: 'transferir' | 'saida'; saldo: Saldo } | null>(null);
  protected readonly destinos = signal<OpcaoDeLista[]>([]);
  private readonly motivos = signal<Motivo[]>([]);
  protected readonly busca = new FormControl('', { nonNullable: true });
  protected readonly destino = new FormControl('', { nonNullable: true });
  protected readonly quantidade = new FormControl('', { nonNullable: true });
  protected readonly motivo = new FormControl('', { nonNullable: true });
  protected readonly observacao = new FormControl('', { nonNullable: true });
  protected readonly senha = new FormControl('', { nonNullable: true });
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.busca.valueChanges.subscribe(() => {
      clearTimeout(this.temporizador);
      this.temporizador = setTimeout(() => void this.carregar(), 300);
    });
    this.motivo.valueChanges.subscribe(() => this.motivos.update((m) => [...m]));
    void this.carregar();
  }

  protected rotuloDaSituacao(s: string): string {
    return ROTULO_SITUACAO[s] ?? s;
  }

  protected rotuloDoTipo(t: string): string {
    return ROTULO_TIPO[t] ?? t;
  }

  protected motivosDaAcao(): OpcaoDeLista[] {
    const transferir = this.acao()?.tipo === 'transferir';
    return this.motivos()
      .filter((m) => (m.natureza === 'transferencia') === transferir)
      .map((m) => ({ valor: m.id, rotulo: m.nome }));
  }

  /** Só para avisar a pessoa de que a senha será pedida; quem decide se vale é o banco. */
  protected exigeAssinatura(): boolean {
    const m = this.motivos().find((x) => x.id === this.motivo.value);
    return this.acao()?.tipo === 'saida' && !!m && m.natureza !== 'consumo';
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('listar_saldos', {
        p_busca: this.busca.value.trim() || undefined,
      });
      this.saldos.set(
        linhas.map((l): Saldo => ({
          chave: `${l.lote_id ?? ''}|${l.endereco_id ?? ''}`,
          loteId: l.lote_id ?? '',
          numeroInterno: l.numero_interno ?? '',
          loteFabricante: l.lote_fabricante ?? '',
          material: `${l.material_codigo ?? ''} · ${l.material_descricao ?? ''}`,
          situacao: l.situacao ?? '',
          validade: l.validade,
          almoxarifado: l.almoxarifado_codigo ?? '',
          enderecoId: l.endereco_id ?? '',
          endereco: l.endereco ?? '',
          quantidade: l.quantidade ?? 0,
          unidade: l.unidade ?? '',
          podeUsar: l.pode_usar === true,
          reservado: l.reservado ?? 0,
        })),
      );
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected async abrirHistorico(saldo: Saldo): Promise<void> {
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('historico_de_movimentos', { p_lote: saldo.loteId });
      this.historico.set({
        saldo,
        movimentos: linhas.map((m): Movimento => ({
          codigo: m.codigo ?? '',
          em: m.em ?? '',
          tipo: m.tipo ?? '',
          motivo: m.motivo ?? '',
          endereco: m.endereco ?? '',
          sentido: m.sentido ?? '',
          quantidade: m.quantidade ?? 0,
          quem: m.quem ?? '',
          observacao: m.observacao ?? '',
          estornado: m.estornado === true,
        })),
      });
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  private async prepararAcao(tipo: 'transferir' | 'saida', saldo: Saldo): Promise<void> {
    this.erro.set(null);
    this.erroDaJanela.set(null);
    this.aviso.set(null);
    for (const c of [this.destino, this.quantidade, this.motivo, this.observacao, this.senha]) {
      c.reset('');
    }
    try {
      const linhas = await this.consulta.linhas('motivos_movimentacao', 'id,nome,natureza', {
        onde: { ativo: true },
        ordenarPor: 'nome',
      });
      this.motivos.set(
        linhas.map((m): Motivo => ({
          id: m['id'] as string,
          nome: m['nome'] as string,
          natureza: m['natureza'] as string,
        })),
      );
      if (tipo === 'transferir') await this.carregarDestinos(saldo);
      this.acao.set({ tipo, saldo });
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    }
  }

  protected abrirTransferencia(saldo: Saldo): Promise<void> {
    return this.prepararAcao('transferir', saldo);
  }

  protected abrirSaida(saldo: Saldo): Promise<void> {
    return this.prepararAcao('saida', saldo);
  }

  private async carregarDestinos(saldo: Saldo): Promise<void> {
    const ends = await this.consulta.linhas('enderecos_almoxarifado', 'id,codigo,almoxarifado_id', {
      onde: { ativo: true },
    });
    const alms = await this.consulta.linhas('almoxarifados', 'id,codigo,tipo', {
      onde: { ativo: true },
    });
    const mapa = new Map(
      alms.map((a) => [a['id'] as string, `${a['codigo'] as string} (${a['tipo'] as string})`]),
    );
    this.destinos.set(
      ends
        .filter((e) => mapa.has(e['almoxarifado_id'] as string) && e['id'] !== saldo.enderecoId)
        .map((e) => ({
          valor: e['id'] as string,
          rotulo: `${mapa.get(e['almoxarifado_id'] as string) ?? ''} / ${e['codigo'] as string}`,
        })),
    );
  }

  protected async confirmar(): Promise<void> {
    const a = this.acao();
    if (!a || this.trabalhando()) return;
    this.trabalhando.set(true);
    this.erroDaJanela.set(null);
    try {
      const qtd = Number(this.quantidade.value.replace(',', '.'));
      const obs = this.observacao.value.trim() || undefined;
      if (a.tipo === 'transferir') {
        await this.banco.rpc('transferir_estoque', {
          p_lote: a.saldo.loteId,
          p_origem: a.saldo.enderecoId,
          p_destino: this.destino.value,
          p_quantidade: qtd,
          p_motivo: this.motivo.value,
          p_observacao: obs,
        });
      } else {
        if (this.exigeAssinatura()) {
          const [ass] = await this.banco.rpc('assinar_registro', {
            p_tabela: 'lotes',
            p_registro_id: a.saldo.loteId,
            p_significado: 'aprovador',
            p_motivo: 'Assinatura de saída de estoque',
            p_senha: this.senha.value,
          });
          this.senha.reset('');
          if (!ass?.ok) throw new Error(ass?.mensagem ?? 'A assinatura não foi registrada.');
        }
        await this.banco.rpc('registrar_saida_estoque', {
          p_lote: a.saldo.loteId,
          p_endereco: a.saldo.enderecoId,
          p_quantidade: qtd,
          p_motivo: this.motivo.value,
          p_observacao: obs,
        });
      }
      this.acao.set(null);
      this.aviso.set(a.tipo === 'transferir' ? 'Transferência registrada.' : 'Saída registrada.');
      await this.carregar();
    } catch (e) {
      this.erroDaJanela.set(mensagemDeErro(e));
    } finally {
      this.trabalhando.set(false);
    }
  }

  protected async exportar(): Promise<void> {
    if (this.exportando()) return;
    this.exportando.set(true);
    this.erro.set(null);
    try {
      const linhas = await this.banco.rpc('exportar_disponibilidade', {
        p_busca: this.busca.value.trim() || undefined,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      baixarArquivo(
        `disponibilidade-${hoje}.csv`,
        gerarCsv(
          [
            { chave: 'material', rotulo: 'Material' },
            { chave: 'lote_interno', rotulo: 'Lote interno' },
            { chave: 'lote_fabricante', rotulo: 'Lote do fabricante' },
            { chave: 'situacao', rotulo: 'Situação' },
            { chave: 'validade', rotulo: 'Validade' },
            { chave: 'almoxarifado', rotulo: 'Almoxarifado' },
            { chave: 'endereco', rotulo: 'Endereço' },
            { chave: 'quantidade', rotulo: 'Quantidade' },
            { chave: 'unidade', rotulo: 'Unidade' },
          ],
          linhas,
        ),
      );
      this.aviso.set('Lista exportada e registrada na auditoria.');
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.exportando.set(false);
    }
  }
}
