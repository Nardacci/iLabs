import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Movimentacoes } from './movimentacoes';

const base = {
  em: '2027-01-02T10:00:00Z',
  motivo: 'Reorganização do estoque',
  numero_interno: '2027-000001',
  quem: 'Admin A',
  observacao: null,
  estornado: false,
  estorno_de: null,
};
const LINHAS = [
  {
    ...base,
    movimento_id: 'v1',
    codigo: 'MOV-000001',
    tipo: 'transferencia',
    endereco: 'A-01',
    sentido: 'saida',
    quantidade: 30,
  },
  {
    ...base,
    movimento_id: 'v1',
    codigo: 'MOV-000001',
    tipo: 'transferencia',
    endereco: 'A-02',
    sentido: 'entrada',
    quantidade: 30,
  },
  {
    ...base,
    movimento_id: 'v0',
    codigo: 'MOV-000000',
    tipo: 'entrada',
    motivo: null,
    endereco: 'A-01',
    sentido: 'entrada',
    quantidade: 100,
  },
];

function preparar(estornar = true) {
  const banco = comBancoFalso();
  banco.respostas['historico_de_movimentos'] = LINHAS;
  banco.respostas['assinar_registro'] = [{ ok: true, mensagem: null }];
  banco.respostas['estornar_movimento'] = 'MOV-000002';
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([
    permissao('estoque.movimentacao', { consultar_historico: true }),
    permissao('estoque.movimentacao_estornar', { alterar: estornar }),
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
  const f = TestBed.createComponent(Movimentacoes);
  await esperar(f);
  return { f, el: f.nativeElement as HTMLElement };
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

describe('Movimentações de estoque', () => {
  it('agrupa as linhas por movimento', async () => {
    preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(2);
    expect(linhas[0]?.textContent).toContain('MOV-000001');
    expect(linhas[0]?.textContent).toContain('saiu 30 em A-01');
    expect(linhas[0]?.textContent).toContain('entrou 30 em A-02');
  });

  it('só transferência e saída mostram Estornar', async () => {
    preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas[0]?.textContent).toContain('Estornar');
    expect(linhas[1]?.textContent).not.toContain('Estornar');
  });

  it('estornar assina como anulador e depois pede o estorno com o motivo', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Estornar')!.click();
    await esperar(f);
    preencher(el, 'Motivo do estorno', 'Lançamento errado');
    preencher(el, 'Sua senha', 'segredo');
    [...el.querySelectorAll('il-janela button')]
      .find((b) => b.textContent?.trim() === 'Estornar')!
      .dispatchEvent(new Event('click'));
    await esperar(f);
    const nomes = banco.chamadas.map((c) => c.nome);
    expect(nomes.indexOf('assinar_registro')).toBeLessThan(nomes.indexOf('estornar_movimento'));
    expect(banco.chamadas.find((c) => c.nome === 'assinar_registro')?.args).toMatchObject({
      p_tabela: 'movimentacoes',
      p_registro_id: 'v1',
      p_significado: 'anulador',
    });
    expect(banco.chamadas.find((c) => c.nome === 'estornar_movimento')?.args).toEqual({
      p_movimento: 'v1',
      p_motivo: 'Lançamento errado',
    });
    expect(el.textContent).toContain('Movimento estornado.');
  });

  it('sem a função de estorno não há botão', async () => {
    preparar(false);
    const { el } = await abrir();
    expect(el.textContent).not.toContain('Estornar');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
