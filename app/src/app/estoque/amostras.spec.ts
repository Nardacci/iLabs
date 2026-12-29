import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ErroDoBanco } from '../compartilhado/dados/banco';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Amostras } from './amostras';

const BASE = {
  numero: 'AMO-2027-000001',
  lote_numero: '2027-000001',
  material: 'MP-1 · Lactose',
  tipo: 'retencao',
  categoria: 'materia_prima',
  saldo: 10,
  unidade: 'g',
  endereco: 'AM / R-01',
  situacao: 'guardada',
  versao: 1,
  pedidos_pendentes: 0,
  total: 2,
};
const NO_PRAZO = { ...BASE, id: 'a1', data_limite: '2028-01-01', dias_restantes: 200 };
const VENCIDA = {
  ...BASE,
  id: 'a2',
  numero: 'AMO-2027-000002',
  data_limite: '2026-12-01',
  dias_restantes: -30,
};
const PEDIDO = {
  id: 'p1',
  quantidade: 2,
  motivo: 'Consumo em análise',
  justificativa: 'Análise urgente',
  situacao: 'pendente',
  pedido_por: 'Beatriz',
  pedido_em: '2027-01-04T10:00:00Z',
  decidido_por: null,
  motivo_recusa: null,
};

function preparar(
  funcoes = ['estoque.amostras', 'estoque.amostras_autorizar', 'estoque.motivos_saida_amostra'],
) {
  const banco = comBancoFalso();
  banco.respostas['listar_amostras'] = [NO_PRAZO, VENCIDA];
  banco.respostas['pedidos_da_amostra'] = [];
  banco.respostas['historico_da_amostra'] = [
    {
      em: '2027-01-04T10:00:00Z',
      tipo: 'entrada',
      quantidade: 10,
      motivo: null,
      justificativa: null,
      antecipada: false,
      assinada: false,
      quem: 'Beatriz',
      autorizado_por: null,
    },
  ];
  banco.respostas['listar_motivos_saida_amostra'] = [
    { id: 'm1', codigo: 'ANAL', nome: 'Consumo em análise', ativo: true },
  ];
  banco.respostas['assinar_registro'] = [{ ok: true, assinatura_id: 1, mensagem: 'ok' }];
  banco.respostas['dar_saida_amostra'] = [];
  banco.respostas['pedir_saida_antecipada'] = ['p9'];
  banco.respostas['autorizar_saida_antecipada'] = [];
  banco.respostas['recusar_saida_antecipada'] = [];
  banco.respostas['salvar_motivo_saida_amostra'] = ['m2'];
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
  const f = TestBed.createComponent(Amostras);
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

function chamada(banco: ReturnType<typeof preparar>, nome: string) {
  return banco.chamadas.find((c) => c.nome === nome);
}

describe('Amostras de retenção', () => {
  it('lista as amostras com o prazo restante', async () => {
    preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(2);
    expect(linhas[0]?.textContent).toContain('faltam 200 dia(s)');
    expect(linhas[1]?.textContent).toContain('prazo terminado');
  });

  it('dentro do prazo oferece só o pedido de saída antecipada, com justificativa', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir');
    await esperar(f);
    expect(el.textContent).toContain('Pedir saída antes do prazo');
    expect(el.textContent).not.toContain('Assinar e dar saída');
    digitar(el, 'Quantidade', '2');
    digitar(el, 'Motivo', 'm1');
    digitar(el, 'Justificativa', 'Análise urgente de reclamação');
    clicar(el, 'Pedir saída antecipada');
    await esperar(f);
    expect(chamada(banco, 'pedir_saida_antecipada')?.args).toMatchObject({
      p_amostra: 'a1',
      p_versao: 1,
      p_quantidade: 2,
      p_motivo: 'm1',
      p_justificativa: 'Análise urgente de reclamação',
    });
  });

  it('com o prazo terminado assina e só depois dá a saída', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    const botoes = [...el.querySelectorAll('button')].filter(
      (b) => (b.textContent ?? '').trim() === 'Abrir',
    );
    botoes[1]?.click();
    await esperar(f);
    digitar(el, 'Quantidade', '3');
    digitar(el, 'Motivo', 'm1');
    digitar(el, 'Sua senha', 'Senha-123');
    clicar(el, 'Assinar e dar saída');
    await esperar(f);
    const nomes = banco.chamadas.map((c) => c.nome);
    expect(nomes.indexOf('dar_saida_amostra')).toBeGreaterThan(nomes.indexOf('assinar_registro'));
    expect(chamada(banco, 'assinar_registro')?.args).toMatchObject({
      p_tabela: 'amostras',
      p_significado: 'autor',
    });
    expect(chamada(banco, 'dar_saida_amostra')?.args).toMatchObject({
      p_amostra: 'a2',
      p_quantidade: 3,
      p_motivo: 'm1',
    });
  });

  it('autorizar o pedido assina na tabela de pedidos como aprovador', async () => {
    const banco = preparar();
    banco.respostas['pedidos_da_amostra'] = [PEDIDO];
    const { f, el } = await abrir();
    clicar(el, 'Abrir');
    await esperar(f);
    expect(el.textContent).toContain('aguardando autorização');
    digitar(el, 'Sua senha', 'Senha-123');
    clicar(el, 'Assinar e autorizar');
    await esperar(f);
    expect(chamada(banco, 'assinar_registro')?.args).toMatchObject({
      p_tabela: 'amostra_pedidos',
      p_registro_id: 'p1',
      p_significado: 'aprovador',
    });
    expect(chamada(banco, 'autorizar_saida_antecipada')?.args).toMatchObject({ p_pedido: 'p1' });
  });

  it('mostra a mensagem do banco quando a autorização é recusada', async () => {
    const banco = preparar();
    banco.respostas['pedidos_da_amostra'] = [PEDIDO];
    const original = banco.rpc.bind(banco);
    banco.rpc = (nome: string, args: unknown) =>
      nome === 'autorizar_saida_antecipada'
        ? Promise.reject(new ErroDoBanco('Quem pediu a saída antecipada não pode autorizá-la.'))
        : original(nome, args);
    const { f, el } = await abrir();
    clicar(el, 'Abrir');
    await esperar(f);
    digitar(el, 'Sua senha', 'Senha-123');
    clicar(el, 'Assinar e autorizar');
    await esperar(f);
    expect(el.querySelector('il-janela [role="alert"]')?.textContent).toContain(
      'não pode autorizá-la',
    );
  });

  it('sem a função de autorizar, não oferece a autorização', async () => {
    const banco = preparar(['estoque.amostras']);
    banco.respostas['pedidos_da_amostra'] = [PEDIDO];
    const { f, el } = await abrir();
    clicar(el, 'Abrir');
    await esperar(f);
    expect(el.textContent).not.toContain('Assinar e autorizar');
  });

  it('cadastra um motivo de saída', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Motivos de saída');
    await esperar(f);
    expect(el.textContent).toContain('ANAL');
    digitar(el, 'Código', 'DESC');
    digitar(el, 'Nome', 'Descarte após o prazo');
    clicar(el, 'Cadastrar motivo');
    await esperar(f);
    expect(chamada(banco, 'salvar_motivo_saida_amostra')?.args).toMatchObject({
      p_codigo: 'DESC',
      p_nome: 'Descarte após o prazo',
    });
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
