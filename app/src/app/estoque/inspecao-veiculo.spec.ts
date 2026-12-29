import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ErroDoBanco } from '../compartilhado/dados/banco';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { InspecaoVeiculo } from './inspecao-veiculo';

const LINHA = {
  id: 'i1',
  inspecionado_em: '2027-01-04T10:00:00Z',
  placa: 'ABC1D23',
  condutor: 'Carlos Souza',
  transportadora: 'Transportes Rápidos',
  modelo: 'Inspeção padrão',
  parecer: 'aprovado',
  vinculada: false,
  utilizavel: true,
  motivo: null,
  inspecionado_por: 'Jorge',
  total: 2,
};
const REPROVADA = {
  ...LINHA,
  id: 'i2',
  placa: 'XYZ9K88',
  parecer: 'reprovado',
  utilizavel: false,
  motivo: 'Inspeção do veículo reprovada ou não encontrada: o material não pode ser recebido.',
};
const MODELO = {
  id: 'm1',
  codigo: 'CK-1',
  nome: 'Inspeção padrão',
  ativo: true,
  perguntas: [
    { id: 'p1', ordem: 1, texto: 'O baú está limpo?', obrigatoria: true },
    { id: 'p2', ordem: 2, texto: 'O lacre está intacto?', obrigatoria: true },
  ],
};

function preparar(extras = { incluir: true, imprimir: true }) {
  const banco = comBancoFalso();
  banco.respostas['listar_inspecoes_veiculo'] = [LINHA, REPROVADA];
  banco.respostas['listar_checklist_modelos'] = [MODELO];
  banco.respostas['registrar_inspecao_veiculo'] = [{ id: 'i9', parecer: 'aprovado' }];
  banco.respostas['respostas_da_inspecao'] = [
    {
      ordem: 1,
      pergunta: 'O baú está limpo?',
      obrigatoria: true,
      resposta: 'conforme',
      observacao: null,
    },
  ];
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([permissao('estoque.inspecao_veiculo', extras)]);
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
  const f = TestBed.createComponent(InspecaoVeiculo);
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

describe('Inspeção do veículo', () => {
  it('lista as inspeções com o parecer e o motivo de não poder ser usada', async () => {
    preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(2);
    expect(linhas[0]?.textContent).toContain('Aprovado');
    expect(linhas[0]?.textContent).toContain('Pode ser usada');
    expect(linhas[1]?.textContent).toContain('Reprovado');
    expect(linhas[1]?.textContent).toContain('reprovada ou não encontrada');
  });

  it('registrar manda uma resposta por pergunta e mostra o parecer do banco', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Nova inspeção');
    await esperar(f);
    digitar(el, 'Placa', 'ABC1D23');
    digitar(el, 'Condutor', 'Carlos Souza');
    const selects = el.querySelectorAll('il-janela fieldset select');
    expect(selects.length).toBe(2);
    selects.forEach((s) => {
      (s as HTMLSelectElement).value = 'conforme';
      s.dispatchEvent(new Event('change'));
    });
    clicar(el, 'Registrar inspeção');
    await esperar(f);
    const args = banco.chamadas.find((c) => c.nome === 'registrar_inspecao_veiculo')
      ?.args as Record<string, unknown>;
    expect(args['p_modelo']).toBe('m1');
    expect(args['p_placa']).toBe('ABC1D23');
    expect(args['p_respostas']).toEqual([
      { pergunta_id: 'p1', resposta: 'conforme', observacao: null },
      { pergunta_id: 'p2', resposta: 'conforme', observacao: null },
    ]);
    expect(el.textContent).toContain('APROVADA');
  });

  it('mostra o erro do banco quando falta resposta', async () => {
    const banco = preparar();
    const original = banco.rpc.bind(banco);
    banco.rpc = (n: string, a?: unknown) =>
      n === 'registrar_inspecao_veiculo'
        ? Promise.reject(
            new ErroDoBanco(
              'Responda todas as perguntas obrigatórias antes de aprovar a inspeção.',
            ),
          )
        : original(n, a);
    const { f, el } = await abrir();
    clicar(el, 'Nova inspeção');
    await esperar(f);
    clicar(el, 'Registrar inspeção');
    await esperar(f);
    expect(el.querySelector('il-janela [role="alert"]')?.textContent).toContain('Responda todas');
  });

  it('mostra as respostas da inspeção', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Respostas');
    await esperar(f);
    expect(banco.chamadas.some((c) => c.nome === 'respostas_da_inspecao')).toBe(true);
    expect(el.querySelector('il-janela')?.textContent).toContain('Conforme');
  });

  it('sem permissão não aparecem os botões', async () => {
    preparar({ incluir: false, imprimir: false });
    const { el } = await abrir();
    expect(el.textContent).not.toContain('Nova inspeção');
    expect(el.textContent).not.toContain('Exportar lista');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
