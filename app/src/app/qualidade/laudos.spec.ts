import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Etiquetas } from './etiquetas';
import { Laudos } from './laudos';

const TODAS = { incluir: true, alterar: true, imprimir: true, consultar_historico: true };
const PENDENTE = {
  id: 'a1',
  numero: 'ANA-2027-000001',
  versao: 4,
  lote: 'L-001',
  material: 'LAC-01 · Lactose',
  tipo_analise: 'fisico_quimica',
  fora_limite: false,
  concluida_em: '2027-01-02T10:00:00Z',
  concluida_por: 'Paulo',
};
const LAUDO = {
  id: 'l1',
  numero: 'LAU-2027-000001',
  analise: 'ANA-2027-000001',
  analise_id: 'a1',
  lote: 'L-001',
  material: 'LAC-01 · Lactose',
  tipo_analise: 'fisico_quimica',
  decisao: 'aprovado',
  motivo: null,
  validade_laudo: '2028-01-02',
  situacao: 'vigente',
  emitido_em: '2027-01-03T10:00:00Z',
  emitido_por: 'Marta',
  versao: 1,
  pedido: false,
  total: 1,
};

function preparar() {
  const banco = comBancoFalso();
  banco.respostas['analises_para_laudo'] = [PENDENTE];
  banco.respostas['listar_laudos'] = [LAUDO];
  banco.respostas['ensaios_para_laudo'] = [
    {
      ordem: 1,
      ensaio: 'Pureza',
      limite: 'mín. 98 máx. 102 %',
      resultado: '99.4',
      classificacao: 'dentro',
      equipamento: 'BAL-02 · Balança',
      observacao: null,
    },
  ];
  banco.respostas['historico_do_laudo'] = [
    {
      em: '2027-01-03T10:00:00Z',
      passo: 'emitido',
      motivo: 'Laudo aprovado',
      copias: null,
      assinada: true,
      quem: 'Marta',
    },
  ];
  banco.respostas['assinar_registro'] = [{ ok: true, assinatura_id: 1, mensagem: null }];
  banco.respostas['laudos_para_etiqueta'] = [
    {
      id: 'l1',
      numero: 'LAU-2027-000001',
      lote: 'L-001',
      lote_fabricante: 'F1',
      material: 'Lactose',
      decisao: 'aprovado',
      validade_laudo: '2028-01-02',
      copias: 0,
    },
  ];
  banco.respostas['registrar_etiqueta'] = {
    laudo: 'LAU-2027-000001',
    decisao: 'aprovado',
    validade_laudo: '2028-01-02',
    lote: 'L-001',
    lote_fabricante: 'F1',
    validade_lote: null,
    material: 'Lactose',
    copias: 1,
  };
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([permissao('qualidade.laudo', TODAS), permissao('qualidade.etiqueta', TODAS)]);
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

describe('Laudos do CQ', () => {
  it('mostra a fila e os laudos emitidos', async () => {
    preparar();
    const f = TestBed.createComponent(Laudos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('ANA-2027-000001');
    expect(el.textContent).toContain('LAU-2027-000001');
  });

  it('emitir assina como aprovador e só então emite com a versão da fila', async () => {
    const banco = preparar();
    const f = TestBed.createComponent(Laudos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Emitir laudo');
    await esperar(f);
    expect(el.textContent).toContain('Pureza');
    clicar(el, 'Assinar e emitir');
    await esperar(f);
    const nomes = banco.chamadas.map((x) => x.nome);
    expect(nomes.indexOf('emitir_laudo')).toBeGreaterThan(nomes.indexOf('assinar_registro'));
    const ass = banco.chamadas.find((x) => x.nome === 'assinar_registro')?.args as Record<
      string,
      unknown
    >;
    expect(ass['p_significado']).toBe('aprovador');
    expect(ass['p_registro_id']).toBe('a1');
    const em = banco.chamadas.find((x) => x.nome === 'emitir_laudo')?.args as Record<
      string,
      unknown
    >;
    expect(em['p_versao']).toBe(4);
  });

  it('se a assinatura falha, não emite', async () => {
    const banco = preparar();
    banco.respostas['assinar_registro'] = [
      { ok: false, assinatura_id: null, mensagem: 'Senha incorreta.' },
    ];
    const f = TestBed.createComponent(Laudos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Emitir laudo');
    await esperar(f);
    clicar(el, 'Assinar e emitir');
    await esperar(f);
    expect(banco.chamadas.some((x) => x.nome === 'emitir_laudo')).toBe(false);
    expect(el.textContent).toContain('Senha incorreta.');
  });

  it('mostra o erro do banco quando a regra recusa', async () => {
    const banco = preparar();
    banco.erros['emitir_laudo'] =
      'Quem digitou ou concluiu os ensaios desta análise não pode emitir o laudo.';
    const f = TestBed.createComponent(Laudos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Emitir laudo');
    await esperar(f);
    clicar(el, 'Assinar e emitir');
    await esperar(f);
    expect(el.textContent).toContain('Não foi possível');
  });

  it('reabrir assina sobre a análise e manda a versão do laudo', async () => {
    const banco = preparar();
    const f = TestBed.createComponent(Laudos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Abrir');
    await esperar(f);
    expect(el.textContent).toContain('Reabrir o laudo');
    clicar(el, 'Assinar e reabrir');
    await esperar(f);
    const ass = banco.chamadas.find((x) => x.nome === 'assinar_registro')?.args as Record<
      string,
      unknown
    >;
    expect(ass['p_tabela']).toBe('analises');
    expect(ass['p_registro_id']).toBe('a1');
    const re = banco.chamadas.find((x) => x.nome === 'reabrir_laudo')?.args as Record<
      string,
      unknown
    >;
    expect(re['p_versao']).toBe(1);
  });

  it('quem só consulta não vê emitir nem reabrir', async () => {
    preparar();
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([
      permissao('qualidade.laudo', {
        incluir: false,
        alterar: false,
        imprimir: false,
        consultar_historico: false,
      }),
    ]);
    const f = TestBed.createComponent(Laudos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).not.toContain('Emitir laudo');
    expect(el.textContent).not.toContain('Exportar lista');
    clicar(el, 'Abrir');
    await esperar(f);
    expect(el.textContent).not.toContain('Reabrir o laudo');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const f = TestBed.createComponent(Laudos);
    await esperar(f);
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});

describe('Etiquetas do laudo', () => {
  it('registra a impressão antes de mostrar a etiqueta', async () => {
    const banco = preparar();
    const f = TestBed.createComponent(Etiquetas);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Imprimir');
    await esperar(f);
    clicar(el, 'Registrar e preparar');
    await esperar(f);
    const c = banco.chamadas.find((x) => x.nome === 'registrar_etiqueta')?.args as Record<
      string,
      unknown
    >;
    expect(c['p_laudo']).toBe('l1');
    expect(c['p_copias']).toBe(1);
    expect(el.textContent).toContain('APROVADO');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const f = TestBed.createComponent(Etiquetas);
    await esperar(f);
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
