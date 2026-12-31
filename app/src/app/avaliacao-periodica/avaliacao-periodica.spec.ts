import { TestBed } from '@angular/core/testing';
import { comBancoFalso, criar, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ErroDoBanco } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { AvaliacaoPeriodica } from './avaliacao-periodica';

class ConsultaFalsa {
  incluidos: { tabela: string; valores: Record<string, unknown> }[] = [];
  erroAoIncluir: string | null = null;
  listar(): Promise<{ linhas: unknown[]; total: number }> {
    const linhas = [
      {
        id: 'p1',
        periodo: '2026-S2',
        criado_em: '2026-12-20T10:00:00Z',
        adequado: 'atende_em_parte',
        incidentes_no_periodo: 4,
        incidentes_resolvidos: 3,
        satisfacao: 4,
        recomendacao: 9,
        revalidar: true,
        revalidar_quais: 'Estoque',
      },
    ];
    return Promise.resolve({ linhas, total: 1 });
  }
  incluir(tabela: string, valores: Record<string, unknown>): Promise<void> {
    if (this.erroAoIncluir) return Promise.reject(new ErroDoBanco(this.erroAoIncluir));
    this.incluidos.push({ tabela, valores });
    return Promise.resolve();
  }
}

async function abrir(incluir = true) {
  comBancoFalso();
  const consulta = new ConsultaFalsa();
  TestBed.overrideProvider(ConsultaService, { useValue: consulta });
  TestBed.overrideProvider(SessaoService, {
    useValue: {
      pode: (f: string, a: string) => f === 'avaliacao.periodica' && (a !== 'incluir' || incluir),
    },
  });
  const fixture = await criar(AvaliacaoPeriodica);
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, consulta };
}

function preencher(el: HTMLElement, valores: Record<string, string>) {
  for (const [rotulo, valor] of Object.entries(valores)) {
    const campo = [...el.querySelectorAll('.field')].find((f) =>
      f.querySelector('label')?.textContent?.includes(rotulo),
    );
    const entrada = campo?.querySelector<HTMLInputElement>('input, select, textarea');
    if (!entrada) throw new Error(`campo não encontrado: ${rotulo}`);
    entrada.value = valor;
    entrada.dispatchEvent(new Event(entrada.tagName === 'SELECT' ? 'change' : 'input'));
  }
}

const todos = {
  'Período avaliado': '2027-S1',
  'continua adequado': 'atende',
  'Incidentes no período': '5',
  'Incidentes resolvidos': '4',
  'Satisfação geral': '4',
  recomendaria: '9',
  'revalidar alguma parte': 'nao',
};

describe('tela Avaliação periódica do sistema', () => {
  it('abre com a lista e passa na verificação de acessibilidade (axe)', async () => {
    const { fixture, el } = await abrir();
    expect(el.querySelector('h1')?.textContent).toContain('Avaliação periódica');
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.textContent).toContain('3/4');
    expect(await violacoesDeAcessibilidade(fixture)).toEqual([]);
  });

  it('sem permissão de incluir, não mostra o formulário', async () => {
    const { el } = await abrir(false);
    expect(el.querySelector('form')).toBeNull();
  });

  it('não envia com campo obrigatório vazio (aviso rápido)', async () => {
    const { fixture, el, consulta } = await abrir();
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(consulta.incluidos.length).toBe(0);
    expect(el.textContent).toContain('Preencha este campo.');
  });

  it('envia a avaliação com os valores certos', async () => {
    const { fixture, el, consulta } = await abrir();
    preencher(el, todos);
    fixture.detectChanges();
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(consulta.incluidos).toEqual([
      {
        tabela: 'avaliacoes_periodicas',
        valores: {
          periodo: '2027-S1',
          adequado: 'atende',
          incidentes_no_periodo: 5,
          incidentes_resolvidos: 4,
          mudanca_nao_acompanhada: null,
          satisfacao: 4,
          recomendacao: 9,
          revalidar: false,
          revalidar_quais: null,
        },
      },
    ]);
    expect(el.textContent).toContain('Avaliação registrada');
  });

  it('só pede as partes a revalidar quando a resposta é sim, e mostra a recusa do banco', async () => {
    const { fixture, el, consulta } = await abrir();
    expect(el.textContent).not.toContain('Quais partes?');
    preencher(el, { ...todos, 'revalidar alguma parte': 'sim' });
    fixture.detectChanges();
    expect(el.textContent).toContain('Quais partes?');
    consulta.erroAoIncluir = 'Os incidentes resolvidos não passam do total.';
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.textContent).toContain('Os incidentes resolvidos não passam do total.');
  });
});
