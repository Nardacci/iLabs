import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { QualificacaoFornecedor } from './qualificacao-fornecedor';

const SEM = {
  vinculo_id: 'v1',
  qualificacao_id: null,
  material_id: 'm1',
  material_codigo: 'LAC-01',
  material_descricao: 'Lactose',
  exige_qualificacao: true,
  pessoa_id: 'p1',
  pessoa_nome: 'Distribuidora Alfa',
  papel: 'fornecedor',
  situacao: 'sem_qualificacao',
  validade: null,
  restricoes: null,
  avaliacao_pendente: false,
  avaliacao_numero: 0,
  avaliado_por: null,
  total: 2,
};
const PENDENTE = {
  ...SEM,
  vinculo_id: 'v2',
  qualificacao_id: 'q2',
  pessoa_nome: 'Beta Insumos',
  situacao: 'em_avaliacao',
  avaliacao_pendente: true,
  avaliacao_numero: 3,
  avaliado_por: 'Marta',
};

function preparar(
  extras = { incluir: true, alterar: true, imprimir: true, consultar_historico: true },
) {
  const banco = comBancoFalso();
  banco.respostas['listar_qualificacoes'] = [SEM, PENDENTE];
  banco.respostas['avaliar_fornecedor'] = 'q1';
  banco.respostas['assinar_registro'] = [{ ok: true, assinatura_id: 1, mensagem: null }];
  banco.respostas['decidir_qualificacao'] = null;
  banco.respostas['valor_do_parametro'] = '24';
  banco.respostas['historico_da_qualificacao'] = [
    {
      em: '2027-01-02T10:00:00Z',
      tipo: 'avaliacao',
      situacao: 'em_avaliacao',
      validade: null,
      restricoes: null,
      texto: 'Certificado analisado',
      assinada: false,
      quem: 'Marta',
    },
  ];
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([permissao('qualidade.qualificacao_fornecedor', extras)]);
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
  const f = TestBed.createComponent(QualificacaoFornecedor);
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
function digitar(el: HTMLElement, rotulo: string, valor: string): void {
  const campo = [...el.querySelectorAll('il-janela il-campo')].find((c) =>
    (c.textContent ?? '').includes(rotulo),
  );
  const entrada = campo?.querySelector('input, textarea');
  if (!entrada) throw new Error(`Campo não encontrado: ${rotulo}`);
  (entrada as HTMLInputElement).value = valor;
  entrada.dispatchEvent(new Event('input'));
}

describe('Qualificação de fornecedor', () => {
  it('lista os vínculos com a situação de cada um', async () => {
    preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(2);
    expect(linhas[0]?.textContent).toContain('Sem qualificação');
    expect(linhas[1]?.textContent).toContain('Em avaliação');
    expect(linhas[1]?.textContent).toContain('aguarda decisão');
  });

  it('só oferece Decidir quando há avaliação esperando decisão', async () => {
    preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas[0]?.textContent).not.toContain('Decidir');
    expect(linhas[1]?.textContent).toContain('Decidir');
  });

  it('avaliar manda o resumo ao banco', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Avaliar');
    await esperar(f);
    digitar(el, 'Resumo da avaliação', 'Certificado analisado');
    clicar(el, 'Registrar avaliação');
    await esperar(f);
    const chamada = banco.chamadas.find((c) => c.nome === 'avaliar_fornecedor');
    expect(chamada?.args).toMatchObject({ p_vinculo: 'v1', p_resumo: 'Certificado analisado' });
    expect(el.textContent).toContain('Avaliação registrada.');
  });

  it('decidir assina primeiro e depois manda a decisão com a avaliação que a tela mostrava', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Decidir');
    await esperar(f);
    digitar(el, 'Justificativa', 'Aprovada na avaliação');
    digitar(el, 'Sua senha', 'segredo-123');
    clicar(el, 'Assinar e confirmar');
    await esperar(f);
    const nomes = banco.chamadas.map((c) => c.nome);
    expect(nomes.indexOf('assinar_registro')).toBeGreaterThan(-1);
    expect(nomes.indexOf('decidir_qualificacao')).toBeGreaterThan(
      nomes.indexOf('assinar_registro'),
    );
    const ass = banco.chamadas.find((c) => c.nome === 'assinar_registro')?.args;
    expect(ass).toMatchObject({
      p_tabela: 'qualificacoes_fornecedor',
      p_registro_id: 'q2',
      p_significado: 'aprovador',
    });
    const dec = banco.chamadas.find((c) => c.nome === 'decidir_qualificacao')?.args;
    expect(dec).toMatchObject({
      p_qualificacao: 'q2',
      p_decisao: 'qualificado',
      p_avaliacao_esperada: 3,
    });
    expect(el.textContent).toContain('Decisão registrada e assinada.');
  });

  it('se a assinatura falha, não decide e mostra o motivo', async () => {
    const banco = preparar();
    banco.respostas['assinar_registro'] = [
      { ok: false, assinatura_id: null, mensagem: 'Senha incorreta.' },
    ];
    const { f, el } = await abrir();
    clicar(el, 'Decidir');
    await esperar(f);
    digitar(el, 'Justificativa', 'Aprovada na avaliação');
    digitar(el, 'Sua senha', 'errada');
    clicar(el, 'Assinar e confirmar');
    await esperar(f);
    expect(banco.chamadas.some((c) => c.nome === 'decidir_qualificacao')).toBe(false);
    expect(el.querySelector('il-janela [role="alert"]')?.textContent).toContain('Senha incorreta.');
  });

  it('abre o histórico', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Histórico');
    await esperar(f);
    expect(banco.chamadas.some((c) => c.nome === 'historico_da_qualificacao')).toBe(true);
    expect(el.textContent).toContain('Certificado analisado');
  });

  it('sem as permissões não aparecem os botões de ação', async () => {
    preparar({ incluir: false, alterar: false, imprimir: false, consultar_historico: false });
    const { el } = await abrir();
    expect(el.textContent).not.toContain('Avaliar');
    expect(el.textContent).not.toContain('Decidir');
    expect(el.textContent).not.toContain('Exportar lista');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
