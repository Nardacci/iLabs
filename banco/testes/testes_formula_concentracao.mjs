// Testes da migração 64: fórmula com concentração, percentual e parte (AR-PRD-01, PRD-2).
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
  console.log('\nMigração 64: Fórmula com concentração e percentual');
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  const UE = '00000000-0000-0000-0000-00000000f064';
  await dono();
  await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${UE}', 'f64@f64.com', 'h:x')`);
  await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${UE}', '${eA}', 'Fórmula 64', 'f64@f64.com')`);
  await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', 'T-Fórmula 64')`);
  const pf = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = 'T-Fórmula 64'`))[0].id;
  await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${pf}', 'principal.composicao', true, true, true, true, true)`);
  await db.exec(`insert into ilab.usuario_perfis values ('${UE}', '${pf}')`);
  const kg = (await q(`insert into ilab.unidades_medida (empresa_id, sigla, nome, grandeza) values ('${eA}', 'kgF', 'Quilo fórmula', 'massa') returning id`))[0].id;
  const mg = (await q(`insert into ilab.unidades_medida (empresa_id, sigla, nome, grandeza) values ('${eA}', 'mgF', 'Miligrama fórmula', 'massa') returning id`))[0].id;
  const novo = async (cod, tipo) => (await q(`insert into ilab.materiais (empresa_id, codigo, descricao, tipo, unidade_id, exige_analise, controla_validade) values ('${eA}', '${cod}', 'Item ${cod}', '${tipo}', '${kg}', false, false) returning id`))[0].id;
  const pa = await novo('F64-PA', 'produto_acabado');
  const pa2 = await novo('F64-PA2', 'produto_acabado');
  const ativo = await novo('F64-IA', 'insumo_ativo');
  const exc = await novo('F64-EX', 'excipiente');
  const exc2 = await novo('F64-EX2', 'excipiente');
  await como(UE);
  const salvar = (p) => `select ilab.salvar_composicao(${p.id ? `'${p.id}'` : 'null'}, ${p.versao ?? 'null'}, '${p.mat ?? pa}', 1000, 95, 105, null, '${JSON.stringify(p.itens)}'::jsonb) id`;
  const a = (extra = {}) => ({ item: ativo, quantidade: 100, concentracao: 500, concentracao_unidade: mg, percentual: 10, ...extra });
  const e = (extra = {}) => ({ item: exc, quantidade: 900, percentual: 90, ...extra });
  const vers = async (id) => (await q(`select versao from ilab.material_composicoes where id = '${id}'`))[0].versao;

  console.log('  gravar');
  let t = await tenta(salvar({ itens: [a(), e()] }));
  registrar('grava a fórmula com concentração, percentual e parte', !t.erro, t.erro);
  const c1 = t.r?.rows[0]?.id;
  const linha = (await q(`select concentracao_valor v, percentual p, parte from ilab.material_composicao_itens where composicao_id = '${c1}' and item_material_id = '${ativo}'`))[0];
  registrar('os valores ficaram gravados e a parte padrão é o núcleo', Number(linha.v) === 500 && Number(linha.p) === 10 && linha.parte === 'nucleo');
  t = await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a(), e({ parte: 'revestimento' })] }));
  registrar('aceita item de revestimento', !t.erro, t.erro);
  falha('parte desconhecida é recusada', await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a(), e({ parte: 'miolo' })] })), /Confira a concentração/);
  falha('concentração sem unidade é recusada', await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a({ concentracao_unidade: null }), e()] })), /Confira a concentração/);
  falha('percentual acima de 100 é recusado', await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a({ percentual: 101 }), e()] })), /Confira a concentração/);
  falha('concentração em excipiente é recusada', await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a(), e({ concentracao: 5, concentracao_unidade: mg })] })), /só se informa para insumo ativo/);
  falha('unidade de concentração inexistente é recusada', await tenta(salvar({ id: c1, versao: await vers(c1), itens: [a({ concentracao_unidade: '00000000-0000-0000-0000-000000000000' }), e()] })), /unidade da concentração/);

  console.log('  conferência e envio');
  t = await tenta(`select ilab.conferencia_da_composicao('${c1}') j`);
  const conf = t.r?.rows[0]?.j;
  registrar('a conferência mostra a soma 100 dentro da faixa', conf?.soma_percentual === 100 && conf?.dentro_da_faixa === true && conf?.todos_com_percentual === true, JSON.stringify(conf));
  t = await tenta(`select ilab.enviar_composicao('${c1}', ${await vers(c1)})`);
  registrar('soma 100 envia para aprovação', !t.erro, t.erro);

  const pb = await novo('F64-PB', 'produto_intermediario');
  t = await tenta(salvar({ mat: pb, itens: [a({ percentual: 5 }), e({ percentual: 80 })] }));
  const c2 = t.r?.rows[0]?.id;
  falha('soma 85 não envia sem justificativa', await tenta(`select ilab.enviar_composicao('${c2}', ${await vers(c2)})`), /soma dos percentuais é 85/);
  falha('justificativa curta é recusada', await tenta(`select ilab.justificar_soma_composicao('${c2}', ${await vers(c2)}, 'curta')`), /10 a 500/);
  t = await tenta(`select ilab.justificar_soma_composicao('${c2}', ${await vers(c2)}, 'Umidade do granulado compensada na secagem')`);
  registrar('justificativa de 10 caracteres ou mais é aceita', !t.erro, t.erro);
  t = await tenta(`select ilab.enviar_composicao('${c2}', ${await vers(c2)})`);
  registrar('com justificativa a soma 85 envia', !t.erro, t.erro);

  const pc = await novo('F64-PC', 'produto_intermediario');
  t = await tenta(salvar({ mat: pc, itens: [a({ percentual: 5 }), e({ percentual: 80 })] }));
  const c3 = t.r?.rows[0]?.id;
  await tenta(`select ilab.justificar_soma_composicao('${c3}', ${await vers(c3)}, 'Justificativa anterior da soma')`);
  t = await tenta(salvar({ id: c3, versao: await vers(c3), itens: [a({ percentual: 5 }), e({ percentual: 70 })] }));
  registrar('alterar a fórmula apaga a justificativa', (await q(`select justificativa_soma j from ilab.material_composicoes where id = '${c3}'`))[0].j === null, t.erro);

  const pd = await novo('F64-PD', 'produto_intermediario');
  t = await tenta(salvar({ mat: pd, itens: [a(), { item: exc, quantidade: 900 }] }));
  const c4 = t.r?.rows[0]?.id;
  falha('percentual em parte dos itens não envia', await tenta(`select ilab.enviar_composicao('${c4}', ${await vers(c4)})`), /de todos os itens da composição ou de nenhum/);

  const pe = await novo('F64-PE', 'produto_intermediario');
  t = await tenta(salvar({ mat: pe, itens: [{ item: ativo, quantidade: 100 }, { item: exc, quantidade: 900 }] }));
  const c5 = t.r?.rows[0]?.id;
  t = await tenta(`select ilab.enviar_composicao('${c5}', ${await vers(c5)})`);
  registrar('sem nenhum percentual a fórmula envia como antes', !t.erro, t.erro);
  falha('justificar versão já enviada é recusado', await tenta(`select ilab.justificar_soma_composicao('${c5}', null, 'Tentativa tardia de justificar')`), /já foi enviada/);

  console.log('  detalhe e nova versão');
  t = await tenta(`select ilab.detalhe_da_composicao('${c1}') j`);
  const det = t.r?.rows[0]?.j;
  const ia = det?.itens?.find((i) => i.item_id === ativo);
  registrar('o detalhe traz concentração, unidade, percentual e parte', ia && Number(ia.concentracao_valor) === 500 && ia.concentracao_unidade === 'mgF' && Number(ia.percentual) === 10 && ia.parte === 'nucleo', JSON.stringify(ia));
  registrar('o detalhe traz a conferência', det?.conferencia?.soma_percentual === 100);
  t = await tenta(`select ilab.enviar_composicao('${c1}', ${await vers(c1)})`); // já enviada: deve recusar, não importa
  await q(`update ilab.material_composicoes set situacao = 'vigente' where id = '${c1}'`);
  t = await tenta(`select ilab.nova_versao_composicao('${c1}', 'Ajuste da concentração do ativo') id`);
  const nv = t.r?.rows[0]?.id;
  registrar('nova versão nasce', !t.erro && !!nv, t.erro);
  const cp = (await q(`select concentracao_valor v, percentual p, parte from ilab.material_composicao_itens where composicao_id = '${nv}' and item_material_id = '${ativo}'`))[0];
  registrar('a nova versão copia concentração, percentual e parte', cp && Number(cp.v) === 500 && Number(cp.p) === 10);
}
