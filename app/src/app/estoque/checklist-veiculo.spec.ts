import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ErroDoBanco } from '../compartilhado/dados/banco';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { ChecklistVeiculo } from './checklist-veiculo';

const MODELO = {
  id: 'm1',
  codigo: 'CK-1',
  nome: 'Inspeção padrão',
  ativo: true,
  perguntas: [
    { id: 'p1', ordem: 1, texto: 'O baú está limpo?', obrigatoria: true },
    { id: 'p2', ordem: 2, texto: 'O motorista usa identificação?', obrigatoria: false },
  ],
};

function preparar(extras = { incluir: true, alterar: true }) {
  const banco = comBancoFalso();
  banco.respostas['listar_checklist_modelos'] = [MODELO];
  banco.respostas['salvar_checklist_modelo'] = 'm1';
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([permissao('estoque.checklist_veiculo', extras)]);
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
  const f = TestBed.createComponent(ChecklistVeiculo);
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
  const entrada = campo?.querySelector('input, textarea');
  if (!entrada) throw new Error(`Campo não encontrado: ${rotulo}`);
  (entrada as HTMLInputElement).value = valor;
  entrada.dispatchEvent(new Event('input'));
}

describe('Modelos de checklist do veículo', () => {
  it('lista os modelos com o número de perguntas', async () => {
    preparar();
    const { el } = await abrir();
    const linha = el.querySelector('tbody tr');
    expect(linha?.textContent).toContain('CK-1');
    expect(linha?.textContent).toContain('2');
  });

  it('editar manda o id das perguntas existentes e o motivo ao banco', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Editar');
    await esperar(f);
    digitar(el, 'Motivo', 'Ajuste da redação');
    clicar(el, 'Salvar');
    await esperar(f);
    const args = banco.chamadas.find((c) => c.nome === 'salvar_checklist_modelo')?.args as Record<
      string,
      unknown
    >;
    expect(args['p_id']).toBe('m1');
    expect(args['p_motivo']).toBe('Ajuste da redação');
    expect(args['p_perguntas']).toEqual([
      { id: 'p1', texto: 'O baú está limpo?', obrigatoria: true },
      { id: 'p2', texto: 'O motorista usa identificação?', obrigatoria: false },
    ]);
    expect(el.textContent).toContain('Modelo salvo.');
  });

  it('novo modelo não manda id', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Novo modelo');
    await esperar(f);
    digitar(el, 'Código', 'CK-2');
    digitar(el, 'Nome', 'Outro');
    digitar(el, 'Pergunta 1', 'Há lacre?');
    clicar(el, 'Salvar');
    await esperar(f);
    const args = banco.chamadas.find((c) => c.nome === 'salvar_checklist_modelo')?.args as Record<
      string,
      unknown
    >;
    expect(args['p_id']).toBeNull();
    expect(args['p_perguntas']).toEqual([{ texto: 'Há lacre?', obrigatoria: true }]);
  });

  it('mostra o erro do banco na janela', async () => {
    const banco = preparar();
    const original = banco.rpc.bind(banco);
    banco.rpc = (n: string, a?: unknown) =>
      n === 'salvar_checklist_modelo'
        ? Promise.reject(new ErroDoBanco('Já existe um modelo com o código «CK-1».'))
        : original(n, a);
    const { f, el } = await abrir();
    clicar(el, 'Novo modelo');
    await esperar(f);
    clicar(el, 'Salvar');
    await esperar(f);
    expect(el.querySelector('il-janela [role="alert"]')?.textContent).toContain('Já existe');
  });

  it('sem permissão não aparecem os botões', async () => {
    preparar({ incluir: false, alterar: false });
    const { el } = await abrir();
    expect(el.textContent).not.toContain('Novo modelo');
    expect(el.textContent).not.toContain('Editar');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
