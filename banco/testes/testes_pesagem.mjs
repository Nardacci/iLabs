// Testes da migração 54: pesagem de material (E7).
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  let atual = null;
  const _como = como, _dono = dono;
  como = async (u, aal) => { atual = [u, aal]; return _como(u, aal); };
  dono = async () => { atual = null; return _dono(); };
  const q = async (sql) => {
    const a = atual;
    await _dono();
    const r = (await db.query(sql)).rows;
    if (a) await _como(a[0], a[1]);
    return r;
  };
  console.log('\nMigração 54: Pesagem de material');
  const SENHA = 'Senha-Correta-123';
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  const U = Array.from({ length: 8 }, (_, i) => `00000000-0000-0000-0000-00000000e06${i + 1}`);
  const [PE, AP, SE, W1, W2, W3, NA, W4] = U; // pede, aprova, separa/entrega, pesador, conferente, misto, sem função, pesador 2
  await dono();
  for (const [i, id] of U.entries()) {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', 'p${i}@pes.com', 'h:${SENHA}')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', 'Pes ${i + 1}', 'p${i}@pes.com')`);
  }
  const perfil = async (nome, fs) => {
    await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', '${nome}')`);
    const id = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
    for (const f of fs) await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${id}', '${f}', true, true, true, true, true)`);
    return id;
  };
  const pPede = await perfil('T-Pes pede', ['estoque.solicitacao']);
  const pAprova = await perfil('T-Pes aprova', ['estoque.solicitacao', 'estoque.solicitacao_aprovar', 'assinatura.aprovador']);
  const pSepara = await perfil('T-Pes separa', ['estoque.solicitacao', 'estoque.separacao', 'estoque.atendimento', 'estoque.disponibilidade', 'estoque.movimentacao', 'assinatura.autor']);
  const pPesa = await perfil('T-Pes pesa', ['estoque.pesagem']);
  const pConfere = await perfil('T-Pes confere', ['estoque.pesagem', 'estoque.pesagem_conferir', 'assinatura.autor']);
  const pNada = await perfil('T-Pes nada', ['cadastros.unidades_medida']);
  for (const [u, p] of [[PE, pPede], [AP, pAprova], [SE, pSepara], [W1, pPesa], [W2, pConfere], [W3, pConfere], [NA, pNada], [W4, pPesa]]) await db.exec(`insert into ilab.usuario_perfis values ('${u}', '${p}')`);
  const interna = async (uuid, sql) => { await dono(); await db.exec(`select set_config('request.jwt.claim.sub', '${uuid}', false)`); return tenta(sql); };

  // material em unidade de massa; unidade de contagem para a recusa
  await dono();
  const kg = (await q(`insert into ilab.unidades_medida (empresa_id, sigla, nome, grandeza) values ('${eA}', 'kgP', 'Quilo pesagem', 'massa') returning id`))[0].id;
  const un = (await q(`insert into ilab.unidades_medida (empresa_id, sigla, nome, grandeza) values ('${eA}', 'cxP', 'Caixa pesagem', 'unidade') returning id`))[0].id;
  const novoMat = async (cod, unid) => (await q(`insert into ilab.materiais (empresa_id, codigo, descricao, tipo, unidade_id, exige_analise, controla_validade) values ('${eA}', '${cod}', 'Material ${cod}', 'excipiente', '${unid}', false, false) returning id`))[0].id;
  const mPes = await novoMat('PES-A', kg), mLim = await novoMat('PES-B', kg), mSem = await novoMat('PES-C', kg), mUn = await novoMat('PES-D', un);

  console.log('  material e categoria');
  let t = await tenta(`update ilab.materiais set exige_pesagem = true where id = '${mUn}'`);
  falha('unidade de contagem não exige pesagem', t, /massa ou de volume/);
  t = await tenta(`update ilab.materiais set diferenca_pesagem_pct = 2 where id = '${mSem}'`);
  falha('diferença permitida sem exigir pesagem é recusada', t, /exige pesagem/);
  t = await tenta(`update ilab.materiais set exige_pesagem = true, diferenca_pesagem_pct = 25 where id = '${mPes}'`);
  falha('diferença acima de 20% é recusada', t, /materiais_diferenca_pesagem_pct_check|check|violates/);
  t = await tenta(`update ilab.materiais set exige_pesagem = true where id = '${mPes}'`);
  registrar('material em quilo passa a exigir pesagem', !t.erro, t.erro);
  t = await tenta(`update ilab.materiais set exige_pesagem = true, diferenca_pesagem_pct = 3 where id = '${mLim}'`);
  registrar('material com limite próprio de 3%', !t.erro, t.erro);
  const bem = async (cod, cat) => (await q(`insert into ilab.bens (empresa_id, tipo, codigo, descricao, categoria_id, mobilidade) values ('${eA}', 'equipamento', '${cod}', 'Balança ${cod}', ${cat ? `'${cat}'` : 'null'}, 'fixo') returning id`))[0].id;
  const cBal = (await q(`insert into ilab.categorias_bem (empresa_id, nome, tipo_bem, e_balanca) values ('${eA}', 'Balanças PES', 'equipamento', true) returning id`))[0].id;
  const cOut = (await q(`insert into ilab.categorias_bem (empresa_id, nome, tipo_bem) values ('${eA}', 'Outros PES', 'equipamento') returning id`))[0].id;
  t = await tenta(`insert into ilab.categorias_bem (empresa_id, nome, tipo_bem, e_balanca) values ('${eA}', 'Utensílios PES', 'utensilio', true)`);
  falha('só equipamento e instrumento podem ser balança', t, /check|violates/);
  const bal = await bem('BAL-01', cBal), balOutra = await bem('NAO-BAL', cOut), balSem = await bem('SEM-CAT', null);
  const balInativa = await bem('BAL-INA', cBal);
  await como(A); await tenta(`select ilab.mudar_situacao('bens', '${balInativa}', 'inativo', 'Teste de inativação')`); await dono();
  const aud = (await q(`select count(*) n from ilab.auditoria where tabela = 'materiais' and registro_id = '${mPes}'`))[0].n;
  registrar('a mudança do material fica na auditoria', Number(aud) >= 1, String(aud));

  // cenário de solicitações
  const alx = (await q(`insert into ilab.almoxarifados (empresa_id, codigo, nome, tipo) values ('${eA}', 'PES-AL', 'Almox pesagem', 'aprovado') returning id`))[0].id;
  const e1 = (await q(`insert into ilab.enderecos_almoxarifado (empresa_id, almoxarifado_id, codigo) values ('${eA}', '${alx}', 'P-01') returning id`))[0].id;
  const cc = (await q(`insert into ilab.centros_custo (empresa_id, codigo, descricao) values ('${eA}', 'CC-PES', 'Centro pesagem') returning id`))[0].id;
  let seq = 0;
  const lote = async (mat, unid) => {
    const rr = await interna(SE, `select ilab_interno.criar_lote('${mat}', 'PES-${++seq}', null, 500, '${unid}') id`); if (rr.erro) console.log('ERRO lote', rr.erro); const id = rr.r.rows[0].id;
    await dono();
    await db.exec(`alter table ilab.lotes disable trigger user; update ilab.lotes set validade = current_date + 90 where id = '${id}'; alter table ilab.lotes enable trigger user`);
    await db.query(`select ilab_interno.gravar_movimento('${eA}', 'entrada', null, 'Saldo de teste', 'teste', gen_random_uuid()::text, null, null, '[{"lote":"${id}","endereco":"${e1}","sentido":"entrada","quantidade":1000}]'::jsonb)`);
    return id;
  };
  const LA = await lote(mPes, kg), LB = await lote(mLim, kg), LC = await lote(mSem, kg);
  const assinar = async (u, tabela, id, sig) => { await como(u, 'aal2'); const r = await tenta(`select * from ilab.assinar_registro('${tabela}', '${id}', '${sig}', 'Assinatura de teste', '${SENHA}')`); await como(u); return r; };
  const sit = async (id) => (await q(`select situacao, versao from ilab.solicitacoes_material where id = '${id}'`))[0];
  // pedido -> aprovado -> separado e confirmado; devolve { R, SP, linha }
  const pedido = async (mat, lt, qtd, tipo = 'producao') => {
    await como(PE);
    const R = (await tenta(`select ilab.salvar_solicitacao(null, null, '${tipo}', 'normal', '${alx}', '${cc}', null, 'OP-1', 'teste', '${JSON.stringify([{ material: mat, quantidade: qtd }])}'::jsonb) id`)).r.rows[0].id;
    await como(AP);
    await assinar(AP, 'solicitacoes_material', R, 'aprovador');
    await tenta(`select ilab.aprovar_solicitacao('${R}', ${(await sit(R)).versao})`);
    await como(SE);
    const SP = (await tenta(`select ilab.iniciar_separacao('${R}', ${(await sit(R)).versao}) id`)).r.rows[0].id;
    const item = (await q(`select id from ilab.solicitacao_itens where solicitacao_id = '${R}'`))[0].id;
    const linha = (await tenta(`select ilab.separar_item('${SP}', '${item}', '${lt}', '${e1}', ${qtd}) id`)).r.rows[0].id;
    await tenta(`select ilab.confirmar_separacao('${SP}', ${(await sit(R)).versao})`);
    return { R, SP, linha };
  };
  const ver = async (id) => (await q(`select situacao, versao from ilab.pesagens where id = '${id}'`))[0];
  const volumes = async (id) => (await q(`select numero, lacre, bruto::numeric b, tara::numeric t, liquido::numeric l from ilab.pesagem_volumes where pesagem_id = '${id}' and situacao = 'ativo' order by numero`));

  const P1 = await pedido(mPes, LA, 10);
  const P2 = await pedido(mLim, LB, 10);
  const P3 = await pedido(mSem, LC, 10);
  const P4 = await pedido(mPes, LA, 10, 'consumo');

  console.log('  fila e abertura');
  await como(NA);
  falha('sem a função não vê a fila', await tenta(`select * from ilab.fila_de_pesagem()`), /permissão/);
  falha('sem a função não abre pesagem', await tenta(`select ilab.abrir_pesagem('${P1.linha}', '${bal}')`), /permissão/);
  await como(W1);
  t = await tenta(`select * from ilab.fila_de_pesagem()`);
  registrar('a fila traz os itens de material que exige pesagem (3) e não o outro', !t.erro && t.r.rows.length === 3 && !t.r.rows.some((r) => r.material.startsWith('PES-C')), t.erro ?? String(t.r?.rows.length));
  falha('material que não exige pesagem não abre', await tenta(`select ilab.abrir_pesagem('${P3.linha}', '${bal}')`), /não exige pesagem/);
  falha('balança de categoria comum é recusada', await tenta(`select ilab.abrir_pesagem('${P1.linha}', '${balOutra}')`), /categoria balança/);
  falha('balança sem categoria é recusada', await tenta(`select ilab.abrir_pesagem('${P1.linha}', '${balSem}')`), /categoria balança/);
  falha('balança inativa é recusada', await tenta(`select ilab.abrir_pesagem('${P1.linha}', '${balInativa}')`), /categoria balança/);
  t = await tenta(`select ilab.abrir_pesagem('${P1.linha}', '${bal}') id`);
  const G1 = t.r?.rows[0]?.id;
  registrar('abre a pesagem com a balança certa', !t.erro && !!G1, t.erro);
  registrar('o código nasce PES- e a quantidade vem da separação', (await q(`select codigo, quantidade_separada q, situacao from ilab.pesagens where id = '${G1}'`)).every((r) => /^PES-\d{6}$/.test(r.codigo) && Number(r.q) === 10 && r.situacao === 'aberta'));
  falha('o mesmo item não abre duas pesagens', await tenta(`select ilab.abrir_pesagem('${P1.linha}', '${bal}')`), /já tem uma pesagem/);

  console.log('  volumes');
  const vol = (id, lacre, b, tr) => tenta(`select ilab.lancar_volume_pesagem('${id}', ${lacre === null ? 'null' : `'${lacre}'`}, ${b}, ${tr}) id`);
  falha('volume sem lacre é recusado', await vol(G1, '', 5, 0.3), /lacre/);
  falha('bruto menor que a tara é recusado', await vol(G1, 'L-1', 0.2, 0.3), /bruto precisa ser maior/);
  falha('tara negativa é recusada', await vol(G1, 'L-1', 5, -1), /tara/);
  t = await vol(G1, 'L-1', 5.3, 0.3);
  const V1 = t.r?.rows[0]?.id;
  registrar('lança o volume A', !t.erro && !!V1, t.erro);
  falha('lacre repetido é recusado', await vol(G1, 'l-1', 5, 0.3), /Lacre repetido/);
  t = await vol(G1, 'L-2', 4.0, 0.3);
  const V2 = t.r?.rows[0]?.id;
  registrar('lança o volume B', !t.erro, t.erro);
  let vs = await volumes(G1);
  registrar('o líquido é calculado pelo banco (5,0 e 3,7)', vs.length === 2 && Number(vs[0].l) === 5 && Number(vs[1].l) === 3.7, JSON.stringify(vs));
  t = await tenta(`select ilab.remover_volume_pesagem('${V2}')`);
  registrar('remove o volume B', !t.erro && (await volumes(G1)).length === 1, t.erro);
  t = await vol(G1, 'L-2', 5.3, 0.3);
  registrar('o lacre do volume removido pode ser reaproveitado', !t.erro, t.erro);
  falha('quem não tem a função não lança volume', await (async () => { await como(NA); return tenta(`select ilab.lancar_volume_pesagem('${G1}', 'X', 5, 1)`); })(), /permissão/);
  await como(W1);

  console.log('  finalizar e conferir');
  falha('versão antiga é recusada', await tenta(`select ilab.finalizar_pesagem('${G1}', 1)`), /mudou desde que você abriu/);
  const trocar = async (lacreVelho, lacreNovo, bruto, tara) => {
    const id = (await q(`select id from ilab.pesagem_volumes where pesagem_id = '${G1}' and lacre = '${lacreVelho}' and situacao = 'ativo'`))[0].id;
    await tenta(`select ilab.remover_volume_pesagem('${id}')`);
    return vol(G1, lacreNovo, bruto, tara);
  };
  await trocar('L-2', 'L-3', 5.0, 0.3); // 5,0 + 4,7 = 9,7
  t = await tenta(`select ilab.finalizar_pesagem('${G1}', ${(await ver(G1)).versao}) s`);
  registrar('5,0 + 4,7 = 9,7 (3%) passa do limite de 1%', !!t.erro && /passa do limite de 1/.test(t.erro), t.erro);
  await trocar('L-3', 'L-4', 5.25, 0.3); // 5,0 + 4,95 = 9,95
  t = await tenta(`select ilab.finalizar_pesagem('${G1}', ${(await ver(G1)).versao}) s`);
  registrar('5,0 + 4,95 = 9,95 (0,5%) finaliza e vai à conferência', !t.erro && t.r.rows[0].s === 'aguardando_conferencia', t.erro);
  const g = (await q(`select liquido_total l, diferenca_pct d, limite_pct lim from ilab.pesagens where id = '${G1}'`))[0];
  registrar('a diferença e o limite ficam gravados', Number(g.l) === 9.95 && Number(g.d) === 0.5 && Number(g.lim) === 1, JSON.stringify(g));
  falha('depois de enviada não se lança volume', await vol(G1, 'L-9', 5, 1), /já foi enviada/);
  falha('quem pesou não confere (nem sem função)', await tenta(`select ilab.conferir_pesagem('${G1}', ${(await ver(G1)).versao})`), /permissão/);
  await como(W2);
  falha('conferir sem assinatura é recusado', await tenta(`select ilab.conferir_pesagem('${G1}', ${(await ver(G1)).versao})`), /Assine antes/);
  t = await assinar(W2, 'pesagens', G1, 'autor');
  registrar('o conferente assina', !t.erro, t.erro);
  t = await tenta(`select ilab.conferir_pesagem('${G1}', ${(await ver(G1)).versao})`);
  registrar('a conferência finaliza a pesagem', !t.erro && (await ver(G1)).situacao === 'finalizada', t.erro);
  falha('pesagem finalizada não se confere de novo', await tenta(`select ilab.conferir_pesagem('${G1}', ${(await ver(G1)).versao})`), /não pode passar de finalizada/);
  const conf = (await q(`select conferido_por c, assinatura_id a from ilab.pesagens where id = '${G1}'`))[0];
  registrar('guarda quem conferiu e a assinatura', conf.c === W2 && conf.a !== null);

  // segregação: o mesmo usuário pesa e tenta conferir (tem as duas funções)
  console.log('  segregação');
  await como(W3);
  t = await tenta(`select ilab.abrir_pesagem('${P2.linha}', '${bal}') id`);
  const G2 = t.r?.rows[0]?.id;
  await vol(G2, 'M-1', 5.3, 0.3); await vol(G2, 'M-2', 5.25, 0.3);
  t = await tenta(`select ilab.finalizar_pesagem('${G2}', ${(await ver(G2)).versao}) s`);
  registrar('diferença de 0,5% dentro do limite próprio de 3% finaliza', !t.erro, t.erro);
  await assinar(W3, 'pesagens', G2, 'autor');
  falha('quem pesou não confere a própria pesagem', await tenta(`select ilab.conferir_pesagem('${G2}', ${(await ver(G2)).versao})`), /Quem pesou não confere/);

  console.log('  limite do parâmetro e do material');
  // material com limite próprio 3%: 9,7 (3%) passa; 9,6 (4%) não
  await como(W1);
  const P5 = await pedido(mLim, LB, 10);
  await como(W1);
  const G5 = (await tenta(`select ilab.abrir_pesagem('${P5.linha}', '${bal}') id`)).r.rows[0].id;
  await vol(G5, 'N-1', 5.3, 0.3); await vol(G5, 'N-2', 4.9, 0.3);
  falha('9,6 contra 10 (4%) passa do limite próprio de 3%', await tenta(`select ilab.finalizar_pesagem('${G5}', ${(await ver(G5)).versao})`), /passa do limite de 3/);
  const n2 = (await q(`select id from ilab.pesagem_volumes where pesagem_id = '${G5}' and lacre = 'N-2'`))[0].id;
  await tenta(`select ilab.remover_volume_pesagem('${n2}')`);
  await vol(G5, 'N-3', 5.0, 0.3);
  t = await tenta(`select ilab.finalizar_pesagem('${G5}', ${(await ver(G5)).versao}) s`);
  registrar('9,7 contra 10 (3%) está no limite de 3% e passa', !t.erro, t.erro);
  // sem limite no material: vale o parâmetro; muda o padrão para 5%
  await dono();
  await db.exec(`insert into ilab.parametros_empresa (empresa_id, chave, valor) values ('${eA}', 'pesagem_diferenca_padrao_pct', '5') on conflict (empresa_id, chave) do update set valor = '5'`);
  await como(W1);
  const G4 = (await tenta(`select ilab.abrir_pesagem('${P4.linha}', '${bal}') id`)).r.rows[0].id;
  await vol(G4, 'K-1', 5.3, 0.3); await vol(G4, 'K-2', 4.7, 0.3);
  t = await tenta(`select ilab.finalizar_pesagem('${G4}', ${(await ver(G4)).versao}) s`);
  registrar('sem limite no material vale o parâmetro da empresa (9,4 contra 10 = 6% passa de 5%)', !!t.erro && /passa do limite de 5/.test(t.erro), t.erro);
  await dono();
  await db.exec(`delete from ilab.parametros_empresa where empresa_id = '${eA}' and chave = 'pesagem_diferenca_padrao_pct'`);
  await como(W1);
  falha('pesagem sem volumes não finaliza', await (async () => { const P6 = await pedido(mPes, LA, 5); await como(W1); const G6 = (await tenta(`select ilab.abrir_pesagem('${P6.linha}', '${bal}') id`)).r.rows[0].id; return tenta(`select ilab.finalizar_pesagem('${G6}', ${(await ver(G6)).versao})`); })(), /não tem volumes/);

  console.log('  entrega travada');
  await como(SE);
  const vR = (await sit(P2.R)).versao;
  await assinar(SE, 'solicitacoes_material', P2.R, 'autor');
  falha('entregar com pesagem ainda não conferida é recusado', await tenta(`select ilab.entregar_solicitacao('${P2.R}', ${vR})`), /exige pesagem finalizada/);
  await assinar(SE, 'solicitacoes_material', P3.R, 'autor');
  t = await tenta(`select ilab.entregar_solicitacao('${P3.R}', ${(await sit(P3.R)).versao}) c`);
  registrar('material que não exige pesagem entrega normalmente', !t.erro, t.erro);
  await assinar(SE, 'solicitacoes_material', P1.R, 'autor');
  t = await tenta(`select ilab.entregar_solicitacao('${P1.R}', ${(await sit(P1.R)).versao}) c`);
  registrar('com a pesagem conferida a entrega passa e baixa o separado (10)', !t.erro, t.erro);
  falha('depois de entregue não se anula a pesagem', await (async () => { await como(W2); return tenta(`select ilab.anular_pesagem('${G1}', ${(await ver(G1)).versao}, 'Teste de anulação')`); })(), /já foi entregue|não pode passar/);
  await dono();
  await db.exec(`insert into ilab.parametros_empresa (empresa_id, chave, valor) values ('${eA}', 'exige_pesagem_antes_da_entrega', 'false') on conflict (empresa_id, chave) do update set valor = 'false'`);
  await como(SE);
  await assinar(SE, 'solicitacoes_material', P2.R, 'autor');
  t = await tenta(`select ilab.entregar_solicitacao('${P2.R}', ${(await sit(P2.R)).versao}) c`);
  registrar('com o parâmetro desligado a entrega não trava', !t.erro, t.erro);
  await dono();
  await db.exec(`delete from ilab.parametros_empresa where empresa_id = '${eA}' and chave = 'exige_pesagem_antes_da_entrega'`);

  console.log('  anular e refazer');
  await como(W2);
  falha('anular sem motivo é recusado', await tenta(`select ilab.anular_pesagem('${G5}', ${(await ver(G5)).versao}, '')`), /motivo/);
  await como(W1);
  falha('quem só pesa não anula', await tenta(`select ilab.anular_pesagem('${G5}', ${(await ver(G5)).versao}, 'Balança descalibrada')`), /permissão/);
  await como(W2);
  t = await tenta(`select ilab.anular_pesagem('${G5}', ${(await ver(G5)).versao}, 'Balança descalibrada')`);
  registrar('anula a pesagem com motivo', !t.erro && (await ver(G5)).situacao === 'anulada', t.erro);
  await como(W4);
  t = await tenta(`select ilab.abrir_pesagem('${P5.linha}', '${bal}') id`);
  registrar('depois de anulada abre-se outra pesagem para o mesmo item', !t.erro, t.erro);

  console.log('  separação desfeita cancela a pesagem');
  await como(SE);
  const P7 = await pedido(mPes, LA, 6);
  await como(W1);
  const G7 = (await tenta(`select ilab.abrir_pesagem('${P7.linha}', '${bal}') id`)).r.rows[0].id;
  await como(SE);
  await tenta(`select ilab.cancelar_separacao('${P7.SP}', 'Separação cancelada no teste')`);
  registrar('cancelar a separação cancela a pesagem', (await ver(G7)).situacao === 'cancelada');

  console.log('  consultas e exportação');
  await como(W1);
  t = await tenta(`select * from ilab.listar_pesagens('finalizada')`);
  registrar('a lista filtra por situação', !t.erro && t.r.rows.length === 1 && t.r.rows[0].codigo.startsWith('PES-'), t.erro);
  t = await tenta(`select ilab.ficha_da_pesagem('${G1}') f`);
  const f = t.r?.rows[0]?.f;
  registrar('a ficha traz volumes, balança, quem pesou e quem conferiu', !t.erro && f.volumes.length === 2 && f.pesagem.balanca.startsWith('BAL-01') && !!f.pesagem.conferido_por, t.erro);
  t = await tenta(`select * from ilab.pesagens_do_lote('${LA}')`);
  registrar('as pesagens do lote mostram as pesagens feitas nele', !t.erro && t.r.rows.length >= 2, t.erro);
  const antes = Number((await q(`select count(*) n from ilab.auditoria where tabela = 'pesagens' and acao = 'X'`))[0].n);
  t = await tenta(`select * from ilab.exportar_pesagens(null)`);
  registrar('exportar devolve uma linha por volume', !t.erro && t.r.rows.length >= 4, t.erro);
  registrar('a exportação registra a emissão', Number((await q(`select count(*) n from ilab.auditoria where tabela = 'pesagens' and acao = 'X'`))[0].n) === antes + 1);
  await como(NA);
  falha('sem a função não exporta', await tenta(`select * from ilab.exportar_pesagens(null)`), /permissão|Sem permissão/);

  console.log('  segurança');
  await como(W1);
  falha('ninguém grava direto na tabela de pesagens', await tenta(`update ilab.pesagens set situacao = 'finalizada' where id = '${G5}'`), /permission denied|permissão|violates/);
  falha('ninguém grava direto nos volumes', await tenta(`insert into ilab.pesagem_volumes (empresa_id, pesagem_id, numero, lacre, bruto, tara) values ('${eA}', '${G5}', 99, 'Z', 5, 1)`), /permission denied|permissão|violates/);
  await como(X);
  t = await tenta(`select count(*) n from ilab.pesagens`);
  registrar('outra empresa não vê as pesagens', !t.erro && Number(t.r.rows[0].n) === 0, t.erro);
  await dono();
  const cat = (await q(`select count(*) n from ilab.parametros_catalogo where chave in ('pesagem_diferenca_padrao_pct', 'pesagem_exige_conferencia', 'pesagem_exige_calibracao_valida', 'exige_pesagem_antes_da_entrega')`))[0].n;
  registrar('os quatro parâmetros estão no catálogo', Number(cat) === 4, String(cat));
}
