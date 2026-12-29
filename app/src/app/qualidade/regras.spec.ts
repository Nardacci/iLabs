import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Regras } from './regras';

const REGRA = {
  id: 'r1',
  numero: 'RAM-000001',
  versao_regra: 1,
  material: 'LAC-01 · Lactose',
  tipo_analise: 'fisico_quimica',
  resumo: 'Raiz de N + 1 · 10 kg',
  situacao: 'rascunho',
  versao: 2,
  cadastrado_por: 'Júlia',
  parado_horas: 0,
  total: 2,
};
const EM_APROVACAO = {
  ...REGRA,
  id: 'r2',
  numero: 'RAM-000002',
  situacao: 'em_aprovacao',
  versao: 3,
  parado_horas: 50,
};
const VIGENTE = { ...REGRA, id: 'r3', numero: 'RAM-000003', situacao: 'vigente', versao: 4 };

const TODAS = { incluir: true, alterar: true, imprimir: true, consultar_historico: true };

function preparar(linhas: unknown[] = [REGRA, EM_APROVACAO, VIGENTE]) {
  const banco = comBancoFalso();
  banco.respostas['listar_regras'] = linhas;
  banco.respostas['detalhe_da_regra'] = {
    material_id: 'm1',
    tipo_analise: 'fisico_quimica',
    criterio: 'raiz_n_mais_1',
    quantidade: 10,
    tipo_tolerancia: 'percentual',
    tolerancia: 5,
    unidade_id: 'u1',
    cadastrado_por_nome: 'Júlia',
    aprovado_por_nome: null,
  };
  banco.respostas['historico_da_regra'] = [
    {
      em: '2027-01-02T10:00:00Z',
      de: null,
      para: 'rascunho',
      motivo: 'Regra cadastrada',
      assinada: false,
      quem: 'Júlia',
    },
  ];
  banco.respostas['assinar_registro'] = [{ ok: true, assinatura_id: 1, mensagem: null }];
  TestBed.overrideProvider(ConsultaService, {
    useValue: { linhas: vi.fn(() => Promise.resolve([])) },
  });
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([
    permissao('qualidade.regras', TODAS),
    permissao('qualidade.regras_aprovar', TODAS),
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
  const f = TestBed.createComponent(Regras);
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
function digitar(el: HTMLElement, rotulo: string, valor: string): void {
  const campo = [...el.querySelectorAll('il-janela il-campo')].find((c) =>
    (c.textContent ?? '').includes(rotulo),
  );
  const entrada = campo?.querySelector('input, textarea');
  if (!entrada) throw new Error(`Campo não encontrado: ${rotulo}`);
  (entrada as HTMLInputElement).value = valor;
  entrada.dispatchEvent(new Event('input'));
}

describe('Regras de amostragem e de análise', () => {
  it('lista as regras com a situação e o tempo parado em aprovação', async () => {
    const banco = preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(3);
    expect(linhas[1]?.textContent).toContain('Em aprovação');
    expect(linhas[1]?.textContent).toContain('há 50 h');
    expect(banco.chamadas[0]?.nome).toBe('listar_regras');
  });

  it('não oferece Nova regra a quem só consulta', async () => {
    preparar();
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([
      permissao('qualidade.regras', {
        incluir: false,
        alterar: false,
        imprimir: false,
        consultar_historico: false,
      }),
    ]);
    const { el } = await abrir();
    expect(el.textContent).not.toContain('Nova regra');
    expect(el.textContent).not.toContain('Exportar lista');
  });

  it('rascunho oferece enviar para aprovação e manda a versão que a lista trouxe', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 0);
    await esperar(f);
    clicar(el, 'Enviar para aprovação');
    await esperar(f);
    const c = banco.chamadas.find((x) => x.nome === 'enviar_regra');
    expect(c?.args).toEqual({ p_tabela: 'regras_amostragem', p_regra: 'r1', p_versao: 2 });
  });

  it('em aprovação: assina como aprovador e só então manda aprovar', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 1);
    await esperar(f);
    digitar(el, 'Sua senha', 'qualquer');
    clicar(el, 'Assinar e aprovar');
    await esperar(f);
    const nomes = banco.chamadas.map((x) => x.nome);
    expect(nomes.indexOf('assinar_registro')).toBeGreaterThan(-1);
    expect(nomes.indexOf('aprovar_regra')).toBeGreaterThan(nomes.indexOf('assinar_registro'));
    const ass = banco.chamadas.find((x) => x.nome === 'assinar_registro')?.args as Record<
      string,
      unknown
    >;
    expect(ass['p_significado']).toBe('aprovador');
    expect(ass['p_tabela']).toBe('regras_amostragem');
    expect(ass['p_registro_id']).toBe('r2');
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
    expect(banco.chamadas.some((x) => x.nome === 'aprovar_regra')).toBe(false);
    expect(el.textContent).toContain('Senha incorreta.');
  });

  it('mostra o erro quando o banco recusa a aprovação', async () => {
    const banco = preparar();
    banco.erros['aprovar_regra'] = 'Quem cadastrou a regra não pode aprová-la.';
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 1);
    await esperar(f);
    clicar(el, 'Assinar e aprovar');
    await esperar(f);
    expect(el.textContent).toContain('Não foi possível concluir');
  });

  it('regra vigente só oferece criar nova versão', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 2);
    await esperar(f);
    expect(el.textContent).not.toContain('Enviar para aprovação');
    expect(el.textContent).not.toContain('Assinar e aprovar');
    clicar(el, 'Criar nova versão');
    await esperar(f);
    expect(banco.chamadas.some((x) => x.nome === 'nova_versao_regra')).toBe(true);
  });

  it('quem não aprova não vê a decisão do aprovador', async () => {
    preparar();
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([permissao('qualidade.regras', TODAS)]);
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 1);
    await esperar(f);
    expect(el.textContent).not.toContain('Assinar e aprovar');
  });

  it('nova regra de amostragem manda os dados ao banco e nunca manda quantidade em branco como zero', async () => {
    const banco = preparar();
    banco.respostas['salvar_regra_amostragem'] = 'novo';
    const { f, el } = await abrir();
    clicar(el, 'Nova regra');
    await esperar(f);
    clicar(el, 'Salvar rascunho');
    await esperar(f);
    const c = banco.chamadas.find((x) => x.nome === 'salvar_regra_amostragem');
    expect((c?.args as Record<string, unknown>)['p_quantidade']).toBeNull();
  });

  it('exportar baixa a lista pelo banco', async () => {
    const banco = preparar();
    banco.respostas['exportar_regras'] = [];
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = () => undefined;
    const { f, el } = await abrir();
    clicar(el, 'Exportar lista');
    await esperar(f);
    expect(banco.chamadas.some((x) => x.nome === 'exportar_regras')).toBe(true);
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
