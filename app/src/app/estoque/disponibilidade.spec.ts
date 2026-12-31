import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Disponibilidade } from './disponibilidade';

const SALDO = {
  lote_id: 'l1',
  numero_interno: '2027-000001',
  lote_fabricante: 'F-001',
  material_id: 'm1',
  material_codigo: 'LAC-01',
  material_descricao: 'Lactose',
  situacao: 'aprovado',
  validade: '2027-12-31',
  almoxarifado_id: 'a1',
  almoxarifado_codigo: 'ALM-1',
  endereco_id: 'e1',
  endereco: 'A-01',
  quantidade: 70,
  unidade: 'kg',
  pode_usar: true,
};
const EM_QUARENTENA = {
  ...SALDO,
  lote_id: 'l2',
  numero_interno: '2027-000002',
  situacao: 'quarentena',
  endereco_id: 'e9',
  pode_usar: false,
};

function preparar(extras = { incluir: true, imprimir: true, consultar_historico: true }) {
  const banco = comBancoFalso();
  banco.respostas['listar_saldos'] = [SALDO, EM_QUARENTENA];
  banco.respostas['historico_de_movimentos'] = [
    {
      movimento_id: 'v1',
      codigo: 'MOV-000001',
      em: '2027-01-02T10:00:00Z',
      tipo: 'entrada',
      motivo: null,
      numero_interno: '2027-000001',
      endereco: 'A-01',
      sentido: 'entrada',
      quantidade: 100,
      quem: 'Admin A',
      observacao: 'Endereçamento do recebimento',
      estornado: false,
    },
  ];
  banco.respostas['transferir_estoque'] = 'MOV-000002';
  banco.respostas['registrar_saida_estoque'] = 'MOV-000003';
  banco.respostas['assinar_registro'] = [{ ok: true, mensagem: null }];
  const consulta = {
    linhas: vi.fn((tabela: string) =>
      Promise.resolve(
        tabela === 'motivos_movimentacao'
          ? [
              { id: 'mt', nome: 'Reorganização', natureza: 'transferencia' },
              { id: 'mc', nome: 'Consumo em produção', natureza: 'consumo' },
              { id: 'md', nome: 'Descarte por vencimento', natureza: 'descarte' },
            ]
          : tabela === 'almoxarifados'
            ? [{ id: 'a1', codigo: 'ALM-1', tipo: 'aprovado' }]
            : [
                { id: 'e1', codigo: 'A-01', almoxarifado_id: 'a1' },
                { id: 'e2', codigo: 'A-02', almoxarifado_id: 'a1' },
              ],
      ),
    ),
  };
  TestBed.overrideProvider(ConsultaService, { useValue: consulta });
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([
    permissao('estoque.disponibilidade', extras),
    permissao('estoque.movimentacao', extras),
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
  const f = TestBed.createComponent(Disponibilidade);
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
function preencher(el: HTMLElement, rotulo: string, valor: string): void {
  const campo = [...el.querySelectorAll('il-janela .field')].find((x) =>
    x.querySelector('label')?.textContent?.includes(rotulo),
  );
  const entrada = campo?.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    'input, select, textarea',
  );
  if (!entrada) throw new Error(`Campo não encontrado: ${rotulo}`);
  entrada.value = valor;
  entrada.dispatchEvent(new Event(entrada.tagName === 'SELECT' ? 'change' : 'input'));
}

describe('Disponibilidade de estoque', () => {
  it('lista os saldos e marca o lote que não pode ser usado', async () => {
    preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(2);
    expect(linhas[0]?.textContent).toContain('Lactose');
    expect(linhas[0]?.textContent).toContain('70 kg');
    expect(linhas[0]?.textContent).toContain('pode ser usado');
    expect(linhas[1]?.textContent).toContain('Quarentena');
    expect(linhas[1]?.textContent).toContain('não pode ser usado');
  });

  it('abre o histórico dos movimentos do lote', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Histórico');
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'historico_de_movimentos')?.args).toEqual({
      p_lote: 'l1',
    });
    expect(el.textContent).toContain('MOV-000001');
    expect(el.textContent).toContain('Endereçamento do recebimento');
  });

  it('transfere mandando ao banco exatamente o que foi escolhido', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Transferir');
    await esperar(f);
    preencher(el, 'Endereço de destino', 'e2');
    preencher(el, 'Quantidade', '30,5');
    preencher(el, 'Motivo', 'mt');
    clicar(el, 'Transferir', 2);
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'transferir_estoque')?.args).toEqual({
      p_lote: 'l1',
      p_origem: 'e1',
      p_destino: 'e2',
      p_quantidade: 30.5,
      p_motivo: 'mt',
      p_observacao: undefined,
    });
    expect(el.textContent).toContain('Transferência registrada.');
  });

  it('consumo não pede senha; descarte pede e assina o lote antes de dar a saída', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Dar saída');
    await esperar(f);
    preencher(el, 'Motivo', 'mc');
    await esperar(f);
    expect(el.querySelector('il-janela input[type="password"]')).toBeNull();
    preencher(el, 'Motivo', 'md');
    await esperar(f);
    expect(el.querySelector('il-janela input[type="password"]')).not.toBeNull();
    preencher(el, 'Quantidade', '5');
    preencher(el, 'Sua senha', 'segredo');
    clicar(el, 'Registrar saída');
    await esperar(f);
    const nomes = banco.chamadas.map((c) => c.nome);
    expect(nomes.indexOf('assinar_registro')).toBeLessThan(
      nomes.indexOf('registrar_saida_estoque'),
    );
    expect(banco.chamadas.find((c) => c.nome === 'assinar_registro')?.args).toMatchObject({
      p_tabela: 'lotes',
      p_registro_id: 'l1',
      p_significado: 'aprovador',
    });
    expect(el.textContent).toContain('Saída registrada.');
  });

  it('mostra a recusa do banco dentro da janela e não a fecha', async () => {
    const banco = preparar();
    banco.erros['transferir_estoque'] = 'Saldo insuficiente: há 70 no endereço escolhido.';
    const { f, el } = await abrir();
    clicar(el, 'Transferir');
    await esperar(f);
    preencher(el, 'Endereço de destino', 'e2');
    preencher(el, 'Quantidade', '999');
    preencher(el, 'Motivo', 'mt');
    clicar(el, 'Transferir', 2);
    await esperar(f);
    expect(el.querySelector('il-janela [role="alert"]')).not.toBeNull();
  });

  it('sem a permissão de incluir não aparecem Transferir nem Dar saída', async () => {
    preparar({ incluir: false, imprimir: false, consultar_historico: false });
    const { el } = await abrir();
    expect(el.textContent).not.toContain('Transferir');
    expect(el.textContent).not.toContain('Dar saída');
    expect(el.textContent).not.toContain('Exportar lista');
  });

  it('sem saldo diz de onde o saldo nasce', async () => {
    const banco = preparar();
    banco.respostas['listar_saldos'] = [];
    const { el } = await abrir();
    expect(el.textContent).toContain('O saldo nasce no endereçamento');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
