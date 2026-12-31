import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../../testing/apoio';
import { ConsultaService } from '../../compartilhado/dados/consulta';
import { SessaoService } from '../../compartilhado/sessao/sessao.service';
import { GruposAdicionais } from './grupos-adicionais';

const TODAS = { incluir: true, alterar: true, imprimir: true, consultar_historico: true };

function preparar(alterar = true) {
  const banco = comBancoFalso();
  TestBed.overrideProvider(ConsultaService, {
    useValue: {
      linhas: vi.fn((tabela: string) =>
        Promise.resolve(
          tabela === 'grupos_usuarios'
            ? [
                { id: 'g1', codigo: 'QUA', nome: 'Qualidade', situacao: 'ativo' },
                { id: 'g2', codigo: 'PRO', nome: 'Produção', situacao: 'ativo' },
                { id: 'g3', codigo: 'VEL', nome: 'Velho', situacao: 'inativo' },
              ]
            : [{ grupo_id: 'g1', situacao: 'ativo' }],
        ),
      ),
    },
  });
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([permissao('acesso.profissionais', alterar ? TODAS : {})]);
  return banco;
}

async function montar() {
  const f = TestBed.createComponent(GruposAdicionais);
  f.componentRef.setInput('profissionalId', 'p1');
  f.detectChanges();
  await f.whenStable();
  await new Promise((r) => setTimeout(r, 0));
  f.detectChanges();
  return f;
}

describe('Grupos adicionais da pessoa', () => {
  it('mostra os grupos adicionais e oferece só grupos ativos que ela ainda não tem', async () => {
    preparar();
    const f = await montar();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('ul')?.textContent).toContain('Qualidade');
    const opcoes = el.querySelector('select')?.textContent ?? '';
    expect(opcoes).toContain('Produção');
    expect(opcoes).not.toContain('Qualidade');
    expect(opcoes).not.toContain('Velho');
  });

  it('adicionar manda profissional, grupo e motivo para o banco', async () => {
    const banco = preparar();
    const f = await montar();
    const el = f.nativeElement as HTMLElement;
    const sel = el.querySelector('select')!;
    sel.value = 'g2';
    sel.dispatchEvent(new Event('change'));
    const motivo = el.querySelector('input')!;
    motivo.value = 'Cobre a produção';
    motivo.dispatchEvent(new Event('input'));
    [...el.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === 'Adicionar grupo')
      ?.click();
    await f.whenStable();
    const c = banco.chamadas.find((x) => x.nome === 'adicionar_grupo_profissional')?.args as Record<
      string,
      unknown
    >;
    expect(c).toEqual({ p_profissional: 'p1', p_grupo: 'g2', p_motivo: 'Cobre a produção' });
  });

  it('sem permissão de alterar, só consulta', async () => {
    preparar(false);
    const f = await montar();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('button').length).toBe(0);
    expect(el.textContent).toContain('Qualidade');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const f = await montar();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
