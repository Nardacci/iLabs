import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { PadroesDeReferencia } from './padroes-de-referencia';

const PADRAO = {
  id: 'p1',
  codigo: 'PR-1',
  nome: 'Lactose padrão',
  lote: 'L-100',
  validade: '2027-12-31',
  fornecedor: null,
  material: null,
  ativo: true,
  dias_restantes: 300,
  vencido: false,
  fornecedor_id: null,
  material_id: null,
};
const VENCIDO = {
  ...PADRAO,
  id: 'p2',
  codigo: 'PR-2',
  validade: '2026-01-01',
  dias_restantes: -5,
  vencido: true,
};

function preparar() {
  const banco = comBancoFalso();
  banco.respostas['listar_padroes_referencia'] = [PADRAO, VENCIDO];
  banco.respostas['salvar_padrao_referencia'] = 'novo';
  TestBed.overrideProvider(ConsultaService, {
    useValue: { linhas: vi.fn(() => Promise.resolve([])) },
  });
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([
    permissao('qualidade.padroes_referencia', {
      incluir: true,
      alterar: true,
      imprimir: true,
      consultar_historico: true,
    }),
  ]);
  return banco;
}
async function esperar(f: {
  detectChanges(): void;
  whenStable(): Promise<unknown>;
}): Promise<void> {
  f.detectChanges();
  await f.whenStable();
  await new Promise((r) => setTimeout(r, 0));
  f.detectChanges();
}
async function abrir() {
  const f = TestBed.createComponent(PadroesDeReferencia);
  await esperar(f);
  return { f, el: f.nativeElement as HTMLElement };
}
function clicar(el: HTMLElement, texto: string, n = 0): void {
  const b = [...el.querySelectorAll('button')].filter((x) =>
    (x.textContent ?? '').trim().startsWith(texto),
  )[n];
  if (!b) throw new Error(`Botão não encontrado: ${texto}`);
  b.click();
}

describe('Padrões de referência', () => {
  it('lista os padrões e marca o vencido', async () => {
    preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(2);
    expect(linhas[0]?.textContent).toContain('Ativo');
    expect(linhas[1]?.textContent).toContain('Vencido');
  });

  it('o filtro "só ativos" vai para o banco', async () => {
    const banco = preparar();
    await abrir();
    expect(banco.chamadas[0]?.args).toEqual({ p_somente_ativos: false, p_busca: undefined });
  });

  it('editar exige o motivo que o banco confere e manda o id do padrão', async () => {
    const banco = preparar();
    banco.erros['salvar_padrao_referencia'] = 'Informe o motivo (pelo menos 5 caracteres).';
    const { f, el } = await abrir();
    clicar(el, 'Editar', 0);
    await esperar(f);
    clicar(el, 'Salvar');
    await esperar(f);
    const c = banco.chamadas.find((x) => x.nome === 'salvar_padrao_referencia');
    expect((c?.args as Record<string, unknown>)['p_id']).toBe('p1');
    expect(el.textContent).toContain('Não foi possível concluir');
  });

  it('quem só consulta não vê Novo padrão nem Editar', async () => {
    preparar();
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([
      permissao('qualidade.padroes_referencia', {
        incluir: false,
        alterar: false,
        imprimir: false,
        consultar_historico: false,
      }),
    ]);
    const { el } = await abrir();
    expect(el.textContent).not.toContain('Novo padrão');
    expect(el.textContent).not.toContain('Editar');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
