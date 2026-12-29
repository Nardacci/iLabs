import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../testing/apoio';
import { ErroDoBanco } from '../compartilhado/dados/banco';
import { SessaoService } from '../compartilhado/sessao/sessao.service';
import { Notificacoes } from './notificacoes';

const AVISOS = [
  {
    tipo: 'registro_anvisa_a_vencer',
    tipo_rotulo: 'Registro na ANVISA',
    modulo: 'Material',
    referencia: 'm1',
    versao: '2027-01-12',
    mensagem: 'Registro ANVISA de «Dipirona» venceu em 01/01/2020.',
    link: 'cadastros/materiais',
    gravidade: 'critico',
    quando: '2020-01-01',
    lida: false,
    total: 2,
  },
  {
    tipo: 'parametro_nao_definido',
    tipo_rotulo: 'Parâmetro sem valor',
    modulo: 'Configuração',
    referencia: 'prazo_estorno_horas',
    versao: '0',
    mensagem: 'Defina «Prazo para estornar» em Configuração.',
    link: 'configuracao',
    gravidade: 'atencao',
    quando: null,
    lida: false,
    total: 2,
  },
];

function preparar(avisos: unknown[] = AVISOS) {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const banco = comBancoFalso();
  banco.respostas['minhas_notificacoes'] = avisos;
  banco.respostas['marcar_notificacao_lida'] = null;
  banco.respostas['marcar_notificacoes_lidas'] = 2;
  banco.respostas['contar_notificacoes'] = [{ nao_lidas: 0, pendencias: 2, criticas: 1 }];
  (
    TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
  )._permissoes.set([permissao('cadastros.materiais'), permissao('cadastros.parametros')]);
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
  const f = TestBed.createComponent(Notificacoes);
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

describe('Central de Notificações', () => {
  it('lista os avisos com gravidade, mensagem e módulo', async () => {
    preparar();
    const { el } = await abrir();
    const linhas = el.querySelectorAll('.aviso');
    expect(linhas.length).toBe(2);
    expect(linhas[0]?.textContent).toContain('Crítico');
    expect(linhas[0]?.textContent).toContain('venceu em 01/01/2020');
    expect(linhas[1]?.textContent).toContain('Configuração');
  });

  it('o atalho "Ir para" só aparece para quem tem acesso à tela de origem', async () => {
    preparar();
    const { el } = await abrir();
    const atalhos = [...el.querySelectorAll('a.btn')].map((a) => a.getAttribute('href'));
    expect(atalhos).toContain('/cadastros/materiais');
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([permissao('cadastros.parametros')]);
    const outra = await abrir();
    expect([...outra.el.querySelectorAll('a.btn')].map((a) => a.getAttribute('href'))).toEqual([
      '/configuracao',
    ]);
  });

  it('marcar como lido chama o banco com o aviso e a versão, e recarrega', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Marcar como lido');
    await esperar(f);
    const chamada = banco.chamadas.find((c) => c.nome === 'marcar_notificacao_lida');
    expect(chamada?.args).toEqual({
      p_tipo: 'registro_anvisa_a_vencer',
      p_referencia: 'm1',
      p_versao: '2027-01-12',
    });
    expect(banco.chamadas.filter((c) => c.nome === 'minhas_notificacoes').length).toBeGreaterThan(
      1,
    );
  });

  it('marcar todos chama a função do banco', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Marcar todos como lidos');
    await esperar(f);
    expect(banco.chamadas.some((c) => c.nome === 'marcar_notificacoes_lidas')).toBe(true);
  });

  it('o modo Pendências pede ao banco todas as pendências e esconde o "Marcar todos"', async () => {
    const banco = preparar();
    const { f, el } = await abrir();
    clicar(el, 'Pendências');
    await esperar(f);
    const ultima = [...banco.chamadas].reverse().find((c) => c.nome === 'minhas_notificacoes')
      ?.args as Record<string, unknown>;
    expect(ultima['p_modo']).toBe('pendencias');
    expect(el.textContent).toContain('só sai daqui quando o problema é resolvido');
    const todos = [...el.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('Marcar todos'),
    );
    expect(todos?.disabled).toBe(true);
  });

  it('sem avisos, diz que está tudo em dia', async () => {
    preparar([]);
    const { el } = await abrir();
    expect(el.textContent).toContain('Nenhum aviso. Tudo em dia.');
  });

  it('mostra a recusa do banco em português', async () => {
    const banco = preparar();
    vi.spyOn(banco, 'rpc').mockRejectedValue(
      new ErroDoBanco('Aviso não encontrado ou sem permissão.'),
    );
    const { el } = await abrir();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('sem permissão');
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir();
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
