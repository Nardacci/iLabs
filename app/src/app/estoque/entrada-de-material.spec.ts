import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ErroDoBanco } from '../compartilhado/dados/banco';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { EntradaDeMaterial } from './entrada-de-material';

const LINHA = {
  id: 'e1',
  numero: 'ENT-2027-000001',
  tipo: 'devolucao',
  motivo: 'Devolução de material',
  situacao: 'registrada',
  versao: 1,
  ordem_producao: null,
  justificativa: 'Sobra de bancada',
  itens: 1,
  registrado_por: 'Jorge',
  registrado_em: '2027-01-04T10:00:00Z',
  parado_horas: 30,
  total: 2,
};
const ENDERECADA = {
  ...LINHA,
  id: 'e2',
  numero: 'ENT-2027-000002',
  situacao: 'enderecada',
  parado_horas: 0,
};
const ITEM = {
  item_id: 'it1',
  ordem: 1,
  material_codigo: 'MP-1',
  material_descricao: 'Lactose',
  exige_analise: true,
  fabricante: null,
  lote_fabricante: 'L-001-DEV1',
  validade: '2028-01-01',
  quantidade: 12,
  lote_origem: '2027-000001',
  lote_numero: null,
  lote_situacao: null,
  endereco: null,
  solicitacao_analise: null,
};
const MOTIVO = {
  id: 'm1',
  codigo: 'DEVOL',
  nome: 'Devolução de material',
  tipo_aplicavel: 'devolucao',
  ativo: true,
};

function preparar(
  funcoes = ['estoque.entrada', 'estoque.entrada_autorizar', 'estoque.motivos_entrada'],
) {
  const banco = comBancoFalso();
  banco.respostas['listar_entradas'] = [LINHA, ENDERECADA];
  banco.respostas['itens_da_entrada'] = [ITEM];
  banco.respostas['historico_da_entrada'] = [
    {
      em: '2027-01-04T10:00:00Z',
      de: null,
      para: 'registrada',
      motivo: null,
      assinada: false,
      quem: 'Jorge',
    },
  ];
  banco.respostas['listar_motivos_entrada'] = [MOTIVO];
  banco.respostas['assinar_registro'] = [{ ok: true, assinatura_id: 1, mensagem: 'ok' }];
  banco.respostas['autorizar_entrada'] = [];
  banco.respostas['recusar_entrada'] = [];
  banco.respostas['salvar_motivo_entrada'] = ['m2'];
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
  const f = TestBed.createComponent(EntradaDeMaterial);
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

describe('Entrada de material', () => {
  it('lista as entradas com tipo, situação e tempo parado', async () => {
    preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(2);
    expect(linhas[0]?.textContent).toContain('Devolução de material');
    expect(linhas[0]?.textContent).toContain('Aguardando autorização');
    expect(linhas[0]?.textContent).toContain('parada há 30 h');
    expect(linhas[1]?.textContent).toContain('Endereçada');
  });

  it('autorizar assina com a senha e só depois chama a autorização, com a versão aberta', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir');
    await esperar(f);
    expect(el.textContent).toContain('Lactose');
    expect(el.textContent).toContain('origem 2027-000001');
    digitar(el, 'Sua senha', 'Senha-123');
    clicar(el, 'Assinar e autorizar');
    await esperar(f);
    const nomes = banco.chamadas.map((c) => c.nome);
    expect(nomes.indexOf('autorizar_entrada')).toBeGreaterThan(nomes.indexOf('assinar_registro'));
    expect(banco.chamadas.find((c) => c.nome === 'assinar_registro')?.args).toMatchObject({
      p_tabela: 'entradas',
      p_significado: 'aprovador',
    });
    expect(banco.chamadas.find((c) => c.nome === 'autorizar_entrada')?.args).toMatchObject({
      p_entrada: 'e1',
      p_versao: 1,
    });
  });

  it('mostra a mensagem do banco quando a autorização é recusada', async () => {
    const banco = preparar();
    const original = banco.rpc.bind(banco);
    banco.rpc = (nome: string, args: unknown) =>
      nome === 'autorizar_entrada'
        ? Promise.reject(new ErroDoBanco('Quem registrou a entrada não pode autorizá-la.'))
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

  it('sem a função de autorizar, não oferece o passo', async () => {
    preparar(['estoque.entrada']);
    const { f, el } = await abrir();
    clicar(el, 'Abrir');
    await esperar(f);
    expect(el.textContent).not.toContain('Assinar e autorizar');
  });

  it('recusar manda o motivo e a versão', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir');
    await esperar(f);
    digitar(el, 'Motivo da recusa', 'Entrada indevida de teste');
    clicar(el, 'Recusar entrada');
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'recusar_entrada')?.args).toMatchObject({
      p_entrada: 'e1',
      p_versao: 1,
      p_motivo: 'Entrada indevida de teste',
    });
  });

  it('cadastra um motivo de entrada', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Motivos de entrada');
    await esperar(f);
    expect(el.textContent).toContain('DEVOL');
    digitar(el, 'Código', 'AJUSTE');
    digitar(el, 'Nome', 'Ajuste de cadastro');
    clicar(el, 'Cadastrar motivo');
    await esperar(f);
    expect(banco.chamadas.find((c) => c.nome === 'salvar_motivo_entrada')?.args).toMatchObject({
      p_codigo: 'AJUSTE',
      p_nome: 'Ajuste de cadastro',
      p_tipo: 'todos',
    });
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
