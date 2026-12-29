import { TestBed } from '@angular/core/testing';
import { condicoesArmazenagem } from '../../cadastros/condicoes-armazenagem';
import { comBancoFalso, permissao } from '../../../testing/apoio';
import { ConsultaService } from '../dados/consulta';
import { SessaoService } from '../sessao/sessao.service';
import { Cadastro } from './cadastro';

const LINHAS = [
  {
    id: '1',
    codigo: 'CA-0001',
    nome: 'Refrigerado',
    temperatura_min: 2,
    temperatura_max: 8,
    umidade_max: 60.5,
    proteger_luz: true,
    situacao: 'ativo',
  },
  {
    id: '2',
    codigo: 'CA-0002',
    nome: 'Ambiente',
    temperatura_min: null,
    temperatura_max: 30,
    umidade_max: null,
    proteger_luz: false,
    situacao: 'ativo',
  },
];

function preparar() {
  const banco = comBancoFalso();
  banco.respostas['usos_cadastros'] = [];
  const consulta = {
    listar: vi.fn(() => Promise.resolve({ linhas: LINHAS, total: 2 })),
    incluir: vi.fn(() => Promise.resolve()),
    historico: vi.fn(() => Promise.resolve([])),
  };
  TestBed.overrideProvider(ConsultaService, { useValue: consulta });
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([
    permissao('cadastros.condicoes_armazenagem', { incluir: true, alterar: true, imprimir: true }),
  ]);
  return { consulta };
}

async function abrir() {
  const f = TestBed.createComponent(Cadastro);
  f.componentRef.setInput('cadastro', condicoesArmazenagem);
  f.detectChanges();
  await f.whenStable();
  await new Promise((r) => setTimeout(r, 0));
  f.detectChanges();
  return f;
}

function campo(el: HTMLElement, rotulo: string): HTMLInputElement {
  const l = [...el.querySelectorAll('label')].find((x) =>
    (x.textContent ?? '')
      .replace(/\s*\*\s*$/, '')
      .trim()
      .startsWith(rotulo),
  );
  const alvo = el.querySelector<HTMLInputElement>(`#${l?.getAttribute('for') ?? ''}`);
  if (!alvo) throw new Error(`Campo não encontrado: ${rotulo}`);
  return alvo;
}

function digitar(el: HTMLElement, rotulo: string, valor: string): void {
  const c = campo(el, rotulo);
  c.value = valor;
  c.dispatchEvent(new Event(c.tagName === 'SELECT' ? 'change' : 'input'));
}

describe('cadastro Condições de armazenagem', () => {
  it('a lista mostra o código, as faixas em número e a proteção da luz como Sim ou Não', async () => {
    preparar();
    const el = (await abrir()).nativeElement as HTMLElement;
    const texto = el.querySelector('tbody')?.textContent ?? '';
    expect(texto).toContain('CA-0001');
    expect(texto).toContain('Refrigerado');
    expect(texto).toContain('60.5');
    expect(texto).toContain('Sim');
    expect(texto).toContain('Não');
  });

  it('na inclusão o código não é pedido e "Proteger da luz" já vem como Não', async () => {
    preparar();
    const f = await abrir();
    const el = f.nativeElement as HTMLElement;
    [...el.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Nova condição'))
      ?.click();
    f.detectChanges();
    expect(el.textContent).not.toContain('Código');
    expect(campo(el, 'Proteger da luz').value).toBe('false');
  });

  it('a vírgula decimal vira ponto e o que ficou vazio vai como nulo (o banco confere a faixa)', async () => {
    const { consulta } = preparar();
    const f = await abrir();
    const el = f.nativeElement as HTMLElement;
    [...el.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Nova condição'))
      ?.click();
    f.detectChanges();
    digitar(el, 'Nome', 'Congelado');
    digitar(el, 'Temperatura mínima', '-20,5');
    digitar(el, 'Proteger da luz', 'true');
    f.detectChanges();
    [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Salvar')?.click();
    f.detectChanges();
    await f.whenStable();
    expect(consulta.incluir).toHaveBeenCalledWith('condicoes_armazenagem', {
      nome: 'Congelado',
      temperatura_min: '-20.5',
      temperatura_max: null,
      umidade_max: null,
      proteger_luz: 'true',
      observacoes: null,
    });
  });
});
