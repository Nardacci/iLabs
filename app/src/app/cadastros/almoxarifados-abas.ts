import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { Cadastro } from '../compartilhado/cadastro/cadastro';
import { AlmoxarifadoGrupos } from './almoxarifado-grupos';
import { almoxarifados } from './almoxarifados';
import { enderecosEstoque } from './enderecos-estoque';

type Secao = 'dados' | 'locais' | 'grupos';

const SECOES: readonly { id: Secao; rotulo: string }[] = [
  { id: 'dados', rotulo: 'Dados do almoxarifado' },
  { id: 'locais', rotulo: 'Locais de armazenagem' },
  { id: 'grupos', rotulo: 'Grupos que enxergam' },
];

/**
 * Almoxarifados numa tela só (AR-ALM-02): os dados, os locais de armazenagem (local, rua, coluna e andar) e os grupos
 * de usuários que enxergam o almoxarifado. Cada aba reaproveita a tela que já existia.
 */
@Component({
  selector: 'il-almoxarifados-abas',
  imports: [Cadastro, AlmoxarifadoGrupos],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="abas-cadastro nao-imprimir" role="tablist" aria-label="Seções do almoxarifado">
      @for (s of secoes; track s.id) {
        <button
          type="button"
          role="tab"
          class="aba"
          [class.ativa]="atual() === s.id"
          [id]="'secao-' + s.id"
          [attr.aria-selected]="atual() === s.id"
          aria-controls="painel-almoxarifado"
          (click)="trocar(s.id)"
        >
          {{ s.rotulo }}
        </button>
      }
    </div>
    <div id="painel-almoxarifado" role="tabpanel" [attr.aria-labelledby]="'secao-' + atual()">
      @switch (atual()) {
        @case ('locais') {
          <il-cadastro-por-metadados
            [cadastro]="locais"
            [registro]="registro()"
            [criar]="criar()"
            [aba]="aba()"
          />
        }
        @case ('grupos') {
          <il-almoxarifado-grupos />
        }
        @default {
          <il-cadastro-por-metadados
            [cadastro]="dados"
            [registro]="registro()"
            [criar]="criar()"
            [aba]="aba()"
          />
        }
      }
    </div>
  `,
})
export class AlmoxarifadosAbas {
  /** Do endereço (?secao=locais): a aba aberta tem endereço próprio. Os outros três vêm do cadastro de dentro. */
  readonly secao = input<string>();
  readonly registro = input<string>();
  readonly criar = input<string>();
  readonly aba = input<string>();

  private readonly roteador = inject(Router);
  protected readonly secoes = SECOES;
  protected readonly dados = almoxarifados;
  protected readonly locais = enderecosEstoque;
  protected readonly atual = computed<Secao>(() => {
    const s = this.secao();
    return s === 'locais' || s === 'grupos' ? s : 'dados';
  });

  protected trocar(secao: Secao): void {
    void this.roteador.navigate([], {
      queryParams: {
        secao: secao === 'dados' ? null : secao,
        registro: null,
        criar: null,
        aba: null,
      },
      queryParamsHandling: 'merge',
    });
  }
}
