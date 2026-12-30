import { TestBed } from '@angular/core/testing';
import { comBancoFalso, criar, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Perfis } from './perfis';

const NOS = [
  { id: 'n1', nome: 'Planta 1', pai_id: null },
  { id: 'n2', nome: 'Prédio 1', pai_id: 'n1' },
];

function preparar(alterar: boolean) {
  const banco = comBancoFalso();
  banco.respostas['listar_perfis'] = [
    { id: 'p1', nome: 'Analista', descricao: 'CQ', ativo: true, qtd_usuarios: 1, qtd_funcoes: 2 },
  ];
  banco.respostas['setores_do_perfil'] = [{ abrangencia: 'setores', locais: ['n2'] }];
  const consulta = {
    select: () => consulta,
    eq: () => consulta,
    order: () => Promise.resolve({ data: NOS, error: null }),
  };
  (banco as unknown as { cliente: unknown }).cliente = { from: () => consulta };
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([permissao('acesso.perfis', { alterar })]);
  return banco;
}

function clicar(el: HTMLElement, texto: string): void {
  [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(texto))?.click();
}

describe('Perfis: setores do perfil', () => {
  it('abre a janela com a abrangência e os níveis, com o já liberado marcado', async () => {
    preparar(true);
    const f = await criar(Perfis);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Setores');
    await f.whenStable();
    f.detectChanges();
    expect(el.textContent).toContain('Só nos setores escolhidos');
    expect(el.textContent).toContain('Planta 1');
    const marcadas = [...el.querySelectorAll<HTMLInputElement>('input[type=checkbox]')].filter(
      (c) => c.checked,
    );
    expect(marcadas.length).toBe(1);
  });

  it('salva a lista de setores com o motivo, pelo banco', async () => {
    const banco = preparar(true);
    const f = await criar(Perfis);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Setores');
    await f.whenStable();
    f.detectChanges();
    el.querySelectorAll<HTMLInputElement>('input[type=checkbox]')[0]?.click();
    f.detectChanges();
    const motivo = el.querySelector<HTMLTextAreaElement>('textarea');
    if (motivo) {
      motivo.value = 'Liberando a planta inteira';
      motivo.dispatchEvent(new Event('input'));
    }
    f.detectChanges();
    clicar(el, 'Salvar');
    await f.whenStable();
    const chamada = banco.chamadas.find((c) => c.nome === 'definir_setores_perfil');
    expect(chamada).toBeDefined();
    expect(banco.chamadas.some((c) => c.nome === 'definir_abrangencia_perfil')).toBe(false);
  });

  it('quem só consulta vê os setores sem poder salvar', async () => {
    preparar(false);
    const f = await criar(Perfis);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Ver setores');
    await f.whenStable();
    f.detectChanges();
    expect(el.textContent).not.toContain('Motivo da mudança');
  });

  it('sem violações de acessibilidade com a janela aberta', async () => {
    preparar(true);
    const f = await criar(Perfis);
    clicar(f.nativeElement as HTMLElement, 'Setores');
    await f.whenStable();
    f.detectChanges();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
