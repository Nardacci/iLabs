// Testes da migração 66: duplicar produto e pendências do produto (AR-PRD-01, PRD-4).
import { medicamentoCompleto, umaClassificacao } from './apoio_produto.mjs';
export async function rodar({ db, registrar, como, tenta, dono, A, B }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 66: Produto, duplicar e pendências');
  const j = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  await como(A);
  const kg = (await q(`select id from ilab.unidades_medida where sigla = 'kg'`))[0].id;
  const cl = await umaClassificacao(q);
  const salvar = async (id, dados, ext, forn, motivo = '') => {
    const r = await tenta(`select ilab.salvar_material(${id ? `'${id}'` : 'null'}, ${j(dados)}, ${ext ? j(ext) : 'null'}, ${forn ? j(forn) : 'null'}, '${motivo}') v`);
    return { ...r, id: r.r?.rows[0]?.v };
  };
  const linha = async (id) => (await q(`select * from ilab.materiais where id = '${id}'`))[0];

  console.log('  produto de origem');
  let t = await salvar(null, { codigo: 'DU-1', descricao: 'Produto origem', tipo: 'produto_acabado', unidade_id: kg, classificacao_id: cl, peso_kg: 2, gtin: '7891000100776', comercializado: true }, await medicamentoCompleto(q));
  registrar('grava o produto de origem', !t.erro, t.erro);
  const o = t.id;

  console.log('  pendências');
  let p = (await q(`select ilab.pendencias_do_produto('${o}') v`))[0].v;
  registrar('produto completo não tem itens que bloqueiam', p.bloqueiam.length === 0, JSON.stringify(p));
  registrar('avisa que falta composição vigente', p.avisos.some((a) => /composição vigente/.test(a)), JSON.stringify(p.avisos));
  registrar('e que falta almoxarifado padrão', p.avisos.some((a) => /almoxarifado padrão/.test(a)));

  console.log('  duplicar');
  t = await tenta(`select ilab.duplicar_material('${o}', 'DU-2', 'Produto copia') v`);
  registrar('duplica o produto', !t.erro, t.erro);
  const c = t.r?.rows[0]?.v;
  const l = await linha(c);
  registrar('a cópia nasce inativa (rascunho)', l.situacao === 'inativo');
  registrar('grava o produto de origem', l.origem_id === o);
  registrar('copia os dados do produto e limpa o GTIN', Number(l.peso_kg) === 2 && l.tipo === 'produto_acabado' && l.gtin === null && l.comercializado === true);
  const m = (await q(`select * from ilab.materiais_medicamento where material_id = '${c}'`))[0];
  registrar('copia os dados do medicamento mas não o registro', !!m && m.registro_anvisa === null && m.registro_validade === null && m.data_registro === null && m.uso_adulto === true);
  registrar('a origem continua ativa e intacta', (await linha(o)).situacao === 'ativo' && (await q(`select registro_anvisa r from ilab.materiais_medicamento where material_id = '${o}'`))[0].r === '1234567890123');
  p = (await q(`select ilab.pendencias_do_produto('${c}') v`))[0].v;
  registrar('as pendências da cópia incluem o registro na ANVISA', p.bloqueiam.some((a) => /registro na ANVISA/.test(a)), JSON.stringify(p.bloqueiam));
  registrar('e mostram de onde veio', p.origem?.codigo === 'DU-1');

  console.log('  ativar só completo');
  t = await tenta(`select ilab.mudar_situacao('materiais', '${c}', 'ativo', 'Tentativa de ativar sem registro')`);
  falha('ativar a cópia sem registro é recusado', t, /faltam/);
  registrar('e ela continua inativa', (await linha(c)).situacao === 'inativo');
  t = await salvar(c, {}, { registro_anvisa: '1234567890999', data_registro: '2021-01-01', registro_validade: '2099-01-01' }, null, 'Registro do novo produto');
  registrar('completar o registro grava (produto inativo)', !t.erro, t.erro);
  t = await tenta(`select ilab.mudar_situacao('materiais', '${c}', 'ativo', 'Ativar depois de completar')`);
  registrar('com o registro a cópia pode ser ativada', !t.erro, t.erro);
  registrar('e fica ativa', (await linha(c)).situacao === 'ativo');

  console.log('  recusas');
  t = await tenta(`select ilab.duplicar_material('${o}', 'DU-2', 'Outra descrição')`);
  falha('código repetido é recusado', t, /Já existe um material/);
  t = await tenta(`select ilab.duplicar_material('${o}', 'DU-3', 'Produto copia')`);
  falha('descrição repetida é recusada', t, /Já existe um material/);
  t = await tenta(`select ilab.duplicar_material('${o}', '', 'Sem código')`);
  falha('sem código é recusado', t, /Informe o código/);
  t = await tenta(`select ilab.duplicar_material('00000000-0000-0000-0000-000000000000', 'DU-4', 'Fantasma')`);
  falha('produto inexistente é recusado', t, /não encontrado/);
  registrar('nada ficou gravado nas recusas', (await q(`select count(*)::int n from ilab.materiais where codigo in ('DU-3','DU-4')`))[0].n === 0);
  t = await salvar(null, { codigo: 'DU-5', descricao: 'Sem registro', tipo: 'produto_acabado', unidade_id: kg, classificacao_id: cl }, await medicamentoCompleto(q, { registro_anvisa: null, registro_validade: null }));
  falha('produto ativo sem registro continua recusado ao salvar', t, /registro na ANVISA/);

  console.log('  outra empresa');
  await como(B);
  t = await tenta(`select ilab.duplicar_material('${o}', 'DU-9', 'Roubo')`);
  falha('outra empresa não duplica', t, /não encontrado/);
  t = await tenta(`select ilab.pendencias_do_produto('${o}') v`);
  falha('outra empresa não vê as pendências', t, /não encontrado/);
}
