import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ConsultaService } from '../compartilhado/dados/consulta';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { AlmoxarifadoGrupos } from './almoxarifado-grupos';
import { AlmoxarifadosAbas } from './almoxarifados-abas';

const TODAS = { incluir: true, alterar: true, imprimir: true, consultar_historico: true };

function preparar(alterar = true) {
  const banco = comBancoFalso();
  banco.respostas['grupos_do_almoxarifado'] = [
    { grupo_id: 'g1', codigo: 'QUA', nome: 'Qualidade', situacao: 'ativo', membros: 3 },
    { grupo_id: 'g2', codigo: 'ANT', nome: 'Antigo', situacao: 'inativo', membros: 0 },
  ];
  banco.respostas['grupos_para_ligar'] = [
    { id: 'g1', codigo: 'QUA', nome: 'Qualidade' },
    { id: 'g3', codigo: 'PRO', nome: 'Produção' },
  ];
  TestBed.overrideProvider(ConsultaService, {
    useValue: {
      linhas: vi.fn(() =>
        Promise.resolve([
          { id: 'a1', codigo: 'AL-01', nome: 'Geral', situacao: 'ativo' },
          { id: 'a2', codigo: 'AL-02', nome: 'Velho', situacao: 'inativo' },
        ]),
      ),
    },
  });
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([permissao('cadastros.almoxarifados', alterar ? TODAS : {})]);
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

function escolher(el: HTMLElement, valor: string): void {
  const sel = el.querySelector('select');
  if (!sel) throw new Error('Lista não encontrada');
  sel.value = valor;
  sel.dispatchEvent(new Event('change'));
}

describe('Grupos que enxergam o almoxarifado', () => {
  it('lista só almoxarifados ativos e, ao escolher um, mostra os grupos ligados', async () => {
    const banco = preparar();
    const f = TestBed.createComponent(AlmoxarifadoGrupos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('select')?.textContent).toContain('AL-01');
    expect(el.querySelector('select')?.textContent).not.toContain('AL-02');
    escolher(el, 'a1');
    await esperar(f);
    expect(banco.chamadas.some((x) => x.nome === 'grupos_do_almoxarifado')).toBe(true);
    expect(el.textContent).toContain('Qualidade');
    expect(el.textContent).toContain('Desligado');
  });

  it('ligar manda almoxarifado, grupo e motivo para o banco', async () => {
    const banco = preparar();
    const f = TestBed.createComponent(AlmoxarifadoGrupos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    escolher(el, 'a1');
    await esperar(f);
    const selects = el.querySelectorAll('select');
    const grupo = selects[1]!;
    grupo.value = 'g3';
    grupo.dispatchEvent(new Event('change'));
    const motivo = [...el.querySelectorAll('input')].pop()!;
    motivo.value = 'A produção também enxerga';
    motivo.dispatchEvent(new Event('input'));
    [...el.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === 'Ligar grupo')
      ?.click();
    await esperar(f);
    const c = banco.chamadas.find((x) => x.nome === 'ligar_grupo_almoxarifado')?.args as Record<
      string,
      unknown
    >;
    expect(c['p_almoxarifado']).toBe('a1');
    expect(c['p_grupo']).toBe('g3');
    expect(c['p_motivo']).toBe('A produção também enxerga');
  });

  it('desligar abre a tela cheia, exige o motivo no banco e mostra a recusa', async () => {
    const banco = preparar();
    banco.erros['desligar_grupo_almoxarifado'] =
      'Este é o último grupo e o almoxarifado tem saldo.';
    const f = TestBed.createComponent(AlmoxarifadoGrupos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    escolher(el, 'a1');
    await esperar(f);
    [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Desligar')?.click();
    await esperar(f);
    expect(el.textContent).toContain('Desligar o grupo Qualidade');
    [...el.querySelectorAll('button')]
      .filter((b) => b.textContent?.trim() === 'Desligar')
      .pop()
      ?.click();
    await esperar(f);
    expect(el.textContent).toContain('Não foi possível');
  });

  it('quem só consulta não vê ligar nem desligar', async () => {
    preparar(false);
    const f = TestBed.createComponent(AlmoxarifadoGrupos);
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    escolher(el, 'a1');
    await esperar(f);
    expect(el.textContent).not.toContain('Ligar um grupo');
    expect(
      [...el.querySelectorAll('button')].some((b) => b.textContent?.trim() === 'Desligar'),
    ).toBe(false);
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const f = TestBed.createComponent(AlmoxarifadoGrupos);
    await esperar(f);
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});

describe('Almoxarifados numa tela só', () => {
  it('mostra as três abas e abre a de grupos pelo endereço', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    preparar();
    const f = TestBed.createComponent(AlmoxarifadosAbas);
    f.componentRef.setInput('secao', 'grupos');
    await esperar(f);
    const el = f.nativeElement as HTMLElement;
    const abas = [...el.querySelectorAll('[role="tab"]')].map((a) => a.textContent?.trim());
    expect(abas).toEqual(['Dados do almoxarifado', 'Locais de armazenagem', 'Grupos que enxergam']);
    expect(el.querySelector('[aria-selected="true"]')?.textContent).toContain(
      'Grupos que enxergam',
    );
    expect(el.textContent).toContain('Grupos que enxergam o almoxarifado');
  });
});
