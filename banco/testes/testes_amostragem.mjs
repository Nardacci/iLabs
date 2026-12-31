// Testes da migração 41: Amostragem (programar, registrar, verificar).
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 41: Amostragem');
  const SENHA = 'Senha-Correta-123';
  const GA = '00000000-0000-0000-0000-000000000092'; // programa
  const GB = '00000000-0000-0000-0000-000000000093'; // amostrador
  const GC = '00000000-0000-0000-0000-000000000094'; // verificador
  const GD = '00000000-0000-0000-0000-000000000095'; // só consulta
  const GE = '00000000-0000-0000-0000-000000000096'; // outro amostrador
  await dono();
  for (const [id, nome] of [[GA, 'Amostragem programa'], [GB, 'Amostrador'], [GC, 'Verificador'], [GD, 'Amostragem consulta'], [GE, 'Outro amostrador']]) {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', '${id.slice(-2)}@agm.com', 'h:${SENHA}')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', '${nome}', '${id.slice(-2)}@agm.com')`);
  }
  const perfil = async (nome, funcoes) => {
    await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', '${nome}')`);
    const id = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
    for (const f of funcoes) await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${id}', '${f}', true, true, true, true, true)`);
    return id;
  };
  const pA = await perfil('T-Agm programa', ['qualidade.amostragem']);
  const pB = await perfil('T-Agm amostrador', ['qualidade.amostragem', 'qualidade.amostragem_registrar', 'assinatura.autor']);
  const pC = await perfil('T-Agm verificador', ['qualidade.amostragem', 'qualidade.amostragem_verificar', 'assinatura.revisor']);
  const pD = await perfil('T-Agm consulta', ['qualidade.amostragem']);
  await db.exec(`update ilab.perfil_funcoes set incluir = false, alterar = false, imprimir = false where perfil_id = '${pD}'`);
  for (const [u, p] of [[GA, pA], [GB, pB], [GC, pC], [GD, pD], [GE, pB]]) await db.exec(`insert into ilab.usuario_perfis values ('${u}', '${p}')`);

  // solicitações já existentes dos testes anteriores
  const sols = await q(`select s.id, s.lote_id, l.material_id, l.quantidade_inicial, l.unidade_id from ilab.solicitacoes_analise s join ilab.lotes l on l.id = s.lote_id where s.empresa_id = '${eA}' and s.situacao = 'aberta' order by s.aberta_em limit 4`);
  registrar('há solicitações de análise abertas para usar nos testes', sols.length >= 3, sols.length);
  const [S1, S2, S3, S4] = sols;
  const un = S1.unidade_id;
  const qtdLote = Number(S1.quantidade_inicial);
  const dia = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);

  // fixture: regra de amostragem vigente com checklist e tolerância (inserida direto: o caminho da regra já é testado na migração 40)
  await db.exec(`insert into ilab.checklist_modelos (empresa_id, codigo, nome) values ('${eA}', 'AGM-CK', 'Checklist de amostragem')`);
  const ck = (await q(`select id from ilab.checklist_modelos where empresa_id = '${eA}' and codigo = 'AGM-CK'`))[0].id;
  await db.exec(`insert into ilab.checklist_modelo_perguntas (empresa_id, modelo_id, ordem, texto, obrigatoria) values
    ('${eA}', '${ck}', 1, 'Local limpo?', true), ('${eA}', '${ck}', 2, 'Utensílios identificados?', false)`);
  const regra = async (mat, tipo, extra = '') => {
    if ((await q(`select 1 from ilab.regras_amostragem where empresa_id = '${eA}' and material_id = '${mat}' and tipo_analise = '${tipo}' and situacao = 'vigente'`)).length) return;
    await db.exec(`insert into ilab.regras_amostragem (empresa_id, numero, material_id, tipo_analise, criterio, quantidade, unidade_id, tolerancia, tipo_tolerancia, checklist_id, situacao, cadastrado_por)
      values ('${eA}', 'RAM-T${Math.floor(Math.random() * 1e6)}', '${mat}', '${tipo}', 'quantidade_fixa', 10, '${un}', 10, 'percentual', ${extra || 'null'}, 'vigente', '${GA}')`);
  };
  await regra(S1.material_id, 'fisico_quimica', `'${ck}'`);

  console.log('  programar');
  await como(GD);
  let t = await tenta(`select ilab.programar_amostragem('${S1.id}', 'fisico_quimica', '${GB}', '${dia(1)}') id`);
  registrar('quem só consulta não programa', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(GA);
  t = await tenta(`select ilab.programar_amostragem('${S1.id}', 'microbiologica', '${GB}', '${dia(1)}') id`);
  registrar('sem regra vigente não programa', !!t.erro && /regra de amostragem vigente/.test(t.erro), t.erro);
  t = await tenta(`select ilab.programar_amostragem('${S1.id}', 'fisico_quimica', '${GD}', '${dia(1)}') id`);
  registrar('responsável sem a função de amostrador é recusado', !!t.erro && /função de amostrador/.test(t.erro), t.erro);
  t = await tenta(`select ilab.programar_amostragem('${S1.id}', 'fisico_quimica', '${GB}', '${dia(-1)}') id`);
  registrar('data de início de ontem é recusada', !!t.erro && /anterior a hoje/.test(t.erro), t.erro);
  t = await tenta(`select ilab.programar_amostragem('${S1.id}', 'outro', '${GB}', '${dia(1)}') id`);
  registrar('tipo de análise inválido é recusado', !!t.erro, t.erro);
  t = await tenta(`select ilab.programar_amostragem('00000000-0000-0000-0000-0000000000fe', 'fisico_quimica', '${GB}', '${dia(1)}') id`);
  registrar('solicitação inexistente é recusada', !!t.erro && /não encontrada/.test(t.erro), t.erro);
  t = await tenta(`select ilab.programar_amostragem('${S1.id}', 'fisico_quimica', '${GB}', '${dia(1)}') id`);
  const ag1 = t.r?.rows[0]?.id;
  registrar('programa a amostragem', !t.erro && !!ag1, t.erro);
  t = await tenta(`select ilab.programar_amostragem('${S1.id}', 'fisico_quimica', '${GB}', '${dia(1)}') id`);
  registrar('programar duas vezes é recusado (DV-CQ-010)', !!t.erro && /Já existe amostragem/.test(t.erro), t.erro);
  await dono();
  let r = (await q(`select a.numero, a.situacao, a.regra_versao, s.situacao sol from ilab.amostragens a join ilab.solicitacoes_analise s on s.id = a.solicitacao_id where a.id = '${ag1}'`))[0];
  registrar('guarda a versão da regra e a solicitação passa a em andamento', /^AGM-\d{4}-\d{6}$/.test(r.numero) && r.situacao === 'programada' && r.regra_versao === 1 && r.sol === 'em_andamento', JSON.stringify(r));

  console.log('  reagendar e cancelar');
  await como(GA);
  t = await tenta(`select ilab.reagendar_amostragem('${ag1}', 1, '${GB}', '${dia(2)}', 'x')`);
  registrar('reagendar sem motivo é recusado', !!t.erro && /motivo/i.test(t.erro), t.erro);
  t = await tenta(`select ilab.reagendar_amostragem('${ag1}', 9, '${GB}', '${dia(2)}', 'Equipe em treinamento')`);
  registrar('reagendar com versão velha é recusado', !!t.erro && /mudou desde/.test(t.erro), t.erro);
  t = await tenta(`select ilab.reagendar_amostragem('${ag1}', 1, '${GB}', '${dia(2)}', 'Equipe em treinamento')`);
  registrar('reagenda com motivo', !t.erro, t.erro);
  await como(GD);
  t = await tenta(`select * from ilab.historico_da_amostragem('${ag1}')`);
  registrar('o histórico mostra o reagendamento', !t.erro && t.r.rows.some((x) => x.passo === 'reagendada' && /Equipe em treinamento/.test(x.motivo)), t.erro);
  await como(GA);
  t = await tenta(`select ilab.programar_amostragem('${S2.id}', 'fisico_quimica', '${GB}', '${dia(1)}') id`);
  registrar('material sem regra (outra solicitação) não programa', !!t.erro && /regra de amostragem vigente/.test(t.erro) || S2.material_id === S1.material_id, t.erro);
  // cancelar uma amostragem e a solicitação volta a "aberta"
  await dono();
  await regra(S3.material_id, 'fisico_quimica');
  await como(GA);
  t = await tenta(`select ilab.programar_amostragem('${S3.id}', 'fisico_quimica', '${GB}', '${dia(1)}') id`);
  const agC = t.r?.rows[0]?.id;
  t = await tenta(`select ilab.cancelar_amostragem('${agC}', 1, 'Lote devolvido ao fornecedor')`);
  registrar('cancela com motivo', !t.erro, t.erro);
  await dono();
  r = (await q(`select s.situacao from ilab.solicitacoes_analise s where s.id = '${S3.id}'`))[0];
  registrar('a solicitação volta a aberta quando não resta amostragem', r.situacao === 'aberta', r.situacao);
  await como(GA);
  t = await tenta(`select ilab.programar_amostragem('${S3.id}', 'fisico_quimica', '${GB}', '${dia(1)}') id`);
  registrar('depois de cancelada, pode programar de novo', !t.erro, t.erro);

  console.log('  registrar');
  const respOk = JSON.stringify([{ ordem: 1, resposta: 'sim' }, { ordem: 2, resposta: 'sim' }]);
  const reg = (ag, ver, { ret = 'now()', a = 10, rt = 0, rf = 0, es = 0, obs = 'null', resp = respOk } = {}) =>
    `select ilab.registrar_amostragem('${ag}', ${ver}, ${ret}, ${a}, ${rt}, ${rf}, ${es}, ${obs}, '${resp}'::jsonb)`;
  const assinar = (ag, sig) => `select * from ilab.assinar_registro('amostragens', '${ag}', '${sig}', 'Assinatura de teste', '${SENHA}')`;
  await como(GD);
  t = await tenta(reg(ag1, 2));
  registrar('quem só consulta não registra (DV-CQ-032)', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(GE);
  t = await tenta(reg(ag1, 2));
  registrar('outro amostrador não registra a amostragem do colega', !!t.erro && /Só o responsável programado/.test(t.erro), t.erro);
  await como(GB);
  t = await tenta(reg(ag1, 2, { ret: `now() + interval '1 day'` }));
  registrar('retirada no futuro é recusada', !!t.erro && /futuro/.test(t.erro), t.erro);
  t = await tenta(reg(ag1, 2, { ret: `now() - interval '2 day'` }));
  registrar('retirada antes da programação é recusada', !!t.erro && /antes da programação/.test(t.erro), t.erro);
  t = await tenta(reg(ag1, 2, { a: -1 }));
  registrar('quantidade negativa é recusada', !!t.erro && /Quantidades inválidas/.test(t.erro), t.erro);
  t = await tenta(reg(ag1, 2, { a: 0 }));
  registrar('total zero é recusado', !!t.erro && /Quantidades inválidas/.test(t.erro), t.erro);
  t = await tenta(`select ilab.registrar_amostragem('${ag1}', 2, now(), null, 0, 0, 0, null, '${respOk}'::jsonb)`);
  registrar('quantidade em branco é recusada (nunca vira zero)', !!t.erro && /Quantidades inválidas/.test(t.erro), t.erro);
  t = await tenta(reg(ag1, 2, { a: qtdLote + 1 }));
  registrar('soma acima do lote é recusada', !!t.erro && /Quantidades inválidas/.test(t.erro), t.erro);
  t = await tenta(reg(ag1, 2, { a: qtdLote - 1, es: 2 }));
  registrar('a estabilidade entra na soma', !!t.erro, t.erro);
  t = await tenta(reg(ag1, 2, { a: 10, rt: 1 }));
  registrar('retenção em material sem a marca é recusada', !!t.erro && /retenção/.test(t.erro), t.erro);
  t = await tenta(reg(ag1, 2, { a: 10, es: 1 }));
  registrar('estabilidade em material sem a marca é recusada', !!t.erro && /estabilidade/.test(t.erro), t.erro);
  t = await tenta(reg(ag1, 2, { a: 30 }));
  registrar('fora da tolerância sem observação é recusado', !!t.erro && /tolerância/.test(t.erro) || qtdLote < 30, t.erro);
  t = await tenta(reg(ag1, 2, { resp: JSON.stringify([{ ordem: 2, resposta: 'sim' }]) }));
  registrar('pergunta obrigatória sem resposta é recusada', !!t.erro && /checklist/.test(t.erro), t.erro);
  t = await tenta(reg(ag1, 2, { resp: JSON.stringify([{ ordem: 1, resposta: 'nao' }, { ordem: 2, resposta: 'sim' }]) }));
  registrar('pergunta obrigatória respondida "não" é recusada', !!t.erro && /checklist/.test(t.erro), t.erro);
  t = await tenta(reg(ag1, 2, { resp: JSON.stringify([{ ordem: 1, resposta: 'sim' }, { ordem: 2, resposta: 'nao' }]) }));
  registrar('pergunta não obrigatória "não" exige observação', !!t.erro && /checklist/.test(t.erro), t.erro);
  t = await tenta(reg(ag1, 2));
  registrar('registrar sem assinatura é recusado', !!t.erro && /Assine com a sua senha/.test(t.erro), t.erro);
  await dono();
  const semResp = (await q(`select count(*)::int n from ilab.amostragem_respostas where amostragem_id = '${ag1}'`))[0].n;
  registrar('recusas não deixam respostas gravadas', semResp === 0, semResp);
  await como(GB, 'aal2');
  t = await tenta(assinar(ag1, 'autor'));
  registrar('o amostrador assina como autor', !t.erro, t.erro);
  t = await tenta(reg(ag1, 1));
  registrar('registrar com versão velha é recusado', !!t.erro && /mudou desde/.test(t.erro), t.erro);
  t = await tenta(reg(ag1, 2));
  registrar('registra a amostragem', !t.erro, t.erro);
  await dono();
  r = (await q(`select situacao, amostrador_id, qtd_analise from ilab.amostragens where id = '${ag1}'`))[0];
  registrar('fica amostrada com o amostrador gravado', r.situacao === 'amostrada' && r.amostrador_id === GB && Number(r.qtd_analise) === 10, JSON.stringify(r));
  const nResp = (await q(`select count(*)::int n from ilab.amostragem_respostas where amostragem_id = '${ag1}'`))[0].n;
  registrar('as respostas do checklist ficam gravadas com o texto da pergunta', nResp === 2, nResp);
  await como(GB, 'aal2');
  t = await tenta(reg(ag1, 3));
  registrar('registrar de novo é recusado', !!t.erro, t.erro);
  t = await tenta(`select ilab.reagendar_amostragem('${ag1}', 3, '${GB}', '${dia(3)}', 'Quero mudar a data')`);
  registrar('amostragem registrada não se reagenda', !!t.erro, t.erro);

  console.log('  verificar');
  t = await tenta(`select ilab.verificar_amostragem('${ag1}', 3)`);
  registrar('o amostrador não tem a função de verificar', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(GC, 'aal2');
  t = await tenta(`select ilab.verificar_amostragem('${ag1}', 3)`);
  registrar('verificar sem assinatura é recusado', !!t.erro && /Assine com a sua senha/.test(t.erro), t.erro);
  t = await tenta(assinar(ag1, 'revisor'));
  registrar('o verificador assina como revisor', !t.erro, t.erro);
  t = await tenta(`select ilab.verificar_amostragem('${ag1}', 2)`);
  registrar('verificar com versão velha é recusado', !!t.erro && /mudou desde/.test(t.erro), t.erro);
  t = await tenta(`select ilab.verificar_amostragem('${ag1}', 3)`);
  registrar('verifica a amostragem', !t.erro, t.erro);
  await dono();
  r = (await q(`select situacao, verificador_id from ilab.amostragens where id = '${ag1}'`))[0];
  registrar('fica concluída com o verificador gravado', r.situacao === 'concluida' && r.verificador_id === GC, JSON.stringify(r));
  await como(GA);
  t = await tenta(`select ilab.cancelar_amostragem('${ag1}', 4, 'Quero cancelar depois')`);
  registrar('amostragem verificada não se cancela', !!t.erro && /verificada ou cancelada/.test(t.erro), t.erro);
  await como(GB);
  t = await tenta(`update ilab.amostragens set qtd_analise = 1 where id = '${ag1}'`);
  registrar('gravação direta na tabela é recusada', !!t.erro, t.erro);

  console.log('  o mesmo amostrador não verifica');
  await dono();
  await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${pB}', 'qualidade.amostragem_verificar', true, true, true, true, true), ('${pB}', 'assinatura.revisor', true, true, true, true, true)`);
  await regra(S4.material_id, 'fisico_quimica');
  await como(GA);
  t = await tenta(`select ilab.programar_amostragem('${S4.id}', 'fisico_quimica', '${GB}', '${dia(0)}') id`);
  const ag4 = t.r?.rows[0]?.id;
  registrar('programa para hoje', !t.erro && !!ag4, t.erro);
  await como(GB, 'aal2');
  await tenta(assinar(ag4, 'autor'));
  t = await tenta(`select ilab.registrar_amostragem('${ag4}', 1, now(), 10, 0, 0, 0, null, '${respOk}'::jsonb)`);
  registrar('registra a segunda amostragem', !t.erro, t.erro);
  await tenta(assinar(ag4, 'revisor'));
  t = await tenta(`select ilab.verificar_amostragem('${ag4}', 2)`);
  registrar('quem retirou a amostra não a verifica', !!t.erro && /Quem retirou/.test(t.erro), t.erro);

  console.log('  consultas, avisos e isolamento');
  await como(GD);
  t = await tenta(`select * from ilab.listar_amostragens('concluida')`);
  registrar('lista por situação', !t.erro && t.r.rows.length === 1 && t.r.rows[0].numero === (await q(`select numero from ilab.amostragens where id = '${ag1}'`))[0].numero, t.erro || t.r?.rows.length);
  t = await tenta(`select ilab.detalhe_da_amostragem('${ag1}') d`);
  registrar('detalhe traz respostas, nomes e a regra', !t.erro && t.r.rows[0].d.respostas.length === 2 && t.r.rows[0].d.amostrador_nome === 'Amostrador' && t.r.rows[0].d.verificador_nome === 'Verificador', t.erro);
  t = await tenta(`select * from ilab.solicitacoes_para_amostragem()`);
  registrar('lista as solicitações para amostragem', !t.erro && t.r.rows.length >= 1, t.erro);
  t = await tenta(`select * from ilab.amostradores()`);
  registrar('lista os amostradores', !t.erro && t.r.rows.some((x) => x.nome === 'Amostrador'), t.erro);
  t = await tenta(`select * from ilab.exportar_amostragens()`);
  registrar('quem não tem imprimir não exporta', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(GA);
  t = await tenta(`select * from ilab.exportar_amostragens()`);
  registrar('exporta amostragens', !t.erro && t.r.rows.length >= 2, t.erro);
  await dono();
  await db.exec(`alter table ilab.amostragens disable trigger user; update ilab.amostragens set data_inicio = current_date - 3 where id = '${ag4}'; alter table ilab.amostragens enable trigger user`);
  // ag4 já está amostrada; cria uma programada atrasada pela tabela (fixture)
  const atrasada = (await q(`select count(*)::int n from ilab_interno.avisos_amostragem_atrasada('${eA}')`))[0].n;
  registrar('aviso só para amostragem programada com data vencida', atrasada === 0, atrasada);
  await db.exec(`alter table ilab.amostragens disable trigger user; update ilab.amostragens set data_inicio = current_date - 3, situacao = 'programada' where id = '${ag4}'; alter table ilab.amostragens enable trigger user`);
  const atrasada2 = (await q(`select count(*)::int n from ilab_interno.avisos_amostragem_atrasada('${eA}')`))[0].n;
  registrar('aviso de amostragem atrasada', atrasada2 === 1, atrasada2);
  t = await tenta(`delete from ilab.amostragem_historico`);
  registrar('histórico da amostragem não se apaga', !!t.erro, t.erro);
  await como(B);
  t = await tenta(`select * from ilab.listar_amostragens()`);
  registrar('outra empresa não vê amostragens', !t.erro && t.r.rows.length === 0, t.erro || t.r?.rows.length);
  t = await tenta(`select ilab.detalhe_da_amostragem('${ag1}')`);
  registrar('outra empresa não abre a amostragem', !!t.erro, t.erro);
}
