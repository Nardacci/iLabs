// Testes da migração 57: Laudo do CQ (emitir, reabrir, etiqueta, reanálise e revalidação).
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 57: Laudo do CQ');
  const SENHA = 'Senha-Correta-123';
  const UL = '00000000-0000-0000-0000-00000000e091'; // chefe do CQ (emite)
  const UM = '00000000-0000-0000-0000-00000000e092'; // Estoque (só etiqueta)
  const UN = '00000000-0000-0000-0000-00000000e093'; // só consulta laudo
  const UP = '00000000-0000-0000-0000-00000000e094'; // pede reanálise
  const UA = '00000000-0000-0000-0000-00000000e081'; // programa (da migração 56)
  const UB = '00000000-0000-0000-0000-00000000e082'; // analista físico-químico
  const UC = '00000000-0000-0000-0000-00000000e083'; // analista microbiológico
  await dono();
  for (const [id, nome] of [[UL, 'Chefe do CQ'], [UM, 'Estoque etiqueta'], [UN, 'Laudo consulta'], [UP, 'Pede reanálise']]) {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', '${id.slice(-3)}@lau.com', 'h:${SENHA}')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', '${nome}', '${id.slice(-3)}@lau.com')`);
  }
  const perfil = async (nome, funcoes, so_consulta = false) => {
    await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', '${nome}')`);
    const id = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
    for (const f of funcoes) {
      await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${id}', '${f}', true, ${!so_consulta}, ${!so_consulta}, true, ${!so_consulta})`);
    }
    return id;
  };
  const pL = await perfil('T-Lau chefe', ['qualidade.laudo', 'qualidade.etiqueta', 'assinatura.aprovador']);
  const pM = await perfil('T-Lau estoque', ['qualidade.etiqueta']);
  const pN = await perfil('T-Lau consulta', ['qualidade.laudo'], true);
  const pP = await perfil('T-Lau pede', ['estoque.reanalise']);
  const pB2 = await perfil('T-Lau analista chefe', ['qualidade.laudo', 'assinatura.aprovador']);
  for (const [u, p] of [[UL, pL], [UM, pM], [UN, pN], [UP, pP], [UB, pB2]]) await db.exec(`insert into ilab.usuario_perfis values ('${u}', '${p}')`);

  const dia = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
  const versaoA = async (an) => (await dono(), await q(`select versao from ilab.analises where id = '${an}'`))[0].versao;
  const lote = async (id) => (await dono(), await q(`select situacao from ilab.lotes where id = '${id}'`))[0].situacao;
  const solSit = async (id) => (await dono(), await q(`select situacao from ilab.solicitacoes_analise where id = '${id}'`))[0].situacao;
  const assina = async (u, tabela, id, sig = 'aprovador') => {
    await como(u, 'aal2');
    const t = await tenta(`select * from ilab.assinar_registro('${tabela}', '${id}', '${sig}', 'Assinatura do teste', '${SENHA}')`);
    return t;
  };
  const emite = async (u, an, dec, mot = null, val = null, ver = null) => {
    await dono();
    const v = ver ?? (await versaoA(an));
    await como(u, 'aal2');
    return tenta(`select ilab.emitir_laudo('${an}', ${v}, ${dec ? `'${dec}'` : 'null'}, ${mot ? `'${mot}'` : 'null'}, ${val ? `'${val}'` : 'null'}) id`);
  };

  // ---- fixtures herdadas da migração 56: a análise concluída (S1) e as solicitações livres
  await dono();
  const an1 = (await q(`select a.id, a.lote_id, a.solicitacao_id, a.tipo_analise from ilab.analises a where a.empresa_id = '${eA}' and a.situacao = 'concluida' limit 1`))[0];
  registrar('há análise concluída para o laudo', !!an1, JSON.stringify(an1));
  const outros = await q(`select s.id, s.lote_id, l.material_id, l.unidade_id from ilab.solicitacoes_analise s join ilab.lotes l on l.id = s.lote_id
    where s.empresa_id = '${eA}' and s.id <> '${an1.solicitacao_id}' and l.situacao = 'quarentena' order by s.aberta_em`);
  registrar('há duas solicitações livres', outros.length >= 2, outros.length);
  const [S3, S4] = outros;
  // a regra microbiológica deixada pela migração 56 sai do caminho: aqui o material só exige físico-química até o bloco de dois tipos
  await db.exec(`alter table ilab.regras_analise disable trigger user; update ilab.regras_analise set situacao = 'substituida' where empresa_id = '${eA}' and tipo_analise = 'microbiologica' and situacao = 'vigente'; alter table ilab.regras_analise enable trigger user`);
  await db.exec(`alter table ilab.analises disable trigger user; update ilab.analises set situacao = 'cancelada' where empresa_id = '${eA}' and tipo_analise = 'microbiologica' and situacao in ('programada', 'em_andamento'); alter table ilab.analises enable trigger user`);
  const mat = S3.material_id;
  const un = S3.unidade_id;
  const rm = (await q(`select id from ilab.regras_amostragem where empresa_id = '${eA}' and material_id = '${mat}' and tipo_analise = 'fisico_quimica' and situacao = 'vigente' limit 1`))[0];
  const agm = async (sol, tipo) => {
    const ja = await q(`select id from ilab.amostragens where solicitacao_id = '${sol.id}' and tipo_analise = '${tipo}' and situacao <> 'cancelada'`);
    if (ja.length) { await db.exec(`alter table ilab.amostragens disable trigger user; update ilab.amostragens set situacao = 'concluida', verificada_em = coalesce(verificada_em, now()) where id = '${ja[0].id}'; alter table ilab.amostragens enable trigger user`); return ja[0].id; }
    return (await q(`insert into ilab.amostragens (empresa_id, numero, solicitacao_id, lote_id, tipo_analise, regra_id, regra_numero, regra_versao, responsavel_id, data_inicio, situacao, verificada_em)
    values ('${eA}', 'AGM-L-${tipo}-${Math.floor(Math.random() * 1e6)}', '${sol.id}', '${sol.lote_id}', '${tipo}', '${rm.id}', 'RAM-X', 1, '${UB}', current_date, 'concluida', now()) returning id`))[0].id;
  };
  await agm(S3, 'fisico_quimica');
  const bem = (await q(`insert into ilab.bens (empresa_id, tipo, codigo, descricao, situacao, mobilidade) values ('${eA}', 'equipamento', 'LAU-EQ1', 'Bem LAU-EQ1', 'ativo', 'fixo') returning id`))[0].id;

  // ---- emitir: recusas
  console.log('  emitir');
  let t = await emite(UN, an1.id, 'aprovado', null, dia(365));
  registrar('quem só consulta não emite', !!t.erro && /permissão/.test(t.erro), t.erro);
  t = await emite(UB, an1.id, 'aprovado', null, dia(365));
  registrar('quem digitou os ensaios não emite o laudo (RN-LAU-004, DV-CQ-003)', !!t.erro && /não pode emitir/.test(t.erro), t.erro);
  t = await emite(UL, an1.id, null, null, dia(365));
  registrar('decisão obrigatória (RN-LAU-002)', !!t.erro && /decisão/.test(t.erro), t.erro);
  t = await emite(UL, an1.id, 'reprovado', 'x', null);
  registrar('reprovar sem motivo é recusado (RN-LAU-003, DV-CQ-005)', !!t.erro && /motivo da reprovação/.test(t.erro), t.erro);
  t = await emite(UL, an1.id, 'aprovado', null, null);
  registrar('aprovar sem validade é recusado (RN-LAU-006)', !!t.erro && /validade/.test(t.erro), t.erro);
  t = await emite(UL, an1.id, 'aprovado', null, dia(-1));
  registrar('aprovar com validade vencida é recusado', !!t.erro && /validade/.test(t.erro), t.erro);
  t = await emite(UL, an1.id, 'aprovado', null, dia(365));
  registrar('sem assinatura não emite (RN-LAU-007)', !!t.erro && /Assine/.test(t.erro), t.erro);
  t = await emite(UL, an1.id, 'aprovado', null, dia(365), 99);
  registrar('versão velha é recusada (RN-LAU-011)', !!t.erro && /mudou desde/.test(t.erro), t.erro);
  t = await assina(UA, 'analises', an1.id);
  t = await emite(UA, an1.id, 'aprovado', null, dia(365));
  registrar('quem programou, sem a função, não emite', !!t.erro && /permissão/.test(t.erro), t.erro);
  t = await assina(UL, 'analises', an1.id);
  registrar('o chefe assina como aprovador', !t.erro && t.r.rows[0].ok === true, t.erro || JSON.stringify(t.r.rows[0]));
  t = await emite(UL, an1.id, 'aprovado', null, dia(365));
  const l1 = t.r?.rows[0]?.id;
  registrar('emite o laudo aprovado', !t.erro && !!l1, t.erro);
  await dono();
  let r = (await q(`select x.numero, x.situacao, x.decisao, l.situacao lote, s.situacao sol from ilab.laudos x join ilab.lotes l on l.id = x.lote_id
    join ilab.solicitacoes_analise s on s.id = x.solicitacao_id where x.id = '${l1}'`))[0];
  registrar('número LAU-AAAA, lote aprovado e solicitação concluída na mesma transação', /^LAU-\d{4}-\d{6}$/.test(r.numero) && r.lote === 'aprovado' && r.sol === 'concluida' && r.decisao === 'aprovado', JSON.stringify(r));
  r = (await q(`select origem from ilab.lote_historico where lote_id = '${an1.lote_id}' order by id desc limit 1`))[0];
  registrar('o histórico do lote guarda a origem laudo', r.origem === 'laudo', JSON.stringify(r));
  t = await emite(UL, an1.id, 'reprovado', 'Segundo laudo indevido', null);
  registrar('segundo laudo na mesma análise é recusado (RN-LAU-001)', !!t.erro && /ainda sem laudo vigente/.test(t.erro), t.erro);
  await dono();
  t = await tenta(`update ilab.laudos set decisao = 'reprovado' where id = '${l1}'`);
  registrar('laudo vigente não se altera (RN-LAU-009, DV-CQ-052)', !!t.erro && /não pode ser alterado/.test(t.erro), t.erro);
  t = await tenta(`delete from ilab.laudos where id = '${l1}'`);
  registrar('laudo vigente não se apaga', !!t.erro, t.erro);
  t = await tenta(`truncate ilab.laudos`);
  registrar('laudos não se esvaziam', !!t.erro, t.erro);
  t = await tenta(`update ilab.laudo_historico set motivo = 'x'`);
  registrar('histórico do laudo é imutável', !!t.erro && /não pode ser alterado/.test(t.erro), t.erro);
  t = await tenta(`update ilab.analises set situacao = 'cancelada' where id = '${an1.id}'`);
  registrar('análise com laudo não se cancela (DV-CQ-007)', !!t.erro, t.erro);

  // ---- consultas
  console.log('  consultas');
  await como(UN);
  t = await tenta(`select * from ilab.listar_laudos()`);
  registrar('quem consulta vê a lista', !t.erro && t.r.rows.length === 1 && t.r.rows[0].decisao === 'aprovado', t.erro);
  t = await tenta(`select * from ilab.listar_laudos('vigente', 'reprovado')`);
  registrar('filtra por decisão', !t.erro && t.r.rows.length === 0, t.erro);
  t = await tenta(`select * from ilab.ensaios_para_laudo('${an1.id}')`);
  registrar('mostra os ensaios com limite e resultado', !t.erro && t.r.rows.length === 5 && t.r.rows.every((x) => x.classificacao === 'dentro'), t.erro);
  t = await tenta(`select * from ilab.exportar_laudos()`);
  registrar('quem não tem imprimir não exporta', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(UL);
  t = await tenta(`select * from ilab.exportar_laudos()`);
  registrar('exporta os laudos', !t.erro && t.r.rows.length === 1, t.erro);
  t = await tenta(`select * from ilab.historico_do_laudo('${l1}')`);
  registrar('histórico do laudo', !t.erro && t.r.rows.length === 1 && t.r.rows[0].passo === 'emitido' && t.r.rows[0].assinada === true, t.erro);
  t = await tenta(`select * from ilab.analises_para_laudo()`);
  registrar('a análise com laudo sai da fila', !t.erro && !t.r.rows.some((x) => x.id === an1.id), t.erro);

  // ---- etiqueta
  console.log('  etiqueta');
  await como(UM);
  t = await tenta(`select * from ilab.laudos_para_etiqueta()`);
  registrar('o Estoque vê os laudos vigentes', !t.erro && t.r.rows.length === 1 && Number(t.r.rows[0].copias) === 0, t.erro);
  t = await tenta(`select ilab.registrar_etiqueta('${l1}', 0)`);
  registrar('zero cópias é recusado', !!t.erro && /1 a 20/.test(t.erro), t.erro);
  t = await tenta(`select ilab.registrar_etiqueta('${l1}', 2) d`);
  registrar('imprime a etiqueta e devolve os dados', !t.erro && t.r.rows[0].d.decisao === 'aprovado' && t.r.rows[0].d.copias === 2, t.erro);
  await como(UN);
  t = await tenta(`select ilab.registrar_etiqueta('${l1}', 1)`);
  registrar('quem não tem a função da etiqueta não imprime', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(UM);
  t = await tenta(`select * from ilab.laudos_para_etiqueta()`);
  registrar('o total de cópias impressas aparece', !t.erro && Number(t.r.rows[0].copias) === 2, t.erro);

  // ---- aviso de laudo a vencer
  await dono();
  let n0 = (await q(`select count(*)::int n from ilab_interno.avisos_laudo_a_vencer('${eA}')`))[0].n;
  registrar('laudo com validade longe não gera aviso', n0 === 0, n0);
  await db.exec(`alter table ilab.laudos disable trigger user; update ilab.laudos set validade_laudo = current_date + 10 where id = '${l1}'; alter table ilab.laudos enable trigger user`);
  n0 = (await q(`select count(*)::int n from ilab_interno.avisos_laudo_a_vencer('${eA}')`))[0].n;
  registrar('aviso de laudo a vencer', n0 === 1, n0);

  // ---- reabrir
  console.log('  reabrir');
  await como(UN);
  t = await tenta(`select ilab.reabrir_laudo('${l1}', 1, 'Correção do laudo')`);
  registrar('quem só consulta não reabre', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(UL, 'aal2');
  t = await tenta(`select ilab.reabrir_laudo('${l1}', 1, 'x')`);
  registrar('reabrir sem justificativa é recusado (RN-LAU-010)', !!t.erro && /motivo/i.test(t.erro), t.erro);
  t = await tenta(`select ilab.reabrir_laudo('${l1}', 1, 'Validade digitada errada')`);
  registrar('reabrir sem assinatura é recusado', !!t.erro && /assinatura/.test(t.erro), t.erro);
  await assina(UL, 'analises', an1.id);
  await como(UL, 'aal2');
  t = await tenta(`select ilab.reabrir_laudo('${l1}', 9, 'Validade digitada errada')`);
  registrar('reabrir com versão velha é recusado', !!t.erro && /mudou desde/.test(t.erro), t.erro);
  t = await tenta(`select ilab.reabrir_laudo('${l1}', 1, 'Validade digitada errada')`);
  registrar('reabre o laudo com justificativa e assinatura', !t.erro, t.erro);
  registrar('o lote volta a em análise', (await lote(an1.lote_id)) === 'em_analise');
  registrar('a solicitação volta a em andamento', (await solSit(an1.solicitacao_id)) === 'em_andamento');
  r = (await q(`select situacao from ilab.laudos where id = '${l1}'`))[0];
  registrar('o laudo anterior fica substituído e continua no histórico', r.situacao === 'substituido');
  t = await tenta(`select ilab.reabrir_laudo('${l1}', 2, 'Segunda reabertura')`);
  registrar('laudo substituído não se reabre de novo', !!t.erro, t.erro);
  await como(UM);
  t = await tenta(`select ilab.registrar_etiqueta('${l1}', 1)`);
  registrar('etiqueta de laudo substituído é recusada (RN-LAU-012)', !!t.erro && /vigente/.test(t.erro), t.erro);
  await assina(UL, 'analises', an1.id);
  t = await emite(UL, an1.id, 'aprovado', null, dia(300));
  const l1b = t.r?.rows[0]?.id;
  registrar('emite o novo laudo', !t.erro && !!l1b, t.erro);
  registrar('o lote volta a aprovado', (await lote(an1.lote_id)) === 'aprovado');
  r = (await q(`select count(*)::int n, count(*) filter (where situacao = 'vigente')::int v from ilab.laudos where analise_id = '${an1.id}'`))[0];
  registrar('dois laudos na análise, só um vigente', r.n === 2 && r.v === 1, JSON.stringify(r));

  // ---- helper de digitação e conclusão
  const VALORES = { Pureza: '99', 'Perda por secagem': '0,5', Aspecto: 'conforme', 'Limite zero': '0', 'Limite negativo': '0', Contagem: '10' };
  const digitaTudo = async (u, an, { fora = null } = {}) => {
    await como(u);
    const ens = await q(`select id, ensaio from ilab.analise_ensaios where analise_id = '${an}' order by ordem`);
    for (const e of ens) {
      const v = e.ensaio === fora ? '90' : VALORES[e.ensaio];
      const obs = e.ensaio === fora ? "'Abaixo do mínimo, repetir'" : 'null';
      await dono();
      const ver = await versaoA(an);
      await como(u);
      const x = await tenta(`select ilab.registrar_resultado('${an}', ${ver}, '${e.id}', '${v}', current_date, '${bem}', null, null, ${e.ensaio === 'Pureza' ? 99 : 'null'}, ${obs})`);
      if (x.erro) return x.erro;
    }
    await assina(u, 'analises', an, 'autor');
    await dono();
    const vc = await versaoA(an);
    await como(u, 'aal2');
    const c = await tenta(`select ilab.concluir_analise('${an}', ${vc})`);
    return c.erro ?? null;
  };

  // ---- reanálise: o laudo conclui o pedido
  console.log('  reanálise');
  await como(UP);
  t = await tenta(`select ilab.pedir_reanalise('${an1.lote_id}', 'reanalise', 'Reteste periódico do lote') id`);
  const ped = t.r?.rows[0]?.id;
  registrar('pede a reanálise do lote aprovado', !t.erro && !!ped, t.erro);
  registrar('o lote vai a em análise', (await lote(an1.lote_id)) === 'em_analise');
  await como(UA);
  t = await tenta(`select * from ilab.solicitacoes_para_analise()`);
  registrar('a solicitação do lote em reanálise volta à fila da análise', !t.erro && t.r.rows.some((x) => x.id === an1.solicitacao_id), t.erro);
  t = await tenta(`select ilab.programar_analise('${an1.solicitacao_id}', 'fisico_quimica', '${UB}', '${dia(0)}') id`);
  const anR = t.r?.rows[0]?.id;
  registrar('programa a análise da reanálise', !t.erro && !!anR, t.erro);
  await dono();
  r = (await q(`select pedido_id from ilab.analises where id = '${anR}'`))[0];
  registrar('a análise guarda o pedido', r.pedido_id === ped, JSON.stringify(r));
  registrar('a solicitação continua concluída', (await solSit(an1.solicitacao_id)) === 'concluida');
  const e1 = await digitaTudo(UB, anR);
  registrar('o analista digita e conclui a reanálise', !e1, e1);
  t = await assina(UL, 'analises', anR);
  t = await emite(UL, anR, 'aprovado', null, dia(200));
  const lR = t.r?.rows[0]?.id;
  registrar('o laudo da reanálise é emitido', !t.erro && !!lR, t.erro);
  await dono();
  r = (await q(`select situacao, resultado from ilab.pedidos_reanalise where id = '${ped}'`))[0];
  registrar('o laudo conclui o pedido na mesma transação', r.situacao === 'concluido' && r.resultado === 'aprovado', JSON.stringify(r));
  registrar('o lote volta a aprovado', (await lote(an1.lote_id)) === 'aprovado');
  await como(UL, 'aal2');
  await assina(UL, 'analises', anR);
  t = await tenta(`select ilab.reabrir_laudo('${lR}', 1, 'Tentativa de reabrir reanálise')`);
  registrar('laudo de reanálise não se reabre', !!t.erro && /não se reabre/.test(t.erro), t.erro);

  // ---- fora do limite: só reprova
  console.log('  fora do limite');
  await como(UA);
  t = await tenta(`select ilab.programar_analise('${S3.id}', 'fisico_quimica', '${UB}', '${dia(0)}') id`);
  const an3 = t.r?.rows[0]?.id;
  registrar('programa a análise da outra solicitação', !t.erro && !!an3, t.erro);
  const e3 = await digitaTudo(UB, an3, { fora: 'Pureza' });
  registrar('o analista digita com resultado fora do limite e conclui', !e3, e3);
  await assina(UL, 'analises', an3);
  t = await emite(UL, an3, 'aprovado', null, dia(365));
  registrar('aprovar com resultado fora do limite é recusado (RN-LAU-005, D-CQ-03)', !!t.erro && /fora do limite/.test(t.erro), t.erro);
  await assina(UL, 'analises', an3);
  t = await emite(UL, an3, 'reprovado', 'Pureza abaixo do mínimo', null);
  const l3 = t.r?.rows[0]?.id;
  registrar('reprova com motivo', !t.erro && !!l3, t.erro);
  registrar('o lote fica reprovado', (await lote(S3.lote_id)) === 'reprovado');
  registrar('a solicitação fica concluída', (await solSit(S3.id)) === 'concluida');
  await como(UM);
  t = await tenta(`select ilab.registrar_etiqueta('${l3}', 1) d`);
  registrar('a etiqueta de reprovado também sai', !t.erro && t.r.rows[0].d.decisao === 'reprovado', t.erro);

  // ---- dois tipos de análise no mesmo lote
  console.log('  dois tipos de análise');
  await dono();
  await agm(S4, 'fisico_quimica');
  await agm(S4, 'microbiologica');
  await db.exec(`insert into ilab.regras_analise (empresa_id, numero, material_id, tipo_analise, ensaio, tipo_resultado, minimo, maximo, unidade_id, exige_teor, situacao, cadastrado_por)
    values ('${eA}', 'RAN-LAU-1', '${mat}', 'microbiologica', 'Contagem', 'faixa', null, 100, '${un}', false, 'vigente', '${UA}')`);
  await como(UA);
  t = await tenta(`select ilab.programar_analise('${S4.id}', 'fisico_quimica', '${UB}', '${dia(0)}') id`);
  const f4 = t.r?.rows[0]?.id;
  t = await tenta(`select ilab.programar_analise('${S4.id}', 'microbiologica', '${UC}', '${dia(0)}') id`);
  const m4 = t.r?.rows[0]?.id;
  registrar('programa as duas análises', !!f4 && !!m4, t.erro);
  registrar('físico-química digitada e concluída', !(await digitaTudo(UB, f4)));
  registrar('microbiológica digitada e concluída', !(await digitaTudo(UC, m4)));
  await assina(UL, 'analises', f4);
  t = await emite(UL, f4, 'aprovado', null, dia(365));
  registrar('aprova a físico-química', !t.erro, t.erro);
  registrar('com a microbiológica sem laudo, o lote continua em análise (RN-LAU-009)', (await lote(S4.lote_id)) === 'em_analise');
  await assina(UL, 'analises', m4);
  t = await emite(UL, m4, 'reprovado', 'Contaminação microbiológica', null);
  const lm4 = t.r?.rows[0]?.id;
  registrar('reprova a microbiológica', !t.erro && !!lm4, t.erro);
  registrar('uma reprovada reprova o lote', (await lote(S4.lote_id)) === 'reprovado');
  await assina(UL, 'analises', m4);
  await como(UL, 'aal2');
  t = await tenta(`select ilab.reabrir_laudo('${lm4}', 1, 'Reprovação lançada por engano')`);
  registrar('reabre a reprovação', !t.erro, t.erro);
  registrar('sem outra reprovação, o lote volta a em análise', (await lote(S4.lote_id)) === 'em_analise');

  // ---- empresa B e catálogo
  await como(B);
  t = await tenta(`select * from ilab.listar_laudos()`);
  registrar('outra empresa não vê laudos', !!t.erro || t.r.rows.length === 0, t.erro || t.r?.rows.length);
  await dono();
  const par = (await q(`select count(*)::int n from ilab.parametros_catalogo where chave in ('laudo_validade_padrao_dias', 'laudo_dias_aviso_vencer')`))[0].n;
  registrar('os dois parâmetros do laudo existem', par === 2, par);
  const tp = (await q(`select count(*)::int n from ilab.notificacao_tipos where chave = 'laudo_a_vencer'`))[0].n;
  registrar('o tipo de aviso do laudo existe', tp === 1, tp);
}
