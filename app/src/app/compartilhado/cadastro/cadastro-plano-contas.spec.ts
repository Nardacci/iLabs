import { TestBed } from '@angular/core/testing';
import { locaisFisicos } from '../../cadastros/locais-fisicos';
import { planoContas } from '../../cadastros/plano-contas';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../../testing/apoio';
import { ConsultaService } from '../dados/consulta';
import { SessaoService } from '../sessao/sessao.service';
import { Cadastro } from './cadastro';
import type { DescricaoDeCadastro } from './descricao';

function preparar(funcao: string, linhas: Record<string, unknown>[]): void {
  const banco = comBancoFalso();
  banco.respostas['usos_cadastros'] = [];
  const consulta = {
    listar: vi.fn(() => Promise.resolve({ linhas, total: linhas.length })),
    linhas: vi.fn(() => Promise.resolve([{ id: 'x1', nome: 'Referência', situacao: 'ativo' }])),
    incluir: vi.fn(() => Promise.resolve()),
    historico: vi.fn(() => Promise.resolve([])),
  };
  TestBed.overrideProvider(ConsultaService, { useValue: consulta });
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([permissao(funcao, { incluir: true, alterar: true, imprimir: true })]);
}

async function abrir(cadastro: DescricaoDeCadastro) {
  const f = TestBed.createComponent(Cadastro);
  f.componentRef.setInput('cadastro', cadastro);
  f.detectChanges();
  await f.whenStable();
  await new Promise((r) => setTimeout(r, 0));
  f.detectChanges();
  return f;
}

function clicar(el: HTMLElement, texto: string): void {
  [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(texto))?.click();
}

describe('cadastros Plano de contas e Locais físicos', () => {
  it('Plano de contas: mostra a conta e o formulário pede código, tipo e operação', async () => {
    preparar('cadastros.plano_contas', [
      {
        id: '1',
        codigo: '1.0.0.0.0.00.00',
        nome: 'Ativo',
        tipo: 'sintetica',
        pai_id: null,
        situacao: 'ativo',
      },
    ]);
    const f = await abrir(planoContas);
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('1.0.0.0.0.00.00');
    clicar(el, 'Nova');
    f.detectChanges();
    expect(el.textContent).toContain('Código');
    expect(el.textContent).toContain('Operação');
  });

  it('Locais físicos: o formulário pede a unidade', async () => {
    preparar('cadastros.locais_fisicos', [
      { id: '1', nome: 'Galpão 2', unidade_id: 'x1', situacao: 'ativo' },
    ]);
    const f = await abrir(locaisFisicos);
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('tbody')?.textContent).toContain('Galpão 2');
    clicar(el, 'Novo');
    f.detectChanges();
    expect(el.textContent).toContain('Unidade');
    expect(el.textContent).toContain('Centro de custo');
  });

  it('sem violações de acessibilidade', async () => {
    preparar('cadastros.locais_fisicos', [
      { id: '1', nome: 'Galpão 2', unidade_id: 'x1', situacao: 'ativo' },
    ]);
    const f = await abrir(locaisFisicos);
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
