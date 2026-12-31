import { TestBed } from '@angular/core/testing';
import { comBancoFalso, violacoesDeAcessibilidade } from '../../../testing/apoio';
import { ErroDoBanco } from '../../compartilhado/dados/banco';
import { ConsultaService } from '../../compartilhado/dados/consulta';
import { type EnderecoDoCep, FuncoesDeBorda } from '../../compartilhado/dados/funcoes-de-borda';
import { FormularioPessoaJuridica } from './formulario-pessoa-juridica';

const REGISTRO = {
  id: 'p1',
  codigo: 'PJ-000001',
  cnpj: '50123456000117',
  razao_social: 'Insumos Alfa Ltda',
  nome_fantasia: 'Alfa',
  tipos: ['fornecedor'],
  inscricao_estadual: null,
  inscricao_municipal: null,
  site: null,
  situacao: 'ativo',
};
const ENDERECOS = [
  {
    id: 'e1',
    tipo: 'matriz',
    cep: '22631003',
    logradouro: 'Avenida das Américas',
    numero: '3301',
    complemento: null,
    bairro: 'Barra da Tijuca',
    municipio: 'Rio de Janeiro',
    uf: 'RJ',
  },
];
const CONTATOS = [
  { id: 'c1', nome: 'Rita Souza', funcao: 'Compras', email: 'rita@alfa.com.br', telefone: null },
];

const MATRIZES = [
  { id: 'm1', razao_social: 'Matriz Alfa SA', cnpj: '11222333000181', matriz_id: null },
  { id: 'f1', razao_social: 'Filial Alfa', cnpj: '11222333000262', matriz_id: 'm1' },
];

function preparar() {
  const banco = comBancoFalso();
  banco.respostas['usos_pessoa_juridica'] = 2;
  banco.respostas['salvar_pessoa_juridica'] = 'novo-id';
  const consulta = {
    linhas: vi.fn((tabela: string) =>
      Promise.resolve(
        tabela === 'pessoa_juridica_enderecos'
          ? ENDERECOS
          : tabela === 'pessoa_juridica_contatos'
            ? CONTATOS
            : tabela === 'pessoas_juridicas'
              ? MATRIZES
              : [],
      ),
    ),
  };
  const borda = {
    buscarCep: vi.fn<
      (cep: string) => Promise<{ achado: EnderecoDoCep | null; indisponivel: boolean } | null>
    >(() => Promise.resolve({ achado: null, indisponivel: false })),
  };
  TestBed.overrideProvider(ConsultaService, { useValue: consulta });
  TestBed.overrideProvider(FuncoesDeBorda, { useValue: borda });
  return { banco, consulta, borda };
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

async function abrir(registro: Record<string, unknown> | null = null) {
  const aoSalvar = vi.fn();
  const aoCancelar = vi.fn();
  const f = TestBed.createComponent(FormularioPessoaJuridica);
  f.componentRef.setInput('registro', registro);
  f.componentRef.setInput('aoSalvar', aoSalvar);
  f.componentRef.setInput('aoCancelar', aoCancelar);
  await esperar(f);
  return { f, el: f.nativeElement as HTMLElement, aoSalvar, aoCancelar };
}

function campo(el: HTMLElement, rotulo: string, ocorrencia = 0): HTMLInputElement {
  const rotulos = [...el.querySelectorAll('label')].filter(
    (l) => (l.textContent ?? '').replace(/\s*\*\s*$/, '').trim() === rotulo,
  );
  const alvo = el.querySelector<HTMLInputElement>(
    `#${rotulos[ocorrencia]?.getAttribute('for') ?? ''}`,
  );
  if (!alvo) throw new Error(`Campo não encontrado: ${rotulo}`);
  return alvo;
}

function digitar(el: HTMLElement, rotulo: string, valor: string, ocorrencia = 0): void {
  const c = campo(el, rotulo, ocorrencia);
  c.value = valor;
  c.dispatchEvent(new Event(c.tagName === 'SELECT' ? 'change' : 'input'));
}

function clicar(el: HTMLElement, texto: string): void {
  const botao = [...el.querySelectorAll('button')].find((b) =>
    (b.textContent ?? '').trim().startsWith(texto),
  );
  if (!botao) throw new Error(`Botão não encontrado: ${texto}`);
  botao.click();
}

function marcarPapel(el: HTMLElement, nome: string): void {
  const caixa = [...el.querySelectorAll<HTMLInputElement>('fieldset.papeis label')]
    .find((l) => (l.textContent ?? '').trim() === nome)
    ?.querySelector('input');
  if (!caixa) throw new Error(`Papel não encontrado: ${nome}`);
  caixa.click();
}

describe('formulário da Pessoa jurídica', () => {
  it('na inclusão mostra um endereço de matriz em branco e os seis papéis', async () => {
    preparar();
    const { el } = await abrir();
    expect(
      [...el.querySelectorAll('fieldset.papeis label')].map((l) => l.textContent?.trim()),
    ).toEqual([
      'Fornecedor',
      'Fabricante',
      'Transportadora',
      'Cliente',
      'Laboratório',
      'Unidade própria',
    ]);
    expect(el.querySelectorAll('.item').length).toBe(1);
    expect(campo(el, 'Tipo').value).toBe('matriz');
  });

  it('na inclusão envia tudo ao banco, com papéis na ordem da lista e campos vazios como nulo', async () => {
    const { banco } = preparar();
    const { f, el, aoSalvar } = await abrir();
    digitar(el, 'Razão social', ' Transporte Beta Ltda ');
    digitar(el, 'CNPJ', '90.123.456/0001-31');
    marcarPapel(el, 'Transportadora');
    marcarPapel(el, 'Cliente');
    digitar(el, 'CEP', '22631003');
    digitar(el, 'Logradouro', 'Rua Um');
    digitar(el, 'Número', '10');
    digitar(el, 'Bairro', 'Centro');
    digitar(el, 'Município', 'Rio de Janeiro');
    digitar(el, 'UF', 'RJ');
    clicar(el, 'Acrescentar contato');
    await esperar(f);
    digitar(el, 'Nome', 'Rita');
    digitar(el, 'Telefone com DDD', '21999990001');
    clicar(el, 'Salvar');
    await esperar(f);
    const chamada = banco.chamadas.find((c) => c.nome === 'salvar_pessoa_juridica');
    const args = chamada?.args as Record<string, unknown>;
    expect(args['p_id']).toBeNull();
    expect(args['p_motivo']).toBeNull();
    expect(args['p_dados']).toMatchObject({
      razao_social: 'Transporte Beta Ltda',
      cnpj: '90.123.456/0001-31',
      nome_fantasia: null,
      tipos: ['transportadora', 'cliente'],
    });
    expect(args['p_enderecos']).toEqual([
      expect.objectContaining({ tipo: 'matriz', cep: '22.631-003', numero: '10', uf: 'RJ' }),
    ]);
    expect(args['p_contatos']).toEqual([
      expect.objectContaining({ nome: 'Rita', telefone: '21999990001', email: '' }),
    ]);
    expect(aoSalvar).toHaveBeenCalledWith({ id: 'novo-id', alteracao: false });
  });

  it('oferece como matriz só quem não é filial e envia a escolhida ao banco', async () => {
    const { banco } = preparar();
    const { f, el } = await abrir();
    const opcoes = [...campo(el, 'Matriz').querySelectorAll('option')].map((o) => o.textContent);
    expect(opcoes.some((o) => o?.includes('Matriz Alfa SA'))).toBe(true);
    expect(opcoes.some((o) => o?.includes('Filial Alfa'))).toBe(false);
    const caixa = campo(el, 'Matriz') as unknown as HTMLSelectElement;
    caixa.value = 'm1';
    caixa.dispatchEvent(new Event('change'));
    digitar(el, 'Razão social', 'Filial Beta');
    digitar(el, 'CNPJ', '11.222.333/0003-43');
    marcarPapel(el, 'Cliente');
    digitar(el, 'CEP', '22631003');
    digitar(el, 'Logradouro', 'Rua Um');
    digitar(el, 'Número', '10');
    digitar(el, 'Bairro', 'Centro');
    digitar(el, 'Município', 'Rio de Janeiro');
    digitar(el, 'UF', 'RJ');
    clicar(el, 'Salvar');
    await esperar(f);
    const chamada = banco.chamadas.find((c) => c.nome === 'salvar_pessoa_juridica');
    expect((chamada?.args as Record<string, unknown>)['p_dados']).toMatchObject({
      matriz_id: 'm1',
    });
  });

  it('mostra a recusa do banco em português, sem gravar nem fechar', async () => {
    const { banco } = preparar();
    vi.spyOn(banco, 'rpc').mockRejectedValue(
      new ErroDoBanco('CNPJ inválido. Confira os 14 caracteres.'),
    );
    const { f, el, aoSalvar } = await abrir();
    digitar(el, 'Razão social', 'X');
    clicar(el, 'Salvar');
    await esperar(f);
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('CNPJ inválido');
    expect(aoSalvar).not.toHaveBeenCalled();
  });

  it('avisa que fornecedor e transportadora precisam de contato', async () => {
    preparar();
    const { f, el } = await abrir();
    expect(el.textContent).not.toContain('precisam de pelo menos um contato');
    marcarPapel(el, 'Fornecedor');
    await esperar(f);
    expect(el.textContent).toContain('precisam de pelo menos um contato');
  });

  it('na alteração carrega endereços, contatos e onde é usada; sem mudança diz "Nada mudou"', async () => {
    const { banco } = preparar();
    const { f, el } = await abrir(REGISTRO);
    expect(el.textContent).toContain('PJ-000001');
    expect(el.textContent).toContain('usada em 2 material(is)');
    expect(campo(el, 'Logradouro').value).toBe('Avenida das Américas');
    expect(campo(el, 'Nome').value).toBe('Rita Souza');
    clicar(el, 'Salvar');
    await esperar(f);
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Nada mudou');
    expect(banco.chamadas.some((c) => c.nome === 'salvar_pessoa_juridica')).toBe(false);
  });

  it('na alteração resume o que mudou e só grava com o motivo (mínimo de 5 caracteres)', async () => {
    const { banco } = preparar();
    const { f, el, aoSalvar } = await abrir(REGISTRO);
    digitar(el, 'Razão social', 'Insumos Alfa S.A.');
    clicar(el, 'Salvar');
    await esperar(f);
    expect(document.body.textContent).toContain('Razão social mudou');
    const janela = document.querySelector<HTMLElement>('il-janela')!;
    clicar(janela, 'Confirmar e salvar');
    await esperar(f);
    expect(janela.textContent).toContain('pelo menos 5 caracteres');
    expect(banco.chamadas.some((c) => c.nome === 'salvar_pessoa_juridica')).toBe(false);
    const motivo = janela.querySelector('textarea')!;
    motivo.value = 'Mudou de tipo societário';
    motivo.dispatchEvent(new Event('input'));
    clicar(janela, 'Confirmar e salvar');
    await esperar(f);
    const args = banco.chamadas.find((c) => c.nome === 'salvar_pessoa_juridica')?.args as Record<
      string,
      unknown
    >;
    expect(args['p_id']).toBe('p1');
    expect(args['p_motivo']).toBe('Mudou de tipo societário');
    expect(args['p_enderecos']).toEqual([expect.objectContaining({ id: 'e1' })]);
    expect(args['p_contatos']).toEqual([expect.objectContaining({ id: 'c1' })]);
    expect(aoSalvar).toHaveBeenCalledWith({ id: 'novo-id', alteracao: true });
  });

  it('retirar um contato sai da lista enviada (o banco o deixa inativo, com motivo)', async () => {
    const { banco } = preparar();
    const { f, el } = await abrir(REGISTRO);
    clicar(el, 'Retirar');
    await esperar(f);
    expect(el.querySelectorAll('.item').length).toBe(1);
    clicar(el, 'Retirar');
    await esperar(f);
    clicar(el, 'Salvar');
    await esperar(f);
    const janela = document.querySelector<HTMLElement>('il-janela')!;
    expect(janela.textContent).toContain('mudaram');
    const motivo = janela.querySelector('textarea')!;
    motivo.value = 'Retirou os itens';
    motivo.dispatchEvent(new Event('input'));
    clicar(janela, 'Confirmar e salvar');
    await esperar(f);
    const args = banco.chamadas.find((c) => c.nome === 'salvar_pessoa_juridica')?.args as Record<
      string,
      unknown
    >;
    expect(args['p_enderecos']).toEqual([]);
    expect(args['p_contatos']).toEqual([]);
  });

  it('preenche o endereço pelo CEP; se não achar, a pessoa digita', async () => {
    const { borda } = preparar();
    borda.buscarCep.mockResolvedValueOnce({
      achado: {
        logradouro: 'Avenida Paulista',
        complemento: null,
        uf: 'SP',
        municipio_id: null,
        municipio: 'São Paulo',
        bairro: 'Bela Vista',
        origem: 'base',
      },
      indisponivel: false,
    });
    const { f, el } = await abrir();
    digitar(el, 'CEP', '01310100');
    await esperar(f);
    expect(borda.buscarCep).toHaveBeenCalledWith('01310100');
    expect(campo(el, 'Logradouro').value).toBe('Avenida Paulista');
    expect(campo(el, 'Município').value).toBe('São Paulo');
    expect(campo(el, 'UF').value).toBe('SP');
    expect(campo(el, 'CEP').value).toBe('01.310-100');
  });

  it('passa na verificação de acessibilidade', async () => {
    preparar();
    expect(await violacoesDeAcessibilidade((await abrir()).f)).toEqual([]);
    TestBed.resetTestingModule();
    preparar();
    expect(await violacoesDeAcessibilidade((await abrir(REGISTRO)).f)).toEqual([]);
  });
});
