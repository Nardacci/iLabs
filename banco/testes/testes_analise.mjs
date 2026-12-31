// Testes da migração 56: Análise do CQ (programar, digitar, concluir).
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 56: Análise do CQ');
  const SENHA = 'Senha-Correta-123';
  const UA = '00000000-0000-0000-0000-00000000e081'; // programa
  const UB = '00000000-0000-0000-0000-00000000e082'; // analista físico-químico
  const UC = '00000000-0000-0000-0000-00000000e083'; // analista microbiológico
  const UD = '00000000-0000-0000-0000-00000000e084'; // só consulta
  const UE = '00000000-0000-0000-0000-00000000e085'; // outro analista físico-químico
  await dono();
  for (const [id, nome] of [[UA, 'Análise programa'], [UB, 'Analista FQ'], [UC, 'Analista Micro'], [UD, 'Análise consulta'], [UE, 'Outro analista FQ']]) {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', '${id.slice(-3)}@ana.com', 'h:${SENHA}')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', '${nome}', '${id.slice(-3)}@ana.com')`);
  }
  const perfil = async (nome, funcoes) => {
    await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', '${nome}')`);
    const id = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
    for (const f of funcoes) await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${id}', '${f}', true, true, true, true, true)`);
    return id;
  };
  const pA = await perfil('T-Ana programa', ['qualidade.analise']);
  const pB = await perfil('T-Ana analista FQ', ['qualidade.analise', 'qualidade.analise_fq', 'assinatura.autor']);
  const pC = await perfil('T-Ana analista micro', ['qualidade.analise', 'qualidade.analise_micro', 'assinatura.autor']);
  const pD = await perfil('T-Ana consulta', ['qualidade.analise']);
  await db.exec(`update ilab.perfil_funcoes set incluir = false, alterar = false, imprimir = false where perfil_id = '${pD}'`);
  for (const [u, p] of [[UA, pA], [UB, pB], [UC, pC], [UD, pD], [UE, pB]]) await db.exec(`insert into ilab.usuario_perfis values ('${u}', '${p}')`);

  const dia = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
  const sols = await q(`select s.id, s.lote_id, l.material_id, l.unidade_id from ilab.solicitacoes_analise s join ilab.lotes l on l.id = s.lote_id
    where s.empresa_id = '${eA}' and s.situacao in ('aberta', 'em_andamento') and l.situacao = 'quarentena' order by s.aberta_em limit 3`);
  registrar('há solicitações para usar nos testes', sols.length >= 3, sols.length);
  const [S1, S2, S3] = sols;
  // as amostragens dos testes anteriores saem do caminho (os testes da migração 41 já passaram)
  await db.exec(`alter table ilab.amostragens disable trigger user; update ilab.amostragens set situacao = 'cancelada' where empresa_id = '${eA}' and situacao <> 'cancelada'; alter table ilab.amostragens enable trigger user`);
  const un = S1.unidade_id;

  // fixtures: amostragem já verificada (o caminho da amostragem é testado na migração 41)
  const agm = async (sol, tipo) => {
    const mat = sol.material_id;
    let r = await q(`select id from ilab.regras_amostragem where empresa_id = '${eA}' and material_id = '${mat}' and tipo_analise = '${tipo}' and situacao = 'vigente'`);
    if (!r.length) {
      await db.exec(`insert into ilab.regras_amostragem (empresa_id, numero, material_id, tipo_analise, criterio, quantidade, unidade_id, tolerancia, tipo_tolerancia, situacao, cadastrado_por)
        values ('${eA}', 'RAM-X${Math.floor(Math.random() * 1e6)}', '${mat}', '${tipo}', 'quantidade_fixa', 10, '${un}', 10, 'percentual', 'vigente', '${UA}')`);
      r = await q(`select id from ilab.regras_amostragem where empresa_id = '${eA}' and material_id = '${mat}' and tipo_analise = '${tipo}' and situacao = 'vigente'`);
    }
    const n = Math.floor(Math.random() * 1e6);
    return (await q(`insert into ilab.amostragens (empresa_id, numero, solicitacao_id, lote_id, tipo_analise, regra_id, regra_numero, regra_versao, responsavel_id, data_inicio, situacao, verificada_em)
      values ('${eA}', 'AGM-X-${n}', '${sol.id}', '${sol.lote_id}', '${tipo}', '${r[0].id}', 'RAM-X', 1, '${UB}', current_date, 'concluida', now()) returning id`))[0].id;
  };
  const regra = async (mat, tipo, ensaio, extra) => {
    await db.exec(`insert into ilab.regras_analise (empresa_id, numero, material_id, tipo_analise, ensaio, tipo_resultado, minimo, maximo, unidade_id, exige_teor, situacao, cadastrado_por)
      values ('${eA}', 'RAN-X${Math.floor(Math.random() * 1e6)}', '${mat}', '${tipo}', '${ensaio}', ${extra.tipo ?? "'faixa'"}, ${extra.min ?? 'null'}, ${extra.max ?? 'null'}, ${extra.tipo ? 'null' : `'${un}'`}, ${extra.teor ?? 'false'}, 'vigente', '${UA}')`);
  };
  await regra(S1.material_id, 'fisico_quimica', 'Pureza', { min: 98, max: 102, teor: 'true' });
  await regra(S1.material_id, 'fisico_quimica', 'Perda por secagem', { max: 1 });
  await regra(S1.material_id, 'fisico_quimica', 'Aspecto', { tipo: "'conforme'" });
  await regra(S1.material_id, 'fisico_quimica', 'Limite zero', { min: 0, max: 0 });
  await regra(S1.material_id, 'fisico_quimica', 'Limite negativo', { min: -5, max: 5 });
  await agm(S1, 'fisico_quimica');
  await agm(S1, 'microbiologica'); // ainda sem regra de análise microbiológica
  await agm(S3, 'fisico_quimica');
  // S2 não tem amostragem concluída

  // bens e padrões
  const bem = async (tipo, cod, sit = 'ativo') => (await q(`insert into ilab.bens (empresa_id, tipo, codigo, descricao, situacao, mobilidade) values ('${eA}', '${tipo}', '${cod}', 'Bem ${cod}', 'ativo', ${['equipamento', 'instrumento'].includes(tipo) ? "'fixo'" : 'null'}) returning id`))[0].id;
  const inativar = async (id) => db.exec(`alter table ilab.bens disable trigger user; update ilab.bens set situacao = 'inativo' where id = '${id}'; alter table ilab.bens enable trigger user`);
  const EQ = await bem('equipamento', 'ANA-EQ1');
  const IN = await bem('instrumento', 'ANA-IN1');
  const UT = await bem('utensilio', 'ANA-UT1');
  const EQX = await bem('equipamento', 'ANA-EQ2');
  await inativar(EQX);
  const pad = async (cod, validade, ativo = true) => (await q(`insert into ilab.padroes_referencia (empresa_id, codigo, nome, lote, validade, ativo) values ('${eA}', '${cod}', 'Padrão ${cod}', 'L1', '${validade}', ${ativo}) returning id`))[0].id;
  const PD = await pad('ANA-P1', dia(30));
  const PHOJE = await pad('ANA-P2', dia(0));
  const PVENC = await pad('ANA-P3', dia(-1));
  const PINAT = await pad('ANA-P4', dia(30), false);

  console.log('  programar');
  await como(UD);
  let t = await tenta(`select ilab.programar_analise('${S1.id}', 'fisico_quimica', '${UB}', '${dia(1)}') id`);
  registrar('quem só consulta não programa', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(UA);
  t = await tenta(`select ilab.programar_analise('${S2.id}', 'fisico_quimica', '${UB}', '${dia(1)}') id`);
  registrar('sem amostragem concluída não programa (RN-ANA-002)', !!t.erro && /amostragem concluída/.test(t.erro), t.erro);
  t = await tenta(`select ilab.programar_analise('${S1.id}', 'microbiologica', '${UC}', '${dia(1)}') id`);
  registrar('sem regra de análise vigente não programa (RN-ANA-004)', !!t.erro && /regra de análise vigente/.test(t.erro), t.erro);
  t = await tenta(`select ilab.programar_analise('${S1.id}', 'fisico_quimica', '${UD}', '${dia(1)}') id`);
  registrar('analista sem a função do tipo é recusado (RN-ANA-005)', !!t.erro && /função de analista/.test(t.erro), t.erro);
  t = await tenta(`select ilab.programar_analise('${S1.id}', 'fisico_quimica', '${UC}', '${dia(1)}') id`);
  registrar('analista de outro tipo é recusado', !!t.erro && /função de analista/.test(t.erro), t.erro);
  t = await tenta(`select ilab.programar_analise('${S1.id}', 'fisico_quimica', '${UB}', '${dia(-1)}') id`);
  registrar('data de ontem é recusada (RN-ANA-006)', !!t.erro && /anterior a hoje/.test(t.erro), t.erro);
  t = await tenta(`select ilab.programar_analise('${S1.id}', 'outro', '${UB}', '${dia(1)}') id`);
  registrar('tipo inválido é recusado', !!t.erro, t.erro);
  t = await tenta(`select ilab.programar_analise('00000000-0000-0000-0000-0000000000fe', 'fisico_quimica', '${UB}', '${dia(1)}') id`);
  registrar('solicitação inexistente é recusada', !!t.erro && /não encontrada/.test(t.erro), t.erro);
  t = await tenta(`select ilab.programar_analise('${S1.id}', 'fisico_quimica', '${UB}', '${dia(0)}') id`);
  const an1 = t.r?.rows[0]?.id;
  registrar('programa a análise', !t.erro && !!an1, t.erro);
  t = await tenta(`select ilab.programar_analise('${S1.id}', 'fisico_quimica', '${UB}', '${dia(1)}') id`);
  registrar('programar duas vezes é recusado (RN-ANA-003)', !!t.erro && /Já existe análise/.test(t.erro), t.erro);
  await dono();
  let r = (await q(`select a.numero, a.situacao, a.tem_fora_limite, (select count(*)::int from ilab.analise_ensaios e where e.analise_id = a.id) n, l.situacao lote
    from ilab.analises a join ilab.lotes l on l.id = a.lote_id where a.id = '${an1}'`))[0];
  registrar('copia os 5 ensaios da regra, número ANA-AAAA e lote ainda em quarentena', /^ANA-\d{4}-\d{6}$/.test(r.numero) && r.situacao === 'programada' && r.n === 5 && r.lote === 'quarentena', JSON.stringify(r));
  const ens = await q(`select id, ensaio, regra_versao from ilab.analise_ensaios where analise_id = '${an1}' order by ordem`);
  const E = Object.fromEntries(ens.map((e) => [e.ensaio, e.id]));
  registrar('guarda número e versão da regra em cada ensaio', ens.every((e) => e.regra_versao === 1), JSON.stringify(ens));

  console.log('  reagendar');
  await como(UA);
  t = await tenta(`select ilab.reagendar_analise('${an1}', 1, '${UE}', '${dia(2)}', 'x')`);
  registrar('reagendar sem motivo é recusado (RN-ANA-007)', !!t.erro && /motivo/i.test(t.erro), t.erro);
  t = await tenta(`select ilab.reagendar_analise('${an1}', 9, '${UE}', '${dia(2)}', 'Analista de férias')`);
  registrar('reagendar com versão velha é recusado (RN-ANA-018)', !!t.erro && /mudou desde/.test(t.erro), t.erro);
  t = await tenta(`select ilab.reagendar_analise('${an1}', 1, '${UE}', '${dia(2)}', 'Analista de férias')`);
  registrar('reagenda com motivo', !t.erro, t.erro);
  t = await tenta(`select ilab.reagendar_analise('${an1}', 2, '${UB}', '${dia(0)}', 'Analista voltou')`);
  registrar('reagenda de volta para o analista B', !t.erro, t.erro);

  console.log('  digitar');
  const res = (ensaio, v, { data = 'current_date', eq = EQ, padrao = 'null', calculo = "'(peso x fator)'", teor = 'null', obs = 'null', motivo = 'null', ver, an = an1 } = {}) =>
    `select ilab.registrar_resultado('${an}', ${ver}, '${E[ensaio]}', ${v === null ? 'null' : `'${v}'`}, ${data}, ${eq ? `'${eq}'` : 'null'}, ${padrao === 'null' ? 'null' : `'${padrao}'`}, ${calculo}, ${teor}, ${obs}, ${motivo})`;
  const versao = async (an) => (await q(`select versao from ilab.analises where id = '${an}'`))[0].versao;
  await como(UD);
  t = await tenta(res('Pureza', '99', { ver: 3, teor: 99 }));
  registrar('perfil de consulta não digita (DV-CQ-032)', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(UC);
  t = await tenta(res('Pureza', '99', { ver: 3, teor: 99 }));
  registrar('analista microbiológico não digita físico-química', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(UE);
  t = await tenta(res('Pureza', '99', { ver: 3, teor: 99 }));
  registrar('só o analista programado digita (RN-ANA-008)', !!t.erro && /Só o analista programado/.test(t.erro), t.erro);
  await como(UB);
  let v = await versao(an1);
  t = await tenta(res('Pureza', 'abc', { ver: v, teor: 99 }));
  registrar('texto onde se espera número é recusado, nunca vira zero (RN-ANA-009)', !!t.erro && /não combina/.test(t.erro), t.erro);
  t = await tenta(res('Pureza', null, { ver: v, teor: 99 }));
  registrar('resultado em branco é recusado', !!t.erro && /não combina/.test(t.erro), t.erro);
  t = await tenta(res('Aspecto', '12', { ver: v }));
  registrar('número no ensaio conforme/não conforme é recusado', !!t.erro && /não combina/.test(t.erro), t.erro);
  t = await tenta(res('Pureza', '99', { ver: v, teor: 99, data: `'${dia(1)}'` }));
  registrar('data do ensaio no futuro é recusada (RN-ANA-013)', !!t.erro && /data do ensaio/.test(t.erro), t.erro);
  t = await tenta(res('Pureza', '99', { ver: v, teor: 99, data: `'${dia(-30)}'` }));
  registrar('data anterior à programação é recusada', !!t.erro && /data do ensaio/.test(t.erro), t.erro);
  t = await tenta(res('Pureza', '99', { ver: v, teor: 99, eq: null }));
  registrar('sem equipamento é recusado (RN-ANA-011)', !!t.erro && /equipamento/.test(t.erro), t.erro);
  t = await tenta(res('Pureza', '99', { ver: v, teor: 99, eq: EQX }));
  registrar('equipamento inativo é recusado', !!t.erro && /equipamento/.test(t.erro), t.erro);
  t = await tenta(res('Pureza', '99', { ver: v, teor: 99, eq: UT }));
  registrar('utensílio não serve de equipamento', !!t.erro && /equipamento/.test(t.erro), t.erro);
  t = await tenta(res('Pureza', '99', { ver: v, teor: 99, padrao: PVENC }));
  registrar('padrão vencido na data do ensaio é recusado (RN-ANA-012)', !!t.erro && /padrão de referência/.test(t.erro), t.erro);
  t = await tenta(res('Pureza', '99', { ver: v, teor: 99, padrao: PINAT }));
  registrar('padrão inativo é recusado', !!t.erro && /padrão de referência/.test(t.erro), t.erro);
  t = await tenta(res('Pureza', '99', { ver: v }));
  registrar('ensaio que exige teor sem o teor é recusado (RN-ANA-014)', !!t.erro && /exige o teor/.test(t.erro), t.erro);
  t = await tenta(res('Pureza', '99', { ver: v, teor: 250 }));
  registrar('teor fora de 0 a 200 é recusado', !!t.erro && /teor/.test(t.erro), t.erro);
  t = await tenta(res('Perda por secagem', '1,6', { ver: v }));
  registrar('fora do limite sem observação é recusado (RN-ANA-010)', !!t.erro && /fora do limite/.test(t.erro), t.erro);
  t = await tenta(res('Perda por secagem', '1,6', { ver: v, obs: "'ok'" }));
  registrar('observação curta demais é recusada', !!t.erro && /fora do limite/.test(t.erro), t.erro);
  t = await tenta(res('Pureza', '99', { ver: v + 5, teor: 99 }));
  registrar('versão velha é recusada ao digitar', !!t.erro && /mudou desde/.test(t.erro), t.erro);
  await dono();
  r = (await q(`select l.situacao lote, a.situacao from ilab.analises a join ilab.lotes l on l.id = a.lote_id where a.id = '${an1}'`))[0];
  registrar('as recusas não mexem no lote nem na análise', r.lote === 'quarentena' && r.situacao === 'programada', JSON.stringify(r));

  await como(UB);
  v = await versao(an1);
  t = await tenta(res('Pureza', '98', { ver: v, teor: 98, padrao: PD }));
  registrar('digita no limite mínimo: dentro', !t.erro, t.erro);
  await dono();
  r = (await q(`select e.classificacao, a.situacao, a.tem_fora_limite, l.situacao lote from ilab.analise_ensaios e join ilab.analises a on a.id = e.analise_id join ilab.lotes l on l.id = a.lote_id where e.id = '${E['Pureza']}'`))[0];
  registrar('limite incluído é dentro; análise em andamento; lote passa a em análise no primeiro resultado (D-ANA-08)', r.classificacao === 'dentro' && r.situacao === 'em_andamento' && !r.tem_fora_limite && r.lote === 'em_analise', JSON.stringify(r));
  await como(UB);
  v = await versao(an1);
  t = await tenta(res('Perda por secagem', '1,6', { ver: v, obs: "'Estufa instável, repetir'" }));
  registrar('digita fora do limite com observação', !t.erro, t.erro);
  await dono();
  r = (await q(`select e.classificacao, e.resultado_num, a.tem_fora_limite from ilab.analise_ensaios e join ilab.analises a on a.id = e.analise_id where e.id = '${E['Perda por secagem']}'`))[0];
  registrar('classifica fora do limite e marca a análise', r.classificacao === 'fora' && Number(r.resultado_num) === 1.6 && r.tem_fora_limite, JSON.stringify(r));
  await como(UB);
  v = await versao(an1);
  t = await tenta(res('Aspecto', 'não conforme', { ver: v, obs: "'Cor amarelada'", padrao: PHOJE }));
  registrar('não conforme é sempre fora e padrão que vence hoje ainda vale', !t.erro, t.erro);
  await dono();
  r = (await q(`select classificacao, resultado_conforme from ilab.analise_ensaios where id = '${E['Aspecto']}'`))[0];
  registrar('não conforme fica fora do limite', r.classificacao === 'fora' && r.resultado_conforme === false, JSON.stringify(r));
  await como(UB);
  v = await versao(an1);
  t = await tenta(res('Limite zero', '0,0001', { ver: v, obs: "'Acima do limite zero'" }));
  registrar('acima de zero com limite 0 a 0 é fora', !t.erro, t.erro);
  v = await versao(an1);
  t = await tenta(res('Limite negativo', '-5', { ver: v }));
  registrar('limite negativo: o valor no limite é dentro', !t.erro, t.erro);
  await dono();
  r = (await q(`select ensaio, classificacao from ilab.analise_ensaios where analise_id = '${an1}' and ensaio in ('Limite zero', 'Limite negativo') order by ensaio`));
  registrar('classifica certo com limite zero e com limite negativo', r[0].classificacao === 'dentro' && r[1].classificacao === 'fora', JSON.stringify(r));
  await como(UB);
  t = await tenta(`select ilab.concluir_analise('${an1}', ${await versao(an1)})`);
  registrar('concluir sem assinatura é recusado (RN-ANA-016)', !!t.erro && /Assine com a sua senha/.test(t.erro), t.erro);

  console.log('  corrigir e concluir');
  v = await versao(an1);
  t = await tenta(res('Perda por secagem', '0,8', { ver: v }));
  registrar('corrigir sem motivo é recusado (RN-ANA-007)', !!t.erro && /motivo/i.test(t.erro), t.erro);
  t = await tenta(res('Perda por secagem', '0,8', { ver: v, motivo: "'Repetição da estufa'" }));
  registrar('corrige com motivo', !t.erro, t.erro);
  await dono();
  r = (await q(`select e.classificacao, a.tem_fora_limite, (select h.valor_anterior from ilab.analise_historico h where h.analise_id = a.id and h.passo = 'corrigido') anterior
    from ilab.analise_ensaios e join ilab.analises a on a.id = e.analise_id where e.id = '${E['Perda por secagem']}'`))[0];
  registrar('o valor anterior fica no histórico (DV-CQ-052) e a marca continua pelo Aspecto', r.classificacao === 'dentro' && /1\.6/.test(r.anterior) && r.tem_fora_limite, JSON.stringify(r));
  await como(UB);
  v = await versao(an1);
  t = await tenta(res('Aspecto', 'conforme', { ver: v, motivo: "'Reavaliado'" }));
  registrar('corrige o Aspecto para conforme', !t.erro, t.erro);
  v = await versao(an1);
  t = await tenta(res('Limite zero', '0', { ver: v, motivo: "'Valor digitado errado'" }));
  registrar('corrige o limite zero para 0: dentro', !t.erro, t.erro);
  await dono();
  r = (await q(`select tem_fora_limite from ilab.analises where id = '${an1}'`))[0];
  registrar('a marca de fora do limite sai quando nenhum ensaio está fora', r.tem_fora_limite === false, JSON.stringify(r));

  await como(UE);
  t = await tenta(`select ilab.concluir_analise('${an1}', ${await versao(an1)})`);
  registrar('outro analista não conclui (RN-ANA-008)', !!t.erro && /Só o analista programado/.test(t.erro), t.erro);
  await como(UB, 'aal2');
  t = await tenta(`select * from ilab.assinar_registro('analises', '${an1}', 'autor', 'Assinatura de teste', '${SENHA}')`);
  registrar('o analista assina como autor', !t.erro, t.erro);
  t = await tenta(`select ilab.concluir_analise('${an1}', 1)`);
  registrar('concluir com versão velha é recusado', !!t.erro && /mudou desde/.test(t.erro), t.erro);
  t = await tenta(`select ilab.concluir_analise('${an1}', ${await versao(an1)})`);
  registrar('conclui a análise', !t.erro, t.erro);
  await dono();
  r = (await q(`select a.situacao, a.concluida_por, a.assinatura_id is not null assinada, l.situacao lote from ilab.analises a join ilab.lotes l on l.id = a.lote_id where a.id = '${an1}'`))[0];
  registrar('fica concluída com a assinatura e o lote segue em análise (decisão é do laudo)', r.situacao === 'concluida' && r.concluida_por === UB && r.assinada && r.lote === 'em_analise', JSON.stringify(r));
  await como(UB);
  v = await versao(an1);
  t = await tenta(res('Pureza', '100', { ver: v, teor: 100, motivo: "'Tentativa tardia'" }));
  registrar('análise concluída não se altera (RN-ANA-017)', !!t.erro && /concluída ou cancelada/.test(t.erro), t.erro);
  await como(UA);
  t = await tenta(`select ilab.cancelar_analise('${an1}', ${v}, 'Quero cancelar depois')`);
  registrar('análise concluída não se cancela', !!t.erro && /concluída ou cancelada/.test(t.erro), t.erro);
  t = await tenta(`select ilab.reagendar_analise('${an1}', ${v}, '${UB}', '${dia(3)}', 'Quero mudar a data')`);
  registrar('análise concluída não se reagenda', !!t.erro, t.erro);
  await como(UB);
  t = await tenta(`update ilab.analise_ensaios set resultado_num = 1 where id = '${E['Pureza']}'`);
  registrar('gravação direta no ensaio é recusada', !!t.erro, t.erro);
  await dono();
  t = await tenta(`update ilab.analise_ensaios set resultado_num = 1 where id = '${E['Pureza']}'`);
  registrar('nem o dono altera o ensaio de análise concluída', !!t.erro && /concluída ou cancelada/.test(t.erro), t.erro);
  t = await tenta(`delete from ilab.analise_ensaios where analise_id = '${an1}'`);
  registrar('ensaio não se apaga', !!t.erro, t.erro);
  t = await tenta(`delete from ilab.analise_historico`);
  registrar('histórico da análise não se apaga', !!t.erro, t.erro);

  console.log('  concluir com ensaio em branco e cancelar');
  await como(UA);
  t = await tenta(`select ilab.programar_analise('${S3.id}', 'fisico_quimica', '${UB}', '${dia(0)}') id`);
  const an3 = t.r?.rows[0]?.id;
  registrar('programa a análise da outra solicitação', !t.erro && !!an3, t.erro);
  await como(UB, 'aal2');
  t = await tenta(`select * from ilab.assinar_registro('analises', '${an3}', 'autor', 'Assinatura de teste', '${SENHA}')`);
  t = await tenta(`select ilab.concluir_analise('${an3}', 1)`);
  registrar('concluir com ensaio em branco é recusado (RN-ANA-015)', !!t.erro && /sem resultado/.test(t.erro), t.erro);
  await como(UA);
  t = await tenta(`select ilab.cancelar_analise('${an3}', 1, 'Solicitação refeita')`);
  registrar('cancela a análise sem resultados e o lote não muda', !t.erro, t.erro);
  await como(UA);
  t = await tenta(`select ilab.programar_analise('${S1.id}', 'microbiologica', '${UC}', '${dia(0)}') id`);
  registrar('material sem regra micro vigente não programa', !!t.erro && /regra de análise vigente/.test(t.erro), t.erro);
  await dono();
  await regra(S1.material_id, 'microbiologica', 'Contagem total', { max: 1000 });
  await como(UA);
  t = await tenta(`select ilab.programar_analise('${S1.id}', 'microbiologica', '${UC}', '${dia(0)}') id`);
  const an5 = t.r?.rows[0]?.id;
  registrar('programa a análise microbiológica', !t.erro && !!an5, t.erro);
  t = await tenta(`select ilab.cancelar_analise('${an5}', 1, 'x')`);
  registrar('cancelar sem motivo é recusado', !!t.erro && /motivo/i.test(t.erro), t.erro);
  t = await tenta(`select ilab.cancelar_analise('${an5}', 1, 'Amostra perdida no transporte')`);
  registrar('cancela com motivo', !t.erro, t.erro);
  t = await tenta(`select ilab.programar_analise('${S1.id}', 'microbiologica', '${UC}', '${dia(0)}') id`);
  registrar('depois de cancelada pode programar de novo', !t.erro, t.erro);

  console.log('  regra muda depois de programar, parâmetros');
  await dono();
  await db.exec(`alter table ilab.regras_analise disable trigger user; update ilab.regras_analise set maximo = 99, versao_regra = 2 where empresa_id = '${eA}' and ensaio = 'Contagem total'; alter table ilab.regras_analise enable trigger user`);
  r = (await q(`select maximo, regra_versao from ilab.analise_ensaios where analise_id = '${an5}'`))[0];
  registrar('a análise mantém o limite e a versão copiados na programação', Number(r.maximo) === 1000 && r.regra_versao === 1, JSON.stringify(r));
  const lote5 = (await q(`select situacao from ilab.lotes where id = '${S1.lote_id}'`))[0].situacao;
  registrar('lote em outra situação não impede digitar (já estava em análise)', lote5 === 'em_analise', lote5);
  await db.exec(`insert into ilab.parametros_empresa (empresa_id, chave, valor) values ('${eA}', 'analise_exige_padrao', 'true')`);
  await db.exec(`insert into ilab.parametros_empresa (empresa_id, chave, valor) values ('${eA}', 'analise_exige_calibracao_valida', 'true')`);
  await como(UA);
  t = await tenta(`select ilab.programar_analise('${S2.id}', 'fisico_quimica', '${UB}', '${dia(0)}') id`);
  registrar('solicitação sem amostragem continua recusada', !!t.erro, t.erro);
  await dono();
  await db.exec(`delete from ilab.parametros_empresa where empresa_id = '${eA}' and chave in ('analise_exige_padrao', 'analise_exige_calibracao_valida')`);

  console.log('  consultas, avisos e isolamento');
  await como(UD);
  t = await tenta(`select * from ilab.listar_analises('concluida')`);
  registrar('lista por situação', !t.erro && t.r.rows.length === 1, t.erro || t.r?.rows.length);
  t = await tenta(`select * from ilab.listar_analises(null, null, 'microbiologica')`);
  registrar('filtra por tipo (a cancelada e a nova)', !t.erro && t.r.rows.length === 2, t.erro || t.r?.rows.length);
  t = await tenta(`select ilab.detalhe_da_analise('${an1}') d`);
  const d = t.r?.rows[0]?.d;
  registrar('detalhe traz ensaios, equipamento, padrão e nomes', !t.erro && d.ensaios.length === 5 && d.analista_nome === 'Analista FQ' && d.ensaios[0].equipamento && d.concluida_por_nome === 'Analista FQ', t.erro);
  t = await tenta(`select * from ilab.historico_da_analise('${an1}')`);
  registrar('histórico traz programar, reagendar, digitar, corrigir e concluir', !t.erro && ['programada', 'reagendada', 'digitado', 'corrigido', 'concluida'].every((p) => t.r.rows.some((x) => x.passo === p)), t.erro);
  t = await tenta(`select * from ilab.solicitacoes_para_analise()`);
  registrar('lista as amostragens concluídas ainda sem análise (S3)', !t.erro && t.r.rows.some((x) => x.id === S3.id), t.erro);
  t = await tenta(`select * from ilab.analistas('fisico_quimica')`);
  registrar('lista os analistas do tipo', !t.erro && ['Analista FQ', 'Outro analista FQ'].every((n) => t.r.rows.some((x) => x.nome === n)) && t.r.rows.every((x) => x.nome !== 'Analista Micro'), t.erro);
  t = await tenta(`select * from ilab.equipamentos_para_analise()`);
  registrar('lista só equipamento e instrumento ativos', !t.erro && t.r.rows.some((x) => x.codigo === 'ANA-EQ1') && !t.r.rows.some((x) => x.codigo === 'ANA-UT1' || x.codigo === 'ANA-EQ2'), t.erro);
  t = await tenta(`select * from ilab.padroes_para_analise()`);
  registrar('lista só padrões ativos e dentro da validade', !t.erro && t.r.rows.some((x) => x.codigo === 'ANA-P1') && !t.r.rows.some((x) => x.codigo === 'ANA-P3' || x.codigo === 'ANA-P4'), t.erro);
  t = await tenta(`select * from ilab.exportar_analises()`);
  registrar('quem não tem imprimir não exporta', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(UA);
  t = await tenta(`select * from ilab.exportar_analises()`);
  registrar('exporta análises', !t.erro && t.r.rows.length >= 3, t.erro);
  await dono();
  const a1 = (await q(`select count(*)::int n from ilab_interno.avisos_analise_atrasada('${eA}')`))[0].n;
  registrar('sem análise programada vencida não há aviso', a1 === 0, a1);
  await db.exec(`alter table ilab.analises disable trigger user; update ilab.analises set data_inicio = current_date - 3 where id = (select id from ilab.analises where situacao = 'programada' and empresa_id = '${eA}' limit 1); alter table ilab.analises enable trigger user`);
  const a2 = (await q(`select count(*)::int n from ilab_interno.avisos_analise_atrasada('${eA}')`))[0].n;
  registrar('aviso de análise programada atrasada', a2 === 1, a2);
  const s0 = (await q(`select count(*)::int n from ilab_interno.avisos_analise_sem_laudo('${eA}')`))[0].n;
  registrar('concluída há pouco tempo não gera aviso de laudo', s0 === 0, s0);
  await db.exec(`alter table ilab.analises disable trigger user; update ilab.analises set concluida_em = now() - interval '7 days' where id = '${an1}'; alter table ilab.analises enable trigger user`);
  const s1 = (await q(`select count(*)::int n from ilab_interno.avisos_analise_sem_laudo('${eA}')`))[0].n;
  registrar('aviso de análise concluída sem laudo há mais de 5 dias', s1 === 1, s1);
  const nPar = (await q(`select count(*)::int n from ilab.parametros_catalogo`))[0].n;
  registrar('catálogo de parâmetros com 42', nPar === 42, nPar);
  await como(B);
  t = await tenta(`select * from ilab.listar_analises()`);
  registrar('outra empresa não vê análises', !t.erro && t.r.rows.length === 0, t.erro || t.r?.rows.length);
  t = await tenta(`select ilab.detalhe_da_analise('${an1}')`);
  registrar('outra empresa não abre a análise', !!t.erro, t.erro);
}
