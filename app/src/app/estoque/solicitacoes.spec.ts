import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Solicitacoes, type ModoDeSolicitacao } from './solicitacoes';

const base = {
  tipo: 'producao',
  prioridade: 'normal',
  versao: 2,
  almoxarifado: 'AL-1',
  centro_custo: 'CC-1 - Produção',
  necessario_em: null,
  referencia: 'OP-1',
  solicitante: 'Pessoa A',
  solicitante_id: 'u-a',
  criado_em: '2027-01-02T10:00:00Z',
  itens: 1,
};
const LISTA = [
  { ...base, id: 's1', codigo: 'SOL-000001', situacao: 'aberta' },
  { ...base, id: 's2', codigo: 'SOL-000002', situacao: 'aprovada' },
  { ...base, id: 's3', codigo: 'SOL-000003', situacao: 'separada' },
  { ...base, id: 's4', codigo: 'SOL-000004', situacao: 'atendida' },
];
function ficha(id: string, situacao: string) {
  return {
    solicitacao: {
      id,
      codigo: 'SOL-' + id,
      tipo: 'producao',
      prioridade: 'normal',
      situacao,
      versao: 2,
      almoxarifado: 'AL-1',
      centro_custo: 'CC-1 - Produção',
      necessario_em: null,
      referencia: 'OP-1',
      observacao: null,
      motivo_decisao: null,
      justificativa_parcial: null,
      solicitante_id: 'u-a',
    },
    itens: [
      {
        id: 'i1',
        material: 'M1 - Material',
        unidade: 'kg',
        pedida: 40,
        separada: 0,
        entregue: 0,
        nao_atendido: false,
      },
    ],
    separacao:
      situacao === 'aprovada' || situacao === 'aberta'
        ? null
        : { id: 'sp1', situacao: 'em_andamento', separado_por: 'Pessoa B' },
    linhas: [],
    linha_do_tempo: [{ em: '2027-01-02T10:00:00Z', passo: 'Pedido', quem: 'Pessoa A' }],
  };
}

function preparar(modo: ModoDeSolicitacao, situacaoDaFicha: string, funcoes: string[]) {
  const banco = comBancoFalso();
  banco.respostas['listar_solicitacoes'] = LISTA;
  banco.respostas['ficha_da_solicitacao'] = ficha('1', situacaoDaFicha);
  banco.respostas['assinar_registro'] = [{ ok: true, mensagem: null }];
  banco.respostas['sugerir_lotes'] = [
    {
      lote_id: 'l1',
      numero_interno: 'L-1',
      lote_fabricante: 'F1',
      validade: '2027-03-01',
      endereco_id: 'e1',
      endereco: 'A-01',
      livre: 50,
      ordem: 1,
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
  const f = TestBed.createComponent(Solicitacoes);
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

describe('Solicitação de material', () => {
  it('cada modo mostra só as situações do seu passo', async () => {
    preparar('aprovar', 'aberta', ['estoque.solicitacao', 'estoque.solicitacao_aprovar']);
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(1);
    expect(linhas[0]?.textContent).toContain('SOL-000001');
  });

  it('o modo pedir mostra todas e o botão de nova solicitação', async () => {
    preparar('pedir', 'aberta', ['estoque.solicitacao']);
    const { el } = await abrir();
    expect(el.querySelectorAll('tbody tr').length).toBe(4);
    expect(el.textContent).toContain('Nova solicitação');
  });

  it('aprovar assina como aprovador antes de aprovar', async () => {
    const banco = preparar('aprovar', 'aberta', [
      'estoque.solicitacao',
      'estoque.solicitacao_aprovar',
    ]);
    const { f, el } = await abrir();
    botao(el, 'Abrir e decidir').click();
    await esperar(f);
    botao(el, 'Aprovar').click();
    await esperar(f);
    preencher(el, 'Sua senha', 'segredo');
    botao(el, 'Aprovar e assinar').click();
    await esperar(f);
    const nomes = banco.chamadas.map((c) => c.nome);
    expect(nomes.indexOf('assinar_registro')).toBeLessThan(nomes.indexOf('aprovar_solicitacao'));
    expect(banco.chamadas.find((c) => c.nome === 'assinar_registro')?.args).toMatchObject({
      p_tabela: 'solicitacoes_material',
      p_significado: 'aprovador',
    });
    expect(banco.chamadas.find((c) => c.nome === 'aprovar_solicitacao')?.args).toEqual({
      p_id: '1',
      p_versao: 2,
    });
    expect(el.textContent).toContain('Solicitação aprovada.');
  });

  it('recusar exige o motivo e o envia ao banco', async () => {
    const banco = preparar('aprovar', 'aberta', [
      'estoque.solicitacao',
      'estoque.solicitacao_aprovar',
    ]);
    const { f, el } = await abrir();
    botao(el, 'Abrir e decidir').click();
    await esperar(f);
    botao(el, 'Recusar').click();
    await esperar(f);
    preencher(el, 'Motivo', 'Pedido duplicado');
    botao(el, 'Recusar').click();
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'recusar_solicitacao')?.args).toEqual({
      p_id: '1',
      p_versao: 2,
      p_motivo: 'Pedido duplicado',
    });
  });

  it('separação: escolhe o lote sugerido e separa', async () => {
    const banco = preparar('separar', 'em_separacao', ['estoque.solicitacao', 'estoque.separacao']);
    const { f, el } = await abrir();
    botao(el, 'Abrir e decidir').click();
    await esperar(f);
    botao(el, 'Escolher lote').click();
    await esperar(f);
    expect(el.textContent).toContain('L-1');
    botao(el, 'Separar deste lote').click();
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'separar_item')?.args).toMatchObject({
      p_separacao: 'sp1',
      p_item: 'i1',
      p_lote: 'l1',
      p_endereco: 'e1',
      p_quantidade: 40,
    });
  });

  it('atendimento assina como autor e entrega', async () => {
    const banco = preparar('atender', 'separada', ['estoque.solicitacao', 'estoque.atendimento']);
    banco.respostas['entregar_solicitacao'] = 'MOV-000009';
    const { f, el } = await abrir();
    botao(el, 'Abrir e decidir').click();
    await esperar(f);
    botao(el, 'Entregar').click();
    await esperar(f);
    preencher(el, 'Sua senha', 'segredo');
    botao(el, 'Entregar e assinar').click();
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'assinar_registro')?.args).toMatchObject({
      p_significado: 'autor',
    });
    expect(banco.chamadas.some((c) => c.nome === 'entregar_solicitacao')).toBe(true);
    expect(el.textContent).toContain('MOV-000009');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar('pedir', 'aberta', ['estoque.solicitacao']);
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
