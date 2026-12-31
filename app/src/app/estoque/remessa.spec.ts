import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { RemessaDeMaterial, type ModoDeRemessa } from './remessa';

function preparar(modo: ModoDeRemessa, funcoes: string[], situacao = 'aberta') {
  const banco = comBancoFalso();
  banco.respostas['listar_remessas'] = [
    {
      id: 'r1',
      codigo: 'REM-000001',
      situacao,
      versao: 2,
      almoxarifado: 'Almox 2',
      destino: 'Distribuidora Teste',
      motivo: 'venda',
      itens: 1,
      montado_por: 'Pessoa A',
      montado_em: '2027-02-02T10:00:00Z',
    },
  ];
  banco.respostas['ficha_da_remessa'] = {
    remessa: {
      id: 'r1',
      codigo: 'REM-000001',
      situacao,
      versao: 2,
      motivo: 'venda',
      local_entrega: 'Rua A, 10',
      documento: null,
      destino: 'Distribuidora Teste',
      transportadora: null,
      almoxarifado_id: 'a1',
      liberado_por: null,
      movimento: null,
    },
    itens: [
      {
        id: 'i1',
        lote: '2027-000001',
        material: 'M1 - Material',
        endereco: 'A-01',
        quantidade: 40,
        justificativa_fefo: null,
        situacao: 'reservada',
      },
    ],
  };
  banco.respostas['assinar_registro'] = [{ ok: true }];
  banco.respostas['liberar_remessa'] = 'MOV-000009';
  banco.respostas['destinos_do_lote'] = [
    {
      codigo: 'REM-000001',
      situacao: 'liberada',
      destino: 'Distribuidora Teste',
      cnpj: '11222333000181',
      quantidade: 40,
      liberado_em: '2027-02-03T10:00:00Z',
      liberado_por: 'Pessoa B',
    },
  ];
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
  const f = TestBed.createComponent(RemessaDeMaterial);
  await esperar(f);
  return { f, el: f.nativeElement as HTMLElement };
}
function botao(el: HTMLElement, texto: string): HTMLButtonElement {
  const b = [...el.querySelectorAll('button')].find((x) => x.textContent?.trim() === texto);
  if (!b) throw new Error(`Botão não encontrado: ${texto}`);
  return b;
}

describe('Remessa de material', () => {
  it('exportar a lista baixa pelo banco, a quem pode imprimir', async () => {
    const banco = preparar('remessas', ['estoque.remessa']);
    banco.respostas['exportar_remessas'] = [];
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = () => undefined;
    const { f, el } = await abrir();
    botao(el, 'Exportar lista').click();
    await esperar(f);
    expect(banco.chamadas.some((x) => x.nome === 'exportar_remessas')).toBe(true);
  });

  it('lista as remessas e só mostra "Nova remessa" a quem pode incluir', async () => {
    preparar('remessas', ['estoque.remessa']);
    const { el } = await abrir();
    expect(el.textContent).toContain('REM-000001');
    expect(botao(el, 'Nova remessa')).toBeTruthy();
  });

  it('a ficha da remessa aberta oferece liberar só a quem tem a função', async () => {
    preparar('remessas', ['estoque.remessa']);
    const a = await abrir();
    botao(a.el, 'Abrir ficha').click();
    await esperar(a.f);
    expect(() => botao(a.el, 'Liberar remessa')).toThrow();
    expect(botao(a.el, 'Incluir item')).toBeTruthy();
  });

  it('liberar assina e chama o banco com a versão da ficha', async () => {
    const banco = preparar('remessas', ['estoque.remessa', 'estoque.remessa_liberar']);
    const { f, el } = await abrir();
    botao(el, 'Abrir ficha').click();
    await esperar(f);
    botao(el, 'Liberar remessa').click();
    await esperar(f);
    const campo = el.querySelector<HTMLInputElement>('il-janela input');
    campo!.value = 'Senha-Correta-123';
    campo!.dispatchEvent(new Event('input'));
    botao(el.querySelector<HTMLElement>('il-janela')!, 'Confirmar').click();
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'assinar_registro')?.args).toMatchObject({
      p_tabela: 'remessas',
      p_significado: 'autor',
    });
    expect(banco.chamadas.find((c) => c.nome === 'liberar_remessa')?.args).toEqual({
      p_id: 'r1',
      p_versao: 2,
    });
  });

  it('a remessa liberada oferece estorno a quem tem a função', async () => {
    preparar('remessas', ['estoque.remessa', 'estoque.remessa_estornar'], 'liberada');
    const { f, el } = await abrir();
    botao(el, 'Abrir ficha').click();
    await esperar(f);
    expect(botao(el, 'Estornar remessa')).toBeTruthy();
  });

  it('não tem violações de acessibilidade', async () => {
    preparar('remessas', ['estoque.remessa']);
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
