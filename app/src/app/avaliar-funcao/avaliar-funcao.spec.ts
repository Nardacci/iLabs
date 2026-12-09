import { TestBed } from '@angular/core/testing';
import { comBancoFalso, criar, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ErroDoBanco } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { AvaliarFuncao } from './avaliar-funcao';

class ConsultaFalsa {
  incluidos: { tabela: string; valores: Record<string, unknown> }[] = [];
  erroAoIncluir: string | null = null;
  linhas = [
    {
      id: '1',
      criado_em: '2026-12-09T10:00:00Z',
      modulo: 'Estoque',
      tela: 'Recebimento',
      tarefa: 'sim',
      resultado: 'atende',
      mensagens_nota: 4,
      faltou: null,
      nota_geral: 4,
      tipo: null,
      gravidade: null,
    },
    {
      id: '2',
      criado_em: '2026-12-08T10:00:00Z',
      modulo: 'Estoque',
      tela: 'Lote',
      tarefa: 'nao',
      resultado: 'nao_atende',
      mensagens_nota: 2,
      faltou: null,
      nota_geral: 2,
      tipo: 'defeito',
      gravidade: 'impede_uso',
    },
  ];
  listar(): Promise<{ linhas: unknown[]; total: number }> {
    return Promise.resolve({ linhas: this.linhas, total: this.linhas.length });
  }
  incluir(tabela: string, valores: Record<string, unknown>): Promise<void> {
    if (this.erroAoIncluir) return Promise.reject(new ErroDoBanco(this.erroAoIncluir));
    this.incluidos.push({ tabela, valores });
    return Promise.resolve();
  }
}

async function abrir(incluir = true) {
  const banco = comBancoFalso();
  banco.respostas['painel_avaliacoes'] = [
    { indicador: 'funcoes_avaliadas', valor: 2 },
    { indicador: 'nota_media_funcoes', valor: 3 },
    { indicador: 'funcoes_que_atendem', valor: 0.5 },
    { indicador: 'conclusao_da_tarefa', valor: 0.5 },
    { indicador: 'defeitos_que_impedem_o_uso', valor: 1 },
  ];
  const consulta = new ConsultaFalsa();
  TestBed.overrideProvider(ConsultaService, { useValue: consulta });
  TestBed.overrideProvider(SessaoService, {
    useValue: {
      pode: (f: string, a: string) => f === 'avaliacao.funcoes' && (a !== 'incluir' || incluir),
      permissoes: () => [permissao('avaliacao.funcoes')],
    },
  });
  const fixture = await criar(AvaliarFuncao);
  await fixture.whenStable();
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, consulta };
}

function preencher(el: HTMLElement, valores: Record<string, string>) {
  for (const [rotulo, valor] of Object.entries(valores)) {
    const campo = [...el.querySelectorAll('.field')].find((f) =>
      f.querySelector('label')?.textContent?.includes(rotulo),
    );
    const entrada = campo?.querySelector('input, select, textarea') as HTMLInputElement | undefined;
    if (!entrada) throw new Error(`campo não encontrado: ${rotulo}`);
    entrada.value = valor;
    entrada.dispatchEvent(new Event(entrada.tagName === 'SELECT' ? 'change' : 'input'));
  }
}

describe('tela Avaliar uma função', () => {
  it('abre com o título, o resumo e a lista, e passa na verificação de acessibilidade (axe)', async () => {
    const { fixture, el } = await abrir();
    expect(el.querySelector('h1')?.textContent).toContain('Avaliar uma função');
    expect(el.textContent).toContain('Funções avaliadas');
    expect(el.textContent).toContain('50%');
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.textContent).toContain('Impede o uso');
    expect(await violacoesDeAcessibilidade(fixture)).toEqual([]);
  });

  it('sem permissão de incluir, mostra a lista mas não o formulário', async () => {
    const { el } = await abrir(false);
    expect(el.querySelector('form')).toBeNull();
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
  });

  it('não envia com campo obrigatório vazio (aviso rápido; o banco confere de qualquer jeito)', async () => {
    const { fixture, el, consulta } = await abrir();
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(consulta.incluidos.length).toBe(0);
    expect(el.textContent).toContain('Preencha este campo.');
  });

  it('envia a avaliação com os números certos e mostra a confirmação', async () => {
    const { fixture, el, consulta } = await abrir();
    preencher(el, {
      Módulo: 'Estoque',
      'Tela ou função': 'Recebimento',
      'Consegui fazer': 'sim',
      'resultado foi o esperado': 'atende',
      'mensagens e os avisos': '4',
      'Nota geral': '5',
    });
    fixture.detectChanges();
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(consulta.incluidos).toEqual([
      {
        tabela: 'avaliacoes_funcao',
        valores: {
          modulo: 'Estoque',
          tela: 'Recebimento',
          tarefa: 'sim',
          resultado: 'atende',
          mensagens_nota: 4,
          faltou: null,
          nota_geral: 5,
          tipo: null,
          gravidade: null,
        },
      },
    ]);
    expect(el.textContent).toContain('Avaliação enviada');
  });

  it('só pede a gravidade quando é defeito', async () => {
    const { fixture, el } = await abrir();
    expect(el.textContent).not.toContain('Gravidade do defeito');
    preencher(el, { 'defeito, uma melhoria': 'defeito' });
    fixture.detectChanges();
    expect(el.textContent).toContain('Gravidade do defeito');
  });

  it('mostra a recusa do banco, sem esconder', async () => {
    const { fixture, el, consulta } = await abrir();
    consulta.erroAoIncluir = 'Algum valor não é aceito. Confira os campos.';
    preencher(el, {
      Módulo: 'Estoque',
      'Tela ou função': 'Lote',
      'Consegui fazer': 'nao',
      'resultado foi o esperado': 'nao_atende',
      'mensagens e os avisos': '2',
      'Nota geral': '2',
      'defeito, uma melhoria': 'defeito',
    });
    fixture.detectChanges();
    preencher(el, { 'Gravidade do defeito': 'impede_uso' });
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Algum valor não é aceito');
  });
});
