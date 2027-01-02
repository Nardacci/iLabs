import { TestBed } from '@angular/core/testing';
import { enderecosEstoque } from '../../cadastros/enderecos-estoque';
import { comBancoFalso, permissao } from '../../../testing/apoio';
import { ConsultaService } from '../dados/consulta';
import { SessaoService } from '../sessao/sessao.service';
import { Cadastro } from './cadastro';

const ALMOXARIFADOS = [
  { id: 'a1', codigo: 'MP1', nome: 'Matéria-prima', situacao: 'ativo' },
  { id: 'a2', codigo: 'EMB', nome: 'Embalagens', situacao: 'ativo' },
];
const CLIENTES = [
  { id: 'c1', razao_social: 'Cliente Teste', tipos: ['cliente'], situacao: 'ativo' },
  { id: 'f1', razao_social: 'Fornecedor Teste', tipos: ['fornecedor'], situacao: 'ativo' },
];

function preparar() {
  const banco = comBancoFalso();
  banco.respostas['usos_cadastros'] = [];
  const consulta = {
    listar: vi.fn((p: { tabela: string }) =>
      Promise.resolve(
        p.tabela === 'almoxarifados'
          ? { linhas: ALMOXARIFADOS, total: 2 }
          : p.tabela === 'pessoas_juridicas'
            ? { linhas: CLIENTES, total: 2 }
            : { linhas: [], total: 0 },
      ),
    ),
    incluir: vi.fn(() => Promise.resolve()),
    historico: vi.fn(() => Promise.resolve([])),
  };
  TestBed.overrideProvider(ConsultaService, { useValue: consulta });
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([permissao('cadastros.almoxarifados', { incluir: true, alterar: true })]);
  return { consulta };
}

async function esperar(f: { detectChanges(): void; whenStable(): Promise<unknown> }) {
  f.detectChanges();
  await f.whenStable();
  await new Promise((r) => setTimeout(r, 0));
  f.detectChanges();
}

async function abrir() {
  const f = TestBed.createComponent(Cadastro);
  f.componentRef.setInput('cadastro', enderecosEstoque);
  await esperar(f);
  return { f, el: f.nativeElement as HTMLElement };
}

function controleDe(el: HTMLElement, rotulo: string, seletor: string): Element {
  const campo = [...el.querySelectorAll('il-campo')].find((c) =>
    (c.querySelector('label')?.textContent ?? '').trim().startsWith(rotulo),
  );
  const achado = campo?.querySelector(seletor);
  if (!achado) throw new Error(`Campo não encontrado: ${rotulo}`);
  return achado;
}

function botao(el: HTMLElement, texto: string): HTMLButtonElement {
  const b = [...el.querySelectorAll('button')].find((x) =>
    (x.textContent ?? '').trim().startsWith(texto),
  );
  if (!b) throw new Error(`Botão não encontrado: ${texto}`);
  return b;
}

describe('Locais de armazenagem: almoxarifado já escolhido, Sim/Não e cliente', () => {
  it('sem almoxarifado escolhido, Novo fica desabilitado e a tela diz o que fazer', async () => {
    preparar();
    const { el } = await abrir();
    expect(botao(el, 'Novo').disabled).toBe(true);
    expect(el.textContent).toContain('Escolha o almoxarifado ao lado para incluir.');
  });

  it('com o almoxarifado escolhido, o formulário não pergunta de novo e grava nele', async () => {
    const { consulta } = preparar();
    const { f, el } = await abrir();
    const filtro = el.querySelector<HTMLSelectElement>('#filtro-almoxarifado_id')!;
    filtro.value = 'a1';
    filtro.dispatchEvent(new Event('change'));
    await esperar(f);
    expect(botao(el, 'Novo').disabled).toBe(false);
    botao(el, 'Novo').click();
    await esperar(f);
    const rotulos = [...el.querySelectorAll('form label, form .rotulo-simnao')].map((l) =>
      (l.textContent ?? '').trim(),
    );
    expect(rotulos.some((r) => r.startsWith('Almoxarifado'))).toBe(false);
    expect(el.textContent).toContain('Almoxarifado: Matéria-prima');
    expect(rotulos.some((r) => r.startsWith('Cliente'))).toBe(true);
    const codigo = controleDe(el, 'Código', 'input') as HTMLInputElement;
    codigo.value = 'L1';
    codigo.dispatchEvent(new Event('input'));
    const nivel = controleDe(el, 'Nível', 'select') as HTMLSelectElement;
    nivel.value = 'local';
    nivel.dispatchEvent(new Event('change'));
    botao(el, 'Salvar').click();
    await esperar(f);
    const args = consulta.incluir.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(args[1]['almoxarifado_id']).toBe('a1');
  });

  it('Quarentena, Refrigerado, Controlado, Umidade controlada e Refugo são Sim/Não em botões de opção, com Não marcado', async () => {
    preparar();
    const { f, el } = await abrir();
    const filtro = el.querySelector<HTMLSelectElement>('#filtro-almoxarifado_id')!;
    filtro.value = 'a1';
    filtro.dispatchEvent(new Event('change'));
    await esperar(f);
    botao(el, 'Novo').click();
    await esperar(f);
    const grupos = el.querySelectorAll('form [role="radiogroup"]');
    expect(grupos.length).toBe(5);
    const marcados = [...el.querySelectorAll<HTMLInputElement>('form input[type="radio"]:checked')];
    expect(marcados.length).toBe(5);
    expect(marcados.every((r) => r.value === 'false')).toBe(true);
    expect(el.querySelector('form select option[value="true"]')).toBeNull();
  });

  it('o cliente oferece só pessoas jurídicas do tipo cliente', async () => {
    preparar();
    const { f, el } = await abrir();
    const filtro = el.querySelector<HTMLSelectElement>('#filtro-almoxarifado_id')!;
    filtro.value = 'a1';
    filtro.dispatchEvent(new Event('change'));
    await esperar(f);
    botao(el, 'Novo').click();
    await esperar(f);
    const cliente = controleDe(el, 'Cliente', 'select') as HTMLSelectElement;
    const opcoes = [...cliente.querySelectorAll('option')].map((o) => o.textContent?.trim());
    expect(opcoes).toContain('Cliente Teste');
    expect(opcoes).not.toContain('Fornecedor Teste');
  });
});
