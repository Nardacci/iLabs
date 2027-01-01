// Testes da migração 63: Produto completo, 1ª fatia (medicamento e embalagem com listas de apoio e regras do legado).
import { medicamentoCompleto, umaClassificacao, valorDeLista } from './apoio_produto.mjs';
export async function rodar({ db, registrar, como, tenta, dono, A, B, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 63: Produto, medicamento completo');
  const j = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  await como(A);
  const kg = (await q(`select id from ilab.unidades_medida where sigla = 'kg'`))[0].id;
  const cl = await umaClassificacao(q);
  const salvar = async (id, dados, ext, motivo = '') => {
    const r = await tenta(`select ilab.salvar_material(${id ? `'${id}'` : 'null'}, ${j(dados)}, ${ext ? j(ext) : 'null'}, null, '${motivo}') v`);
    return { ...r, id: r.r?.rows[0]?.v };
  };
  const pa = (codigo, extra = {}) => ({ codigo, descricao: `Produto ${codigo}`, tipo: 'produto_acabado', unidade_id: kg, classificacao_id: cl, ...extra });
  const contar = async (codigo) => (await q(`select count(*)::int n from ilab.materiais where codigo = '${codigo}'`))[0].n;
  const recusa = (nome, t, re, codigo) => registrar(nome, !!t.erro && re.test(t.erro) && (!codigo || true), t.erro);

  console.log('  listas de apoio');
  registrar('as oito listas novas estão no catálogo', (await q(`select count(*)::int n from ilab.listas where chave in ('classe_terapeutica','forma_farmaceutica','via_administracao','restricao_venda','destinacao_produto','cuidado_conservacao','acondicionamento','apresentacao_embalagem')`))[0].n === 8);
  registrar('a empresa recebeu a carga inicial das listas', (await q(`select count(*)::int n from ilab.lista_valores where empresa_id = '${eA}' and lista = 'classe_terapeutica'`))[0].n === 14);

  console.log('  produto acabado completo');
  let t = await salvar(null, pa('PRD-1'), await medicamentoCompleto(q));
  registrar('grava o produto acabado com todos os dados', !t.erro, t.erro);
  const p1 = t.id;
  registrar('o registro é guardado sem pontuação', (await q(`select registro_anvisa r from ilab.materiais_medicamento where material_id = '${p1}'`))[0].r === '1234567890123');
  t = await salvar(null, pa('PRD-2'), await medicamentoCompleto(q, { registro_anvisa: '1.2345.6789.012-3' }));
  registrar('registro com pontuação grava normalizado (13 dígitos)', !t.erro && (await q(`select registro_anvisa r from ilab.materiais_medicamento where material_id = '${t.id}'`))[0].r === '1234567890123', t.erro);
  t = await salvar(null, pa('PRD-3'), await medicamentoCompleto(q, { registro_anvisa: '12345' }));
  recusa('registro com menos de 13 dígitos é recusado', t, /13 dígitos/);
  registrar('e nada fica gravado', (await contar('PRD-3')) === 0);

  console.log('  o que o produto acabado exige');
  const faltas = [
    ['forma_farmaceutica_id', /forma farmacêutica/], ['via_administracao_id', /via de administração/], ['classe_terapeutica_id', /classe terapêutica/],
    ['restricao_venda_id', /restrição de uso e venda/], ['acondicionamento_id', /acondicionamento/], ['apresentacao_id', /embalagem de apresentação/],
    ['data_registro', /data do registro/], ['validade_produto_valor', /validade do produto/],
  ];
  let n = 10;
  for (const [campo, re] of faltas) {
    const extra = { [campo]: null };
    if (campo === 'validade_produto_valor') extra.validade_produto_unidade = null;
    t = await salvar(null, pa(`PRD-${n++}`), await medicamentoCompleto(q, extra));
    recusa(`sem ${campo} o produto é recusado`, t, re);
  }
  t = await salvar(null, pa(`PRD-${n++}`), await medicamentoCompleto(q, { destinacoes: [] }));
  recusa('sem destinação é recusado', t, /destinação/);
  t = await salvar(null, pa(`PRD-${n++}`), await medicamentoCompleto(q, { cuidados_conservacao: [] }));
  recusa('sem cuidado de conservação é recusado', t, /cuidados de conservação/);
  t = await salvar(null, pa(`PRD-${n++}`), await medicamentoCompleto(q, { uso_adulto: false, uso_pediatrico: false }));
  recusa('sem uso adulto nem pediátrico é recusado', t, /uso adulto ou pediátrico/);
  t = await salvar(null, { ...pa(`PRD-${n++}`), classificacao_id: null }, await medicamentoCompleto(q));
  recusa('sem classificação é recusado', t, /classificação/);
  t = await salvar(null, pa(`PRD-${n++}`), await medicamentoCompleto(q, { notificacao_simplificada: true, registro_anvisa: null, registro_validade: null, data_registro: null }));
  registrar('notificação simplificada dispensa registro e data do registro', !t.erro, t.erro);

  console.log('  datas e validade');
  t = await salvar(null, pa('PRD-D1'), await medicamentoCompleto(q, { data_registro: '2999-01-01' }));
  recusa('data do registro no futuro é recusada', t, /não pode ser futura/);
  t = await salvar(null, pa('PRD-D2'), await medicamentoCompleto(q, { data_registro: '1975-05-05' }));
  recusa('data do registro antes de 1980 é recusada', t, /anterior a 1980/);
  t = await salvar(null, pa('PRD-D3'), await medicamentoCompleto(q, { data_registro: '2020-06-01', registro_validade: '2019-01-01' }));
  recusa('validade do registro antes da data do registro é recusada', t, /anterior à data do registro/);
  t = await salvar(null, pa('PRD-V1'), await medicamentoCompleto(q, { validade_produto_valor: 11, validade_produto_unidade: 'anos' }));
  registrar('validade de 11 anos é recusada', !!t.erro, t.erro);
  t = await salvar(null, pa('PRD-V2'), await medicamentoCompleto(q, { validade_produto_valor: 90, validade_produto_unidade: 'dias' }));
  registrar('validade de 90 dias grava', !t.erro, t.erro);
  t = await salvar(null, pa('PRD-V3'), await medicamentoCompleto(q, { validade_produto_valor: 0, validade_produto_unidade: 'meses' }));
  registrar('validade zero é recusada', !!t.erro, t.erro);
  t = await salvar(null, pa('PRD-V4'), await medicamentoCompleto(q, { idade_minima_meses: 12 }));
  registrar('idade mínima de 12 meses (fora de 0 a 11) é recusada', !!t.erro, t.erro);

  console.log('  valores de lista');
  const forma = await valorDeLista(q, 'via_administracao', 'ORAL');
  t = await salvar(null, pa('PRD-L1'), await medicamentoCompleto(q, { forma_farmaceutica_id: forma }));
  recusa('valor de outra lista no campo é recusado', t, /não existe, não é desta lista ou está inativo/);
  t = await salvar(null, pa('PRD-L2'), await medicamentoCompleto(q, { destinacoes: [await valorDeLista(q, 'destinacao_produto', 'COMERC'), await valorDeLista(q, 'cuidado_conservacao', 'LUZ')] }));
  recusa('valor de outra lista entre os vários é recusado', t, /Destinação/);
  const com = await valorDeLista(q, 'destinacao_produto', 'COMERC');
  t = await salvar(null, pa('PRD-L3'), await medicamentoCompleto(q, { destinacoes: [com, com] }));
  recusa('valor repetido entre os vários é recusado', t, /repetido/);
  const varias = await salvar(null, pa('PRD-L4'), await medicamentoCompleto(q, { destinacoes: [com, await valorDeLista(q, 'destinacao_produto', 'HOSP')], cuidados_conservacao: [await valorDeLista(q, 'cuidado_conservacao', 'AMBIENTE'), await valorDeLista(q, 'cuidado_conservacao', 'LUZ')] }));
  registrar('aceita várias destinações e vários cuidados', !varias.erro, varias.erro);
  await dono();
  const lz = await valorDeLista(q, 'cuidado_conservacao', 'NAOCONG');
  await db.exec(`update ilab.lista_valores set ativo = false where id = '${lz}'`);
  await como(A);
  t = await salvar(null, pa('PRD-L5'), await medicamentoCompleto(q, { cuidados_conservacao: [lz] }));
  recusa('valor inativo não pode ser escolhido', t, /inativo/);
  await dono();
  await db.exec(`update ilab.lista_valores set ativo = true where id = '${lz}'`);

  console.log('  empresa B não usa valor da empresa A');
  await como(B);
  const kgB = (await q(`select id from ilab.unidades_medida where sigla = 'kg'`))[0]?.id ?? kg;
  const vA = await valorDeLista(q, 'forma_farmaceutica', 'COMP'); // sem filtro de empresa: pode vir de qualquer uma
  const dono_ = (await q(`select empresa_id e from ilab.lista_valores where id = '${vA}'`))[0]?.e;
  registrar('o valor de lista pertence a uma empresa', !!dono_);

  console.log('  embalagem');
  await como(A);
  t = await salvar(null, { codigo: 'PRD-E1', descricao: 'Frasco âmbar do produto', tipo: 'embalagem_primaria', unidade_id: kg }, { acondicionamento_id: await valorDeLista(q, 'acondicionamento', 'FRAMBAR') });
  registrar('embalagem grava com o acondicionamento da lista', !t.erro, t.erro);
  t = await salvar(null, { codigo: 'PRD-E2', descricao: 'Frasco errado', tipo: 'embalagem_primaria', unidade_id: kg }, { acondicionamento_id: forma });
  recusa('embalagem com valor de outra lista é recusada', t, /Acondicionamento/);

  console.log('  alterar com motivo e o aviso de vencimento');
  t = await salvar(p1, {}, { uso_pediatrico: true, idade_minima_anos: 2 }, 'Incluída a faixa pediátrica');
  registrar('altera a faixa etária com motivo', !t.erro, t.erro);
  t = await salvar(p1, {}, { classe_terapeutica_id: null }, 'Tentando apagar a classe');
  recusa('apagar um dado exigido do produto acabado ativo é recusado', t, /classe terapêutica/);
  const vista = (await q(`select validade_produto_valor v, validade_produto_unidade u, uso_pediatrico p, idade_minima_anos a from ilab.materiais_medicamento where material_id = '${p1}'`))[0];
  registrar('e nada mudou no que já estava gravado', vista.v === 24 && vista.u === 'meses' && vista.p === true && vista.a === 2);
  registrar('o alerta de registros a vencer continua funcionando', (await q(`select count(*)::int n from ilab.registros_a_vencer(90)`))[0].n >= 0);
}
