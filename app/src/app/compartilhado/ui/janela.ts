import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';

let proximoId = 0;

/** Tela cheia (sem janela flutuante, decisão do responsável, 31/12/2026), acessível: foco entra ao abrir, Esc fecha, foco volta ao botão que abriu. */
@Component({
  selector: 'il-janela',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown.escape)': 'fechar.emit()' },
  template: `
    <div class="janela-fundo">
      <div
        class="modal janela-tela"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="idDoTitulo"
        tabindex="-1"
        #caixa
      >
        <div class="janela-topo">
          <button type="button" class="btn" (click)="fechar.emit()">← Voltar</button>
          <h2 [id]="idDoTitulo">{{ titulo() }}</h2>
        </div>
        <div class="janela-corpo">
          <ng-content />
        </div>
      </div>
    </div>
  `,
})
export class Janela {
  readonly titulo = input.required<string>();
  readonly fechar = output();

  protected readonly idDoTitulo = `il-janela-${++proximoId}`;
  private readonly caixa = viewChild.required<ElementRef<HTMLElement>>('caixa');
  private readonly anterior = inject(DOCUMENT).activeElement as HTMLElement | null;

  constructor() {
    afterNextRender(() => this.caixa().nativeElement.focus());
    inject(DestroyRef).onDestroy(() => this.anterior?.focus());
  }
}
