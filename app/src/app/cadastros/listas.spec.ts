import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Listas } from './listas';

const TODAS = { incluir: true, alterar: true, imprimir: true, consultar_historico: true };

function preparar(extras: Record<string, boolean> = TODAS) {
  const banco = comBancoFalso();
  banco.respostas['listar_listas'] = [
    { chave: 'escolaridade', nome: 'Escolaridade', modulo: 'Principal', total: 2, ativos: 1 },
    { chave: 'tipo_agua', nome: 'Tipo de água', modulo: 'Principal', total: 3, ativos: 3 },
  ];
  banco.respostas['listar_valores_lista'] = [
    {
      id: 'v1',
      lista: 'escolaridade',
      codigo: 'SUP',
      nome: 'Superior',
      ordem: 10,
      ativo: true,
      versao: 1,
    },
    {
      id: 'v2',
      lista: 'escolaridade',
      codigo: 'TEC',
      nome: 'Técnico',
      ordem: 20,
      ativo: false,
      versao: 3,
    },
  ];
  banco.respostas['salvar_valor_lista'] = 'novo-id';
  banco.respostas['exportar_valores_lista'] = [
    { codigo: 'SUP', nome: 'Superior', ordem: 10, situacao: 'Ativo' },
  ];
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([permissao('cadastros.listas', extras)]);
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
  const f = TestBed.createComponent(Listas);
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

describe('Listas', () => {
  it('abre na primeira lista e mostra os valores com a situação', async () => {
    const banco = preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(2);
    expect(linhas[0]?.textContent).toContain('Superior');
    expect(linhas[1]?.textContent).toContain('Inativo');
    expect(banco.chamadas.some((c) => c.nome === 'listar_valores_lista')).toBe(true);
  });

  it('sem permissão de incluir e alterar, não mostra os botões', async () => {
    preparar({ incluir: false, alterar: false, imprimir: false });
    const { el } = await abrir();
    expect(el.textContent).not.toContain('Novo valor');
    expect(el.textContent).not.toContain('Inativar');
  });

  it('inclui um valor chamando o banco, que confere tudo', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Novo valor');
    await esperar(f);
    clicar(el, 'Salvar');
    await esperar(f);
    expect(banco.chamadas.some((c) => c.nome === 'salvar_valor_lista')).toBe(true);
  });

  it('inativar pede o motivo e chama o banco', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Inativar');
    await esperar(f);
    expect(el.textContent).toContain('Motivo');
    clicar(el, 'Inativar', 1);
    await esperar(f);
    expect(banco.chamadas.some((c) => c.nome === 'mudar_situacao_valor_lista')).toBe(true);
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
