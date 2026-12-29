// Testes da migração 38: Entrada avulsa e etiquetas do lote.
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 38: Entrada avulsa e etiquetas');
  const SENHA = 'Senha-Correta-123';
  const AUT = '00000000-0000-0000-0000-000000000088'; // autoriza entrada
  const END = '00000000-0000-0000-0000-000000000089'; // endereça
  const ETQ = '00000000-0000-0000-0000-00000000008a'; // só etiquetas
  const CON = '00000000-0000-0000-0000-00000000008b'; // só consulta entrada
  await dono();
  for (const [id, nome] of [[AUT, 'Autorizador de entrada'], [END, 'Enderecador de entrada'], [ETQ, 'Etiquetas'], [CON, 'Consulta entrada']]) {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', '${id.slice(-2)}@ent.com', 'h:${SENHA}')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', '${nome}', '${id.slice(-2)}@ent.com')`);
  }
  const perfil = async (nome, funcoes) => {
    await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', '${nome}')`);
    const id = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
    for (const [f, inc] of funcoes) await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${id}', '${f}', true, ${inc}, true, true, true)`);
    return id;
  };
  const pAUT = await perfil('T-Entrada autoriza', [['estoque.entrada', false], ['estoque.entrada_autorizar', false], ['assinatura.aprovador', true]]);
  const pEND = await perfil('T-Entrada endereça', [['estoque.entrada', false], ['estoque.entrada_enderecar', false]]);
  const pETQ = await perfil('T-Etiquetas', [['estoque.etiquetas', true]]);
  const pCON = await perfil('T-Entrada consulta', [['estoque.entrada', false]]);
  await db.exec(`update ilab.perfil_funcoes set imprimir = false where perfil_id = '${pCON}'`);
  for (const [u, p] of [[AUT, pAUT], [END, pEND], [ETQ, pETQ], [CON, pCON]]) await db.exec(`insert into ilab.usuario_perfis values ('${u}', '${p}')`);

  const matQ = (await q(`select id from ilab.materiais where empresa_id = '${eA}' and codigo = 'REC-Q'`))[0].id;
  const matS = (await q(`select id from ilab.materiais where empresa_id = '${eA}' and codigo = 'REC-S'`))[0].id;
  const fab = (await q(`select id from ilab.pessoas_juridicas where empresa_id = '${eA}' and razao_social = 'Fornecedor Alfa Ltda'`))[0].id;
  const loteQ = (await q(`select id, validade from ilab.lotes where empresa_id = '${eA}' and lote_fabricante = 'TESTE-LOTE-001'`))[0];
  const loteS = (await q(`select id from ilab.lotes where empresa_id = '${eA}' and lote_fabricante = 'LOTE-S-1'`))[0];
  const eQ = (await q(`select id from ilab.enderecos_almoxarifado where empresa_id = '${eA}' and codigo = 'A-01'`))[0].id;
  const eG = (await q(`select id from ilab.enderecos_almoxarifado where empresa_id = '${eA}' and codigo = 'B-01'`))[0].id;
  const dia = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
  const J = (o) => JSON.stringify(o).replace(/'/g, "''");

  console.log('  motivos de entrada');
  await como(A);
  const motivo = async (codigo, tipo, ativo = true) =>
    (await tenta(`select ilab.salvar_motivo_entrada(null, '${codigo}', 'Motivo ${codigo}', '${tipo}', ${ativo}) id`));
  let t = await motivo('DEVOL', 'devolucao'); const mDev = t.r?.rows[0]?.id;
  registrar('cadastra motivo de devolução', !t.erro && !!mDev, t.erro);
  t = await motivo('PA', 'produto_acabado'); const mPA = t.r?.rows[0]?.id;
  t = await motivo('OUT', 'todos'); const mOut = t.r?.rows[0]?.id;
  t = await motivo('VELHO', 'todos', false); const mVelho = t.r?.rows[0]?.id;
  registrar('cadastra os demais motivos', !!mPA && !!mOut && !!mVelho);
  t = await motivo('OUT', 'todos');
  registrar('código repetido é recusado', !!t.erro && /Já existe um motivo/.test(t.erro), t.erro);
  t = await tenta(`select ilab.salvar_motivo_entrada('${mOut}', 'OUT', 'Outros motivos', 'todos', true, 'x') id`);
  registrar('alterar exige motivo da alteração', !!t.erro && /motivo/i.test(t.erro), t.erro);
  t = await tenta(`select ilab.salvar_motivo_entrada('${mOut}', 'OUT', 'Outros motivos', 'todos', true, 'Ajuste do nome') id`);
  registrar('altera com motivo', !t.erro, t.erro);
  t = await tenta(`select * from ilab.listar_motivos_entrada(true)`);
  registrar('a lista de ativos não traz o motivo inativo', !t.erro && t.r.rows.length === 3 && !t.r.rows.some((m) => m.codigo === 'VELHO'), t.erro);
  await como(CON);
  t = await tenta(`select ilab.salvar_motivo_entrada(null, 'ZZ', 'Zz', 'todos', true) id`);
  registrar('sem a função de motivos não cadastra', !!t.erro && /permissão/.test(t.erro), t.erro);

  console.log('  registrar');
  await como(A);
  const item = (extra = {}) => ({ material_id: matQ, lote_fabricante: 'ENT-L1', validade: dia(300), quantidade: 20, ...extra });
  const reg = (tipo, mot, ordem, just, itens) =>
    tenta(`select ilab.registrar_entrada('${tipo}', '${mot}', ${ordem ? `'${ordem}'` : 'null'}, '${just}', '${J(itens)}'::jsonb) id`);
  const antes = async () => (await q(`select count(*)::int n from ilab.entradas`))[0].n;
  const falha = async (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  const n0 = await antes();
  await falha('motivo inativo é recusado (DV-EST-104)', await reg('outras', mVelho, null, 'Entrada de teste', [item()]), /não encontrado ou inativo/);
  await falha('motivo de outro tipo é recusado', await reg('outras', mDev, null, 'Entrada de teste', [item()]), /não encontrado ou inativo/);
  await falha('justificativa curta é recusada', await reg('outras', mOut, null, 'ok', [item()]), /justificativa/);
  await falha('produto acabado sem ordem é recusado (DV-EST-024)', await reg('produto_acabado', mPA, null, 'Entrada de teste', [item()]), /ordem de produção/);
  await falha('lote vencido é recusado (DV-EST-025)', await reg('outras', mOut, null, 'Entrada de teste', [item({ validade: dia(-1) })]), /vencido/);
  await falha('validade em branco é recusada', await reg('outras', mOut, null, 'Entrada de teste', [item({ validade: null })]), /controla validade/);
  await falha('lote em branco é recusado', await reg('outras', mOut, null, 'Entrada de teste', [item({ lote_fabricante: ' ' })]), /lote do fabricante/);
  await falha('quantidade zero é recusada', await reg('outras', mOut, null, 'Entrada de teste', [item({ quantidade: 0 })]), /maior que zero/);
  await falha('lote repetido na entrada é recusado', await reg('outras', mOut, null, 'Entrada de teste', [item(), item()]), /repetido/);
  await falha('lote que já existe é recusado', await reg('outras', mOut, null, 'Entrada de teste', [item({ lote_fabricante: 'TESTE-LOTE-001' })]), /já existe/);
  await falha('fabricante sem papel é recusado', await reg('outras', mOut, null, 'Entrada de teste', [item({ fabricante_id: eQ })]), /não encontrado ou inativo/);
  await falha('lista de itens vazia é recusada', await reg('outras', mOut, null, 'Entrada de teste', []), /pelo menos um item/);
  await falha('tipo inválido é recusado', await reg('compra', mOut, null, 'Entrada de teste', [item()]), /Tipo de entrada inválido/);
  await falha('devolução sem lote de origem é recusada', await reg('devolucao', mDev, null, 'Devolução de teste', [item()]), /lote de origem/);
  await falha('devolução com lote de outro material é recusada', await reg('devolucao', mDev, null, 'Devolução de teste', [{ material_id: matQ, quantidade: 1, lote_origem_id: loteS.id }]), /lote de origem/);
  await falha('o segundo item com erro desfaz tudo', await reg('outras', mOut, null, 'Entrada de teste', [item({ lote_fabricante: 'ENT-OK' }), item({ lote_fabricante: 'ENT-X', quantidade: -1 })]), /maior que zero/);
  registrar('depois das recusas não sobrou entrada', (await antes()) === n0);

  t = await reg('outras', mOut, null, 'Entrada avulsa de teste', [item(), { material_id: matS, lote_fabricante: 'ENT-S1', quantidade: 5 }]);
  const e1 = t.r?.rows[0]?.id;
  registrar('registra entrada avulsa com dois itens', !t.erro && !!e1, t.erro);
  const reg1 = (await q(`select * from ilab.entradas where id = '${e1}'`))[0];
  registrar('número ENT-AAAA-NNNNNN, situação registrada, versão 1', /^ENT-\d{4}-\d{6}$/.test(reg1.numero) && reg1.situacao === 'registrada' && reg1.versao === 1);
  registrar('nenhum lote existe antes da autorização', (await q(`select count(*)::int n from ilab.lotes where lote_fabricante in ('ENT-L1','ENT-S1')`))[0].n === 0);
  t = await reg('devolucao', mDev, null, 'Devolução de bancada', [{ material_id: matQ, quantidade: 12, lote_origem_id: loteQ.id }]);
  const e2 = t.r?.rows[0]?.id;
  registrar('registra devolução com lote de origem', !t.erro && !!e2, t.erro);
  const itDev = (await q(`select * from ilab.entrada_itens where entrada_id = '${e2}'`))[0];
  registrar('o lote da devolução nasce com o número do origem + -DEV1 e a validade do origem', itDev.lote_fabricante === 'TESTE-LOTE-001-DEV1' && String(itDev.validade).slice(0, 10) === String(loteQ.validade).slice(0, 10), JSON.stringify(itDev));
  t = await reg('produto_acabado', mPA, 'OP-2027-15', 'Produto acabado sem a Produção', [item({ lote_fabricante: 'PA-L1' })]);
  const e3 = t.r?.rows[0]?.id;
  registrar('registra produto acabado com a ordem de produção', !t.erro && !!e3, t.erro);
  t = await reg('outras', mOut, null, 'Entrada para recusar', [item({ lote_fabricante: 'ENT-REC' })]);
  const e4 = t.r?.rows[0]?.id;

  console.log('  autorizar');
  const ver = async (id) => (await q(`select versao, situacao from ilab.entradas where id = '${id}'`))[0];
  const assina = async (uuid, id) => { await como(uuid, 'aal2'); return (await q(`select * from ilab.assinar_registro('entradas', '${id}', 'aprovador', 'Autorização da entrada', '${SENHA}')`))[0]; };
  let v = (await ver(e1)).versao;
  t = await tenta(`select ilab.autorizar_entrada('${e1}', ${v})`);
  registrar('quem registrou não autoriza (M-08)', !!t.erro && /Quem registrou/.test(t.erro), t.erro);
  await como(AUT);
  t = await tenta(`select ilab.autorizar_entrada('${e1}', ${v})`);
  registrar('sem assinatura a autorização é recusada (M-09)', !!t.erro && /Assine a autorização/.test(t.erro), t.erro);
  await assina(AUT, e1);
  t = await tenta(`select ilab.autorizar_entrada('${e1}', ${v + 4})`);
  registrar('versão desatualizada é recusada (M-10)', !!t.erro && /mudou desde/.test(t.erro), t.erro);
  t = await tenta(`select ilab.autorizar_entrada('${e1}', ${v})`);
  registrar('autoriza e cria os lotes', !t.erro, t.erro);
  await dono();
  const lotes = await q(`select l.situacao, l.lote_fabricante, l.quantidade_inicial from ilab.entrada_itens it join ilab.lotes l on l.id = it.lote_id where it.entrada_id = '${e1}' order by it.ordem`);
  registrar('material com análise nasce em quarentena; sem análise, aprovado', lotes[0].situacao === 'quarentena' && lotes[1].situacao === 'aprovado', JSON.stringify(lotes));
  await como(AUT);
  t = await tenta(`select ilab.autorizar_entrada('${e1}', ${v + 1})`);
  registrar('não se autoriza duas vezes', !!t.erro, t.erro);
  // devolução e produto acabado
  for (const id of [e2, e3]) {
    const vv = (await ver(id)).versao;
    await como(A);
    t = await tenta(`select ilab.autorizar_entrada('${id}', ${vv})`);
    if (!t.erro) registrar('registrador não autoriza (repetido)', false);
    await assina(AUT, id);
    t = await tenta(`select ilab.autorizar_entrada('${id}', ${vv})`);
    registrar('autoriza a devolução e o produto acabado', !t.erro, t.erro);
  }
  await dono();
  const dev = (await q(`select l.situacao, l.validade from ilab.entrada_itens it join ilab.lotes l on l.id = it.lote_id where it.entrada_id = '${e2}'`))[0];
  registrar('o lote devolvido nasce em quarentena, nunca disponível (CT-EST-093)', dev.situacao === 'quarentena', JSON.stringify(dev));
  registrar('o lote de origem não mudou', (await q(`select situacao from ilab.lotes where id = '${loteQ.id}'`))[0].situacao === 'quarentena');

  console.log('  endereçar');
  await como(END);
  const itens = async (id) => q(`select id from ilab.entrada_itens where entrada_id = '${id}' order by ordem`);
  const i1 = await itens(e1);
  t = await tenta(`select ilab.enderecar_item_entrada('${i1[0].id}', '${eG}')`);
  registrar('material com análise em almoxarifado comum é recusado', !!t.erro && /exige análise/.test(t.erro), t.erro);
  t = await tenta(`select ilab.enderecar_item_entrada('${i1[1].id}', '${eQ}')`);
  registrar('material sem análise em quarentena é recusado', !!t.erro && /não exige análise/.test(t.erro), t.erro);
  t = await tenta(`select ilab.enderecar_item_entrada('${i1[0].id}', '${eQ}') s`);
  registrar('endereça o item que exige análise em quarentena', !t.erro && t.r.rows[0].s === 'autorizada', t.erro);
  t = await tenta(`select ilab.enderecar_item_entrada('${i1[0].id}', '${eQ}')`);
  registrar('o mesmo item não se endereça duas vezes', !!t.erro && /já foi endereçado/.test(t.erro), t.erro);
  t = await tenta(`select ilab.enderecar_item_entrada('${i1[1].id}', '${eG}') s`);
  registrar('o último item fecha a entrada como "endereçada"', !t.erro && t.r.rows[0].s === 'enderecada', t.erro);
  const i2 = await itens(e2); const i3 = await itens(e3);
  await como(END);
  await tenta(`select ilab.enderecar_item_entrada('${i2[0].id}', '${eQ}')`);
  await tenta(`select ilab.enderecar_item_entrada('${i3[0].id}', '${eQ}')`);
  await dono();
  const sol = await q(`select entrada_item_id, tipo, origem from ilab.solicitacoes_analise where entrada_item_id in ('${i1[0].id}','${i2[0].id}','${i3[0].id}')`);
  const tipoDe = (id) => sol.find((s) => s.entrada_item_id === id)?.tipo;
  registrar('a análise abre sozinha com o tipo certo (DV-EST-026)', tipoDe(i1[0].id) === 'normal' && tipoDe(i2[0].id) === 'normal' && tipoDe(i3[0].id) === 'produto_acabado' && sol.every((s) => s.origem === 'entrada'), JSON.stringify(sol));
  await como(END);
  t = await tenta(`select ilab.enderecar_item_entrada('${i1[0].id}', '${eQ}')`);

  console.log('  recusar');
  await como(A);
  v = (await ver(e4)).versao;
  t = await tenta(`select ilab.recusar_entrada('${e4}', ${v}, '')`);
  registrar('recusar exige motivo', !!t.erro && /motivo/.test(t.erro), t.erro);
  t = await tenta(`select ilab.recusar_entrada('${e4}', ${v + 3}, 'Carga em desacordo')`);
  registrar('versão desatualizada é recusada', !!t.erro && /mudou desde/.test(t.erro), t.erro);
  t = await tenta(`select ilab.recusar_entrada('${e4}', ${v}, 'Entrada indevida')`);
  registrar('recusa a entrada com motivo', !t.erro && (await ver(e4)).situacao === 'recusada', t.erro);
  t = await tenta(`select ilab.recusar_entrada('${e1}', ${(await ver(e1)).versao}, 'Tentando depois')`);
  registrar('depois da autorização não se recusa', !!t.erro && /antes da autorização/.test(t.erro), t.erro);

  console.log('  consulta e exportação');
  t = await tenta(`select * from ilab.listar_entradas('enderecada')`);
  registrar('a lista filtra por situação', !t.erro && t.r.rows.length === 3, t.erro);
  t = await tenta(`select * from ilab.listar_entradas(null, 'OP-2027-15')`);
  registrar('a busca acha pela ordem de produção', !t.erro && t.r.rows.length === 1 && t.r.rows[0].tipo === 'produto_acabado', t.erro);
  t = await tenta(`select * from ilab.itens_da_entrada('${e2}')`);
  registrar('os itens da devolução trazem o lote de origem e o endereço', !t.erro && !!t.r.rows[0].lote_origem && t.r.rows[0].endereco === 'RQ / A-01' && t.r.rows[0].solicitacao_analise === 'aberta', JSON.stringify(t.r?.rows[0]));
  t = await tenta(`select * from ilab.historico_da_entrada('${e1}')`);
  registrar('o histórico mostra os passos e a assinatura', !t.erro && t.r.rows.length === 3 && t.r.rows[1].assinada === true, JSON.stringify(t.r?.rows));
  const x0 = (await q(`select count(*)::int n from ilab.auditoria where acao = 'X' and tabela = 'entradas'`))[0].n;
  t = await tenta(`select * from ilab.exportar_entradas()`);
  registrar('exporta com rótulos em português', !t.erro && t.r.rows.some((r) => r.tipo === 'Devolução') && t.r.rows.some((r) => r.situacao === 'Recusada'), t.erro);
  registrar('a exportação fica registrada (X)', (await q(`select count(*)::int n from ilab.auditoria where acao = 'X' and tabela = 'entradas'`))[0].n === x0 + 1);
  await como(CON);
  t = await tenta(`select * from ilab.listar_entradas()`);
  registrar('quem só consulta vê a lista', !t.erro && t.r.rows.length >= 4, t.erro);
  t = await reg('outras', mOut, null, 'Sem permissão', [item({ lote_fabricante: 'ENT-CON' })]);
  registrar('quem só consulta não registra', !!t.erro && /permissão/.test(t.erro), t.erro);
  t = await tenta(`select * from ilab.exportar_entradas()`);
  registrar('quem só consulta não exporta', !!t.erro, t.erro);
  await como(B);
  t = await tenta(`select * from ilab.listar_entradas()`);
  registrar('a empresa B não vê entradas da A', !t.erro && t.r.rows.length === 0, t.erro);
  t = await tenta(`select ilab.recusar_entrada('${e3}', 5, 'Invasão de outra empresa')`);
  registrar('a empresa B não recusa entrada da A', !!t.erro, t.erro);
  await como(A);
  t = await tenta(`update ilab.entradas set situacao = 'enderecada'`);
  registrar('a situação não se grava direto', !!t.erro, t.erro);
  await dono();
  t = await tenta(`update ilab.entrada_historico set motivo = 'adulterado'`);
  registrar('o histórico não se altera nem pelo dono do banco', !!t.erro && /não pode ser alterado/.test(t.erro), t.erro);
  t = await tenta(`truncate ilab.entrada_enderecamentos cascade`);
  registrar('o endereçamento não se apaga por truncate', !!t.erro, t.erro);

  console.log('  etiquetas');
  await como(ETQ);
  const etq = (lote, mot, so) => tenta(`select * from ilab.emitir_etiqueta_lote('${lote}', ${mot ? `'${mot}'` : 'null'}, ${so ?? false})`);
  t = await etq(loteQ.id);
  registrar('emite a etiqueta via 1 de lote em quarentena', !t.erro && t.r.rows[0].via === 1 && t.r.rows[0].destaque === 'QUARENTENA: NÃO USAR' && /^\d{4}-\d{6}$/.test(t.r.rows[0].numero_interno), t.erro ?? JSON.stringify(t.r?.rows[0]));
  t = await etq(loteQ.id);
  registrar('segunda via sem motivo é recusada (M-12)', !!t.erro && /motivo da segunda via/.test(t.erro), t.erro);
  t = await etq(loteQ.id, 'Etiqueta danificada');
  registrar('segunda via com motivo', !t.erro && t.r.rows[0].via === 2, t.erro);
  t = await etq(loteQ.id, 'Etiqueta de aprovado', true);
  registrar('etiqueta de aprovado para lote em quarentena é recusada (M-13)', !!t.erro && /aprovado e dentro da validade/.test(t.erro), t.erro);
  t = await etq(loteS.id, null, true);
  registrar('etiqueta de aprovado para lote aprovado', !t.erro && t.r.rows[0].destaque === 'APROVADO' && t.r.rows[0].situacao === 'aprovado', t.erro);
  await dono();
  await db.exec(`alter table ilab.lotes disable trigger user; update ilab.lotes set validade = current_date - 1 where id = '${loteS.id}'; alter table ilab.lotes enable trigger user;`);
  await como(ETQ);
  t = await etq(loteS.id, 'Reemissão pós vencimento');
  registrar('lote aprovado e vencido: o destaque é "VENCIDO: NÃO USAR"', !t.erro && t.r.rows[0].destaque === 'VENCIDO: NÃO USAR', t.erro);
  t = await etq(loteS.id, 'Tentativa de etiqueta aprovado', true);
  registrar('lote vencido não recebe etiqueta de aprovado', !!t.erro, t.erro);
  t = await tenta(`select * from ilab.listar_etiquetas_do_lote('${loteQ.id}')`);
  registrar('lista as emissões com via, motivo e quem emitiu', !t.erro && t.r.rows.length === 2 && t.r.rows[1].motivo === 'Etiqueta danificada' && t.r.rows[0].emitida_por === 'Etiquetas', JSON.stringify(t.r?.rows));
  t = await etq('00000000-0000-0000-0000-0000000000f6');
  registrar('lote inexistente: "Lote não encontrado"', !!t.erro && /Lote não encontrado/.test(t.erro), t.erro);
  await como(CON);
  t = await etq(loteQ.id);
  registrar('sem a função de etiquetas não emite', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(B);
  t = await etq(loteQ.id);
  registrar('a empresa B não emite etiqueta de lote da A', !!t.erro, t.erro);
  await dono();
  t = await tenta(`delete from ilab.etiqueta_emissoes`);
  registrar('as emissões de etiqueta não se apagam', !!t.erro && /não pode ser alterado/.test(t.erro), t.erro);

  console.log('  aviso de entrada parada');
  await como(A);
  t = await tenta(`select * from ilab.minhas_notificacoes('pendencias') where tipo = 'entrada_parada'`);
  registrar('entrada recente não gera aviso', !t.erro && t.r.rows.length === 0, t.erro);
  t = await reg('outras', mOut, null, 'Entrada que vai parar', [item({ lote_fabricante: 'ENT-PARADA' })]);
  const e5 = t.r.rows[0].id;
  await dono();
  await db.exec(`alter table ilab.entrada_historico disable trigger user; update ilab.entrada_historico set em = now() - interval '60 hours' where entrada_id = '${e5}'; alter table ilab.entrada_historico enable trigger user;`);
  await como(A);
  t = await tenta(`select * from ilab.minhas_notificacoes('pendencias') where tipo = 'entrada_parada'`);
  registrar('entrada parada há 60 h avisa como crítico', !t.erro && t.r.rows.length === 1 && t.r.rows[0].gravidade === 'critico' && /aguardando autorização/.test(t.r.rows[0].mensagem), t.erro ?? JSON.stringify(t.r?.rows));
  await dono();
}
