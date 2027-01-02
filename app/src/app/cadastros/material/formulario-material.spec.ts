import { TestBed } from '@angular/core/testing';
import { comBancoFalso, permissao, violacoesDeAcessibilidade } from '../../../testing/apoio';
import { ErroDoBanco } from '../../compartilhado/dados/banco';
import { ConsultaService } from '../../compartilhado/dados/consulta';
import { SessaoService } from '../../compartilhado/sessao/sessao.service';
import { FormularioMaterial } from './formulario-material';

const REGISTRO = {
  id: 'm1',
  codigo: 'MP-001',
  descricao: 'Dipirona sódica',
  tipo: 'insumo_ativo',
  unidade_id: 'u1',
  classificacao_id: null,
  ncm: null,
  controla_lote: true,
  controla_validade: true,
  exige_analise: true,
  prazo_reteste_dias: null,
  controla_destruicao: false,
  exige_teor: false,
  exige_umidade: false,
  exige_amostra_retencao: false,
  exige_amostra_referencia: false,
  exige_estudo_estabilidade: false,
  controle_anvisa: false,
  controle_policia_federal: false,
  controle_exercito: false,
  substancia_controlada: false,
  condicao_armazenagem_id: null,
  refrigerado: false,
  estoque_minimo: null,
  estoque_maximo: null,
  almoxarifado_padrao_id: null,
  exige_fornecedor_aprovado: true,
  exige_fabricante: false,
  situacao: 'ativo',
};

function preparar() {
  const banco = comBancoFalso();
  banco.respostas['salvar_material'] = 'novo-id';
  const consulta = {
    linhas: vi.fn((tabela: string) =>
      Promise.resolve(
        tabela === 'unidades_medida'
          ? [{ id: 'u1', sigla: 'kg' }]
          : tabela === 'materiais'
            ? [
                {
                  id: 'm1',
                  codigo: 'IA-1',
                  descricao: 'Ativo',
                  tipo: 'insumo_ativo',
                  unidade_id: 'u1',
                },
              ]
            : tabela === 'materiais_insumo'
              ? [{ dcb: 'Dipirona', importado: false }]
              : tabela === 'materiais_fornecedores'
                ? [
                    {
                      id: 'f1',
                      pessoa_juridica_id: 'p1',
                      papel: 'fornecedor',
                      codigo_no_fornecedor: 'ALF-1',
                    },
                  ]
                : tabela === 'pessoas_juridicas'
                  ? [{ id: 'p1', razao_social: 'Alfa Química', tipos: ['fornecedor'] }]
                  : [],
      ),
    ),
  };
  TestBed.overrideProvider(ConsultaService, { useValue: consulta });
  return { banco, consulta };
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

async function abrir(registro: Record<string, unknown> | null = null) {
  const aoSalvar = vi.fn();
  const aoCancelar = vi.fn();
  const f = TestBed.createComponent(FormularioMaterial);
  f.componentRef.setInput('registro', registro);
  f.componentRef.setInput('aoSalvar', aoSalvar);
  f.componentRef.setInput('aoCancelar', aoCancelar);
  await esperar(f);
  return { f, el: f.nativeElement as HTMLElement, aoSalvar, aoCancelar };
}

function campo(el: HTMLElement, rotulo: string): HTMLInputElement {
  const r = [...el.querySelectorAll('label')].find(
    (l) => (l.textContent ?? '').replace(/\s*\*\s*$/, '').trim() === rotulo,
  );
  const alvo = el.querySelector<HTMLInputElement>(`#${r?.getAttribute('for') ?? ''}`);
  if (!alvo) throw new Error(`Campo não encontrado: ${rotulo}`);
  return alvo;
}

function digitar(el: HTMLElement, rotulo: string, valor: string): void {
  const c = campo(el, rotulo);
  c.value = valor;
  c.dispatchEvent(new Event(c.tagName === 'SELECT' ? 'change' : 'input'));
}

function clicar(el: HTMLElement, texto: string): void {
  const botao = [...el.querySelectorAll('button')].find((b) =>
    (b.textContent ?? '').trim().startsWith(texto),
  );
  if (!botao) throw new Error(`Botão não encontrado: ${texto}`);
  botao.click();
}

function abas(el: HTMLElement): string[] {
  return [...el.querySelectorAll('[role="tab"]')].map((a) => (a.textContent ?? '').trim());
}

describe('formulário do Material', () => {
  it('mostra a aba Medicamento sempre e troca o nome quando o tipo tem outros dados', async () => {
    preparar();
    const { f, el } = await abrir();
    expect(abas(el)).toEqual([
      'Geral',
      'Controles',
      'Fórmula',
      'Estrutura',
      'Armazenagem',
      'Medicamento',
      'Fornecedores',
      'Códigos externos',
    ]);
    clicar(el, 'Medicamento');
    await esperar(f);
    expect(el.textContent).toContain('só são gravados quando o tipo do produto é Produto acabado');
    clicar(el, 'Geral');
    await esperar(f);
    digitar(el, 'Tipo', 'produto_acabado');
    await esperar(f);
    expect(abas(el)).toContain('Medicamento');
    digitar(el, 'Tipo', 'insumo_ativo');
    await esperar(f);
    expect(abas(el)).toContain('Medicamento');
    expect(abas(el)).toContain('Insumo farmacêutico');
    clicar(el, 'Medicamento');
    await esperar(f);
    expect(el.querySelectorAll('il-campo').length).toBeGreaterThan(3);
    clicar(el, 'Geral');
    await esperar(f);
    digitar(el, 'Tipo', 'embalagem_primaria');
    await esperar(f);
    expect(abas(el)).toContain('Medicamento');
    expect(abas(el)).toContain('Embalagem');
    digitar(el, 'Tipo', 'material_apoio');
    await esperar(f);
    expect(abas(el)).toEqual([
      'Geral',
      'Controles',
      'Fórmula',
      'Estrutura',
      'Armazenagem',
      'Medicamento',
      'Fornecedores',
      'Códigos externos',
    ]);
  });

  it('na inclusão envia material, dados do tipo e fornecedores numa chamada só', async () => {
    const { banco } = preparar();
    const { f, el, aoSalvar } = await abrir();
    digitar(el, 'Código', 'MP-100');
    digitar(el, 'Descrição', ' Lactose ');
    digitar(el, 'Tipo', 'insumo_ativo');
    digitar(el, 'Unidade de medida', 'u1');
    await esperar(f);
    clicar(el, 'Insumo farmacêutico');
    await esperar(f);
    digitar(el, 'DCB (nome oficial da substância)', 'Lactose');
    clicar(el, 'Fornecedores');
    await esperar(f);
    clicar(el, 'Acrescentar fornecedor ou fabricante');
    await esperar(f);
    digitar(el, 'Pessoa jurídica', 'p1');
    clicar(el, 'Salvar');
    await esperar(f);
    const args = banco.chamadas.find((c) => c.nome === 'salvar_material')?.args as Record<
      string,
      unknown
    >;
    expect(args['p_id']).toBeNull();
    expect(args['p_motivo']).toBeNull();
    expect(args['p_dados']).toMatchObject({
      codigo: 'MP-100',
      descricao: 'Lactose',
      tipo: 'insumo_ativo',
      unidade_id: 'u1',
      ncm: null,
      controla_lote: true,
      controle_anvisa: false,
    });
    expect(args['p_extensao']).toMatchObject({ dcb: 'Lactose' });
    expect(args['p_fornecedores']).toEqual([
      expect.objectContaining({ pessoa_juridica_id: 'p1', papel: 'fornecedor' }),
    ]);
    expect(aoSalvar).toHaveBeenCalledWith({ id: 'novo-id', alteracao: false });
  });

  it('mostra a recusa do banco em português, sem fechar', async () => {
    const { banco } = preparar();
    vi.spyOn(banco, 'rpc').mockRejectedValue(
      new ErroDoBanco('O insumo ativo precisa da DCB (nome oficial da substância).'),
    );
    const { f, el, aoSalvar } = await abrir();
    digitar(el, 'Código', 'MP-1');
    clicar(el, 'Salvar');
    await esperar(f);
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('precisa da DCB');
    expect(aoSalvar).not.toHaveBeenCalled();
  });

  it('na alteração carrega o que está gravado e só salva com motivo', async () => {
    const { banco } = preparar();
    const { f, el, aoSalvar } = await abrir(REGISTRO);
    expect(campo(el, 'Descrição').value).toBe('Dipirona sódica');
    clicar(el, 'Salvar');
    await esperar(f);
    expect(el.textContent).toContain('Nada mudou');
    digitar(el, 'Descrição', 'Dipirona sódica monoidratada');
    clicar(el, 'Salvar');
    await esperar(f);
    expect(document.body.textContent).toContain('Descrição mudou');
    const motivo = document.querySelector<HTMLTextAreaElement>('il-janela textarea');
    expect(motivo).not.toBeNull();
    clicar(document.body, 'Confirmar e salvar');
    await esperar(f);
    expect(banco.chamadas.some((c) => c.nome === 'salvar_material')).toBe(false);
    motivo!.value = 'Nome completo da substância';
    motivo!.dispatchEvent(new Event('input'));
    clicar(document.body, 'Confirmar e salvar');
    await esperar(f);
    const args = banco.chamadas.find((c) => c.nome === 'salvar_material')?.args as Record<
      string,
      unknown
    >;
    expect(args['p_id']).toBe('m1');
    expect(args['p_motivo']).toBe('Nome completo da substância');
    expect(aoSalvar).toHaveBeenCalledWith({ id: 'novo-id', alteracao: true });
  });

  it('no produto acabado usa as listas de apoio, escolhas múltiplas, validade e faixa etária', async () => {
    const { banco } = preparar();
    banco.respostas['valores_ativos_da_lista'] = [
      { id: 'v1', codigo: 'A', nome: 'Valor 1', ativo: true },
      { id: 'v2', codigo: 'B', nome: 'Valor 2', ativo: true },
    ];
    const { f, el } = await abrir();
    digitar(el, 'Código', 'PA-100');
    digitar(el, 'Descrição', 'Comprimido teste');
    digitar(el, 'Tipo', 'produto_acabado');
    digitar(el, 'Unidade de medida', 'u1');
    await esperar(f);
    clicar(el, 'Medicamento');
    await esperar(f);
    digitar(el, 'Classe terapêutica', 'v1');
    digitar(el, 'Forma farmacêutica', 'v2');
    digitar(el, 'Validade do produto', '24');
    digitar(el, 'Unidade da validade', 'meses');
    digitar(el, 'Idade mínima (anos)', '12');
    const caixas = [...el.querySelectorAll<HTMLInputElement>('fieldset input[type="checkbox"]')];
    expect(caixas.length).toBeGreaterThanOrEqual(4); // destinação e cuidados, dois valores cada
    caixas[0]?.click();
    caixas[1]?.click();
    await esperar(f);
    clicar(el, 'Salvar');
    await esperar(f);
    const args = banco.chamadas.find((c) => c.nome === 'salvar_material')?.args as Record<
      string,
      unknown
    >;
    expect(args['p_extensao']).toMatchObject({
      classe_terapeutica_id: 'v1',
      forma_farmaceutica_id: 'v2',
      validade_produto_valor: 24,
      validade_produto_unidade: 'meses',
      idade_minima_anos: 12,
      destinacoes: ['v1', 'v2'],
      cuidados_conservacao: [],
      data_registro: null,
      via_administracao_id: null,
    });
  });

  it('no produto já gravado mostra a aba Estrutura e fórmula e explica quando ela ainda não está liberada', async () => {
    preparar();
    const { f: f0, el } = await abrir({ ...REGISTRO, tipo: 'produto_acabado' });
    expect(abas(el)).toContain('Estrutura e fórmula');
    clicar(el, 'Estrutura e fórmula');
    await esperar(f0);
    expect(el.textContent).toContain('Seu perfil não tem acesso à estrutura e fórmula');
    TestBed.resetTestingModule();
    preparar();
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([
      permissao('principal.composicao', {
        incluir: true,
        alterar: true,
        imprimir: true,
        consultar_historico: true,
      }),
    ]);
    const comPermissao = await abrir({ ...REGISTRO, tipo: 'produto_acabado' });
    expect(abas(comPermissao.el)).toContain('Estrutura e fórmula');
    const semTipo = await abrir();
    expect(abas(semTipo.el)).toEqual(expect.arrayContaining(['Fórmula', 'Estrutura']));
    expect(abas(semTipo.el)).not.toContain('Estrutura e fórmula');
    clicar(semTipo.el, 'Fórmula');
    await esperar(semTipo.f);
    expect(semTipo.el.textContent).toContain('Informe o que há em uma unidade do produto');
    expect(semTipo.el.textContent).toContain('Incluir na fórmula');
    clicar(semTipo.el, 'Estrutura');
    await esperar(semTipo.f);
    expect(semTipo.el.textContent).toContain('Informe quanto de cada item');
    expect(semTipo.el.textContent).toContain('Incluir item');
    const insumo = await abrir({ ...REGISTRO, tipo: 'insumo_ativo' });
    clicar(insumo.el, 'Estrutura e fórmula');
    await esperar(insumo.f);
    expect(insumo.el.textContent).toContain('Este tipo de produto não tem estrutura e fórmula');
  });

  it('no produto novo a fórmula e a estrutura usam uma lista só de itens e seguem junto com o produto', async () => {
    const { banco } = preparar();
    const { f, el } = await abrir();
    digitar(el, 'Código', 'PI-1');
    digitar(el, 'Descrição', 'Granel');
    digitar(el, 'Tipo', 'produto_intermediario');
    digitar(el, 'Unidade de medida', 'u1');
    clicar(el, 'Fórmula');
    await esperar(f);
    expect(el.textContent).toContain('Produto: PI-1 · Granel');
    digitar(el, 'Código do item', 'ia');
    await esperar(f);
    digitar(el, 'Descrição do item', 'zzz');
    await esperar(f);
    expect(el.textContent).toContain('Nenhum item encontrado');
    digitar(el, 'Descrição do item', 'ati');
    await esperar(f);
    clicar(el, 'Usar');
    await esperar(f);
    expect(campo(el, 'Código do item').value).toBe('IA-1');
    expect(el.textContent).toContain('Substância ativa');
    clicar(el, 'Incluir na fórmula');
    await esperar(f);
    expect(el.textContent).toContain('Informe o percentual do item');
    digitar(el, 'Percentual (%)', '100');
    clicar(el, 'Incluir na fórmula');
    await esperar(f);
    expect(el.textContent).toContain('Informe a concentração e a unidade');
    digitar(el, 'Concentração', '500');
    digitar(el, 'Unidade da concentração', 'u1');
    clicar(el, 'Incluir na fórmula');
    await esperar(f);
    expect(el.querySelector('table')?.textContent).toContain('IA-1 · Ativo');
    expect(el.querySelector('table')?.textContent).toContain('500 kg');
    expect(el.textContent).toContain('Soma dos percentuais: 100 %');
    // sem a quantidade na estrutura, a gravação é barrada com aviso
    clicar(el, 'Salvar');
    await esperar(f);
    expect(el.textContent).toContain('Informe a quantidade dos itens da fórmula na aba Estrutura');
    expect(banco.chamadas.some((c) => c.nome === 'salvar_material')).toBe(false);
    expect(el.textContent).toContain('Nenhum item incluído ainda.');
    digitar(el, 'Código do item', 'ia');
    await esperar(f);
    clicar(el, 'Usar');
    await esperar(f);
    digitar(el, 'Quantidade do item', '100');
    clicar(el, 'Incluir item');
    await esperar(f);
    expect(el.textContent).toContain('Informe a quantidade do item, a quantidade-base');
    digitar(el, 'Quantidade-base do produto', '1000');
    digitar(el, 'Rendimento mínimo (%)', '95');
    digitar(el, 'Rendimento máximo (%)', '105');
    clicar(el, 'Incluir item');
    await esperar(f);
    expect(campo(el, 'Quantidade-base do produto').value).toBe('1000');
    expect(el.querySelector('table')?.textContent).toContain('100 kg');
    clicar(el, 'Salvar');
    await esperar(f);
    const args = banco.chamadas.find((c) => c.nome === 'salvar_material')?.args as Record<
      string,
      unknown
    >;
    expect(args['p_dados']).toMatchObject({
      estrutura: {
        quantidade_base: 1000,
        rendimento_min: 95,
        rendimento_max: 105,
        itens: [
          {
            item: 'm1',
            quantidade: 100,
            perda: null,
            concentracao: 500,
            concentracao_unidade: 'u1',
            percentual: 100,
            parte: 'nucleo',
          },
        ],
      },
    });
  });

  it('envia os dados do Item, os almoxarifados permitidos e os códigos externos junto', async () => {
    const { banco } = preparar();
    const { f, el } = await abrir();
    digitar(el, 'Código', 'MP-200');
    digitar(el, 'Descrição', 'Talco');
    digitar(el, 'Tipo', 'excipiente');
    digitar(el, 'Unidade de medida', 'u1');
    digitar(el, 'GTIN (código de barras)', '7891000100103');
    clicar(el, 'Armazenagem');
    await esperar(f);
    digitar(el, 'Peso (kg)', '25,5');
    digitar(el, 'Empilhamento máximo (volumes)', '3');
    clicar(el, 'Códigos externos');
    await esperar(f);
    clicar(el, 'Acrescentar código externo');
    await esperar(f);
    digitar(el, 'Sistema', 'ERP antigo');
    digitar(el, 'Código', 'X-100');
    clicar(el, 'Salvar');
    await esperar(f);
    const args = banco.chamadas.find((c) => c.nome === 'salvar_material')?.args as Record<
      string,
      unknown
    >;
    expect(args['p_dados']).toMatchObject({
      gtin: '7891000100103',
      peso_kg: 25.5,
      empilhamento_max: 3,
      altura_cm: null,
      tipo_substancia_id: null,
      almoxarifados_permitidos: [],
      codigos_externos: [{ sistema: 'ERP antigo', codigo: 'X-100' }],
    });
  });

  it('mostra as pendências do produto e a origem da cópia', async () => {
    const { banco } = preparar();
    banco.respostas['pendencias_do_produto'] = {
      bloqueiam: ['registro na ANVISA e validade do registro'],
      avisos: ['Sem composição vigente: cadastre a fórmula e leve à aprovação.'],
      origem: { id: 'o1', codigo: 'PA-1', descricao: 'Produto de origem' },
    };
    const { el } = await abrir(REGISTRO);
    expect(el.textContent).toContain('Para ativar este produto faltam');
    expect(el.textContent).toContain('registro na ANVISA e validade do registro');
    expect(el.textContent).toContain('Sem composição vigente');
    expect(el.textContent).toContain('duplicado de PA-1');
  });

  it('duplica o produto pedindo o código e a descrição novos', async () => {
    const { banco } = preparar();
    banco.respostas['duplicar_material'] = 'copia-id';
    TestBed.inject(SessaoService);
    (
      TestBed.inject(SessaoService) as unknown as { _permissoes: { set: (p: unknown) => void } }
    )._permissoes.set([
      permissao('cadastros.materiais', {
        incluir: true,
        alterar: true,
        imprimir: true,
        consultar_historico: true,
      }),
    ]);
    const { f, el, aoSalvar } = await abrir(REGISTRO);
    clicar(el, 'Duplicar produto');
    await esperar(f);
    const janela = document.querySelector<HTMLElement>('il-janela')!;
    digitar(janela, 'Código do novo produto', 'MP-COPIA');
    digitar(janela, 'Descrição do novo produto', 'Dipirona cópia');
    clicar(janela, 'Duplicar');
    await esperar(f);
    const args = banco.chamadas.find((c) => c.nome === 'duplicar_material')?.args;
    expect(args).toEqual({ p_origem: 'm1', p_codigo: 'MP-COPIA', p_descricao: 'Dipirona cópia' });
    expect(aoSalvar).toHaveBeenCalledWith({ id: 'copia-id', alteracao: false });
  });

  it('não tem violações de acessibilidade', async () => {
    preparar();
    const { f } = await abrir(REGISTRO);
    expect(await violacoesDeAcessibilidade(f)).toEqual([]);
  });
});
