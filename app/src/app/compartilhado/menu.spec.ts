import { TestBed } from '@angular/core/testing';
import { rotasInternas } from '../app.rotas-internas';
import { guardaPermissao } from './guardas/guardas';
import { CADASTROS_DO_ESTOQUE, ESTOQUE_NO_MENU, menuDasRotas } from './menu';
import { SessaoService } from './sessao/sessao.service';
import { comBancoFalso, permissao } from '../../testing/apoio';

describe('menu por permissão e guarda de rota (mesmo resultado)', () => {
  const itensVisiveis = (pode: (f: string | undefined) => boolean): string[] =>
    menuDasRotas(rotasInternas, pode).flatMap((g) => g.itens.map((i) => i.rota));

  it('sem nenhuma permissão só aparecem as telas livres (início, central de notificações e minha segurança)', () => {
    expect(itensVisiveis(() => false)).toEqual([]);
    expect(itensVisiveis((f) => f === undefined)).toEqual([
      '/inicio',
      '/notificacoes',
      '/seguranca',
      '/estudo/roadmap',
    ]);
  });

  it('o menu segue a ordem do produto: Início direto e os grupos sem tela como "em breve"', () => {
    const menu = menuDasRotas(rotasInternas, () => true).filter((g) => g.lateral !== false);
    expect(menu.map((g) => g.grupo)).toEqual([
      'Início',
      'Governança de Acesso',
      'Governança Organizacional',
      'Estrutura Física',
      'Cadastros Corporativos',
      'Cadastros Farmacêuticos',
      'Cadastros do Estoque',
      'Qualidade',
      'Tabelas Compartilhadas',
      'Avaliação do sistema',
      'Central de Notificações',
      'Configuração da Plataforma',
    ]);
    expect(menu[0]).toMatchObject({ direto: true, itens: [{ rota: '/inicio' }] });
    expect(menu.filter((g) => g.emBreve).map((g) => g.grupo)).toEqual([
      'Central de Notificações',
      'Configuração da Plataforma',
    ]);
    expect(menu.find((g) => g.grupo === 'Tabelas Compartilhadas')?.itens[0]?.rota).toBe(
      '/cadastros/composicoes',
    );
  });

  it('o menu do Estoque está esvaziado (as telas voltam uma a uma) e só mostra o que está liberado', () => {
    const todas = menuDasRotas(rotasInternas, () => true);
    expect(todas.find((g) => g.grupo === 'Estoque')).toBeUndefined();
    expect(ESTOQUE_NO_MENU.size).toBe(0);
    const cadastros = todas.find((g) => g.grupo === 'Cadastros do Estoque');
    expect(cadastros?.atalhos).toBe(true);
    expect(cadastros?.itens.map((i) => i.rota)).toEqual(CADASTROS_DO_ESTOQUE.map((c) => `/${c}`));
    expect(cadastros?.itens[0]?.rotulo).toBe('Almoxarifados');
  });

  it('a segurança da conta fica fora do menu lateral, mas continua na pesquisa', () => {
    const grupo = menuDasRotas(rotasInternas, () => true).find((g) => g.grupo === 'Minha conta');
    expect(grupo?.lateral).toBe(false);
    expect(grupo?.itens.map((i) => i.rota)).toEqual(['/notificacoes', '/seguranca']);
  });

  it('a Base de conhecimento fica fora do menu lateral (abre pelo botão flutuante), mas continua na pesquisa de telas', () => {
    const grupo = menuDasRotas(rotasInternas, () => true).find(
      (g) => g.grupo === 'Base de conhecimento',
    );
    expect(grupo?.lateral).toBe(false);
    expect(grupo?.itens.map((i) => i.rota).sort()).toEqual([
      '/base-conhecimento/buscar',
      '/base-conhecimento/documentos',
    ]);
    const lateral = menuDasRotas(rotasInternas, () => true).filter((g) => g.lateral !== false);
    expect(lateral.some((g) => g.grupo === 'Base de conhecimento')).toBe(false);
  });

  it('grupo com telas que a pessoa não pode abrir some; só o grupo sem tela nenhuma vira "em breve"', () => {
    const menu = menuDasRotas(rotasInternas, (f) => f === undefined);
    expect(menu.find((g) => g.grupo === 'Governança de Acesso')).toBeUndefined();
    expect(menu.find((g) => g.grupo === 'Configuração da Plataforma')?.emBreve).toBe(true);
  });

  it('cada tela aparece só para quem tem a função do banco', () => {
    const rotas = itensVisiveis((f) => f === undefined || f === 'acesso.usuarios');
    expect(rotas).toContain('/usuarios');
    expect(rotas).not.toContain('/perfis');
  });

  it('a guarda usa o resultado de minhas_permissoes e decide igual ao menu', () => {
    comBancoFalso();
    const sessao = TestBed.inject(SessaoService);
    (sessao as unknown as { _permissoes: { set: (p: unknown) => void } })._permissoes.set([
      permissao('acesso.usuarios'),
    ]);
    for (const rota of rotasInternas) {
      const dados = rota.data as { funcao?: string } | undefined;
      if (!dados?.funcao || !rota.canActivate) continue;
      const noMenu = itensVisiveis((f) => sessao.pode(f)).includes(`/${rota.path}`);
      const naGuarda = TestBed.runInInjectionContext(() =>
        guardaPermissao({ data: dados } as never, {} as never),
      );
      expect(naGuarda === true, `rota ${rota.path}`).toBe(noMenu);
    }
  });
});
