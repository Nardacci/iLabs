import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Reanalise, type ModoDeReanalise } from './reanalise';

function preparar(modo: ModoDeReanalise, funcoes: string[]) {
  const banco = comBancoFalso();
  banco.respostas['agenda_de_reanalise'] = [
    {
      lote_id: 'l1',
      numero_interno: '2027-000001',
      lote_fabricante: 'FAB-1',
      material: 'M1 - Material',
      validade: '2027-03-01',
      proxima_reanalise: '2027-02-01',
      dias: -3,
      bloqueado: true,
    },
  ];
  banco.respostas['listar_pedidos_reanalise'] = [
    {
      id: 'p1',
      codigo: 'PRE-000001',
      situacao: 'aberto',
      versao: 1,
      numero_interno: '2027-000002',
      material: 'M1 - Material',
      justificativa: 'Reanálise periódica',
      pedido_por: 'Pessoa A',
      pedido_em: '2027-02-02T10:00:00Z',
      resultado: null,
    },
  ];
  banco.respostas['pedir_reanalise'] = 'novo';
  TestBed.overrideProvider(ActivatedRoute, { useValue: { snapshot: { data: { modo } } } });
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set(
    funcoes.map((f) => permissao(f, { consultar: true, incluir: true, alterar: true })),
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
  const f = TestBed.createComponent(Reanalise);
  await esperar(f);
  return { f, el: f.nativeElement as HTMLElement };
}
function botao(el: HTMLElement, texto: string): HTMLButtonElement {
  const b = [...el.querySelectorAll('button')].find((x) => x.textContent?.trim() === texto);
  if (!b) throw new Error(`Botão não encontrado: ${texto}`);
  return b;
}

describe('Agenda de reanálise e revalidação', () => {
  it('lista os lotes da agenda e os pedidos, e marca o bloqueado', async () => {
    const banco = preparar('reanalise', ['estoque.reanalise']);
    const { el } = await abrir();
    expect(el.textContent).toContain('2027-000001');
    expect(el.textContent).toContain('Bloqueado');
    expect(el.textContent).toContain('PRE-000001');
    expect(banco.chamadas.find((c) => c.nome === 'agenda_de_reanalise')?.args).toEqual({
      p_tipo: 'reanalise',
    });
  });

  it('pedir manda o lote, o tipo e a justificativa ao banco', async () => {
    const banco = preparar('revalidacao', ['estoque.reanalise']);
    const { f, el } = await abrir();
    botao(el, 'Pedir').click();
    await esperar(f);
    const campo = el.querySelector<HTMLTextAreaElement>('il-janela textarea');
    campo!.value = 'Validade chegando';
    campo!.dispatchEvent(new Event('input'));
    botao(el.querySelector<HTMLElement>('il-janela')!, 'Pedir').click();
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'pedir_reanalise')?.args).toMatchObject({
      p_lote: 'l1',
      p_tipo: 'revalidacao',
      p_justificativa: 'Validade chegando',
    });
  });

  it('sem a ação de incluir não há botão de pedir', async () => {
    preparar('reanalise', []);
    const { el } = await abrir();
    expect(() => botao(el, 'Pedir')).toThrow();
  });

  it('não tem violações de acessibilidade', async () => {
    preparar('reanalise', ['estoque.reanalise']);
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
