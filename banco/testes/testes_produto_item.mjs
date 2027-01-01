// Testes da migração 65: dados do Item no Produto (físicos, armazenagem, controles, GTIN e códigos externos) (AR-PRD-01, PRD-3).
import { umaClassificacao, valorDeLista } from './apoio_produto.mjs';
export async function rodar({ db, registrar, como, tenta, dono, A, B }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 65: Produto, dados do Item');
  const j = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  await como(A);
  const kg = (await q(`select id from ilab.unidades_medida where sigla = 'kg'`))[0].id;
  const salvar = async (id, dados, motivo = '') => {
    const r = await tenta(`select ilab.salvar_material(${id ? `'${id}'` : 'null'}, ${j(dados)}, null, null, '${motivo}') v`);
    return { ...r, id: r.r?.rows[0]?.v };
  };
  const base = (codigo, extra = {}) => ({ codigo, descricao: `Item ${codigo}`, tipo: 'excipiente', unidade_id: kg, ...extra });
  const linha = async (id) => (await q(`select * from ilab.materiais where id = '${id}'`))[0];
  const contar = async (codigo) => (await q(`select count(*)::int n from ilab.materiais where codigo = '${codigo}'`))[0].n;

  console.log('  lista e dados físicos');
  registrar('a lista de tipos de substância tem valores para a empresa', (await q(`select count(*)::int n from ilab.lista_valores where lista = 'tipo_substancia'`))[0].n >= 14);
  let t = await salvar(null, base('PI-1', { peso_kg: 25, altura_cm: 60, largura_cm: 40, profundidade_cm: 40, empilhamento_max: 3, dias_reposicao: 15, custo_inicial: 12.5, comercializado: true, exige_pesagem_entrada: true }));
  registrar('grava dados físicos, reposição, custo, comercializado e pesagem na entrada', !t.erro, t.erro);
  const p1 = t.id;
  const l1 = await linha(p1);
  registrar('os valores ficaram gravados', Number(l1.peso_kg) === 25 && Number(l1.altura_cm) === 60 && l1.empilhamento_max === 3 && l1.dias_reposicao === 15 && l1.comercializado && l1.exige_pesagem_entrada);
  for (const [campo, valor] of [['peso_kg', 0], ['altura_cm', -1], ['empilhamento_max', 0], ['dias_reposicao', -2], ['custo_inicial', -1]]) {
    t = await salvar(null, base(`PI-X-${campo}`, { [campo]: valor }));
    registrar(`${campo} = ${valor} é recusado`, !!t.erro, t.erro);
  }

  console.log('  grau de pureza e substância controlada');
  t = await salvar(null, base('PI-T1', { exige_teor: true }));
  falha('teor sem grau de pureza é recusado', t, /grau de pureza/);
  registrar('e nada fica gravado', (await contar('PI-T1')) === 0);
  t = await salvar(null, base('PI-T2', { exige_teor: true, grau_pureza_pct: 99.5 }));
  registrar('teor com grau de pureza grava', !t.erro, t.erro);
  t = await salvar(null, base('PI-T3', { exige_teor: true, grau_pureza_pct: 101 }));
  registrar('grau de pureza acima de 100 é recusado', !!t.erro, t.erro);
  t = await salvar(null, base('PI-S1', { substancia_controlada: true }));
  falha('substância controlada sem tipo é recusada', t, /tipo de substância/);
  const a1 = await valorDeLista(q, 'tipo_substancia', 'A1');
  t = await salvar(null, base('PI-S2', { substancia_controlada: true, tipo_substancia_id: a1 }));
  registrar('substância controlada com tipo grava', !t.erro, t.erro);
  t = await salvar(null, base('PI-S3', { tipo_substancia_id: a1 }));
  registrar('tipo de substância sem marcar substância controlada é recusado', !!t.erro, t.erro);
  t = await salvar(null, base('PI-S4', { substancia_controlada: true, tipo_substancia_id: await valorDeLista(q, 'via_administracao', 'ORAL') }));
  falha('valor de outra lista no tipo de substância é recusado', t, /não é desta lista/);

  console.log('  GTIN');
  t = await salvar(null, base('PI-G1', { gtin: '7891000100998' }));
  registrar('GTIN válido grava em qualquer tipo de produto', !t.erro, t.erro);
  t = await salvar(null, base('PI-G2', { gtin: '7891000100104' }));
  registrar('GTIN com dígito verificador errado é recusado', !!t.erro && (await contar('PI-G2')) === 0, t.erro);
  t = await salvar(null, base('PI-G3', { gtin: '7891000100998' }));
  falha('o mesmo GTIN em outro produto é recusado', t, /GTIN/);

  console.log('  almoxarifados permitidos');
  await dono();
  const alm = async (nome) => (await q(`insert into ilab.almoxarifados (empresa_id, codigo, nome, tipo) values ('${(await q(`select empresa_id e from ilab.materiais where id = '${p1}'`))[0].e}', '${nome}', '${nome}', 'geral') returning id`))[0].id;
  let al1, al2;
  try { al1 = await alm('PI-ALM1'); al2 = await alm('PI-ALM2'); } catch (e) { registrar('cria almoxarifados de apoio', false, String(e.message)); return; }
  await como(A);
  t = await salvar(p1, { almoxarifados_permitidos: [al1, al2] }, 'Almoxarifados permitidos');
  registrar('grava os almoxarifados permitidos', !t.erro, t.erro);
  registrar('ficam dois vínculos ativos', (await q(`select count(*)::int n from ilab.material_almoxarifados where material_id = '${p1}' and situacao = 'ativo'`))[0].n === 2);
  t = await salvar(p1, { almoxarifados_permitidos: [al1, al1] }, 'Repetido');
  falha('almoxarifado repetido é recusado', t, /duas vezes/);
  t = await salvar(p1, { almoxarifados_permitidos: ['00000000-0000-0000-0000-000000000000'] }, 'Inexistente');
  falha('almoxarifado inexistente é recusado', t, /não encontrado/);
  t = await salvar(p1, { almoxarifados_permitidos: [al1] }, 'Só o primeiro');
  registrar('retirar um almoxarifado o inativa (não apaga)', !t.erro && (await q(`select count(*)::int n from ilab.material_almoxarifados where material_id = '${p1}' and situacao = 'inativo'`))[0].n === 1, t.erro);
  t = await salvar(p1, { almoxarifados_permitidos: [al1, al2] }, 'Volta o segundo');
  registrar('o almoxarifado volta sem duplicar o vínculo', !t.erro && (await q(`select count(*)::int n from ilab.material_almoxarifados where material_id = '${p1}'`))[0].n === 2, t.erro);
  t = await salvar(p1, { almoxarifado_padrao_id: al2, almoxarifados_permitidos: [al1] }, 'Padrão fora dos permitidos');
  falha('almoxarifado padrão fora dos permitidos é recusado', t, /entre os almoxarifados permitidos/);
  t = await salvar(p1, { almoxarifado_padrao_id: al1 }, 'Padrão dentro dos permitidos');
  registrar('almoxarifado padrão dentro dos permitidos grava', !t.erro, t.erro);

  console.log('  códigos externos');
  t = await salvar(p1, { codigos_externos: [{ sistema: 'ERP antigo', codigo: 'X-100' }, { sistema: 'Distribuidor', codigo: 'D-7' }] }, 'Códigos externos');
  registrar('grava os códigos externos', !t.erro && (await q(`select count(*)::int n from ilab.material_codigos_externos where material_id = '${p1}' and situacao = 'ativo'`))[0].n === 2, t.erro);
  t = await salvar(p1, { codigos_externos: [{ sistema: 'ERP antigo', codigo: 'X-100' }, { sistema: 'erp antigo', codigo: 'X-100' }] }, 'Repetido');
  falha('o mesmo código no mesmo sistema (outra caixa) é recusado', t, /duas vezes/);
  t = await salvar(p1, { codigos_externos: [{ sistema: 'A', codigo: 'X' }] }, 'Curto');
  falha('sistema com 1 caractere é recusado', t, /Informe o sistema/);
  t = await salvar(p1, { codigos_externos: [{ sistema: 'ERP antigo', codigo: 'X-100' }] }, 'Retira o outro');
  registrar('retirar um código o inativa', !t.erro && (await q(`select count(*)::int n from ilab.material_codigos_externos where material_id = '${p1}' and situacao = 'inativo'`))[0].n === 1, t.erro);
  t = await salvar(p1, { codigos_externos: 'texto' }, 'Formato errado');
  falha('códigos externos em formato errado são recusados', t, /Dados inválidos/);

  console.log('  outra empresa e auditoria');
  await como(B);
  registrar('a empresa B não enxerga os vínculos da A', (await q(`select count(*)::int n from ilab.material_almoxarifados`))[0].n === 0);
  registrar('nem os códigos externos', (await q(`select count(*)::int n from ilab.material_codigos_externos`))[0].n === 0);
  await dono();
  registrar('os vínculos novos têm auditoria', (await q(`select count(*)::int n from ilab.auditoria where tabela = 'material_almoxarifados'`))[0].n >= 2);
  await como(A);
  t = await tenta(`delete from ilab.material_almoxarifados where material_id = '${p1}'`);
  registrar('não se apaga vínculo de almoxarifado', !!t.erro || (await q(`select count(*)::int n from ilab.material_almoxarifados where material_id = '${p1}'`))[0].n === 2, t.erro);
}
