import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ErroDoBanco } from '../compartilhado/dados/banco';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { RecebimentoDeMaterial } from './recebimento';

const LINHA = {
  id: 'r1',
  numero: 'REC-2027-000001',
  situacao: 'registrado',
  versao: 1,
  documento_numero: 'NF-1001',
  documento_data: '2027-01-04',
  fornecedor: 'Fornecedor Alfa',
  transportadora: null,
  placa: 'ABC1D23',
  itens: 1,
  registrado_por: 'Jorge',
  registrado_em: '2027-01-04T10:00:00Z',
  parado_horas: 30,
  total: 2,
};
const PARADO = {
  ...LINHA,
  id: 'r2',
  numero: 'REC-2027-000002',
  situacao: 'enderecado',
  parado_horas: 0,
};
const ITEM = {
  item_id: 'it1',
  ordem: 1,
  material_codigo: 'MP-1',
  material_descricao: 'Lactose',
  exige_analise: true,
  fabricante: null,
  lote_fabricante: 'L-001',
  validade: '2028-01-01',
  quantidade: 100,
  quantidade_conferida: null,
  justificativa_divergencia: null,
  lote_numero: null,
  lote_situacao: null,
  endereco: null,
  solicitacao_analise: null,
};

function preparar(funcoes = ['estoque.recebimento', 'estoque.recebimento_conferir']) {
  const banco = comBancoFalso();
  banco.respostas['listar_recebimentos'] = [LINHA, PARADO];
  banco.respostas['itens_do_recebimento'] = [ITEM];
  banco.respostas['historico_do_recebimento'] = [
    {
      em: '2027-01-04T10:00:00Z',
      de: null,
      para: 'registrado',
      motivo: null,
      assinada: false,
      quem: 'Jorge',
    },
  ];
  banco.respostas['assinar_registro'] = [{ ok: true, assinatura_id: 1, mensagem: 'ok' }];
  banco.respostas['conferir_recebimento'] = [];
  banco.respostas['recusar_recebimento'] = [];
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set(
    funcoes.map((f) =>
      permissao(f, { incluir: true, alterar: true, imprimir: true, consultar_historico: true }),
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
  const f = TestBed.createComponent(RecebimentoDeMaterial);
  await esperar(f);
  return { f, el: f.nativeElement as HTMLElement };
}
function clicar(el: HTMLElement, texto: string): void {
  const b = [...el.querySelectorAll('button')].find((x) =>
    (x.textContent ?? '').trim().startsWith(texto),
  );
  if (!b) throw new Error(`Botão não encontrado: ${texto}`);
  b.click();
}
function digitar(el: HTMLElement, rotulo: string, valor: string): void {
  const campo = [...el.querySelectorAll('il-janela il-campo')].find((c) =>
    (c.querySelector('label')?.textContent ?? '').trim().startsWith(rotulo),
  );
  const entrada = campo?.querySelector('input, textarea, select');
  if (!entrada) throw new Error(`Campo não encontrado: ${rotulo}`);
  (entrada as HTMLInputElement).value = valor;
  entrada.dispatchEvent(new Event(entrada.tagName === 'SELECT' ? 'change' : 'input'));
}

describe('Recebimento de material', () => {
  it('lista os recebimentos com a situação e o tempo parado', async () => {
    preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(2);
    expect(linhas[0]?.textContent).toContain('Aguardando conferência');
    expect(linhas[0]?.textContent).toContain('parado há 30 h');
    expect(linhas[1]?.textContent).toContain('Endereçado');
  });

  it('conferir assina com a senha e só depois chama a conferência, com a versão aberta', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir');
    await esperar(f);
    expect(el.textContent).toContain('Lactose');
    digitar(el, 'Sua senha', 'Senha-123');
    clicar(el, 'Assinar e conferir');
    await esperar(f);
    const nomes = banco.chamadas.map((c) => c.nome);
    expect(nomes.indexOf('assinar_registro')).toBeGreaterThan(-1);
    expect(nomes.indexOf('conferir_recebimento')).toBeGreaterThan(
      nomes.indexOf('assinar_registro'),
    );
    const conf = banco.chamadas.find((c) => c.nome === 'conferir_recebimento');
    expect(conf?.args).toMatchObject({ p_recebimento: 'r1', p_versao: 1 });
  });

  it('mostra a mensagem do banco quando a conferência é recusada', async () => {
    const banco = preparar();
    const original = banco.rpc.bind(banco);
    banco.rpc = (nome: string, args: unknown) =>
      nome === 'conferir_recebimento'
        ? Promise.reject(new ErroDoBanco('Quem registrou o recebimento não pode conferi-lo.'))
        : original(nome, args);
    const { f, el } = await abrir();
    clicar(el, 'Abrir');
    await esperar(f);
    digitar(el, 'Sua senha', 'Senha-123');
    clicar(el, 'Assinar e conferir');
    await esperar(f);
    expect(el.querySelector('il-janela [role="alert"]')?.textContent).toContain(
      'não pode conferi-lo',
    );
  });

  it('sem a função de conferir, não oferece o passo', async () => {
    preparar(['estoque.recebimento']);
    const { f, el } = await abrir();
    clicar(el, 'Abrir');
    await esperar(f);
    expect(el.textContent).not.toContain('Assinar e conferir');
    expect(el.textContent).toContain('Histórico');
  });

  it('recusar manda o motivo e a versão', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir');
    await esperar(f);
    digitar(el, 'Motivo da recusa', 'Carga em desacordo com o pedido');
    clicar(el, 'Recusar recebimento');
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'recusar_recebimento')?.args).toMatchObject({
      p_recebimento: 'r1',
      p_versao: 1,
      p_motivo: 'Carga em desacordo com o pedido',
    });
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
