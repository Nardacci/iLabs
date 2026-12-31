import { TestBed } from '@angular/core/testing';
import { ModuloAtualService } from './modulo-atual';
import { MODULO_ATUAL, modulosParaOsCartoes } from './modulos';

describe('Módulo atual', () => {
  beforeEach(() => localStorage.removeItem('ilabs:modulo-atual'));

  it('começa no Principal e muda ao abrir uma tela de outro módulo', () => {
    const s = TestBed.inject(ModuloAtualService);
    expect(s.chave()).toBe(MODULO_ATUAL);
    s.entrarPeloGrupo('Estoque');
    expect(s.chave()).toBe('estoque');
    expect(localStorage.getItem('ilabs:modulo-atual')).toBe('estoque');
  });

  it('grupo comum (sem módulo) não troca de módulo', () => {
    const s = TestBed.inject(ModuloAtualService);
    s.entrarPeloGrupo('Estoque');
    s.entrarPeloGrupo('Tabelas Compartilhadas');
    s.entrarPeloGrupo(undefined);
    expect(s.chave()).toBe('estoque');
  });

  it('os cartões mostram os outros módulos, e Estoque e Qualidade estão prontos', () => {
    const cartoes = modulosParaOsCartoes('estoque');
    expect(cartoes.some((m) => m.chave === 'estoque')).toBe(false);
    expect(cartoes.find((m) => m.chave === 'principal')?.pronto).toBe(true);
    expect(cartoes.find((m) => m.chave === 'controle-qualidade')?.pronto).toBe(true);
  });
});
