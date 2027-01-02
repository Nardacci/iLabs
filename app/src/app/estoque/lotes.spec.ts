import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Lotes } from './lotes';

const LINHA = {
  id: 'l1',
  numero_interno: '2027-000001',
  lote_fabricante: 'F-001',
  material_id: 'm1',
  material_codigo: 'LAC-01',
  material_descricao: 'Lactose',
  validade: '2027-12-31',
  vencido: false,
  quantidade_inicial: 10,
  unidade: 'kg',
  situacao: 'quarentena',
  situacao_antes_retencao: null,
  total: 2,
};
const OUTRA = {
  ...LINHA,
  id: 'l2',
  numero_interno: '2027-000002',
  situacao: 'retido',
  situacao_antes_retencao: 'aprovado',
  vencido: true,
};

function preparar(extras = { alterar: true, imprimir: true, consultar_historico: true }) {
  const banco = comBancoFalso();
  banco.respostas['listar_lotes'] = [LINHA, OUTRA];
  banco.respostas['historico_do_lote'] = [
    {
      em: '2027-01-02T10:00:00Z',
      de: null,
      para: 'quarentena',
      motivo: 'Lote criado',
      origem: 'criacao',
      quem: 'Admin A',
    },
  ];
  banco.respostas['teores_do_lote'] = {
    controla: true,
    vigente: null,
    historico_permitido: true,
    historico: [],
  };
  banco.respostas['registrar_teor_do_lote'] = 'novo-id';
  banco.respostas['reter_lote'] = null;
  banco.respostas['liberar_retencao_lote'] = null;
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([permissao('estoque.lotes', extras)]);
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
  const f = TestBed.createComponent(Lotes);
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

describe('Lotes', () => {
  it('lista os lotes com situação e marca de vencido', async () => {
    preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(2);
    expect(linhas[0]?.textContent).toContain('2027-000001');
    expect(linhas[0]?.textContent).toContain('Quarentena');
    expect(linhas[1]?.textContent).toContain('Retido');
    expect(linhas[1]?.textContent).toContain('Vencido');
  });

  it('oferece Reter para lote que não está retido e Liberar para o retido', async () => {
    preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas[0]?.textContent).toContain('Reter');
    expect(linhas[1]?.textContent).toContain('Liberar da retenção');
  });

  it('reter pede o motivo e manda ao banco a situação que a tela mostrava', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Reter');
    await esperar(f);
    const area = el.querySelector('textarea')!;
    area.value = 'Suspeita de desvio';
    area.dispatchEvent(new Event('input'));
    clicar(el, 'Confirmar');
    await esperar(f);
    const chamada = banco.chamadas.find((c) => c.nome === 'reter_lote');
    expect(chamada?.args).toEqual({
      p_lote: 'l1',
      p_motivo: 'Suspeita de desvio',
      p_situacao_esperada: 'quarentena',
    });
    expect(el.textContent).toContain('Lote retido. Motivo registrado no histórico.');
  });

  it('mostra a recusa do banco dentro da janela e não a fecha', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Reter');
    await esperar(f);
    vi.spyOn(banco, 'rpc').mockRejectedValueOnce(new Error('Informe o motivo.'));
    clicar(el, 'Confirmar');
    await esperar(f);
    expect(el.querySelector('il-janela [role="alert"]')).not.toBeNull();
  });

  it('teor: sem laudo mostra o aviso e registra o primeiro laudo', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Teor');
    await esperar(f);
    expect(el.textContent).toContain('Nenhum teor registrado neste lote.');
    expect(el.textContent).not.toContain('Motivo da substituição');
    digitar(el, 'Número do laudo', 'LAU-1');
    digitar(el, 'Validade do laudo', '2028-01-31');
    digitar(el, 'Teor (%)', '99,5');
    digitar(el, 'Grau de pureza (%)', '99,9');
    clicar(el, 'Registrar o laudo');
    await esperar(f);
    const chamada = banco.chamadas.find((c) => c.nome === 'registrar_teor_do_lote');
    expect(chamada?.args).toMatchObject({
      p_lote: 'l1',
      p_numero_laudo: 'LAU-1',
      p_validade_laudo: '2028-01-31',
      p_teor: 99.5,
      p_grau_pureza: 99.9,
    });
    expect(el.textContent).toContain('Teor do lote registrado.');
  });

  it('teor: com laudo vigente pede o motivo da substituição e mostra o histórico', async () => {
    const banco = preparar();
    banco.respostas['teores_do_lote'] = {
      controla: true,
      vigente: {
        numero_laudo: 'LAU-0',
        validade_laudo: '2027-06-30',
        teor: 98.5,
        grau_pureza: null,
        vencido: true,
      },
      historico_permitido: true,
      historico: [
        {
          numero_laudo: 'LAU-0',
          validade_laudo: '2027-06-30',
          teor: 98.5,
          grau_pureza: null,
          situacao: 'vigente',
          motivo: null,
          registrado_em: '2027-01-02T10:00:00Z',
          registrado_por: 'Admin A',
        },
      ],
    };
    const { f, el } = await abrir();
    clicar(el, 'Teor');
    await esperar(f);
    expect(el.textContent).toContain('LAU-0');
    expect(el.textContent).toContain('98,5 %');
    expect(el.textContent).toContain('Laudo vencido');
    expect(el.textContent).toContain('Motivo da substituição');
    expect(el.textContent).toContain('Substituir o laudo');
  });

  it('teor: material que não exige teor explica e não mostra o formulário', async () => {
    const banco = preparar();
    banco.respostas['teores_do_lote'] = {
      controla: false,
      vigente: null,
      historico_permitido: true,
      historico: [],
    };
    const { f, el } = await abrir();
    clicar(el, 'Teor');
    await esperar(f);
    expect(el.textContent).toContain('Este material não controla teor');
    expect(el.textContent).not.toContain('Registrar o laudo');
  });

  it('teor: sem a permissão de alterar só consulta', async () => {
    preparar({ alterar: false, imprimir: true, consultar_historico: true });
    const { f, el } = await abrir();
    clicar(el, 'Teor');
    await esperar(f);
    expect(el.textContent).toContain('Nenhum teor registrado neste lote.');
    expect(el.textContent).not.toContain('Registrar o laudo');
  });

  it('abre o histórico do lote', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Histórico');
    await esperar(f);
    expect(banco.chamadas.some((c) => c.nome === 'historico_do_lote')).toBe(true);
    expect(el.textContent).toContain('Lote criado');
    expect(el.textContent).toContain('Admin A');
  });

  it('sem a permissão de alterar não aparecem Reter nem Liberar', async () => {
    preparar({ alterar: false, imprimir: false, consultar_historico: false });
    const { el } = await abrir();
    expect(el.textContent).not.toContain('Reter');
    expect(el.textContent).not.toContain('Liberar');
    expect(el.textContent).not.toContain('Exportar lista');
  });

  it('sem lotes diz que o lote nasce no recebimento', async () => {
    const banco = preparar();
    banco.respostas['listar_lotes'] = [];
    const { el } = await abrir();
    expect(el.textContent).toContain('O lote nasce no recebimento do material.');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});

const FICHA = {
  lote: { id: 'l1', numero_interno: '2027-000001' },
  disponibilidade: {
    pode: false,
    motivo: 'Lote «L-001» está em quarentena: não pode ser usado.',
  },
  origem: {
    permitido: true,
    avulsa: false,
    recebimento: 'REC-2027-000001',
    fornecedor: 'Fornecedor Alfa',
    documento_numero: 'NF-1001',
    documento_data: '2027-01-04',
  },
  inspecao: { permitido: false },
  responsaveis: {
    permitido: true,
    avulsa: false,
    conferido_por: 'Carlos',
    autorizado_por: 'Marta',
    quantidade_recebida: 100,
    quantidade_conferida: 95,
  },
  localizacao: {
    permitido: true,
    avulsa: false,
    endereco: 'A-01',
    nota: 'Endereço do recebimento.',
  },
  analise: { permitido: true, avulsa: true },
  linha_do_tempo: {
    permitido: true,
    passos: [
      {
        em: '2027-01-04T10:00:00Z',
        fonte: 'Recebimento',
        de: null,
        para: 'registrado',
        motivo: null,
        quem: 'Jorge',
        assinada: false,
      },
    ],
  },
};

describe('Ficha do lote', () => {
  it('mostra disponibilidade, origem, responsáveis e linha do tempo', async () => {
    const banco = preparar();
    banco.respostas['ficha_do_lote'] = FICHA;
    const { f, el } = await abrir();
    clicar(el, 'Ficha');
    await esperar(f);
    const t = el.textContent ?? '';
    expect(t).toContain('Não pode ser usado');
    expect(t).toContain('em quarentena');
    expect(t).toContain('Fornecedor Alfa');
    expect(t).toContain('NF-1001');
    expect(t).toContain('04/01/2027');
    expect(t).toContain('Marta');
    expect(t).toContain('Endereço do recebimento.');
    expect(t).toContain('Recebimento');
    expect(banco.chamadas.find((c) => c.nome === 'ficha_do_lote')?.args).toMatchObject({
      p_lote: 'l1',
    });
  });

  it('parte sem permissão aparece como nota, sem dados', async () => {
    const banco = preparar();
    banco.respostas['ficha_do_lote'] = FICHA;
    const { f, el } = await abrir();
    clicar(el, 'Ficha');
    await esperar(f);
    expect(el.textContent).toContain('Sem permissão para esta parte da ficha.');
    expect(el.textContent).toContain('Lote sem recebimento (entrada avulsa).');
  });
});

function digitar(el: HTMLElement, rotulo: string, valor: string): void {
  const campo = [...el.querySelectorAll('il-janela il-campo')].find((c) =>
    (c.querySelector('label')?.textContent ?? '').trim().startsWith(rotulo),
  );
  const entrada = campo?.querySelector('input, textarea, select');
  if (!entrada) throw new Error(`Campo não encontrado: ${rotulo}`);
  (entrada as HTMLInputElement).value = valor;
  entrada.dispatchEvent(new Event(entrada.tagName === 'SELECT' ? 'change' : 'input'));
}

describe('Etiqueta do lote', () => {
  function comEtiquetas(banco: ReturnType<typeof preparar>, emissoes: unknown[]) {
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([
      permissao('estoque.lotes', { alterar: true, imprimir: true, consultar_historico: true }),
      permissao('estoque.etiquetas', { incluir: true }),
    ]);
    banco.respostas['listar_etiquetas_do_lote'] = emissoes;
    banco.respostas['emitir_etiqueta_lote'] = [
      {
        via: emissoes.length + 1,
        numero_interno: '2027-000001',
        lote_fabricante: 'L-001',
        material: 'MP-1 · Lactose',
        validade: '2028-01-01',
        quantidade: 95,
        unidade: 'kg',
        situacao: 'quarentena',
        destaque: 'QUARENTENA: NÃO USAR',
        emitida_em: '2027-01-04T10:00:00Z',
        emitida_por: 'Jorge',
      },
    ];
  }

  it('emite a etiqueta e mostra o destaque da situação', async () => {
    const banco = preparar();
    comEtiquetas(banco, []);
    const { f, el } = await abrir();
    clicar(el, 'Etiqueta');
    await esperar(f);
    clicar(el, 'Emitir etiqueta');
    await esperar(f);
    expect(el.querySelector('.etiqueta-destaque')?.textContent).toContain('QUARENTENA: NÃO USAR');
    expect(el.textContent).toContain('Imprimir');
    expect(banco.chamadas.find((c) => c.nome === 'emitir_etiqueta_lote')?.args).toMatchObject({
      p_lote: 'l1',
    });
  });

  it('a segunda via pede o motivo e manda ao banco', async () => {
    const banco = preparar();
    comEtiquetas(banco, [
      {
        via: 1,
        situacao: 'quarentena',
        motivo: null,
        emitida_em: '2027-01-04T10:00:00Z',
        emitida_por: 'Jorge',
      },
    ]);
    const { f, el } = await abrir();
    clicar(el, 'Etiqueta');
    await esperar(f);
    expect(el.textContent).toContain('exige motivo');
    digitar(el, 'Motivo da nova via', 'Etiqueta danificada');
    clicar(el, 'Emitir etiqueta');
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'emitir_etiqueta_lote')?.args).toMatchObject({
      p_motivo: 'Etiqueta danificada',
    });
  });
});
