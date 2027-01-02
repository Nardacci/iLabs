// Testes da migração 69: teor e laudo do fornecedor por lote (D-LOT-11).
export async function rodar({ db, registrar, como, tenta, dono, A, B, X, eA }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 69: Teor e laudo do lote');
  const SENHA = 'Senha-Correta-123';
  const L1 = '00000000-0000-0000-0000-00000000f069'; // só consulta de lotes
  await dono();
  await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${L1}', 'l1@teor.com', 'h:${SENHA}')`);
  await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${L1}', '${eA}', 'Só consulta lotes', 'l1@teor.com')`);
  await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', 'T-Teor só consulta')`);
  const p1 = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = 'T-Teor só consulta'`))[0].id;
  await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, consultar_historico) values ('${p1}', 'estoque.lotes', true, false)`);
  await db.exec(`insert into ilab.usuario_perfis values ('${L1}', '${p1}')`);

  const kg = (await q(`select id from ilab.unidades_medida where sigla = 'kg' and empresa_id = '${eA}'`))[0].id;
  const novoMat = async (cod, exigeTeor) => (await q(`insert into ilab.materiais (empresa_id, codigo, descricao, tipo, unidade_id, exige_analise, controla_validade, exige_teor) values ('${eA}', '${cod}', 'Item ${cod}', 'excipiente', '${kg}', false, false, ${exigeTeor}) returning id`))[0].id;
  const matT = await novoMat('TEOR-SIM', true);
  const matN = await novoMat('TEOR-NAO', false);
  const lote = async (mat, fab) => (await q(`select ilab_interno.criar_lote('${mat}', '${fab}', null, 10, '${kg}') id`))[0].id;
  const l1 = await lote(matT, 'TEOR-L1');
  const l2 = await lote(matT, 'TEOR-L2');
  const ln = await lote(matN, 'TEOR-LN');

  const reg = async (lote, num, dias, teor, pureza, motivo = null) =>
    tenta(`select ilab.registrar_teor_do_lote('${lote}', ${num === null ? 'null' : `'${num}'`}, current_date + ${dias}, ${teor}, ${pureza}, ${motivo === null ? 'null' : `'${motivo}'`}) v`);
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  const info = async (lote) => (await tenta(`select ilab.teores_do_lote('${lote}') j`)).r?.rows[0]?.j;

  await como(A);
  console.log('  registrar');
  let r = await reg(l1, 'LAU-001', 365, 99.5, 99.9);
  registrar('registra o laudo do lote', !r.erro, r.erro);
  let j = await info(l1);
  registrar('o material que exige teor aparece como "controla"', j?.controla === true, JSON.stringify(j));
  registrar('o teor vigente traz laudo, teor e pureza', j?.vigente?.numero_laudo === 'LAU-001' && Number(j.vigente.teor) === 99.5 && Number(j.vigente.grau_pureza) === 99.9 && j.vigente.vencido === false, JSON.stringify(j?.vigente));
  r = await reg(l2, 'LAU-002', 100, 98, 'null');
  registrar('a pureza é opcional', !r.erro, r.erro);

  console.log('  recusas');
  falha('material que não exige teor é recusado', await reg(ln, 'LAU-N', 365, 99, 'null'), /não controla teor/);
  falha('laudo vencido é recusado', await reg(l1, 'LAU-V', -1, 99, 'null', 'Motivo qualquer válido'), /está vencido/);
  falha('laudo sem número é recusado', await reg(l1, null, 365, 99, 'null', 'Motivo qualquer válido'), /número do laudo/);
  falha('teor zero é recusado', await reg(l1, 'LAU-Z', 365, 0, 'null', 'Motivo qualquer válido'), /Informe o teor/);
  falha('teor acima de 120 é recusado', await reg(l1, 'LAU-Z', 365, 121, 'null', 'Motivo qualquer válido'), /até 120/);
  falha('pureza acima de 100 é recusada', await reg(l1, 'LAU-Z', 365, 99, 101, 'Motivo qualquer válido'), /grau de pureza/);
  falha('laudo repetido no mesmo lote é recusado', await reg(l1, 'LAU-001', 365, 99, 'null', 'Motivo qualquer válido'), /já foi registrado/);
  falha('substituir sem motivo é recusado', await reg(l1, 'LAU-003', 365, 99.1, 'null'), /motivo da substituição/);
  falha('motivo curto é recusado', await reg(l1, 'LAU-003', 365, 99.1, 'null', 'curto'), /motivo da substituição/);

  console.log('  substituir e histórico');
  r = await reg(l1, 'LAU-003', 400, 99.1, 99.8, 'Novo laudo do fornecedor');
  registrar('substitui com motivo', !r.erro, r.erro);
  j = await info(l1);
  registrar('o vigente agora é o novo', j?.vigente?.numero_laudo === 'LAU-003', JSON.stringify(j?.vigente));
  registrar('o anterior fica no histórico como substituído', j?.historico?.length === 2 && j.historico.some((h) => h.numero_laudo === 'LAU-001' && h.situacao === 'substituido' && h.substituido_em) && j.historico.find((h) => h.numero_laudo === 'LAU-003').motivo === 'Novo laudo do fornecedor', JSON.stringify(j?.historico));
  registrar('há um só vigente por lote', (await q(`select count(*)::int n from ilab.lote_teores where lote_id = '${l1}' and situacao = 'vigente'`))[0].n === 1);

  console.log('  não se altera nem se apaga');
  await dono();
  const id1 = (await q(`select id from ilab.lote_teores where lote_id = '${l1}' and numero_laudo = 'LAU-001'`))[0].id;
  falha('o teor gravado não se altera', await tenta(`update ilab.lote_teores set teor = 50 where id = '${id1}'`), /não podem ser alterados/);
  falha('o laudo não se apaga', await tenta(`delete from ilab.lote_teores where id = '${id1}'`), /não podem ser alterados/);
  falha('a tabela não se esvazia', await tenta(`truncate ilab.lote_teores`), /não podem ser alterados/);

  console.log('  acesso');
  await como(X);
  falha('sem perfil não registra', await reg(l2, 'LAU-X', 365, 99, 'null'), /permissão/);
  falha('sem perfil não consulta', await tenta(`select ilab.teores_do_lote('${l1}') j`), /permissão/);
  await como(L1);
  falha('só consulta não registra', await reg(l2, 'LAU-Y', 365, 99, 'null'), /permissão/);
  j = await info(l1);
  registrar('só consulta vê o vigente, sem o histórico', j?.vigente?.numero_laudo === 'LAU-003' && j.historico_permitido === false && j.historico.length === 0, JSON.stringify(j));
  await como(B);
  falha('outra empresa não enxerga o lote', await tenta(`select ilab.teores_do_lote('${l1}') j`), /Lote não encontrado/);
  falha('outra empresa não registra', await reg(l1, 'LAU-B', 365, 99, 'null'), /Lote não encontrado/);
  await como(A);
  registrar('a auditoria registra o laudo', (await q(`select count(*)::int n from ilab.auditoria where tabela = 'lote_teores'`))[0].n >= 3);
}
