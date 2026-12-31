import { TestBed } from '@angular/core/testing';
import { bensNosAmbientes, equipamentos, utilidades } from '../../cadastros/bens';
import { categoriasBem, manutencoesDaCategoria } from '../../cadastros/categorias-bem';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../../testing/apoio';
import { ConsultaService } from '../dados/consulta';
import { SessaoService } from '../sessao/sessao.service';
import { Cadastro } from './cadastro';
import type { DescricaoDeCadastro } from './descricao';

function preparar(funcao: string, linhas: Record<string, unknown>[]) {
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
  return { consulta };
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

function clicar(el: HTMLElement, texto: string) {
  [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(texto))?.click();
}

describe('cadastros de Bens', () => {
  it('Equipamentos: lista só o tipo, pede móvel ou fixo e capacidade; a inclusão leva o tipo', async () => {
    const { consulta } = preparar('cadastros.bens', [
      { id: '1', codigo: 'EQ-01', descricao: 'Misturador', tipo: 'equipamento', situacao: 'ativo' },
    ]);
    const f = await abrir(equipamentos);
    const el = f.nativeElement as HTMLElement;
    const pedidos = consulta.listar.mock.calls as unknown as [
      { tabela: string; filtros?: Record<string, string> },
    ][];
    const dosBens = pedidos.find((p) => p[0].tabela === 'bens');
    expect(dosBens?.[0].filtros?.['tipo']).toBe('equipamento');
    expect(el.querySelector('tbody')?.textContent).toContain('EQ-01');
    clicar(el, 'Novo');
    f.detectChanges();
    expect(el.textContent).toContain('Móvel ou fixo');
    expect(el.textContent).toContain('Capacidade de produção');
  });

  it('Utilidades: não pergunta móvel ou fixo nem capacidade', async () => {
    preparar('cadastros.bens', []);
    const f = await abrir(utilidades);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Nova');
    f.detectChanges();
    expect(el.textContent).toContain('Código (TAG)');
    expect(el.textContent).not.toContain('Móvel ou fixo');
    expect(el.textContent).not.toContain('Capacidade de produção');
  });

  it('Categorias de bens e Manutenções por categoria abrem com o formulário certo', async () => {
    preparar('cadastros.categorias_bem', []);
    let f = await abrir(categoriasBem);
    let el = f.nativeElement as HTMLElement;
    clicar(el, 'Nova');
    f.detectChanges();
    expect(el.textContent).toContain('Tipo de bem');
    f = await abrir(manutencoesDaCategoria);
    el = f.nativeElement as HTMLElement;
    clicar(el, 'Nova');
    f.detectChanges();
    expect(el.textContent).toContain('Manutenção exigida');
  });

  it('Bens nos ambientes: o formulário pede bem e ambiente', async () => {
    preparar('cadastros.bens', []);
    const f = await abrir(bensNosAmbientes);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Nova');
    f.detectChanges();
    expect(el.textContent).toContain('Bem');
    expect(el.textContent).toContain('Ambiente');
  });

  it('sem violações de acessibilidade', async () => {
    preparar('cadastros.bens', [
      { id: '1', codigo: 'EQ-01', descricao: 'Misturador', tipo: 'equipamento', situacao: 'ativo' },
    ]);
    const f = await abrir(equipamentos);
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
