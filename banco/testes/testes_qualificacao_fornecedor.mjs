// Testes da migração 34: Qualificação de fornecedor (versão mínima).
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 34: Qualificação de fornecedor');
  const SENHA = 'Senha-Correta-123';
  const DEC = '00000000-0000-0000-0000-000000000071';   // decide e assina (empresa A)
  const DEC2 = '00000000-0000-0000-0000-000000000072';  // quem só consulta a qualificação
  const un = async () => (await q(`select id from ilab.unidades_medida where sigla = 'kg' and empresa_id = '${eA}'`))[0].id;

  // CNPJ válido gerado na hora (módulo 11)
  const cnpj = (base) => {
    const d = base.split('').map(Number);
    const dv = (arr, pesos) => { const s = arr.reduce((a, x, i) => a + x * pesos[i], 0) % 11; return s < 2 ? 0 : 11 - s; };
    const d1 = dv(d, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    const d2 = dv([...d, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    return base + d1 + d2;
  };

  await dono();
  await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${DEC}', 'decisor@a.com', 'h:${SENHA}'), ('${DEC2}', 'consulta2@a.com', 'h:${SENHA}')`);
  await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${DEC}', '${eA}', 'Decisor A', 'decisor@a.com'), ('${DEC2}', '${eA}', 'Consulta Qualif', 'consulta2@a.com')`);
  await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', 'T-Decisor de qualificação'), ('${eA}', 'T-Só consulta qualificação')`);
  const perf = async (nome) => (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
  const pd = await perf('T-Decisor de qualificação'), pc = await perf('T-Só consulta qualificação');
  await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, alterar, consultar_historico) values ('${pd}', 'qualidade.qualificacao_fornecedor', true, true, true)`);
  await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, incluir) values ('${pd}', 'assinatura.aprovador', true), ('${pd}', 'assinatura.reprovador', true)`);
  await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar) values ('${pc}', 'qualidade.qualificacao_fornecedor', true)`);
  await db.exec(`insert into ilab.usuario_perfis values ('${DEC}', '${pd}'), ('${DEC2}', '${pc}')`);

  // Materiais, fornecedores e vínculos de teste (como dono: o cadastro delas já tem os seus testes)
  const novoMat = async (emp, codigo, analise) => {
    const r = await q(`insert into ilab.materiais (empresa_id, codigo, descricao, tipo, unidade_id, exige_analise, controla_validade) values ('${emp}', '${codigo}', 'Material ${codigo}', 'excipiente', '${emp === eA ? await un() : (await q(`select id from ilab.unidades_medida where sigla = 'kg' and empresa_id = '${emp}'`))[0].id}', ${analise}, false) returning id`);
    return r[0].id;
  };
  const novaPJ = async (emp, base, nome, tipos = "array['fornecedor','fabricante']") =>
    (await q(`insert into ilab.pessoas_juridicas (empresa_id, cnpj, razao_social, tipos) values ('${emp}', '${cnpj(base)}', '${nome}', ${tipos}) returning id`))[0].id;
  const vinc = async (emp, mat, pj, papel = 'fornecedor') =>
    (await q(`insert into ilab.materiais_fornecedores (empresa_id, material_id, pessoa_juridica_id, papel) values ('${emp}', '${mat}', '${pj}', '${papel}') returning id`))[0].id;

  const mat = await novoMat(eA, 'QUA-1', true);
  const matLivre = await novoMat(eA, 'QUA-2', false);
  const pj = await novaPJ(eA, '900000010001', 'Distribuidora Alfa Ltda');
  const pj2 = await novaPJ(eA, '900000020002', 'Beta Insumos Ltda');
  const v1 = await vinc(eA, mat, pj);
  const v2 = await vinc(eA, mat, pj2);
  const vLivre = await vinc(eA, matLivre, pj);
  const matB = await novoMat(eB, 'QUA-B', true);
  const pjB = await novaPJ(eB, '900000030003', 'Gama B Ltda');
  const vB = await vinc(eB, matB, pjB);

  const pode = async (m, p, papel = 'fornecedor') => (await q(`select * from ilab.fornecedor_pode_fornecer('${m}', '${p}', '${papel}')`))[0];
  const dia = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
  const assina = async (uuid, qid, significado) => {
    await como(uuid, 'aal2');
    return (await q(`select * from ilab.assinar_registro('qualificacoes_fornecedor', '${qid}', '${significado}', 'Decisão de qualificação', '${SENHA}')`))[0];
  };
  const decide = (qid, decisao, validade, rest, just, num) =>
    tenta(`select ilab.decidir_qualificacao('${qid}', '${decisao}', ${validade ? `'${validade}'` : 'null'}, ${rest ? `'${rest}'` : 'null'}, ${just ? `'${just}'` : 'null'}, ${num})`);

  console.log('  sem qualificação');
  await como(A);
  let p = await pode(mat, pj);
  registrar('vínculo sem qualificação não pode fornecer', p.pode === false && /não está qualificado/.test(p.motivo), p.motivo);
  p = await pode(matLivre, pj);
  registrar('material que não exige análise não exige qualificação', p.pode === true);
  p = await pode(mat, pj, 'fabricante');
  registrar('quem não está cadastrado como fabricante do material não pode', p.pode === false && /não está cadastrado/.test(p.motivo), p.motivo);
  let l = (await q(`select * from ilab.listar_qualificacoes()`)).filter((x) => x.material_codigo.startsWith('QUA-'));
  registrar('a lista traz os vínculos ativos, sem qualificação', l.length === 3 && l.every((x) => x.situacao === 'sem_qualificacao'), String(l.length));

  console.log('  avaliar');
  let t = await tenta(`select ilab.avaliar_fornecedor('${v1}', '', null)`);
  registrar('avaliar sem resumo é recusado', !!t.erro && /resumo/.test(t.erro), t.erro);
  t = await tenta(`select ilab.avaliar_fornecedor('${v1}', 'Questionário e certificado analisados', 'Certificado BPF 2026') id`);
  const qid = t.r?.rows[0]?.id;
  registrar('registra a avaliação', !t.erro && !!qid, t.erro);
  l = (await q(`select * from ilab.listar_qualificacoes(null, null, 'em_avaliacao')`));
  registrar('o vínculo passa a "em avaliação" e mostra quem avaliou', l.length === 1 && l[0].avaliado_por === 'Admin A' && l[0].avaliacao_pendente === true && l[0].avaliacao_numero === 1, JSON.stringify(l[0]));
  p = await pode(mat, pj);
  registrar('em avaliação ainda não pode fornecer', p.pode === false);
  registrar('o histórico registra a avaliação', (await q(`select count(*)::int n from ilab.qualificacao_historico where qualificacao_id = '${qid}' and tipo = 'avaliacao'`))[0].n === 1);

  console.log('  decidir: segregação e assinatura');
  t = await decide(qid, 'qualificado', dia(365), null, 'Aprovada na avaliação', 1);
  registrar('quem avaliou não decide', !!t.erro && /Quem fez a avaliação/.test(t.erro), t.erro);
  await como(DEC);
  t = await decide(qid, 'qualificado', dia(365), null, 'Aprovada na avaliação', 1);
  registrar('sem assinatura a decisão é recusada', !!t.erro && /Assine a decisão/.test(t.erro), t.erro);
  t = await decide(qid, 'qualificado', null, null, 'Aprovada na avaliação', 1);
  registrar('qualificar exige validade', !!t.erro && /validade/.test(t.erro), t.erro);
  t = await decide(qid, 'qualificado', dia(-5), null, 'Aprovada na avaliação', 1);
  registrar('validade no passado é recusada', !!t.erro && /validade/.test(t.erro), t.erro);
  t = await decide(qid, 'condicional', dia(365), null, 'Aprovada com restrição', 1);
  registrar('condicional exige restrições', !!t.erro && /restrições/.test(t.erro), t.erro);
  t = await decide(qid, 'qualificado', dia(365), null, '', 1);
  registrar('a justificativa é obrigatória', !!t.erro && /justificativa/i.test(t.erro), t.erro);
  t = await decide(qid, 'talvez', dia(365), null, 'x', 1);
  registrar('decisão inválida é recusada', !!t.erro, t.erro);
  t = await decide(qid, 'qualificado', dia(365), null, 'Aprovada na avaliação', 7);
  registrar('avaliação desatualizada é recusada', !!t.erro && /mudou/.test(t.erro), t.erro);
  await como(DEC, 'aal2');
  t = await tenta(`select * from ilab.assinar_registro('qualificacoes_fornecedor', '${qid}', 'liberador', 'Decisão de qualificação', '${SENHA}')`);
  registrar('perfil sem a função não assina como liberador', !!t.erro && /não permite/.test(t.erro), t.erro);
  const ass1 = (await q(`select * from ilab.assinar_registro('qualificacoes_fornecedor', '${qid}', 'aprovador', 'Decisão de qualificação', '${SENHA}')`))[0];
  registrar('o decisor assina como aprovador', ass1.ok === true, JSON.stringify(ass1));
  t = await decide(qid, 'desqualificado', null, null, 'Reprovada', 1);
  registrar('assinatura de aprovador não vale para desqualificar (exige reprovador)', !!t.erro && /Assine a decisão/.test(t.erro), t.erro);

  console.log('  decidir: qualificado');
  t = await decide(qid, 'qualificado', dia(365), null, 'Aprovada na avaliação', 1);
  registrar('decide e grava', !t.erro, t.erro);
  p = await pode(mat, pj);
  registrar('qualificado em vigor pode fornecer', p.pode === true && p.motivo === null);
  await como(A);
  l = (await q(`select * from ilab.listar_qualificacoes(null, null, 'qualificado')`));
  registrar('a lista mostra qualificado com validade', l.length === 1 && String(l[0].validade instanceof Date ? l[0].validade.toISOString().slice(0, 10) : l[0].validade) === dia(365) && l[0].avaliacao_pendente === false, JSON.stringify(l[0]));
  await como(DEC);
  t = await decide(qid, 'qualificado', dia(365), null, 'De novo', 1);
  registrar('não se decide duas vezes a mesma avaliação', !!t.erro && /avaliação/.test(t.erro), t.erro);
  await como(A);
  const h = (await q(`select * from ilab.historico_da_qualificacao('${qid}')`));
  registrar('o histórico traz avaliação e decisão assinada', h.length === 2 && h[1].tipo === 'decisao' && h[1].assinada === true && h[1].quem === 'Decisor A', JSON.stringify(h));
  registrar('a auditoria geral guarda a justificativa', (await q(`select count(*)::int n from ilab.auditoria where tabela = 'qualificacoes_fornecedor' and registro_id = '${qid}' and motivo = 'Aprovada na avaliação'`))[0].n >= 1);

  console.log('  vencida, condicional e requalificação');
  await dono();
  await db.exec(`alter table ilab.qualificacoes_fornecedor disable trigger user; update ilab.qualificacoes_fornecedor set validade = current_date - 1 where id = '${qid}'; alter table ilab.qualificacoes_fornecedor enable trigger user;`);
  await como(A);
  p = await pode(mat, pj);
  registrar('validade vencida não pode fornecer', p.pode === false && /venceu/.test(p.motivo), p.motivo);
  l = (await q(`select * from ilab.listar_qualificacoes(null, null, 'vencida')`));
  registrar('a lista mostra "vencida"', l.length === 1);
  t = await tenta(`select ilab.avaliar_fornecedor('${v1}', 'Reavaliação por vencimento', null) id`);
  registrar('reavaliação do mesmo vínculo reusa o registro e conta a avaliação', !t.erro && t.r.rows[0].id === qid && (await q(`select avaliacao_numero n from ilab.qualificacoes_fornecedor where id = '${qid}'`))[0].n === 2, t.erro);
  await como(DEC);
  await assina(DEC, qid, 'aprovador');
  await como(DEC, 'aal2');
  t = await decide(qid, 'condicional', dia(180), 'Só lotes com certificado de análise', 'Qualificada com restrição', 2);
  registrar('requalifica como condicional, com restrições', !t.erro, t.erro);
  await como(A);
  p = await pode(mat, pj);
  registrar('condicional pode fornecer quando a empresa aceita (padrão)', p.pode === true && p.restricoes === 'Só lotes com certificado de análise', JSON.stringify(p));
  t = await tenta(`select ilab.salvar_parametros('{"aceita_fornecedor_condicional": false}'::jsonb, 'Rigor maior no teste')`);
  p = await pode(mat, pj);
  registrar('condicional não pode se a empresa não aceita', p.pode === false && /condicional/.test(p.motivo), p.motivo);
  await tenta(`select ilab.salvar_parametros('{"aceita_fornecedor_condicional": true}'::jsonb, 'Volta ao padrão')`);

  console.log('  desqualificar');
  t = await tenta(`select ilab.avaliar_fornecedor('${v1}', 'Desvio grave no certificado', null)`);
  await como(DEC, 'aal2');
  const ass2 = (await q(`select * from ilab.assinar_registro('qualificacoes_fornecedor', '${qid}', 'reprovador', 'Desqualificação', '${SENHA}')`))[0];
  registrar('assina como reprovador', ass2.ok === true);
  t = await decide(qid, 'desqualificado', null, null, 'Certificado falsificado', 3);
  registrar('desqualifica com justificativa', !t.erro, t.erro);
  await como(A);
  p = await pode(mat, pj);
  registrar('desqualificado não pode fornecer', p.pode === false && /não está qualificado/.test(p.motivo), p.motivo);
  registrar('a validade some ao desqualificar', (await q(`select validade from ilab.qualificacoes_fornecedor where id = '${qid}'`))[0].validade === null);
  await dono();
  t = await tenta(`insert into ilab.qualificacao_historico (empresa_id, qualificacao_id, tipo, situacao, assinatura_id) select empresa_id, qualificacao_id, tipo, situacao, assinatura_id from ilab.qualificacao_historico where assinatura_id is not null limit 1`);
  registrar('a mesma assinatura não vale para duas decisões', !!t.erro, t.erro);

  console.log('  inativos, outra empresa e permissões');
  await como(A);
  t = await tenta(`select ilab.avaliar_fornecedor('${v2}', 'Avaliação de outra', null) id`);
  const qid2 = t.r?.rows[0]?.id;
  await dono();
  await db.exec(`alter table ilab.pessoas_juridicas disable trigger user; update ilab.pessoas_juridicas set situacao = 'inativo' where id = '${pj2}'; alter table ilab.pessoas_juridicas enable trigger user;`);
  await como(A);
  t = await tenta(`select ilab.avaliar_fornecedor('${v2}', 'Fornecedor inativo', null)`);
  registrar('fornecedor inativo não se avalia', !!t.erro && /inativo/.test(t.erro), t.erro);
  p = await pode(mat, pj2);
  registrar('fornecedor inativo não fornece', p.pode === false && /inativo/.test(p.motivo), p.motivo);
  registrar('vínculo de fornecedor inativo some da lista', (await q(`select * from ilab.listar_qualificacoes()`)).every((x) => x.vinculo_id !== v2));
  void qid2;
  await como(B);
  t = await tenta(`select * from ilab.listar_qualificacoes()`);
  registrar('a empresa B só vê os seus vínculos', !t.erro && t.r.rows.length === 1 && t.r.rows[0].vinculo_id === vB, t.erro);
  t = await tenta(`select ilab.avaliar_fornecedor('${v1}', 'Invasão', null)`);
  registrar('a B não avalia vínculo da A', !!t.erro, t.erro);
  t = await tenta(`select ilab.decidir_qualificacao('${qid}', 'qualificado', '${dia(10)}', null, 'x', 3)`);
  registrar('a B não decide qualificação da A', !!t.erro, t.erro);
  t = await tenta(`select * from ilab.historico_da_qualificacao('${qid}')`);
  registrar('a B não vê histórico da A', !t.erro && t.r.rows.length === 0, t.erro);
  await como(DEC2);
  t = await tenta(`select * from ilab.listar_qualificacoes()`);
  registrar('quem só consulta vê a lista', !t.erro && t.r.rows.length >= 1, t.erro);
  t = await tenta(`select ilab.avaliar_fornecedor('${v1}', 'Sem permissão', null)`);
  registrar('quem só consulta não avalia', !!t.erro && /permissão/.test(t.erro), t.erro);
  t = await tenta(`select * from ilab.historico_da_qualificacao('${qid}')`);
  registrar('quem só consulta não vê o histórico', !!t.erro, t.erro);
  t = await tenta(`select * from ilab.exportar_qualificacoes()`);
  registrar('quem só consulta não exporta', !!t.erro, t.erro);
  await como(C);
  t = await tenta(`select * from ilab.listar_qualificacoes()`);
  registrar('quem não tem a função não consulta', !!t.erro, t.erro);
  await como(A);
  t = await tenta(`update ilab.qualificacoes_fornecedor set situacao = 'qualificado'`);
  registrar('a situação não se grava direto', !!t.erro, t.erro);
  t = await tenta(`delete from ilab.qualificacoes_fornecedor`);
  registrar('a qualificação não se apaga', !!t.erro, t.erro);
  await dono();
  t = await tenta(`update ilab.qualificacao_historico set texto = 'adulterado'`);
  registrar('o histórico não se altera nem pelo dono do banco', !!t.erro && /não pode ser alterado/.test(t.erro), t.erro);
  t = await tenta(`truncate ilab.qualificacao_historico`);
  registrar('nem por truncate', !!t.erro, t.erro);

  console.log('  exportação e aviso na Central');
  await como(A);
  const antesX = (await q(`select count(*)::int n from ilab.auditoria where acao = 'X' and tabela = 'qualificacoes_fornecedor'`))[0].n;
  t = await tenta(`select * from ilab.exportar_qualificacoes()`);
  registrar('exporta com rótulos em português', !t.erro && t.r.rows.length >= 2 && t.r.rows.some((r) => r.situacao === 'Desqualificado'), t.erro);
  registrar('a exportação fica registrada (X)', (await q(`select count(*)::int n from ilab.auditoria where acao = 'X' and tabela = 'qualificacoes_fornecedor'`))[0].n === antesX + 1);
  const aviso = async () => (await q(`select * from ilab.minhas_notificacoes('pendencias') where tipo = 'qualificacao_de_fornecedor'`));
  t = await tenta(`select ilab.avaliar_fornecedor('${vLivre}', 'Material sem análise, avaliado mesmo assim', null) id`);
  const qid3 = t.r?.rows[0]?.id;
  await como(DEC);
  await assina(DEC, qid3, 'aprovador');
  await como(DEC, 'aal2');
  t = await decide(qid3, 'qualificado', dia(20), null, 'Qualificada por 20 dias', 1);
  registrar('qualifica outro vínculo com validade curta', !t.erro, t.erro);
  await como(A);
  let av = await aviso();
  registrar('qualificação a vencer avisa como atenção', av.some((x) => x.mensagem.includes('vence em') && x.gravidade === 'atencao' && x.link === 'qualidade/qualificacao-fornecedor'), JSON.stringify(av.map((x) => x.mensagem)));
  await dono();
  await db.exec(`alter table ilab.qualificacoes_fornecedor disable trigger user; update ilab.qualificacoes_fornecedor set validade = current_date - 2 where id = '${qid3}'; alter table ilab.qualificacoes_fornecedor enable trigger user;`);
  await como(A);
  av = await aviso();
  registrar('qualificação vencida avisa como crítico', av.some((x) => x.gravidade === 'critico' && /venceu/.test(x.mensagem)));
  registrar('desqualificado não gera aviso de validade', !av.some((x) => x.referencia === qid));
  await como(C);
  t = await tenta(`select * from ilab.minhas_notificacoes('pendencias')`);
  registrar('quem não tem a função não vê o aviso', !!t.erro || !t.r.rows.some((x) => x.tipo === 'qualificacao_de_fornecedor'));
  await dono();
}
