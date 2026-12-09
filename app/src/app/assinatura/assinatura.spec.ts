import { TestBed } from '@angular/core/testing';
import { comBancoFalso } from '../../testing/apoio';
import { BancoService } from '../compartilhado/dados/banco';
import { Assinatura } from './assinatura';

describe('tela Assinatura eletrônica', () => {
  it('quem chega do aceite de versão encontra tabela, registro e significado já preenchidos', async () => {
    comBancoFalso();
    const banco = TestBed.inject(BancoService) as unknown as { cliente: unknown };
    // a lista de assinaturas usa o cliente do banco: devolve vazio, sem rede
    const vazio = {
      select: () => ({
        order: () => ({ limit: () => Promise.resolve({ data: [], error: null }) }),
      }),
    };
    Object.defineProperty(banco, 'cliente', { value: { from: () => vazio } });
    const fixture = TestBed.createComponent(Assinatura);
    fixture.componentRef.setInput('tabela', 'aceites_versao');
    fixture.componentRef.setInput('registro', 'a2');
    fixture.componentRef.setInput('significado', 'aprovador');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const valor = (rotulo: string): string => {
      const campo = [...el.querySelectorAll('.field')].find((f) =>
        f.querySelector('label')?.textContent?.includes(rotulo),
      );
      const entrada = campo?.querySelector<HTMLInputElement>('input, select');
      if (!entrada) throw new Error(`campo não encontrado: ${rotulo}`);
      return entrada.value;
    };
    expect(valor('Tabela do registro')).toBe('aceites_versao');
    expect(valor('Identificador do registro')).toBe('a2');
    expect(valor('Significado da assinatura')).toBe('aprovador');
  });
});
