import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { comBancoFalso, violacoesDeAcessibilidade } from '../../testing/apoio';
import { EstudoPratica } from './estudo-pratica';
import { PRATICAS } from './pratica.dados';
import { PAGINAS_DO_ESTUDO } from './paginas.gerado';

function abrir(id?: string) {
  comBancoFalso();
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const f = TestBed.createComponent(EstudoPratica);
  if (id) f.componentRef.setInput('id', id);
  f.detectChanges();
  return f;
}
const raiz = (f: ReturnType<typeof abrir>) => f.nativeElement as HTMLElement;
const clicar = (f: ReturnType<typeof abrir>, texto: string) => {
  const b = [...raiz(f).querySelectorAll<HTMLButtonElement>('button')].find((x) =>
    x.textContent?.includes(texto),
  );
  if (!b) throw new Error(`botão "${texto}" não encontrado`);
  b.click();
  f.detectChanges();
};

describe('Na prática (telas de exemplo)', () => {
  it('toda prática se liga a uma ficha que existe', () => {
    for (const p of PRATICAS) expect(PAGINAS_DO_ESTUDO.some((d) => d.id === p.ficha)).toBe(true);
  });

  it('todo passo tem tela, campos, garantia e tentativa', () => {
    expect(PRATICAS.length).toBeGreaterThanOrEqual(18);
    for (const p of PRATICAS)
      for (const passo of p.passos) {
        expect(passo.campos.length).toBeGreaterThan(0);
        expect(passo.garantia).not.toBe('');
        expect(passo.tentativa.resposta).not.toBe('');
      }
  });

  it('todo passo diz com quais módulos se integra, e o recebimento traz a base na norma em todos', () => {
    for (const p of PRATICAS) for (const passo of p.passos) expect(passo.integra).toBeTruthy();
    const ficha1 = PRATICAS.find((p) => p.id === 'recebimento');
    for (const passo of ficha1?.passos ?? []) expect(passo.base).toBeTruthy();
  });

  it('mostra a base e as integrações na tela do recebimento', () => {
    const f = abrir('recebimento');
    expect(raiz(f).textContent).toContain('Base na norma:');
    expect(raiz(f).textContent).toContain('Integra com:');
  });

  it('avisa quando o artigo da norma ainda não foi identificado', () => {
    const f = abrir('regulatorio');
    expect(raiz(f).textContent).toContain('ainda não identificada');
  });

  it('sem id, lista as práticas', () => {
    const f = abrir();
    expect(raiz(f).querySelectorAll('.estudo-linha').length).toBe(PRATICAS.length);
  });

  it('mostra o primeiro passo, avança e mostra o bloqueio da tentativa', () => {
    const f = abrir('recebimento');
    expect(raiz(f).textContent).toContain('Inspeção do veículo');
    expect(raiz(f).querySelector('.pratica-bloqueio')).toBeNull();
    clicar(f, 'Tentar errar');
    expect(raiz(f).querySelector('.pratica-bloqueio')?.textContent).toContain('Recusado');
    clicar(f, 'Próximo passo');
    expect(raiz(f).querySelector('#pratica-passo-titulo')?.textContent).toContain('Passo 2');
    expect(raiz(f).querySelector('.pratica-bloqueio')).toBeNull();
  });

  it('no último passo não há "próximo"', () => {
    const f = abrir('recebimento');
    const ultimo = PRATICAS[0]!.passos.length;
    for (let i = 1; i < ultimo; i++) clicar(f, 'Próximo passo');
    const proximo = [...raiz(f).querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('Próximo passo'),
    );
    expect(proximo?.disabled).toBe(true);
  });

  it('passa na verificação de acessibilidade', async () => {
    expect(await violacoesDeAcessibilidade(abrir())).toEqual([]);
    TestBed.resetTestingModule();
    const f = abrir('recebimento');
    clicar(f, 'Tentar errar');
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
  describe('cadastro único de material', () => {
    const ir = (f: ReturnType<typeof abrir>, passo: string) => clicar(f, passo);
    const abas = (f: ReturnType<typeof abrir>) => [
      ...raiz(f).querySelectorAll<HTMLElement>('[role="tab"]'),
    ];
    const aberta = (f: ReturnType<typeof abrir>) =>
      abas(f)
        .find((a) => a.getAttribute('aria-selected') === 'true')
        ?.textContent?.trim();

    it('se liga à página do estudo do material e tem 7 passos', () => {
      const p = PRATICAS.find((x) => x.id === 'material');
      expect(p?.ficha).toBe('material');
      expect(p?.passos.length).toBe(7);
    });

    it('os passos com abas repetem na primeira aba os campos do passo', () => {
      const p = PRATICAS.find((x) => x.id === 'material')!;
      const comAbas = p.passos.filter((s) => s.abas);
      expect(comAbas.length).toBe(2);
      for (const s of comAbas) expect(s.abas![0]!.campos).toEqual(s.campos);
    });

    it('um passo sem abas não mostra abas', () => {
      const f = abrir('material');
      expect(abas(f).length).toBe(0);
    });

    it('mostra as abas do material, troca de aba e volta à primeira ao mudar de passo', () => {
      const f = abrir('material');
      ir(f, 'Cadastrar o material');
      expect(abas(f).map((a) => a.textContent?.trim())).toEqual([
        'Geral',
        'Controles de qualidade',
        'Regulatório',
        'Armazenagem',
      ]);
      expect(aberta(f)).toBe('Geral');
      expect(raiz(f).textContent).toContain('Amoxicilina tri-hidratada');
      clicar(f, 'Controles de qualidade');
      expect(aberta(f)).toBe('Controles de qualidade');
      expect(raiz(f).textContent).toContain('Prazo de reteste');
      expect(raiz(f).textContent).not.toContain('NCM');
      ir(f, 'Dados do insumo');
      expect(abas(f).length).toBe(0);
      ir(f, 'Cadastrar o material');
      expect(aberta(f)).toBe('Geral');
    });

    it('as setas, Home e End trocam de aba e o foco acompanha', () => {
      const f = abrir('material');
      ir(f, 'Cadastrar o material');
      const lista = raiz(f).querySelector<HTMLElement>('[role="tablist"]')!;
      const tecla = (key: string) => {
        lista.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        f.detectChanges();
      };
      tecla('ArrowRight');
      expect(aberta(f)).toBe('Controles de qualidade');
      tecla('End');
      expect(aberta(f)).toBe('Armazenagem');
      tecla('ArrowRight');
      expect(aberta(f)).toBe('Geral');
      tecla('ArrowLeft');
      expect(aberta(f)).toBe('Armazenagem');
      tecla('Home');
      expect(aberta(f)).toBe('Geral');
      tecla('a');
      expect(aberta(f)).toBe('Geral');
    });

    it('só a aba aberta entra na ordem do Tab (as outras ficam fora)', () => {
      const f = abrir('material');
      ir(f, 'Cadastrar o material');
      expect(abas(f).map((a) => a.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1']);
    });

    it('a tentativa de cada passo mostra a recusa do banco', () => {
      const f = abrir('material');
      ir(f, 'Cadastrar o medicamento');
      clicar(f, 'Tentar errar');
      expect(raiz(f).querySelector('.pratica-bloqueio')?.textContent).toContain('vencido');
    });

    it('o passo do medicamento tem a aba Medicamento com registro e GTIN', () => {
      const f = abrir('material');
      ir(f, 'Cadastrar o medicamento');
      clicar(f, 'Medicamento');
      expect(raiz(f).textContent).toContain('Registro na ANVISA');
      expect(raiz(f).textContent).toContain('GTIN');
    });

    it('passa na verificação de acessibilidade, com abas e com a recusa aberta', async () => {
      const f = abrir('material');
      ir(f, 'Cadastrar o material');
      clicar(f, 'Regulatório');
      clicar(f, 'Tentar errar');
      expect(await violacoesDeAcessibilidade(f)).toEqual([]);
    });
  });
});
