import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Amostragens } from './amostragens';

const PROGRAMADA = {
  id: 'a1',
  numero: 'AGM-2027-000001',
  lote: 'L-001',
  material: 'LAC-01 · Lactose',
  tipo_analise: 'fisico_quimica',
  responsavel: 'Bia',
  data_inicio: '2027-01-02',
  situacao: 'programada',
  versao: 1,
  regra: 'RAM-000001 v1',
  atrasada: true,
  total: 2,
};
const AMOSTRADA = {
  ...PROGRAMADA,
  id: 'a2',
  numero: 'AGM-2027-000002',
  situacao: 'amostrada',
  atrasada: false,
  versao: 3,
};
const TODAS = { incluir: true, alterar: true, imprimir: true, consultar_historico: true };

function preparar(
  funcoes: string[] = [
    'qualidade.amostragem',
    'qualidade.amostragem_registrar',
    'qualidade.amostragem_verificar',
  ],
) {
  const banco = comBancoFalso();
  banco.respostas['listar_amostragens'] = [PROGRAMADA, AMOSTRADA];
  banco.respostas['detalhe_da_amostragem'] = {
    versao: 1,
    responsavel_nome: 'Bia',
    lote_quantidade: 100,
    unidade_sigla: 'kg',
    perguntas: [{ ordem: 1, texto: 'Local limpo?', obrigatoria: true }],
    respostas: [],
  };
  banco.respostas['historico_da_amostragem'] = [];
  banco.respostas['amostradores'] = [{ id: 'u1', nome: 'Bia' }];
  banco.respostas['solicitacoes_para_amostragem'] = [
    { id: 's1', lote: 'L-001', material: 'LAC-01 · Lactose', tipos_programados: '' },
  ];
  banco.respostas['assinar_registro'] = [{ ok: true, assinatura_id: 1, mensagem: null }];
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set(funcoes.map((f) => permissao(f, TODAS)));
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
  const f = TestBed.createComponent(Amostragens);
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

describe('Amostragens', () => {
  it('lista as amostragens e marca a atrasada', async () => {
    const banco = preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('tbody tr');
    expect(linhas.length).toBe(2);
    expect(linhas[0]?.textContent).toContain('atrasada');
    expect(linhas[1]?.textContent).toContain('Amostrada');
    expect(banco.chamadas[0]?.nome).toBe('listar_amostragens');
  });

  it('abre o detalhe de uma programada com o checklist e o botão de assinar', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 0);
    await esperar(f);
    expect(banco.chamadas.some((c) => c.nome === 'detalhe_da_amostragem')).toBe(true);
    expect(el.textContent).toContain('Local limpo?');
    expect(el.textContent).toContain('Assinar e registrar');
  });

  it('mostra só a verificação para quem verifica', async () => {
    preparar(['qualidade.amostragem', 'qualidade.amostragem_verificar']);
    const { f, el } = await abrir();
    clicar(el, 'Abrir', 1);
    await esperar(f);
    expect(el.textContent).toContain('Assinar e verificar');
    expect(el.textContent).not.toContain('Assinar e registrar');
  });

  it('o botão de programar some sem permissão de incluir', async () => {
    const banco = comBancoFalso();
    banco.respostas['listar_amostragens'] = [];
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([
      permissao('qualidade.amostragem', { incluir: false, alterar: false, imprimir: false }),
    ]);
    const { el } = await abrir();
    expect(el.textContent).not.toContain('Programar amostragem');
    expect(el.textContent).toContain('Nenhuma amostragem encontrada.');
  });

  it('programa chamando o banco, que confere tudo', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Programar amostragem');
    await esperar(f);
    expect(banco.chamadas.some((c) => c.nome === 'solicitacoes_para_amostragem')).toBe(true);
    clicar(el, 'Programar', 1);
    await esperar(f);
    expect(banco.chamadas.some((c) => c.nome === 'programar_amostragem')).toBe(true);
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
