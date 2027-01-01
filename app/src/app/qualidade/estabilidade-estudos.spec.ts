import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { EstabilidadeEstudos } from './estabilidade-estudos';

const TODAS = { incluir: true, alterar: true, imprimir: true, consultar_historico: true };
const ESTUDO = {
  id: 'e1',
  numero: 'EST-2027-000001',
  situacao: 'em_andamento',
  versao: 5,
  lote: 'L-100',
  material: 'PA-01 · Comprimido',
  protocolo: 'PEB-000001 v1',
  tipo_estudo: 'acelerado',
  data_inicio: '2027-01-01',
  tempos: 3,
  concluidos: 0,
  proxima_data: '2027-01-31',
};
function ficha(situacaoTempo: string, situacaoEstudo = 'em_andamento') {
  return {
    estudo: {
      ...ESTUDO,
      situacao: situacaoEstudo,
      condicao: '40 °C / 75 % UR',
      conclusao: null,
      resultado_final: null,
    },
    tempos: [
      {
        id: 't1',
        ordem: 1,
        dias: 30,
        data_prevista: '2027-01-31',
        situacao: situacaoTempo,
        resultados:
          situacaoTempo === 'pendente'
            ? []
            : [
                {
                  id: 'r1',
                  ordem: 1,
                  ensaio: 'Teor',
                  tipo_resultado: 'faixa',
                  minimo: 90,
                  maximo: 110,
                  resultado_num: null,
                  resultado_conforme: null,
                  classificacao: null,
                },
              ],
      },
    ],
  };
}

function preparar(situacaoTempo = 'pendente', situacaoEstudo = 'em_andamento') {
  const banco = comBancoFalso();
  banco.respostas['listar_estudos'] = [ESTUDO];
  banco.respostas['detalhe_do_estudo'] = ficha(situacaoTempo, situacaoEstudo);
  banco.respostas['historico_da_estabilidade'] = [];
  banco.respostas['assinar_registro'] = [{ ok: true, assinatura_id: 1, mensagem: null }];
  banco.respostas['registrar_resultado_tempo'] = 'fora';
  banco.respostas['concluir_tempo'] = 'conforme';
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

describe('Estudos de estabilidade', () => {
  it('lista os estudos com o andamento', async () => {
    preparar();
    const f = TestBed.createComponent(EstabilidadeEstudos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('EST-2027-000001');
    expect(el.textContent).toContain('0 de 3');
  });

  it('gerar coleta manda a versão do estudo e o tempo', async () => {
    const banco = preparar('pendente');
    const f = TestBed.createComponent(EstabilidadeEstudos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Abrir', 1);
    await esperar(f);
    clicar(el, 'Gerar coleta');
    await esperar(f);
    clicar(el, 'Confirmar');
    await esperar(f);
    const a = banco.chamadas.find((x) => x.nome === 'gerar_tempo')?.args as Record<string, unknown>;
    expect(a['p_estudo']).toBe('e1');
    expect(a['p_versao']).toBe(5);
    expect(a['p_tempo']).toBe('t1');
  });

  it('o resultado digitado vai para o banco, que diz se está dentro ou fora', async () => {
    const banco = preparar('em_andamento');
    const f = TestBed.createComponent(EstabilidadeEstudos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Abrir', 1);
    await esperar(f);
    const rotulo = [...el.querySelectorAll('label')].find((l) =>
      (l.textContent ?? '').includes('Resultado de Teor'),
    );
    const campo = el.querySelector<HTMLInputElement>(`#${rotulo?.getAttribute('for')}`)!;
    campo.value = '85';
    campo.dispatchEvent(new Event('input'));
    clicar(el, 'Gravar');
    await esperar(f);
    const a = banco.chamadas.find((x) => x.nome === 'registrar_resultado_tempo')?.args as Record<
      string,
      unknown
    >;
    expect(a['p_resultado']).toBe('r1');
    expect(a['p_valor']).toBe('85');
    expect(el.textContent).toContain('fora da especificação');
  });

  it('concluir o tempo assina antes', async () => {
    const banco = preparar('em_andamento');
    const f = TestBed.createComponent(EstabilidadeEstudos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Abrir', 1);
    await esperar(f);
    clicar(el, 'Concluir tempo');
    await esperar(f);
    clicar(el, 'Assinar e confirmar');
    await esperar(f);
    const nomes = banco.chamadas.map((x) => x.nome);
    expect(nomes.indexOf('concluir_tempo')).toBeGreaterThan(nomes.indexOf('assinar_registro'));
    const ass = banco.chamadas.find((x) => x.nome === 'assinar_registro')?.args as Record<
      string,
      unknown
    >;
    expect(ass['p_tabela']).toBe('estudos_estabilidade');
    expect(ass['p_registro_id']).toBe('e1');
  });

  it('se a assinatura falha, não conclui', async () => {
    const banco = preparar('em_andamento');
    banco.respostas['assinar_registro'] = [
      { ok: false, assinatura_id: null, mensagem: 'Senha incorreta.' },
    ];
    const f = TestBed.createComponent(EstabilidadeEstudos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Abrir', 1);
    await esperar(f);
    clicar(el, 'Concluir tempo');
    await esperar(f);
    clicar(el, 'Assinar e confirmar');
    await esperar(f);
    expect(banco.chamadas.some((x) => x.nome === 'concluir_tempo')).toBe(false);
    expect(el.textContent).toContain('Senha incorreta.');
  });

  it('estudo retido oferece liberar com investigação', async () => {
    preparar('fora_especificacao', 'retido');
    const f = TestBed.createComponent(EstabilidadeEstudos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    clicar(el, 'Abrir', 1);
    await esperar(f);
    expect(el.textContent).toContain('Liberar estudo retido');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const f = TestBed.createComponent(EstabilidadeEstudos);
    await esperar(f);
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
