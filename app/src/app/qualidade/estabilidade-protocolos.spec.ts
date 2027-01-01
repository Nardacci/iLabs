import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { EstabilidadeProtocolos } from './estabilidade-protocolos';

const TODAS = { incluir: true, alterar: true, imprimir: true, consultar_historico: true };
const BASE = {
  numero: 'PEB-000001',
  versao_protocolo: 1,
  material: 'PA-01 · Comprimido',
  material_id: 'm1',
  tipo_estudo: 'acelerado',
  condicao: '40 °C / 75 % UR',
  tempos_dias: [30, 90, 180],
  cadastrado_por: 'Júlia',
  aprovado_em: null,
};
const RASCUNHO = { ...BASE, id: 'p1', situacao: 'rascunho', versao: 2 };
const EM_APROVACAO = {
  ...BASE,
  id: 'p2',
  numero: 'PEB-000002',
  situacao: 'em_aprovacao',
  versao: 3,
};
const VIGENTE = { ...BASE, id: 'p3', numero: 'PEB-000003', situacao: 'vigente', versao: 4 };

function preparar() {
  const banco = comBancoFalso();
  banco.respostas['listar_protocolos'] = [RASCUNHO, EM_APROVACAO, VIGENTE];
  banco.respostas['assinar_registro'] = [{ ok: true, assinatura_id: 1, mensagem: null }];
  banco.respostas['detalhe_do_protocolo'] = {
    num_lotes: 1,
    criterios: null,
    ensaios: [{ ensaio: 'Teor', tipo_resultado: 'faixa', minimo: 90, maximo: 110, metodo: 'HPLC' }],
  };
  TestBed.overrideProvider(ConsultaService, {
    useValue: { linhas: vi.fn(() => Promise.resolve([])) },
  });
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([
    permissao('qualidade.estabilidade', TODAS),
    permissao('qualidade.estabilidade_aprovar', TODAS),
  ]);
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
function clicar(el: HTMLElement, texto: string, n = 0): void {
  const b = [...el.querySelectorAll('button')].filter((x) =>
    (x.textContent ?? '').trim().startsWith(texto),
  )[n];
  if (!b) throw new Error(`Botão não encontrado: ${texto}`);
  b.click();
}

describe('Protocolos de estabilidade', () => {
  it('lista os protocolos com a situação de cada um', async () => {
    preparar();
    const f = TestBed.createComponent(EstabilidadeProtocolos);
    await esperar(f);
    const linhas = (f.nativeElement as HTMLElement).querySelectorAll('tbody tr');
    expect(linhas.length).toBe(3);
    expect(linhas[1]?.textContent).toContain('Em aprovação');
    expect(linhas[2]?.textContent).toContain('Vigente');
  });

  it('enviar para aprovação manda a versão do protocolo', async () => {
    const banco = preparar();
    const f = TestBed.createComponent(EstabilidadeProtocolos);
    await esperar(f);
    clicar(f.nativeElement as HTMLElement, 'Enviar para aprovação');
    await esperar(f);
    const a = banco.chamadas.find((x) => x.nome === 'enviar_protocolo')?.args as Record<
      string,
      unknown
    >;
    expect(a['p_protocolo']).toBe('p1');
    expect(a['p_versao']).toBe(2);
  });

  it('aprovar assina como aprovador antes de aprovar', async () => {
    const banco = preparar();
    const f = TestBed.createComponent(EstabilidadeProtocolos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Aprovar');
    await esperar(f);
    clicar(el, 'Assinar e aprovar');
    await esperar(f);
    const nomes = banco.chamadas.map((x) => x.nome);
    expect(nomes.indexOf('aprovar_protocolo')).toBeGreaterThan(nomes.indexOf('assinar_registro'));
    const ass = banco.chamadas.find((x) => x.nome === 'assinar_registro')?.args as Record<
      string,
      unknown
    >;
    expect(ass['p_significado']).toBe('aprovador');
    expect(ass['p_tabela']).toBe('protocolos_estabilidade');
    expect(ass['p_registro_id']).toBe('p2');
  });

  it('se a assinatura falha, não aprova', async () => {
    const banco = preparar();
    banco.respostas['assinar_registro'] = [
      { ok: false, assinatura_id: null, mensagem: 'Senha incorreta.' },
    ];
    const f = TestBed.createComponent(EstabilidadeProtocolos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Aprovar');
    await esperar(f);
    clicar(el, 'Assinar e aprovar');
    await esperar(f);
    expect(banco.chamadas.some((x) => x.nome === 'aprovar_protocolo')).toBe(false);
    expect(el.textContent).toContain('Senha incorreta.');
  });

  it('mostra o erro do banco quando a regra recusa', async () => {
    const banco = preparar();
    banco.erros['aprovar_protocolo'] = 'Quem escreveu o protocolo não pode aprová-lo.';
    const f = TestBed.createComponent(EstabilidadeProtocolos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Aprovar');
    await esperar(f);
    clicar(el, 'Assinar e aprovar');
    await esperar(f);
    expect(el.textContent).toContain('Não foi possível');
  });

  it('sem permissão de aprovar, não mostra o botão Aprovar', async () => {
    preparar();
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([permissao('qualidade.estabilidade', TODAS)]);
    const f = TestBed.createComponent(EstabilidadeProtocolos);
    await esperar(f);
    const textos = [...(f.nativeElement as HTMLElement).querySelectorAll('button')].map((b) =>
      (b.textContent ?? '').trim(),
    );
    expect(textos).not.toContain('Aprovar');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const f = TestBed.createComponent(EstabilidadeProtocolos);
    await esperar(f);
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
