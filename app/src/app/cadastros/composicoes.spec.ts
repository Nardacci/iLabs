import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Composicoes } from './composicoes';

const BASE = {
  id: 'c1',
  numero: 'COM-000001',
  versao_composicao: 1,
  material_id: 'm1',
  produto: 'XAR-01 - Xarope',
  tipo: 'produto_acabado',
  situacao: 'rascunho',
  versao: 2,
  itens: 2,
  elaborado_por: 'Júlia',
  total: 3,
};
const EM_APROVACAO = {
  ...BASE,
  id: 'c2',
  numero: 'COM-000002',
  situacao: 'em_aprovacao',
  versao: 3,
};
const VIGENTE = { ...BASE, id: 'c3', numero: 'COM-000003', situacao: 'vigente', versao: 4 };
const TODAS = { incluir: true, alterar: true, imprimir: true, consultar_historico: true };

function preparar(linhas: unknown[] = [BASE, EM_APROVACAO, VIGENTE]) {
  const banco = comBancoFalso();
  banco.respostas['listar_composicoes'] = linhas;
  banco.respostas['detalhe_da_composicao'] = {
    quantidade_base: 1000,
    unidade: 'L',
    rendimento_min_pct: 95,
    rendimento_max_pct: 105,
    elaborado_por_nome: 'Júlia',
    aprovado_por_nome: null,
    referencia_mudanca: null,
    versao_origem: null,
    itens: [
      {
        id: 'i1',
        ordem: 1,
        item_id: 'a1',
        item: 'IA-01 - Ativo',
        tipo: 'insumo_ativo',
        situacao_item: 'ativo',
        unidade: 'kg',
        quantidade: 100,
        perda_pct: 0,
        observacao: null,
      },
      {
        id: 'i2',
        ordem: 2,
        item_id: 'a2',
        item: 'EX-01 - Açúcar',
        tipo: 'excipiente',
        situacao_item: 'inativo',
        unidade: 'kg',
        quantidade: 400,
        perda_pct: 2,
        observacao: null,
      },
    ],
  };
  banco.respostas['historico_da_composicao'] = [
    {
      em: '2027-01-02T10:00:00Z',
      de: null,
      para: 'rascunho',
      motivo: 'Composição criada',
      assinada: false,
      usuario: 'Júlia',
    },
  ];
  banco.respostas['onde_e_usado'] = [];
  banco.respostas['assinar_registro'] = [{ ok: true, assinatura_id: 1, mensagem: null }];
  banco.respostas['necessidade_da_composicao'] = [
    {
      material_id: 'a1',
      material: 'IA-01 - Ativo',
      tipo: 'insumo_ativo',
      unidade: 'kg',
      quantidade: 200,
    },
  ];
  TestBed.overrideProvider(ConsultaService, {
    useValue: { linhas: vi.fn(() => Promise.resolve([])) },
  });
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([
    permissao('principal.composicao', TODAS),
    permissao('principal.composicao_aprovar', TODAS),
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
  const f = TestBed.createComponent(Composicoes);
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

describe('Composição do produto', () => {
  it('lista as composições com a situação', async () => {
    const banco = preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(3);
    expect(linhas[1]?.textContent).toContain('Em aprovação');
    expect(banco.chamadas[0]?.nome).toBe('listar_composicoes');
  });

  it('não oferece Nova composição nem exportar a quem só consulta', async () => {
    preparar();
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([
      permissao('principal.composicao', {
        incluir: false,
        alterar: false,
        imprimir: false,
        consultar_historico: false,
      }),
    ]);
    const { el } = await abrir();
    expect(el.textContent).not.toContain('Nova composição');
    expect(el.textContent).not.toContain('Exportar lista');
  });

  it('o detalhe mostra os itens e avisa o item inativo', async () => {
    preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 0);
    await esperar(f);
    expect(el.textContent).toContain('IA-01 - Ativo');
    expect(el.textContent).toContain('EX-01 - Açúcar');
    expect(el.textContent).toContain('inativo');
    expect(el.textContent).toContain('Quantidade-base 1000 L');
  });

  it('rascunho oferece enviar e manda a versão que a lista trouxe', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 0);
    await esperar(f);
    clicar(el, 'Enviar para aprovação');
    await esperar(f);
    const c = banco.chamadas.find((x) => x.nome === 'enviar_composicao');
    expect(c?.args).toEqual({ p_id: 'c1', p_versao: 2 });
  });

  it('em aprovação: assina como aprovador e só então manda aprovar', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 1);
    await esperar(f);
    clicar(el, 'Assinar e aprovar');
    await esperar(f);
    const nomes = banco.chamadas.map((x) => x.nome);
    expect(nomes.indexOf('aprovar_composicao')).toBeGreaterThan(nomes.indexOf('assinar_registro'));
    const ass = banco.chamadas.find((x) => x.nome === 'assinar_registro')?.args as Record<
      string,
      unknown
    >;
    expect(ass['p_significado']).toBe('aprovador');
    expect(ass['p_tabela']).toBe('material_composicoes');
    expect(ass['p_registro_id']).toBe('c2');
  });

  it('se a assinatura falha, não chama aprovar', async () => {
    const banco = preparar();
    banco.respostas['assinar_registro'] = [
      { ok: false, assinatura_id: null, mensagem: 'Senha incorreta.' },
    ];
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 1);
    await esperar(f);
    clicar(el, 'Assinar e aprovar');
    await esperar(f);
    expect(banco.chamadas.some((x) => x.nome === 'aprovar_composicao')).toBe(false);
    expect(el.textContent).toContain('Senha incorreta.');
  });

  it('mostra o erro quando o banco recusa a aprovação', async () => {
    const banco = preparar();
    banco.erros['aprovar_composicao'] = 'Quem elaborou ou enviou a composição não pode aprová-la.';
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 1);
    await esperar(f);
    clicar(el, 'Assinar e aprovar');
    await esperar(f);
    expect(el.textContent).toContain('Não foi possível concluir');
  });

  it('quem não aprova não vê a decisão do aprovador', async () => {
    preparar();
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([permissao('principal.composicao', TODAS)]);
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 1);
    await esperar(f);
    expect(el.textContent).not.toContain('Assinar e aprovar');
  });

  it('vigente oferece nova versão com motivo e o cálculo da necessidade', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 2);
    await esperar(f);
    expect(el.textContent).not.toContain('Enviar para aprovação');
    clicar(el, 'Criar nova versão');
    await esperar(f);
    const c = banco.chamadas.find((x) => x.nome === 'nova_versao_composicao');
    expect((c?.args as Record<string, unknown>)['p_id']).toBe('c3');
    clicar(el, 'Abrir', 2);
    await esperar(f);
    clicar(el, 'Calcular');
    await esperar(f);
    const n = banco.chamadas.find((x) => x.nome === 'necessidade_da_composicao');
    expect((n?.args as Record<string, unknown>)['p_quantidade']).toBeNull();
    expect(el.textContent).toContain('200 kg');
  });

  it('nova composição manda os itens ao banco e nunca manda quantidade em branco como zero', async () => {
    const banco = preparar();
    banco.respostas['salvar_composicao'] = 'novo';
    const { f, el } = await abrir();
    clicar(el, 'Nova composição');
    await esperar(f);
    clicar(el, 'Salvar rascunho');
    await esperar(f);
    const c = banco.chamadas.find((x) => x.nome === 'salvar_composicao');
    const a = c?.args as Record<string, unknown>;
    expect(a['p_quantidade_base']).toBeNull();
    expect(a['p_itens']).toEqual([
      {
        item: '',
        quantidade: null,
        perda: null,
        observacao: '',
        concentracao: null,
        concentracao_unidade: '',
        percentual: null,
        parte: 'nucleo',
        perde_no_processo: false,
        excesso: null,
        justificativa_excesso: '',
        corrige_por_teor: false,
      },
    ]);
  });

  it('o teor informado vai ao cálculo só para os itens corrigidos pelo teor', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 2);
    await esperar(f);
    const campo = Array.from(el.querySelectorAll('label')).find((l) =>
      l.textContent.includes('Teor do insumo ativo'),
    );
    expect(campo).toBeTruthy();
    clicar(el, 'Calcular');
    await esperar(f);
    const n = banco.chamadas.find((x) => x.nome === 'necessidade_da_composicao');
    expect((n?.args as Record<string, unknown>)['p_teores']).toEqual({});
  });

  it('dentro do Produto mostra só a fórmula dele, sem filtros nem exportação', async () => {
    preparar([BASE, { ...BASE, id: 'c9', numero: 'COM-000009', material_id: 'outro' }]);
    const f = TestBed.createComponent(Composicoes);
    f.componentRef.setInput('produtoId', BASE.material_id);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.textContent).toContain('Estrutura e fórmula');
    expect(el.textContent).not.toContain('Buscar (produto, número)');
    expect(el.textContent).not.toContain('Exportar lista');
  });

  it('mostra a soma dos percentuais e registra a justificativa quando fora de 98 a 102', async () => {
    const banco = preparar();
    banco.respostas['detalhe_da_composicao'] = {
      ...(banco.respostas['detalhe_da_composicao'] as Record<string, unknown>),
      conferencia: {
        usa_percentual: true,
        soma_percentual: 85,
        dentro_da_faixa: false,
        justificativa_soma: null,
      },
    };
    banco.respostas['justificar_soma_composicao'] = null;
    const { f, el } = await abrir();
    clicar(el, 'Abrir');
    await esperar(f);
    expect(el.textContent).toContain('Soma dos percentuais: 85 %');
    expect(el.textContent).toContain('fora da faixa de 98 a 102');
    const campo = [...el.querySelectorAll('label')].find((l) =>
      (l.textContent ?? '').includes('Justificativa da soma'),
    );
    const input = el.querySelector<HTMLInputElement>(`#${campo?.getAttribute('for') ?? ''}`)!;
    input.value = 'Umidade compensada na secagem';
    input.dispatchEvent(new Event('input'));
    clicar(el, 'Registrar justificativa');
    await esperar(f);
    const c = banco.chamadas.find((x) => x.nome === 'justificar_soma_composicao');
    expect(c?.args).toMatchObject({ p_texto: 'Umidade compensada na secagem' });
  });

  it('exportar baixa a lista pelo banco', async () => {
    const banco = preparar();
    banco.respostas['exportar_composicoes'] = [];
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = () => undefined;
    const { f, el } = await abrir();
    clicar(el, 'Exportar lista');
    await esperar(f);
    expect(banco.chamadas.some((x) => x.nome === 'exportar_composicoes')).toBe(true);
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
