import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { PesagemDeMaterial, type ModoDePesagem } from './pesagem';

function preparar(modo: ModoDePesagem, funcoes: string[], situacao = 'aberta') {
  const banco = comBancoFalso();
  banco.respostas['fila_de_pesagem'] = [
    {
      separacao_item_id: 'li1',
      solicitacao: 'SOL-000001',
      tipo: 'producao',
      material: 'M1 - Insumo',
      lote: '2027-000001',
      endereco: 'A-01',
      quantidade: 10,
      unidade: 'kg',
      pesagem_id: null,
      pesagem: null,
      pesagem_situacao: null,
      versao: null,
      pesado_por: '',
    },
    {
      separacao_item_id: 'li2',
      solicitacao: 'SOL-000002',
      tipo: 'producao',
      material: 'M1 - Insumo',
      lote: '2027-000001',
      endereco: 'A-01',
      quantidade: 5,
      unidade: 'kg',
      pesagem_id: 'p1',
      pesagem: 'PES-000001',
      pesagem_situacao: situacao,
      versao: 3,
      pesado_por: 'Pessoa A',
    },
  ];
  banco.respostas['listar_pesagens'] = [];
  banco.respostas['ficha_da_pesagem'] = {
    pesagem: {
      id: 'p1',
      codigo: 'PES-000001',
      situacao,
      versao: 3,
      quantidade_separada: 5,
      liquido_total: situacao === 'aberta' ? null : 4.97,
      limite_pct: 1,
      diferenca_pct: 0.6,
      balanca: 'BAL-01 · Balança',
      pesado_por: 'Pessoa A',
      conferido_por: null,
      solicitacao: 'SOL-000002',
      material: 'M1 - Insumo',
      lote: '2027-000001',
    },
    volumes: [{ id: 'v1', numero: 1, lacre: 'L-1', bruto: 5.27, tara: 0.3, liquido: 4.97 }],
  };
  banco.respostas['assinar_registro'] = [{ ok: true }];
  banco.respostas['pesagens_do_lote'] = [
    {
      codigo: 'PES-000001',
      situacao: 'finalizada',
      solicitacao: 'SOL-000002',
      balanca: 'BAL-01',
      volumes: 1,
      liquido_total: 4.97,
      pesado_por: 'Pessoa A',
      conferido_por: 'Pessoa B',
      pesado_em: '2027-02-02T10:00:00Z',
    },
  ];
  TestBed.overrideProvider(ConsultaService, {
    useValue: { linhas: async () => [{ id: 'l1', numero_interno: '2027-000001' }] },
  });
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
  const f = TestBed.createComponent(PesagemDeMaterial);
  await esperar(f);
  return { f, el: f.nativeElement as HTMLElement };
}
function botao(el: HTMLElement, texto: string): HTMLButtonElement {
  const b = [...el.querySelectorAll('button')].find((x) => x.textContent?.trim() === texto);
  if (!b) throw new Error(`Botão não encontrado: ${texto}`);
  return b;
}

describe('Central de Pesagem', () => {
  it('exportar a lista baixa pelo banco, a quem pode imprimir', async () => {
    const banco = preparar('central', ['estoque.pesagem']);
    banco.respostas['exportar_pesagens'] = [];
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = () => undefined;
    const { f, el } = await abrir();
    botao(el, 'Exportar lista').click();
    await esperar(f);
    expect(banco.chamadas.some((x) => x.nome === 'exportar_pesagens')).toBe(true);
  });

  it('lista a fila e oferece "Pesar" só ao item sem pesagem', async () => {
    preparar('central', ['estoque.pesagem']);
    const { el } = await abrir();
    expect(el.textContent).toContain('SOL-000001');
    expect(botao(el, 'Pesar')).toBeTruthy();
    expect(botao(el, 'Abrir')).toBeTruthy();
  });

  it('a pesagem em andamento oferece lançar volume e enviar; sem a função de conferir não confere', async () => {
    preparar('central', ['estoque.pesagem']);
    const { f, el } = await abrir();
    botao(el, 'Abrir').click();
    await esperar(f);
    expect(botao(el, 'Lançar volume')).toBeTruthy();
    expect(botao(el, 'Enviar para conferência')).toBeTruthy();
    expect(() => botao(el, 'Conferir e assinar')).toThrow();
  });

  it('enviar chama o banco com a versão da ficha', async () => {
    const banco = preparar('central', ['estoque.pesagem']);
    banco.respostas['finalizar_pesagem'] = 'aguardando_conferencia';
    const { f, el } = await abrir();
    botao(el, 'Abrir').click();
    await esperar(f);
    botao(el, 'Enviar para conferência').click();
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'finalizar_pesagem')?.args).toEqual({
      p_id: 'p1',
      p_versao: 3,
    });
    expect(el.textContent).toContain('outra pessoa precisa conferir');
  });

  it('conferir assina como autor e chama o banco', async () => {
    const banco = preparar(
      'central',
      ['estoque.pesagem', 'estoque.pesagem_conferir'],
      'aguardando_conferencia',
    );
    const { f, el } = await abrir();
    botao(el, 'Abrir').click();
    await esperar(f);
    botao(el, 'Conferir e assinar').click();
    await esperar(f);
    const campo = el.querySelector<HTMLInputElement>('il-janela input');
    campo!.value = 'Senha-Correta-123';
    campo!.dispatchEvent(new Event('input'));
    botao(el.querySelector<HTMLElement>('il-janela')!, 'Confirmar').click();
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'assinar_registro')?.args).toMatchObject({
      p_tabela: 'pesagens',
      p_significado: 'autor',
    });
    expect(banco.chamadas.find((c) => c.nome === 'conferir_pesagem')?.args).toEqual({
      p_id: 'p1',
      p_versao: 3,
    });
  });

  it('a pesagem finalizada oferece anular só a quem tem a função', async () => {
    preparar('central', ['estoque.pesagem', 'estoque.pesagem_conferir'], 'finalizada');
    const { f, el } = await abrir();
    botao(el, 'Abrir').click();
    await esperar(f);
    expect(botao(el, 'Anular pesagem')).toBeTruthy();
  });

  it('consulta as pesagens de um lote', async () => {
    const banco = preparar('lote', ['estoque.pesagem']);
    const { f, el } = await abrir();
    const campo = el.querySelector<HTMLInputElement>('input');
    campo!.value = '2027-000001';
    campo!.dispatchEvent(new Event('input'));
    botao(el, 'Consultar pesagens').click();
    await esperar(f);
    expect(el.textContent).toContain('PES-000001');
    expect(banco.chamadas.find((c) => c.nome === 'pesagens_do_lote')?.args).toEqual({
      p_lote: 'l1',
    });
  });

  it('não tem violações de acessibilidade', async () => {
    preparar('central', ['estoque.pesagem']);
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
