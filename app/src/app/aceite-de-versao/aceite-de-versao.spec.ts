import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { comBancoFalso, criar, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ErroDoBanco } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { AceiteDeVersao } from './aceite-de-versao';

class ConsultaFalsa {
  incluidos: { tabela: string; valores: Record<string, unknown> }[] = [];
  erroAoIncluir: string | null = null;
  aceites = [
    {
      id: 'a1',
      versao: '1.3',
      criado_em: '2026-12-08T10:00:00Z',
      decisao: 'aceita',
      regressao: false,
    },
    {
      id: 'a2',
      versao: '1.4',
      criado_em: '2026-12-09T10:00:00Z',
      decisao: 'aceita_com_restricao',
      regressao: true,
    },
  ];
  listar(): Promise<{ linhas: unknown[]; total: number }> {
    return Promise.resolve({ linhas: this.aceites, total: this.aceites.length });
  }
  linhas(tabela: string): Promise<Record<string, unknown>[]> {
    return Promise.resolve(
      tabela === 'assinaturas'
        ? [{ registro_id: 'a1', significado: 'aprovador', assinado_em: '2026-12-08T12:00:00Z' }]
        : [],
    );
  }
  incluir(tabela: string, valores: Record<string, unknown>): Promise<void> {
    if (this.erroAoIncluir) return Promise.reject(new ErroDoBanco(this.erroAoIncluir));
    this.incluidos.push({ tabela, valores });
    return Promise.resolve();
  }
}

async function abrir(incluir = true) {
  comBancoFalso();
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const consulta = new ConsultaFalsa();
  TestBed.overrideProvider(ConsultaService, { useValue: consulta });
  TestBed.overrideProvider(SessaoService, {
    useValue: {
      pode: (f: string, a: string) =>
        (f === 'avaliacao.aceite_versao' && (a !== 'incluir' || incluir)) ||
        f === 'assinatura.aprovador',
    },
  });
  const fixture = await criar(AceiteDeVersao);
  await fixture.whenStable();
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, consulta };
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
const todos = {
  Versão: '1.5',
  'Li o que mudou': 'sim',
  'testes das funções afetadas': 'atende',
  'passava na versão anterior': 'nao',
  'impede o uso': 'nao',
  Decisão: 'aceita',
};

describe('tela Aceite de versão', () => {
  it('abre com a lista e a situação da assinatura, e passa na verificação de acessibilidade (axe)', async () => {
    const { fixture, el } = await abrir();
    expect(el.querySelector('h1')?.textContent).toContain('Aceite de versão');
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.textContent).toContain('Aprovada em');
    expect(el.textContent).toContain('Aguarda a assinatura de aprovador');
    expect(await violacoesDeAcessibilidade(fixture)).toEqual([]);
  });

  it('o botão Assinar leva à assinatura com o registro preenchido, só para decisão sem assinatura', async () => {
    const { el } = await abrir();
    const links = [...el.querySelectorAll('a')].filter((a) => a.textContent?.includes('Assinar'));
    expect(links.length).toBe(1);
    expect(links[0]!.getAttribute('href')).toContain('registro=a2');
    expect(links[0]!.getAttribute('href')).toContain('significado=aprovador');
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

  it('envia a decisão com os valores certos e avisa que falta a assinatura', async () => {
    const { fixture, el, consulta } = await abrir();
    preencher(el, todos);
    fixture.detectChanges();
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(consulta.incluidos).toEqual([
      {
        tabela: 'aceites_versao',
        valores: {
          versao: '1.5',
          li_o_que_mudou: true,
          testes_repetidos: 'atende',
          regressao: false,
          defeito_impede_uso_aberto: false,
          decisao: 'aceita',
          restricao: null,
        },
      },
    ]);
    expect(el.textContent).toContain('Falta a assinatura de aprovador');
  });

  it('só pede a restrição quando a decisão é aceitar com restrição', async () => {
    const { fixture, el } = await abrir();
    expect(el.textContent).not.toContain('Qual é a restrição?');
    preencher(el, { Decisão: 'aceita_com_restricao' });
    fixture.detectChanges();
    expect(el.textContent).toContain('Qual é a restrição?');
  });

  it('mostra a recusa do banco (por exemplo, aceitar com defeito que impede o uso)', async () => {
    const { fixture, el, consulta } = await abrir();
    consulta.erroAoIncluir = 'Algum valor não é aceito. Confira os campos.';
    preencher(el, { ...todos, 'impede o uso': 'sim' });
    fixture.detectChanges();
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Algum valor não é aceito');
  });
});
