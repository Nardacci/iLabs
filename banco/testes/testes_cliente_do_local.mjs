// Testes da migração 70: cliente no local de armazenagem.
export async function rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 70: Cliente no local de armazenagem');
  const cnpj = (base) => {
    const d = base.split('').map(Number);
    const dv = (arr, pesos) => { const s = arr.reduce((a, x, i) => a + x * pesos[i], 0) % 11; return s < 2 ? 0 : 11 - s; };
    const d1 = dv(d, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    const d2 = dv([...d, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    return base + d1 + d2;
  };
  const esc = (v) => JSON.stringify(v).replace(/'/g, "''");
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);

  await dono();
  const pj = async (emp, base, nome, tipos) => (await q(`insert into ilab.pessoas_juridicas (empresa_id, cnpj, razao_social, tipos) values ('${emp}', '${cnpj(base)}', '${nome}', array[${tipos.map((t) => `'${t}'`).join(',')}]) returning id`))[0].id;
  const cli = await pj(eA, '700000010001', 'Cliente Teste 70', ['cliente']);
  const forn = await pj(eA, '700000020001', 'Fornecedor Teste 70', ['fornecedor']);
  const cliB = await pj(eB, '700000030001', 'Cliente da empresa B', ['cliente']);
  const almA = (await q(`insert into ilab.almoxarifados (empresa_id, codigo, nome, tipo) values ('${eA}', 'CL70', 'Almox cliente 70', 'geral') returning id`))[0].id;
  await como(A);
  const local = (codigo, extra = '') => tenta(`insert into ilab.enderecos_almoxarifado (almoxarifado_id, nivel, codigo ${extra ? ', ' + extra.cols : ''}) values ('${almA}', 'local', '${codigo}' ${extra ? ', ' + extra.vals : ''}) returning id`);

  let t = await local('SEM');
  registrar('local sem cliente continua valendo', !t.erro, t.erro);
  t = await local('COM', { cols: 'cliente_id', vals: `'${cli}'` });
  registrar('grava o local com cliente', !t.erro, t.erro);
  const l1 = t.r?.rows[0]?.id;
  registrar('o cliente fica gravado', (await q(`select cliente_id from ilab.enderecos_almoxarifado where id = '${l1}'`))[0]?.cliente_id === cli);
  falha('pessoa que não é cliente é recusada', await local('FOR', { cols: 'cliente_id', vals: `'${forn}'` }), /não está cadastrada como cliente/);
  falha('cliente de outra empresa é recusado', await local('OUT', { cols: 'cliente_id', vals: `'${cliB}'` }), /Cliente não encontrado/);

  const rua = await tenta(`insert into ilab.enderecos_almoxarifado (almoxarifado_id, nivel, codigo, pai_id, cliente_id) values ('${almA}', 'rua', 'R1', '${l1}', '${cli}') returning id`);
  falha('rua com cliente é recusada (só o local tem cliente)', rua, /só se define no local/);

  const sem = (await q(`select id from ilab.enderecos_almoxarifado where codigo = 'SEM' and almoxarifado_id = '${almA}'`))[0].id;
  t = await tenta(`select ilab.alterar_cadastro('enderecos_almoxarifado', '${sem}', '${esc({ cliente_id: cli })}'::jsonb, 'Local passa a ser do cliente')`);
  registrar('alterar o cliente do local grava', !t.erro, t.erro);
  t = await tenta(`select ilab.alterar_cadastro('enderecos_almoxarifado', '${sem}', '${esc({ cliente_id: null })}'::jsonb, 'Volta a ser de uso geral')`);
  registrar('tirar o cliente deixa o local de uso geral', !t.erro && (await q(`select cliente_id from ilab.enderecos_almoxarifado where id = '${sem}'`))[0].cliente_id === null, t.erro);

  t = await tenta(`select ilab.mudar_situacao('pessoas_juridicas', '${cli}', 'inativo', 'Cliente encerrou o contrato')`);
  registrar('inativa o cliente', !t.erro, t.erro);
  falha('cliente inativo é recusado para um local novo', await local('INA', { cols: 'cliente_id', vals: `'${cli}'` }), /inativo/);
  registrar('o local que já tinha o cliente segue editável mesmo com o cliente inativo', !(await tenta(`select ilab.alterar_cadastro('enderecos_almoxarifado', '${l1}', '${esc({ descricao: 'Corredor do cliente' })}'::jsonb, 'Descrição mais clara')`)).erro);
}
