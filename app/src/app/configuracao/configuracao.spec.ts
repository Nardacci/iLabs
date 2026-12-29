import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ErroDoBanco } from '../compartilhado/dados/banco';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Configuracao } from './configuracao';

const base = {
  minimo: null,
  maximo: null,
  tamanho_max: null,
  valor_rigoroso: null,
  usado_por: 'Estoque',
  afrouxou: false,
};
const PARAMETROS = [
  {
    ...base,
    chave: 'nome_exibicao',
    aba: 'identidade',
    grupo: 'Empresa',
    rotulo: 'Nome de exibição',
    ajuda: 'Aparece nos relatórios.',
    tipo: 'texto',
    obrigatorio: true,
    padrao: null,
    valor: 'Empresa A',
    definido: true,
    diferente_do_padrao: true,
  },
  {
    ...base,
    chave: 'fefo_exige_justificativa',
    aba: 'estoque',
    grupo: 'Saída de lotes',
    rotulo: 'Exigir justificativa no FEFO',
    ajuda: 'Pede justificativa.',
    tipo: 'simnao',
    obrigatorio: false,
    padrao: 'true',
    valor: null,
    definido: true,
    diferente_do_padrao: false,
  },
  {
    ...base,
    chave: 'prazo_estorno_horas',
    aba: 'estoque',
    grupo: 'Movimentações',
    rotulo: 'Prazo para estornar (horas)',
    ajuda: 'Depois disso não estorna.',
    tipo: 'inteiro',
    obrigatorio: true,
    padrao: null,
    valor: null,
    definido: false,
    diferente_do_padrao: false,
  },
];
const POLITICA = {
  senha_minimo: 12,
  senha_validade_dias: null,
  inatividade_minutos: 10,
  tentativas_max: 5,
  janela_minutos: 15,
  bloqueio_minutos: 15,
  convite_validade_horas: 48,
  dupla_etapa_aprova: true,
  dupla_etapa_admin: false,
};

function preparar(extras: Record<string, unknown> = {}) {
  const banco = comBancoFalso();
  banco.respostas['listar_parametros'] = PARAMETROS;
  banco.respostas['salvar_parametros'] = 1;
  banco.respostas['alterar_politica_seguranca'] = null;
  banco.respostas['historico_do_parametro'] = [];
  Object.assign(banco.respostas, extras);
  TestBed.overrideProvider(ConsultaService, {
    useValue: { linhas: vi.fn(() => Promise.resolve([POLITICA])) },
  });
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([
    permissao('cadastros.parametros', { alterar: true, imprimir: true, consultar_historico: true }),
    permissao('acesso.politica_seguranca', { alterar: true }),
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

async function abrir() {
  const f = TestBed.createComponent(Configuracao);
  await esperar(f);
  return { f, el: f.nativeElement as HTMLElement };
}

function campo(raiz: ParentNode, rotulo: string): HTMLInputElement {
  const l = [...raiz.querySelectorAll('label')].find((x) =>
    (x.textContent ?? '')
      .replace(/\s*\*\s*$/, '')
      .trim()
      .startsWith(rotulo),
  );
  const alvo = raiz.querySelector<HTMLInputElement>(`#${l?.getAttribute('for') ?? ''}`);
  if (!alvo) throw new Error(`Campo não encontrado: ${rotulo}`);
  return alvo;
}

function digitar(raiz: ParentNode, rotulo: string, valor: string): void {
  const c = campo(raiz, rotulo);
  c.value = valor;
  c.dispatchEvent(new Event(c.tagName === 'SELECT' ? 'change' : 'input'));
}

function clicar(raiz: ParentNode, texto: string): void {
  const b = [...raiz.querySelectorAll('button')].find((x) =>
    (x.textContent ?? '').trim().startsWith(texto),
  );
  if (!b) throw new Error(`Botão não encontrado: ${texto}`);
  b.click();
}

describe('Configuração da Plataforma', () => {
  it('mostra as abas e marca o obrigatório ainda não definido', async () => {
    preparar();
    const { f, el } = await abrir();
    expect([...el.querySelectorAll('[role="tab"]')].map((a) => a.textContent?.trim())).toEqual([
      'Identidade',
      'Estoque e qualidade',
      'Segurança',
    ]);
    expect(campo(el, 'Nome de exibição').value).toBe('Empresa A');
    clicar(el, 'Estoque e qualidade');
    await esperar(f);
    expect(el.textContent).toContain('não definido');
    expect(campo(el, 'Exigir justificativa no FEFO').value).toBe('true');
  });

  it('sem mudança, diz "Nada mudou" e não chama o banco', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Salvar');
    await esperar(f);
    expect(el.textContent).toContain('Nada mudou');
    expect(banco.chamadas.some((c) => c.nome === 'salvar_parametros')).toBe(false);
  });

  it('envia só o que mudou, com o motivo, depois de mostrar o antes e o depois', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Estoque e qualidade');
    await esperar(f);
    digitar(el, 'Prazo para estornar', '24');
    digitar(el, 'Exigir justificativa no FEFO', 'false');
    clicar(el, 'Salvar');
    await esperar(f);
    expect(document.body.textContent).toContain('Exigir justificativa no FEFO: Sim → Não');
    expect(document.body.textContent).toContain('Prazo para estornar (horas): vazio → 24');
    const motivo = document.querySelector<HTMLTextAreaElement>('il-janela textarea');
    motivo!.value = 'Política da fábrica';
    motivo!.dispatchEvent(new Event('input'));
    clicar(document.body, 'Confirmar e salvar');
    await esperar(f);
    const args = banco.chamadas.find((c) => c.nome === 'salvar_parametros')?.args as Record<
      string,
      unknown
    >;
    expect(args['p_valores']).toEqual({
      prazo_estorno_horas: '24',
      fefo_exige_justificativa: 'false',
    });
    expect(args['p_motivo']).toBe('Política da fábrica');
    expect(el.textContent).toContain('Configuração salva');
  });

  it('não grava sem motivo', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    digitar(el, 'Nome de exibição', 'Outro nome');
    clicar(el, 'Salvar');
    await esperar(f);
    clicar(document.body, 'Confirmar e salvar');
    await esperar(f);
    expect(document.body.textContent).toContain('Informe o motivo');
    expect(banco.chamadas.some((c) => c.nome === 'salvar_parametros')).toBe(false);
  });

  it('mostra a recusa do banco em português, sem perder o que foi digitado', async () => {
    const banco = preparar();
    vi.spyOn(banco, 'rpc').mockImplementation((nome: string) =>
      nome === 'listar_parametros'
        ? Promise.resolve(PARAMETROS as never)
        : Promise.reject(new ErroDoBanco('Valor fora da faixa permitida em «Prazo» (1 a 8760).')),
    );
    const { f, el } = await abrir();
    clicar(el, 'Estoque e qualidade');
    await esperar(f);
    digitar(el, 'Prazo para estornar', '99999');
    clicar(el, 'Salvar');
    await esperar(f);
    const motivo = document.querySelector<HTMLTextAreaElement>('il-janela textarea');
    motivo!.value = 'Teste de faixa';
    motivo!.dispatchEvent(new Event('input'));
    clicar(document.body, 'Confirmar e salvar');
    await esperar(f);
    expect(document.body.textContent).toContain('fora da faixa');
    expect(campo(el, 'Prazo para estornar').value).toBe('99999');
  });

  it('a aba Segurança grava pela função de política, com número ou Sim/Não', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Segurança');
    await esperar(f);
    expect(campo(el, 'Tamanho mínimo da senha').value).toBe('12');
    digitar(el, 'Tamanho mínimo da senha', '14');
    digitar(el, 'Dupla verificação (2FA) obrigatória para administradores', 'true');
    clicar(el, 'Salvar');
    await esperar(f);
    const motivo = document.querySelector<HTMLTextAreaElement>('il-janela textarea');
    motivo!.value = 'Política mais rígida';
    motivo!.dispatchEvent(new Event('input'));
    clicar(document.body, 'Confirmar e salvar');
    await esperar(f);
    const args = banco.chamadas.find((c) => c.nome === 'alterar_politica_seguranca')
      ?.args as Record<string, unknown>;
    expect(args['p_alteracoes']).toEqual({ senha_minimo: 14, dupla_etapa_admin: true });
  });

  it('sem a permissão de alterar, só mostra', async () => {
    preparar();
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([permissao('cadastros.parametros')]);
    const { el } = await abrir();
    expect(el.textContent).toContain('não alterar a configuração');
    expect(el.querySelectorAll('[role="tab"]').length).toBe(2);
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
