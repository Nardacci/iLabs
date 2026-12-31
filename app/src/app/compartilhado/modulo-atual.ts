import { Injectable, signal } from '@angular/core';
import { MODULO_ATUAL, MODULO_DO_GRUPO } from './modulos';

const CHAVE = 'ilabs:modulo-atual';

/** Em que módulo a pessoa está: define quais grupos o menu lateral mostra. Só apresentação; o acesso é do banco. */
@Injectable({ providedIn: 'root' })
export class ModuloAtualService {
  private readonly _chave = signal(this.lembrado());
  readonly chave = this._chave.asReadonly();

  /** Abrir uma tela de um módulo coloca a pessoa nele (vale também para o link direto). */
  entrarPeloGrupo(grupo: string | undefined): void {
    const modulo = grupo ? MODULO_DO_GRUPO[grupo] : undefined;
    if (modulo && modulo !== this._chave()) this.definir(modulo);
  }

  definir(chave: string): void {
    this._chave.set(chave);
    try {
      localStorage.setItem(CHAVE, chave);
    } catch {
      // sem armazenamento: só não lembra na próxima visita
    }
  }

  private lembrado(): string {
    try {
      return localStorage.getItem(CHAVE) ?? MODULO_ATUAL;
    } catch {
      return MODULO_ATUAL;
    }
  }
}
