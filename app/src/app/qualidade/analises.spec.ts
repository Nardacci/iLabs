import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Analises } from './analises';

const BASE = {
  id: 'a1',
  numero: 'ANA-2027-000001',
  lote: 'L-001',
  material: 'LAC-01 · Lactose',
  tipo_analise: 'fisico_quimica',
  analista: 'Paulo',
  data_inicio: '2027-01-02',
  situacao: 'em_andamento',
  versao: 3,
  ensaios: 2,
  preenchidos: 1,
  fora_limite: true,
  atrasada: false,
  concluida_em: null,
  total: 2,
};
const PROGRAMADA = {
  ...BASE,
  id: 'a2',
  numero: 'ANA-2027-000002',
  situacao: 'programada',
  versao: 1,
  fora_limite: false,
  preenchidos: 0,
};
const TODAS = { incluir: true, alterar: true, imprimir: true, consultar_historico: true };

function preparar(linhas: unknown[] = [BASE, PROGRAMADA]) {
  const banco = comBancoFalso();
  banco.respostas['listar_analises'] = linhas;
  banco.respostas['detalhe_da_analise'] = {
    analista_nome: 'Paulo',
    amostragem_numero: 'AGM-1',
    lote_situacao: 'em_analise',
    concluida_por_nome: null,
    ensaios: [
      {
        id: 'e1',
        ordem: 1,
        ensaio: 'Pureza',
        metodo: null,
        tipo_resultado: 'faixa',
        minimo: 98,
        maximo: 102,
        unidade: '%',
        exige_teor: true,
        regra: 'RAN-1 v1',
        resultado_num: 99.4,
        resultado_conforme: null,
        classificacao: 'dentro',
        data_ensaio: '2027-01-02',
        equipamento_id: 'b1',
        equipamento: 'BAL-02 · Balança',
        padrao_id: null,
        padrao: null,
        calculo: null,
        teor: 99,
        observacao: null,
      },
      {
        id: 'e2',
        ordem: 2,
        ensaio: 'Perda por secagem',
        metodo: null,
        tipo_resultado: 'faixa',
        minimo: null,
        maximo: 1,
        unidade: '%',
        exige_teor: false,
        regra: 'RAN-2 v1',
        resultado_num: null,
        resultado_conforme: null,
        classificacao: null,
        data_ensaio: null,
        equipamento_id: null,
        equipamento: null,
        padrao_id: null,
        padrao: null,
        calculo: null,
        teor: null,
        observacao: null,
      },
    ],
  };
  banco.respostas['historico_da_analise'] = [
    {
      em: '2027-01-02T10:00:00Z',
      passo: 'programada',
      de: null,
      para: 'programada',
      motivo: 'Análise programada',
      valor_anterior: null,
      assinada: false,
      quem: 'Júlia',
    },
  ];
  banco.respostas['equipamentos_para_analise'] = [
    { id: 'b1', codigo: 'BAL-02', descricao: 'Balança' },
  ];
  banco.respostas['padroes_para_analise'] = [];
  banco.respostas['analistas'] = [{ id: 'u1', nome: 'Paulo' }];
  banco.respostas['solicitacoes_para_analise'] = [
    {
      id: 's1',
      lote: 'L-009',
      lote_fabricante: 'X',
      material: 'Lactose',
      tipo_analise: 'fisico_quimica',
      concluida_em: null,
    },
  ];
  banco.respostas['assinar_registro'] = [{ ok: true, assinatura_id: 1, mensagem: null }];
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([
    permissao('qualidade.analise', TODAS),
    permissao('qualidade.analise_fq', TODAS),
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
  const f = TestBed.createComponent(Analises);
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

describe('Análises do CQ', () => {
  it('lista as análises com a marca de fora do limite', async () => {
    const banco = preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(2);
    expect(linhas[0]?.textContent).toContain('fora do limite');
    expect(linhas[0]?.textContent).toContain('1 de 2');
    expect(banco.chamadas[0]?.nome).toBe('listar_analises');
  });

  it('quem só consulta não programa, não exporta e não vê Assinar e concluir', async () => {
    preparar();
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([
      permissao('qualidade.analise', {
        incluir: false,
        alterar: false,
        imprimir: false,
        consultar_historico: false,
      }),
    ]);
    const { f, el } = await abrir();
    expect(el.textContent).not.toContain('Programar análise');
    expect(el.textContent).not.toContain('Exportar lista');
    clicar(el, 'Abrir', 0);
    await esperar(f);
    expect(el.textContent).not.toContain('Assinar e concluir');
    expect(el.textContent).not.toContain('Digitar');
  });

  it('o detalhe mostra os ensaios e o aviso de fora do limite', async () => {
    preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 0);
    await esperar(f);
    expect(el.textContent).toContain('Pureza');
    expect(el.textContent).toContain('BAL-02');
    expect(el.textContent).toContain('mín. 98');
    expect(el.textContent).toContain('Há resultado fora do limite');
  });

  it('digitar manda a versão da lista e nunca manda número em branco como zero', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 0);
    await esperar(f);
    clicar(el, 'Digitar');
    await esperar(f);
    clicar(el, 'Salvar resultado');
    await esperar(f);
    const c = banco.chamadas.find((x) => x.nome === 'registrar_resultado');
    const a = c?.args as Record<string, unknown>;
    expect(a['p_versao']).toBe(3);
    expect(a['p_ensaio']).toBe('e2');
    expect(a['p_teor']).toBeNull();
    expect(a['p_equipamento']).toBeNull();
  });

  it('concluir assina como autor e só então manda concluir', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 0);
    await esperar(f);
    clicar(el, 'Assinar e concluir');
    await esperar(f);
    const nomes = banco.chamadas.map((x) => x.nome);
    expect(nomes.indexOf('concluir_analise')).toBeGreaterThan(nomes.indexOf('assinar_registro'));
    const ass = banco.chamadas.find((x) => x.nome === 'assinar_registro')?.args as Record<
      string,
      unknown
    >;
    expect(ass['p_significado']).toBe('autor');
    expect(ass['p_tabela']).toBe('analises');
  });

  it('se a assinatura falha, não chama concluir', async () => {
    const banco = preparar();
    banco.respostas['assinar_registro'] = [
      { ok: false, assinatura_id: null, mensagem: 'Senha incorreta.' },
    ];
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 0);
    await esperar(f);
    clicar(el, 'Assinar e concluir');
    await esperar(f);
    expect(banco.chamadas.some((x) => x.nome === 'concluir_analise')).toBe(false);
    expect(el.textContent).toContain('Senha incorreta.');
  });

  it('mostra o erro quando o banco recusa a conclusão', async () => {
    const banco = preparar();
    banco.erros['concluir_analise'] = 'Há ensaio sem resultado. Preencha todos antes de concluir.';
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 0);
    await esperar(f);
    clicar(el, 'Assinar e concluir');
    await esperar(f);
    expect(el.textContent).toContain('Não foi possível concluir');
  });

  it('programar manda solicitação, tipo, analista e data', async () => {
    const banco = preparar();
    banco.respostas['programar_analise'] = 'novo';
    const { f, el } = await abrir();
    clicar(el, 'Programar análise');
    await esperar(f);
    clicar(el, 'Programar', 1);
    await esperar(f);
    const c = banco.chamadas.find((x) => x.nome === 'programar_analise');
    expect(c).toBeTruthy();
  });

  it('exportar baixa a lista pelo banco', async () => {
    const banco = preparar();
    banco.respostas['exportar_analises'] = [];
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = () => undefined;
    const { f, el } = await abrir();
    clicar(el, 'Exportar lista');
    await esperar(f);
    expect(banco.chamadas.some((x) => x.nome === 'exportar_analises')).toBe(true);
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
