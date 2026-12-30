import { TestBed } from '@angular/core/testing';
import { ambientes } from '../../cadastros/ambientes';
import { pontosAgua } from '../../cadastros/pontos-agua';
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
    linhas: vi.fn((tabela: string) =>
      Promise.resolve(
        tabela === 'lista_valores'
          ? [{ id: 'g1', nome: 'Grau B', lista: 'grau_contaminacao', situacao: 'ativo' }]
          : [{ id: 'x1', nome: 'Referência', situacao: 'ativo' }],
      ),
    ),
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

describe('cadastros Ambientes e Pontos de água', () => {
  it('Ambientes: a lista mostra código e nome e o formulário pede a localização', async () => {
    preparar('cadastros.ambientes', [
      { id: '1', codigo: 'ENV-01', nome: 'Envase de líquidos', local_id: 'x1', situacao: 'ativo' },
    ]);
    const f = await abrir(ambientes);
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('tbody')?.textContent).toContain('ENV-01');
    [...el.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Novo ambiente'))
      ?.click();
    f.detectChanges();
    expect(el.textContent).toContain('Localização');
    expect(el.textContent).toContain('Grau microbiológico');
    expect(el.textContent).toContain('Grau do ar');
  });

  it('Pontos de água: a lista mostra o código e o formulário pede ambiente e tipo de água', async () => {
    preparar('cadastros.pontos_agua', [
      { id: '1', codigo: 'PA-01', nome: 'Torneira da pia', ambiente_id: 'x1', situacao: 'ativo' },
    ]);
    const f = await abrir(pontosAgua);
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('tbody')?.textContent).toContain('PA-01');
    [...el.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Novo ponto de água'))
      ?.click();
    f.detectChanges();
    expect(el.textContent).toContain('Ambiente');
    expect(el.textContent).toContain('Tipo de água');
  });

  it('Ambientes passa na verificação de acessibilidade (axe)', async () => {
    preparar('cadastros.ambientes', []);
    expect(await violacoesDeAcessibilidade(await abrir(ambientes))).toEqual([]);
  });
});
