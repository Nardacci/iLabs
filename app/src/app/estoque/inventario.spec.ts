import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { InventarioDoEstoque, type ModoDeInventario } from './inventario';

function preparar(modo: ModoDeInventario, funcoes: string[]) {
  const banco = comBancoFalso();
  banco.respostas['listar_inventarios'] = [
    {
      id: 'i1',
      codigo: 'INV-000001',
      situacao: 'aberto',
      versao: 1,
      almoxarifado: 'Almox 2',
      motivo: 'Inventário geral',
      itens: 3,
      pendentes: 2,
      aberto_por: 'Pessoa A',
      aberto_em: '2027-02-02T10:00:00Z',
    },
  ];
  banco.respostas['itens_para_contar'] = [
    {
      item_id: 'it1',
      lote: '2027-000001',
      material: 'M1 - Material',
      unidade: 'kg',
      endereco: 'A-01',
      contagem_numero: 1,
      estado: 'a_contar',
      pode_contar: true,
    },
  ];
  banco.respostas['ficha_do_inventario'] = {
    inventario: {
      id: 'i1',
      codigo: 'INV-000001',
      situacao: 'aberto',
      versao: 1,
      pendentes: 1,
      aprovado_qualidade: false,
      divergencia_pct: 2,
    },
    itens: [
      {
        id: 'it1',
        lote: '2027-000001',
        material: 'M1',
        endereco: 'A-01',
        situacao: 'a_justificar',
        saldo_sistema: '100',
        quantidade_final: '98',
        justificativa: null,
      },
    ],
  };
  banco.respostas['contar_item'] = 'concluido';
  banco.respostas['abrir_inventario'] = 'novo';
  TestBed.overrideProvider(ActivatedRoute, { useValue: { snapshot: { data: { modo } } } });
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set(
    funcoes.map((f) =>
      permissao(f, { consultar: true, incluir: true, alterar: true, imprimir: true }),
    ),
  );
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
  const f = TestBed.createComponent(InventarioDoEstoque);
  await esperar(f);
  return { f, el: f.nativeElement as HTMLElement };
}
function botao(el: HTMLElement, texto: string): HTMLButtonElement {
  const b = [...el.querySelectorAll('button')].find((x) => x.textContent?.trim() === texto);
  if (!b) throw new Error(`Botão não encontrado: ${texto}`);
  return b;
}

describe('Inventário do estoque', () => {
  it('lista os inventários e só mostra "Abrir inventário" a quem pode incluir', async () => {
    preparar('inventarios', ['estoque.inventario']);
    const { el } = await abrir();
    expect(el.textContent).toContain('INV-000001');
    expect(botao(el, 'Abrir inventário')).toBeTruthy();
  });

  it('a contagem não mostra o saldo e manda a quantidade ao banco', async () => {
    const banco = preparar('contagem', ['estoque.inventario']);
    const { f, el } = await abrir();
    botao(el, 'Contar').click();
    await esperar(f);
    expect(el.textContent).not.toContain('Saldo do sistema');
    [...el.querySelectorAll('button')]
      .filter((b) => b.textContent?.trim() === 'Contar')
      .pop()!
      .click();
    await esperar(f);
    const campo = el.querySelector<HTMLInputElement>('il-janela input');
    campo!.value = '98';
    campo!.dispatchEvent(new Event('input'));
    botao(el.querySelector<HTMLElement>('il-janela')!, 'Registrar contagem').click();
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'contar_item')?.args).toMatchObject({
      p_item: 'it1',
      p_quantidade: 98,
    });
  });

  it('a ficha mostra o saldo a quem apura e oferece justificar', async () => {
    preparar('apuracao', ['estoque.inventario', 'estoque.inventario_justificar']);
    const { f, el } = await abrir();
    botao(el, 'Abrir ficha').click();
    await esperar(f);
    expect(el.textContent).toContain('Saldo do sistema');
    expect(botao(el, 'Justificar')).toBeTruthy();
  });

  it('exportar o inventário baixa pelo banco, a quem pode imprimir', async () => {
    const banco = preparar('apuracao', ['estoque.inventario', 'estoque.inventario_apurar']);
    banco.respostas['exportar_inventario'] = [];
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = () => undefined;
    const { f, el } = await abrir();
    botao(el, 'Abrir ficha').click();
    await esperar(f);
    botao(el, 'Exportar inventário').click();
    await esperar(f);
    expect(banco.chamadas.some((x) => x.nome === 'exportar_inventario')).toBe(true);
  });

  it('não tem violações de acessibilidade', async () => {
    preparar('inventarios', ['estoque.inventario']);
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
