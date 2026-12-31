import { TestBed } from '@angular/core/testing';
import { comBancoFalso, criar, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ErroDoBanco } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { AvaliacaoFornecedor } from './avaliacao-fornecedor';

class ConsultaFalsa {
  incluidos: { tabela: string; valores: Record<string, unknown> }[] = [];
  gravados: Record<string, unknown>[][] = [];
  atualizados: { id: string; valores: Record<string, unknown> }[] = [];
  erroAoAtualizar: string | null = null;
  listar(): Promise<{ linhas: unknown[]; total: number }> {
    const linhas = [
      { id: 'f1', fornecedor: 'Fornecedor Exemplo', situacao: 'em_andamento', concluida_em: null },
      {
        id: 'f2',
        fornecedor: 'Outro Exemplo',
        situacao: 'concluida',
        concluida_em: '2026-12-01T10:00:00Z',
      },
    ];
    return Promise.resolve({ linhas, total: 2 });
  }
  linhas(): Promise<Record<string, unknown>[]> {
    return Promise.resolve([
      { pergunta: 'A1', resposta_fornecedor: 'Sim', evidencia: 'Doc 1', avaliacao: 'atende' },
    ]);
  }
  incluir(tabela: string, valores: Record<string, unknown>): Promise<void> {
    this.incluidos.push({ tabela, valores });
    return Promise.resolve();
  }
  gravarPorChave(_t: string, linhas: Record<string, unknown>[]): Promise<void> {
    this.gravados.push(linhas);
    return Promise.resolve();
  }
  atualizar(_t: string, id: string, valores: Record<string, unknown>): Promise<void> {
    if (this.erroAoAtualizar) return Promise.reject(new ErroDoBanco(this.erroAoAtualizar));
    this.atualizados.push({ id, valores });
    return Promise.resolve();
  }
}

async function abrir(permitido = true) {
  comBancoFalso();
  const consulta = new ConsultaFalsa();
  TestBed.overrideProvider(ConsultaService, { useValue: consulta });
  TestBed.overrideProvider(SessaoService, {
    useValue: { pode: (f: string) => permitido && f === 'avaliacao.fornecedor' },
  });
  const fixture = await criar(AvaliacaoFornecedor);
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, consulta };
}

function botao(el: HTMLElement, texto: string): HTMLButtonElement | undefined {
  return [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === texto);
}

async function abrirPrimeira(
  el: HTMLElement,
  fixture: { whenStable(): Promise<unknown>; detectChanges(): void },
) {
  botao(el, 'Abrir')?.click();
  await fixture.whenStable();
  fixture.detectChanges();
}

describe('tela Avaliação do fornecedor', () => {
  it('abre com a lista e passa na verificação de acessibilidade (axe)', async () => {
    const { fixture, el } = await abrir();
    expect(el.querySelector('h1')?.textContent).toContain('Avaliação do fornecedor');
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.textContent).toContain('Concluída');
    expect(await violacoesDeAcessibilidade(fixture)).toEqual([]);
  });

  it('abre uma avaliação com as 12 perguntas e as respostas já gravadas', async () => {
    const { fixture, el } = await abrir();
    await abrirPrimeira(el, fixture);
    expect(el.querySelectorAll('fieldset.pergunta').length).toBe(12);
    expect(el.textContent).toContain('A12');
    const primeira = el.querySelector<HTMLInputElement>('fieldset textarea');
    expect(primeira?.value).toBe('Sim');
    expect(await violacoesDeAcessibilidade(fixture)).toEqual([]);
  });

  it('abrir uma avaliação já concluída só mostra, sem salvar nem concluir', async () => {
    const { fixture, el } = await abrir();
    botao(el, 'Ver')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(botao(el, 'Salvar respostas')).toBeUndefined();
    expect(botao(el, 'Concluir avaliação')).toBeUndefined();
  });

  it('salvar manda só as perguntas preenchidas', async () => {
    const { fixture, el, consulta } = await abrir();
    await abrirPrimeira(el, fixture);
    botao(el, 'Salvar respostas')?.click();
    await fixture.whenStable();
    expect(consulta.gravados).toEqual([
      [
        {
          avaliacao_id: 'f1',
          pergunta: 'A1',
          resposta_fornecedor: 'Sim',
          evidencia: 'Doc 1',
          avaliacao: 'atende',
        },
      ],
    ]);
  });

  it('concluir grava e conclui; a recusa do banco aparece', async () => {
    const { fixture, el, consulta } = await abrir();
    await abrirPrimeira(el, fixture);
    consulta.erroAoAtualizar = 'Faltam 11 das 12 perguntas para avaliar antes de concluir.';
    botao(el, 'Concluir avaliação')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.textContent).toContain('Faltam 11 das 12 perguntas');
    consulta.erroAoAtualizar = null;
    botao(el, 'Concluir avaliação')?.click();
    await fixture.whenStable();
    expect(consulta.atualizados).toEqual([{ id: 'f1', valores: { situacao: 'concluida' } }]);
  });

  it('sem permissão, não mostra o formulário de nova avaliação', async () => {
    const { el } = await abrir(false);
    expect(el.querySelector('form')).toBeNull();
  });
});
