import { computed, inject, Injectable, signal } from '@angular/core';
import { BancoService } from '../compartilhado/dados/banco';

export interface ContagemDeAvisos {
  naoLidas: number;
  pendencias: number;
  criticas: number;
}

/**
 * Contagem do sino. Quem calcula os avisos, decide quem vê o quê e guarda o "lido" é o banco; aqui só se guarda
 * o último número recebido. Uma falha na consulta não atrapalha a tela: o sino fica sem número.
 */
@Injectable({ providedIn: 'root' })
export class NotificacoesService {
  private readonly banco = inject(BancoService);
  readonly contagem = signal<ContagemDeAvisos>({ naoLidas: 0, pendencias: 0, criticas: 0 });
  /** "99+" a partir de 100 (RF-NOT-014). */
  readonly rotulo = computed(() => {
    const n = this.contagem().naoLidas;
    return n > 99 ? '99+' : String(n);
  });

  async atualizar(): Promise<void> {
    try {
      const [linha] = await this.banco.rpc('contar_notificacoes');
      this.contagem.set({
        naoLidas: linha?.nao_lidas ?? 0,
        pendencias: linha?.pendencias ?? 0,
        criticas: linha?.criticas ?? 0,
      });
    } catch {
      /* sem rede ou sem permissão: o sino fica como estava */
    }
  }
}
