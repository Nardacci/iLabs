// Testes da migração 67: substância que se perde no processo, excesso e correção por teor (PRD-5).
export async function rodar({ db, registrar, como: _como, tenta, dono: _dono, eA }) {
  let atual = null;
  const como = async (u, aal) => { atual = [u, aal]; return _como(u, aal); };
  const dono = async () => { atual = null; return _dono(); };
  const q = async (sql) => {
    const a = atual;
    await _dono();
    const r = (await db.query(sql)).rows;
    if (a) await _como(a[0], a[1]);
    return r;
  };
  console.log('\nMigração 67: Perda no processo, excesso e correção por teor');
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  const UE = '00000000-0000-0000-0000-00000000f067';
  await dono();
  await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${UE}', 'f67@f67.com', 'h:x')`);
  await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${UE}', '${eA}', 'Fórmula 67', 'f67@f67.com')`);
  await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', 'T-Fórmula 67')`);
  const pf = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = 'T-Fórmula 67'`))[0].id;
  await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${pf}', 'principal.composicao', true, true, true, true, true)`);
  await db.exec(`insert into ilab.usuario_perfis values ('${UE}', '${pf}')`);
  const kg = (await q(`insert into ilab.unidades_medida (empresa_id, sigla, nome, grandeza) values ('${eA}', 'kgG', 'Quilo fórmula', 'massa') returning id`))[0].id;
  const mg = (await q(`insert into ilab.unidades_medida (empresa_id, sigla, nome, grandeza) values ('${eA}', 'mgG', 'Miligrama fórmula', 'massa') returning id`))[0].id;
  const novo = async (cod, tipo) => (await q(`insert into ilab.materiais (empresa_id, codigo, descricao, tipo, unidade_id, exige_analise, controla_validade) values ('${eA}', '${cod}', 'Item ${cod}', '${tipo}', '${kg}', false, false) returning id`))[0].id;
  const pa = await novo('F67-PA', 'produto_acabado');
  const ativo = await novo('F67-IA', 'insumo_ativo');
  const exc = await novo('F67-EX', 'excipiente');
  const agua = await novo('F67-AG', 'excipiente');
  const ativo2 = await novo('F67-IA2', 'insumo_ativo');
  await como(UE);
  const salvar = (p) => `select ilab.salvar_composicao(${p.id ? `'${p.id}'` : 'null'}, ${p.versao ?? 'null'}, '${p.mat ?? pa}', 1000, 95, 105, null, '${JSON.stringify(p.itens)}'::jsonb) id`;

  console.log('  gravar');
  const a = (extra = {}) => ({ item: ativo, quantidade: 100, ...extra });
  const w = (extra = {}) => ({ item: exc, quantidade: 900, ...extra });
  const vers = async (id) => (await q(`select versao from ilab.material_composicoes where id = '${id}'`))[0].versao;
  let t = await tenta(salvar({ itens: [a({ excesso: 5, justificativa_excesso: 'Perda prevista de 5 % até o fim da validade', corrige_por_teor: true }), w()] }));
  registrar('grava excesso com justificativa e correção por teor', !t.erro, t.erro);
  const c1 = t.r?.rows[0]?.id;
  const l = (await q(`select excesso_pct e, justificativa_excesso j, corrige_por_teor c, perde_no_processo p from ilab.material_composicao_itens where composicao_id = '${c1}' and item_material_id = '${ativo}'`))[0];
  registrar('os valores ficaram gravados', Number(l.e) === 5 && l.c === true && l.p === false && /Perda prevista/.test(l.j), JSON.stringify(l));
  falha('excesso sem justificativa é recusado', await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a({ excesso: 5 }), w()] })), /justificativa técnica/);
  falha('justificativa curta é recusada', await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a({ excesso: 5, justificativa_excesso: 'curta' }), w()] })), /justificativa técnica/);
  falha('excesso acima de 50 é recusado', await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a({ excesso: 60, justificativa_excesso: 'Justificativa longa o bastante' }), w()] })), /entre 0 e 50/);
  falha('excesso em excipiente é recusado', await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a(), w({ excesso: 5, justificativa_excesso: 'Justificativa longa o bastante' })] })), /só valem para insumo ativo/);
  falha('correção por teor em excipiente é recusada', await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a(), w({ corrige_por_teor: true })] })), /só valem para insumo ativo/);
  t = await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a({ excesso: 0, justificativa_excesso: 'ignorada' }), w()] }));
  registrar('sem excesso a justificativa não é guardada', !t.erro && (await q(`select justificativa_excesso j from ilab.material_composicao_itens where composicao_id = '${c1}' and item_material_id = '${ativo}'`))[0].j === null, t.erro);

  console.log('  perde-se no processo');
  t = await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a(), w({ percentual: 100 }), { item: agua, quantidade: 500, perde_no_processo: true }] }));
  registrar('aceita item que se perde no processo', !t.erro, t.erro);
  falha('o item que se perde não pode ter excesso', await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a(), { item: ativo2, quantidade: 5, perde_no_processo: true, excesso: 5, justificativa_excesso: 'Justificativa longa o bastante' }] })), /se perde no processo não tem/);
  // a fórmula: ativo sem percentual não passa ("todos ou nenhum"); o item que se perde fica fora da conta
  t = await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a({ percentual: 10 }), w({ percentual: 90 }), { item: agua, quantidade: 500, perde_no_processo: true }] }));
  t = await tenta(`select ilab.conferencia_da_composicao('${c1}') j`);
  registrar('a conferência ignora o item que se perde: soma 100, todos com percentual', t.r?.rows[0]?.j?.soma_percentual === 100 && t.r?.rows[0]?.j?.todos_com_percentual === true, JSON.stringify(t.r?.rows[0]?.j));
  t = await tenta(`select ilab.enviar_composicao('${c1}', ${await vers(c1)})`);
  registrar('envia para aprovação com o item que se perde sem percentual', !t.erro, t.erro);

  console.log('  necessidade com excesso e teor');
  await q(`update ilab.material_composicoes set situacao = 'vigente' where id = '${c1}'`);
  t = await tenta(`select ilab.nova_versao_composicao('${c1}', 'Incluir excesso do ativo') id`);
  const nv = t.r?.rows[0]?.id;
  const cp = (await q(`select perde_no_processo p from ilab.material_composicao_itens where composicao_id = '${nv}' and item_material_id = '${agua}'`))[0];
  registrar('a nova versão copia a marca de perda no processo', cp?.p === true);
  t = await tenta(salvar({ id: nv, versao: await vers(nv), itens: [a({ percentual: 10, excesso: 5, justificativa_excesso: 'Perda prevista de 5 % até o fim da validade', corrige_por_teor: true }), w({ percentual: 90 }), { item: agua, quantidade: 500, perde_no_processo: true }] }));
  registrar('a nova versão aceita o excesso', !t.erro, t.erro);
  await q(`update ilab.material_composicoes set situacao = 'substituida' where id = '${c1}'`);
  await q(`update ilab.material_composicoes set situacao = 'vigente' where id = '${nv}'`);
  const nec = async (teores) => Object.fromEntries(((await tenta(`select * from ilab.necessidade_da_composicao('${pa}', 1000, ${teores ? `'${JSON.stringify(teores)}'::jsonb` : 'null'})`)).r?.rows ?? []).map((r) => [r.material.split(' - ')[0], [Number(r.quantidade), r.aviso]]));
  let n = await nec({ [ativo]: 80 });
  registrar('ativo: 100 × 1,05 × 100/80 = 131,25', Math.abs(n['F67-IA'][0] - 131.25) < 1e-6 && n['F67-IA'][1] === null, JSON.stringify(n));
  registrar('o item que se perde entra na necessidade (é preciso pesar)', n['F67-AG']?.[0] === 500, JSON.stringify(n));
  n = await nec(null);
  registrar('sem teor informado considera 100 % e avisa', Math.abs(n['F67-IA'][0] - 105) < 1e-6 && /100 %/.test(n['F67-IA'][1] ?? ''), JSON.stringify(n));
  falha('teores fora do formato são recusados', await tenta(`select * from ilab.necessidade_da_composicao('${pa}', 1000, '[1]'::jsonb)`), /lista de material e teor/);

  console.log('  parâmetro da empresa');
  await q(`insert into ilab.parametros_empresa (empresa_id, chave, valor) values ('${eA}', 'composicao_permite_excesso', 'false')`);
  const pb = await novo('F67-PB', 'produto_intermediario');
  falha('com o parâmetro desligado o excesso é recusado', await tenta(salvar({ mat: pb, itens: [a({ excesso: 5, justificativa_excesso: 'Justificativa longa o bastante' }), w()] })), /não permite excesso/);
  t = await tenta(salvar({ mat: pb, itens: [a(), w()] }));
  registrar('sem excesso continua gravando', !t.erro, t.erro);
}
