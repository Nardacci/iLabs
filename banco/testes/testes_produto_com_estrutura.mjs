// Testes da migração 68: estrutura (fórmula) informada junto com o produto novo (PRD-6).
import { medicamentoCompleto, umaClassificacao } from './apoio_produto.mjs';
export async function rodar({ db, registrar, como, tenta, dono, A, eA }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 68: Produto com estrutura');
  const j = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  await dono();
  const kg = (await q(`select id from ilab.unidades_medida where sigla = 'kg' and empresa_id = '${eA}'`))[0].id;
  const novo = async (cod, tipo) => (await q(`insert into ilab.materiais (empresa_id, codigo, descricao, tipo, unidade_id, exige_analise, controla_validade) values ('${eA}', '${cod}', 'Item ${cod}', '${tipo}', '${kg}', false, false) returning id`))[0].id;
  const ativo = await novo('ES-IA', 'insumo_ativo');
  const exc = await novo('ES-EX', 'excipiente');
  await como(A);
  const cl = await umaClassificacao(q);
  const salvar = async (id, dados, ext, forn, motivo = '') => {
    const r = await tenta(`select ilab.salvar_material(${id ? `'${id}'` : 'null'}, ${j(dados)}, ${ext ? j(ext) : 'null'}, ${forn ? j(forn) : 'null'}, '${motivo}') v`);
    return { ...r, id: r.r?.rows[0]?.v };
  };
  const base = (cod, extra = {}) => ({ codigo: cod, descricao: `Produto ${cod}`, tipo: 'produto_intermediario', unidade_id: kg, classificacao_id: cl, ...extra });
  const est = (itens, extra = {}) => ({ quantidade_base: 1000, rendimento_min: 95, rendimento_max: 105, itens, ...extra });
  const itens = () => [{ item: ativo, quantidade: 100, perda: 0 }, { item: exc, quantidade: 900, perda: 2 }];

  console.log('  inclusão com estrutura');
  let t = await salvar(null, base('ES-1', { estrutura: est(itens()) }));
  registrar('grava o produto e a estrutura juntos', !t.erro, t.erro);
  const id1 = t.id;
  const c = (await q(`select situacao, quantidade_base, (select count(*) from ilab.material_composicao_itens i where i.composicao_id = c.id)::int n from ilab.material_composicoes c where material_id = '${id1}'`))[0];
  registrar('a estrutura nasce em rascunho com os 2 itens', c?.situacao === 'rascunho' && Number(c.quantidade_base) === 1000 && c.n === 2, JSON.stringify(c));

  console.log('  recusas (nada é gravado)');
  falha('item inexistente recusa tudo', await salvar(null, base('ES-2', { estrutura: est([{ item: '00000000-0000-0000-0000-000000000000', quantidade: 1 }]) })), /não pode ser repetido|inativo/);
  registrar('o produto da tentativa recusada não foi gravado', (await q(`select count(*)::int n from ilab.materiais where codigo = 'ES-2'`))[0].n === 0);
  falha('quantidade-base em branco é recusada', await salvar(null, base('ES-3', { estrutura: est(itens(), { quantidade_base: null }) })), /Confira os números/);
  falha('texto no lugar de número é recusado', await salvar(null, base('ES-4', { estrutura: est(itens(), { rendimento_min: 'abc' }) })), /Confira a quantidade-base/);
  falha('estrutura que não é objeto é recusada', await salvar(null, base('ES-5', { estrutura: [1] })), /Dados inválidos/);
  falha('estrutura sem lista de itens é recusada', await salvar(null, base('ES-6', { estrutura: { quantidade_base: 1 } })), /Dados inválidos/);
  falha('tipo sem fórmula é recusado', await salvar(null, base('ES-7', { tipo: 'material_apoio', estrutura: est(itens()) })), /Só produto acabado ou produto intermediário/);
  falha('excesso sem justificativa é recusado junto', await salvar(null, base('ES-8', { estrutura: est([{ item: ativo, quantidade: 100, excesso: 5 }, { item: exc, quantidade: 900 }]) })), /justificativa técnica/);

  console.log('  sem itens e alteração');
  t = await salvar(null, base('ES-9', { estrutura: est([]) }));
  registrar('estrutura sem itens grava só o produto', !t.erro && (await q(`select count(*)::int n from ilab.material_composicoes where material_id = '${t.id}'`))[0].n === 0, t.erro);
  falha('alterar produto gravado não aceita estrutura', await salvar(id1, { descricao: 'Produto ES-1 alterado', estrutura: est(itens()) }, null, null, 'Motivo da alteração'), /Dados inválidos/);
  t = await salvar(null, base('ES-10'));
  registrar('sem a chave o produto grava como antes', !t.erro, t.erro);
}
