import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Devolucoes, type ModoDeDevolucao } from './devolucoes';

const base = {
  versao: 2,
  solicitacao: 'SOL-000001',
  fornecedor: null,
  nota_devolucao: null,
  itens: 1,
  registrado_por: 'Pessoa A',
  registrado_por_id: 'u-a',
  registrado_em: '2027-01-02T10:00:00Z',
};
const LISTA = [
  { ...base, id: 'd1', codigo: 'DEV-000001', tipo: 'sobra', situacao: 'registrada' },
  {
    ...base,
    id: 'd2',
    codigo: 'DEV-000002',
    tipo: 'fornecedor',
    situacao: 'aprovada',
    solicitacao: null,
    fornecedor: 'Fornecedor X',
    nota_devolucao: 'NF-9',
  },
];
function ficha(id: string, tipo: string, situacao: string) {
  return {
    devolucao: {
      id,
      codigo: 'DEV-' + id,
      tipo,
      situacao,
      versao: 2,
      justificativa: 'Sobra do turno',
      nota_devolucao: null,
      motivo_decisao: null,
      solicitacao: 'SOL-000001',
      fornecedor: null,
      registrado_por_id: 'u-a',
      movimento: null,
      entrada: null,
    },
    itens: [{ id: 'i1', lote: 'L-1', material: 'M1 - Material', endereco: null, quantidade: 5 }],
    linha_do_tempo: [{ em: '2027-01-02T10:00:00Z', passo: 'Registro', quem: 'Pessoa A' }],
  };
}

function preparar(modo: ModoDeDevolucao, tipoDaFicha: string, situacao: string, funcoes: string[]) {
  const banco = comBancoFalso();
  banco.respostas['listar_devolucoes'] = LISTA;
  banco.respostas['ficha_da_devolucao'] = ficha('x', tipoDaFicha, situacao);
  banco.respostas['assinar_registro'] = [{ ok: true, mensagem: null }];
  banco.respostas['concluir_devolucao'] = 'ENT-000001';
  banco.respostas['listar_solicitacoes'] = [{ id: 's1', codigo: 'SOL-000001', referencia: 'OP-1' }];
  banco.respostas['sobras_da_solicitacao'] = [
    {
      lote_id: 'l1',
      numero_interno: 'L-1',
      material: 'M1 - Material',
      unidade: 'kg',
      entregue: 30,
      devolvido: 0,
      pode_devolver: 30,
    },
  ];
  TestBed.overrideProvider(ActivatedRoute, { useValue: { snapshot: { data: { modo } } } });
  TestBed.overrideProvider(ConsultaService, { useValue: { linhas: async () => [] } });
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
  const f = TestBed.createComponent(Devolucoes);
  await esperar(f);
  return { f, el: f.nativeElement as HTMLElement };
}
function botao(el: HTMLElement, texto: string): HTMLButtonElement {
  const b = [...el.querySelectorAll('button')].find((x) => x.textContent?.trim() === texto);
  if (!b) throw new Error(`Botão não encontrado: ${texto}`);
  return b;
}
function preencher(el: HTMLElement, rotulo: string, valor: string): void {
  const campo = [...el.querySelectorAll('il-janela .field')].find((x) =>
    x.querySelector('label')?.textContent?.includes(rotulo),
  );
  const entrada = campo?.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea');
  if (!entrada) throw new Error(`Campo não encontrado: ${rotulo}`);
  entrada.value = valor;
  entrada.dispatchEvent(new Event('input'));
}

describe('Devoluções de estoque', () => {
  it('cada modo mostra só o seu tipo', async () => {
    preparar('sobra', 'sobra', 'registrada', ['estoque.devolucao']);
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(1);
    expect(linhas[0]?.textContent).toContain('DEV-000001');
    expect(el.textContent).not.toContain('DEV-000002');
  });

  it('aprovar manda o pedido ao banco', async () => {
    const banco = preparar('sobra', 'sobra', 'registrada', [
      'estoque.devolucao',
      'estoque.devolucao_aprovar',
    ]);
    const { f, el } = await abrir();
    botao(el, 'Abrir').click();
    await esperar(f);
    botao(el, 'Aprovar').click();
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'aprovar_devolucao')?.args).toEqual({
      p_id: 'x',
      p_versao: 2,
    });
    expect(el.textContent).toContain('Devolução aprovada.');
  });

  it('sem a função de aprovar não há botão de aprovar', async () => {
    preparar('sobra', 'sobra', 'registrada', ['estoque.devolucao']);
    const { f, el } = await abrir();
    botao(el, 'Abrir').click();
    await esperar(f);
    expect(() => botao(el, 'Aprovar')).toThrow();
  });

  it('concluir assina como autor antes de concluir', async () => {
    const banco = preparar('sobra', 'sobra', 'aprovada', ['estoque.devolucao']);
    const { f, el } = await abrir();
    botao(el, 'Abrir').click();
    await esperar(f);
    botao(el, 'Concluir').click();
    await esperar(f);
    preencher(el, 'Sua senha', 'segredo');
    botao(el, 'Concluir e assinar').click();
    await esperar(f);
    const nomes = banco.chamadas.map((c) => c.nome);
    expect(nomes.indexOf('assinar_registro')).toBeLessThan(nomes.indexOf('concluir_devolucao'));
    expect(banco.chamadas.find((c) => c.nome === 'assinar_registro')?.args).toMatchObject({
      p_tabela: 'devolucoes',
      p_significado: 'autor',
    });
    expect(el.textContent).toContain('Devolução concluída (ENT-000001).');
  });

  it('registrar sobra manda só os lotes com quantidade', async () => {
    const banco = preparar('sobra', 'sobra', 'registrada', ['estoque.devolucao']);
    banco.respostas['registrar_devolucao'] = 'novo';
    const { f, el } = await abrir();
    botao(el, 'Nova devolução').click();
    await esperar(f);
    const lista = el.querySelector<HTMLSelectElement>('il-janela select');
    lista!.value = 's1';
    lista!.dispatchEvent(new Event('change'));
    botao(el, 'Ver lotes entregues').click();
    await esperar(f);
    preencher(el, 'lote L-1', '5');
    preencher(el, 'Justificativa', 'Sobra do turno');
    botao(el, 'Registrar').click();
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'registrar_devolucao')?.args).toMatchObject({
      p_tipo: 'sobra',
      p_solicitacao: 's1',
      p_itens: [{ lote: 'l1', quantidade: 5 }],
    });
  });

  it('destruição registra o termo e só lista lote reprovado', async () => {
    const banco = preparar('destruicao', 'destruicao', 'registrada', ['estoque.devolucao']);
    banco.respostas['registrar_devolucao'] = 'novo';
    banco.respostas['listar_saldos'] = [
      {
        lote_id: 'l1',
        endereco_id: 'e1',
        material_codigo: 'M1',
        numero_interno: 'L-1',
        endereco: 'REF-01',
        livre: 40,
        situacao: 'reprovado',
      },
      {
        lote_id: 'l2',
        endereco_id: 'e2',
        material_codigo: 'M2',
        numero_interno: 'L-2',
        endereco: 'A-01',
        livre: 9,
        situacao: 'aprovado',
      },
    ];
    const { f, el } = await abrir();
    botao(el, 'Nova devolução').click();
    await esperar(f);
    expect(el.textContent).toContain('Número do termo de destruição');
    expect(el.textContent).toContain('L-1');
    expect(el.textContent).not.toContain('lote L-2');
    preencher(el, 'termo', 'TD-1');
    preencher(el, 'Justificativa', 'Reprovado sem retorno');
    botao(el, 'Registrar').click();
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'registrar_devolucao')?.args).toMatchObject({
      p_tipo: 'destruicao',
      p_nota: 'TD-1',
    });
  });

  it('não tem violações de acessibilidade', async () => {
    preparar('fornecedor', 'fornecedor', 'aprovada', ['estoque.devolucao']);
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
