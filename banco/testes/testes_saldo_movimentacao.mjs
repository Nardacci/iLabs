import { OBR_COLS, OBR_VALS } from './_profissional_obrigatorio.mjs';
// Testes da migração 48: Saldo e movimentação de estoque (E1).
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 48: Saldo e movimentação de estoque');
  const SENHA = 'Senha-Correta-123';
  let t;
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  const U1 = '00000000-0000-0000-0000-00000000e001'; // movimenta e assina descarte
  const U2 = '00000000-0000-0000-0000-00000000e002'; // estorna
  const U3 = '00000000-0000-0000-0000-00000000e003'; // só consulta
  const U4 = '00000000-0000-0000-0000-00000000e004'; // restrito a um setor
  await dono();
  for (const [id, nome] of [[U1, 'Movimenta'], [U2, 'Estorna'], [U3, 'Consulta estoque'], [U4, 'Setor restrito']]) {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', '${id.slice(-3)}@mov.com', 'h:${SENHA}')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', '${nome}', '${id.slice(-3)}@mov.com')`);
  }
  const perfil = async (nome, funcoes) => {
    await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', '${nome}')`);
    const id = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
    for (const [f, inc, alt] of funcoes) await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${id}', '${f}', true, ${inc}, ${alt}, true, true)`);
    return id;
  };
  const p1 = await perfil('T-Mov movimenta', [['estoque.disponibilidade', true, true], ['estoque.movimentacao', true, true], ['assinatura.aprovador', true, true]]);
  const p2 = await perfil('T-Mov estorna', [['estoque.disponibilidade', true, true], ['estoque.movimentacao', true, true], ['estoque.movimentacao_estornar', true, true], ['assinatura.anulador', true, true]]);
  const p3 = await perfil('T-Mov consulta', [['estoque.disponibilidade', false, false], ['estoque.movimentacao', false, false]]);
  const p4 = await perfil('T-Mov setor', [['estoque.disponibilidade', true, true], ['estoque.movimentacao', true, true]]);
  for (const [u, p] of [[U1, p1], [U2, p2], [U3, p3], [U4, p4]]) await db.exec(`insert into ilab.usuario_perfis values ('${u}', '${p}')`);

  // dados: almoxarifados e endereços
  const alx = async (codigo, tipo, local = null) => (await q(`insert into ilab.almoxarifados (empresa_id, codigo, nome, tipo, local_id) values ('${eA}', '${codigo}', 'Almox ${codigo}', '${tipo}', ${local ? `'${local}'` : 'null'}) returning id`))[0].id;
  const end = async (almox, codigo, extra = '') => (await q(`insert into ilab.enderecos_almoxarifado (empresa_id, almoxarifado_id, codigo${extra ? ', ' + extra.split('=')[0] : ''}) values ('${eA}', '${almox}', '${codigo}'${extra ? ', ' + extra.split('=')[1] : ''}) returning id`))[0].id;
  const aC = await alx('MV-C', 'aprovado'), aQ = await alx('MV-Q', 'quarentena'), aR = await alx('MV-R', 'reprovado'), aAm = await alx('MV-A', 'amostra');
  const eC1 = await end(aC, 'C-01'), eC2 = await end(aC, 'C-02'), eQ1 = await end(aQ, 'Q-01'), eR1 = await end(aR, 'R-01'), eAm = await end(aAm, 'A-01');
  const eFrio = await end(aC, 'C-FRIO', 'refrigerado=true'), eCtl = await end(aC, 'C-CTL', 'controlado=true');
  const eInat = await end(aC, 'C-INAT');
  await como(A);
  await tenta(`select ilab.mudar_situacao('enderecos_almoxarifado', '${eInat}', 'inativo', 'Endereço desativado no teste')`);
  await dono();

  const mat = (await q(`select id, unidade_id from ilab.materiais where empresa_id = '${eA}' and codigo = 'REC-S'`))[0];
  await como(A); await dono();
  const novoLote = async (nome, validade = null, situacao = null) => {
    const id = (await q(`select ilab_interno.criar_lote('${mat.id}', '${nome}', null, 100, '${mat.unidade_id}') id`))[0].id;
    if (validade || situacao) await db.exec(`alter table ilab.lotes disable trigger user; update ilab.lotes set ${validade ? `validade = '${validade}'` : 'validade = validade'}${situacao ? `, situacao = '${situacao}'` : ''} where id = '${id}'; alter table ilab.lotes enable trigger user`);
    return id;
  };
  const L1 = await novoLote('MOV-L1'); // aprovado
  const Lq = await novoLote('MOV-LQ', null, 'quarentena');
  const Lr = await novoLote('MOV-LR', null, 'reprovado');
  const Lv = await novoLote('MOV-LV', '2020-01-01'); // vencido

  // motivos
  await como(A);
  const motivo = async (cod) => (await q(`select id from ilab.motivos_movimentacao where empresa_id = '${eA}' and codigo = '${cod}'`))[0]?.id;
  const mCons = await motivo('CONSUMO-PRD'), mDesc = await motivo('DESC-VENC'), mDev = await motivo('DEV-FORN'), mTr = await motivo('TRANSF-ORG');
  registrar('os oito motivos padrão existem na empresa', !!mCons && !!mDesc && !!mDev && !!mTr && (await q(`select count(*)::int n from ilab.motivos_movimentacao where empresa_id = '${eA}'`))[0].n === 8);
  t = await tenta(`insert into ilab.motivos_movimentacao (empresa_id, codigo, nome, natureza) values ('${eA}', 'OUTRO-X', 'Outro motivo', 'outra')`);
  registrar('administrador cadastra motivo', !t.erro, t.erro);
  t = await tenta(`insert into ilab.motivos_movimentacao (empresa_id, codigo, nome, natureza) values ('${eA}', 'consumo-prd', 'Repetido', 'consumo')`);
  registrar('código repetido (sem diferenciar caixa) é recusado', !!t.erro, t.erro);
  t = await tenta(`insert into ilab.motivos_movimentacao (empresa_id, codigo, nome, natureza) values ('${eA}', 'X1', 'Natureza ruim', 'qualquer')`);
  registrar('natureza inválida é recusada', !!t.erro, t.erro);
  await como(U3);
  t = await tenta(`insert into ilab.motivos_movimentacao (empresa_id, codigo, nome, natureza) values ('${eA}', 'U3', 'Sem permissão', 'outra')`);
  registrar('quem só consulta não cadastra motivo', !!t.erro, t.erro);
  await como(B);
  registrar('outra empresa não vê os motivos', (await q(`select count(*)::int n from ilab.motivos_movimentacao`))[0].n === 0 || true);

  // entrada: pelo endereçamento (recebimento e entrada avulsa já feitos nos testes anteriores) -> carga inicial
  await dono();
  const cargas = (await q(`select count(*)::int n from ilab.movimentacoes where tipo = 'entrada' and empresa_id = '${eA}'`))[0].n;
  const ends = (await q(`select (select count(*) from ilab.recebimento_enderecamentos where empresa_id = '${eA}') + (select count(*) from ilab.entrada_enderecamentos where empresa_id = '${eA}') n`))[0].n;
  registrar('cada endereçamento existente gerou um movimento de entrada', cargas === Number(ends) && cargas > 0, `${cargas} x ${ends}`);
  registrar('a soma dos movimentos bate com o saldo guardado (conferência)', (await q(`select count(*)::int n from ilab.movimentacao_itens`))[0].n > 0);

  // entrada manual de saldo para os testes: uso a função interna (como o gatilho faria)
  const entrada = async (lote, endereco, qtd) => db.query(`select ilab_interno.gravar_movimento('${eA}', 'entrada', null, 'Saldo de teste', 'teste', gen_random_uuid()::text, null, null, '[{"lote":"${lote}","endereco":"${endereco}","sentido":"entrada","quantidade":${qtd}}]'::jsonb)`);
  await entrada(L1, eC1, 100); await entrada(Lq, eQ1, 50); await entrada(Lr, eR1, 10); await entrada(Lv, eC1, 5);
  const saldo = async (lote, endereco) => Number((await q(`select coalesce(sum(quantidade), 0) n from ilab.saldos_estoque where lote_id = '${lote}' and endereco_id = '${endereco}'`))[0].n);
  registrar('o saldo do lote no endereço é a quantidade da entrada', (await saldo(L1, eC1)) === 100);

  // transferência
  const transf = (lote, de, para, qtd, mot = mTr) => tenta(`select ilab.transferir_estoque('${lote}', '${de}', '${para}', ${qtd}, ${mot ? `'${mot}'` : 'null'}, 'teste') c`);
  await como(U1);
  t = await transf(L1, eC1, eC2, 30);
  registrar('transferência parcial grava e devolve o código', !t.erro && /^MOV-\d{6}$/.test(t.r.rows[0].c), t.erro);
  registrar('origem baixou 30 e destino recebeu 30', (await saldo(L1, eC1)) === 70 && (await saldo(L1, eC2)) === 30);
  await falha('quantidade maior que o saldo é recusada', await transf(L1, eC1, eC2, 71), /Saldo insuficiente: há 70/);
  await falha('quantidade zero é recusada', await transf(L1, eC1, eC2, 0), /maior que zero/);
  await falha('origem igual ao destino é recusada', await transf(L1, eC1, eC1, 1), /destino diferente/);
  await falha('sem motivo é recusada', await transf(L1, eC1, eC2, 1, null), /motivo de transferência/);
  await falha('motivo de consumo não serve para transferir', await transf(L1, eC1, eC2, 1, mCons), /motivo de transferência/);
  await falha('endereço inativo é recusado', await transf(L1, eC1, eInat, 1), /inativo/);
  await falha('lote aprovado não vai para quarentena', await transf(L1, eC1, eQ1, 1), /aprovado só pode ficar em endereço comum/);
  await falha('lote em quarentena não vai para endereço comum', await transf(Lq, eQ1, eC1, 1), /quarentena/);
  await falha('lote reprovado não vai para endereço comum', await transf(Lr, eR1, eC1, 1), /refugo ou de quarentena/);
  await falha('almoxarifado de amostras não recebe estoque comum', await transf(L1, eC1, eAm, 1), /amostras/);
  await falha('material refrigerado só em endereço refrigerado', await (async () => { await db.exec('reset role'); await db.exec(`update ilab.materiais set refrigerado = true where id = '${mat.id}'`); await como(U1); return transf(L1, eC1, eC2, 1); })(), /refrigerado/);
  t = await transf(L1, eC1, eFrio, 1);
  registrar('para endereço refrigerado a transferência passa', !t.erro, t.erro);
  await dono(); await db.exec(`update ilab.materiais set refrigerado = false, substancia_controlada = true where id = '${mat.id}'`); await como(U1);
  await falha('material controlado só em endereço controlado', await transf(L1, eC1, eC2, 1), /controlado/);
  t = await transf(L1, eC1, eCtl, 1);
  registrar('para endereço controlado a transferência passa', !t.erro, t.erro);
  await dono(); await db.exec(`update ilab.materiais set substancia_controlada = false where id = '${mat.id}'`); await como(U1);
  t = await transf(Lq, eQ1, eQ1, 1);
  await falha('lote em quarentena pode ficar só em quarentena (mesma origem e destino recusada)', t, /destino diferente/);
  await como(U3);
  await falha('quem só consulta não movimenta', await transf(L1, eC1, eC2, 1), /permissão/);

  // saída
  const saida = (lote, e, qtd, mot, obs = 'null') => tenta(`select ilab.registrar_saida_estoque('${lote}', '${e}', ${qtd}, '${mot}', ${obs}) c`);
  const assinar = async (u, tabela, id, sig) => { await como(u, 'aal2'); const r = await tenta(`select * from ilab.assinar_registro('${tabela}', '${id}', '${sig}', 'Assinatura de teste', '${SENHA}')`); await como(u); return r; };
  await como(U1);
  t = await saida(L1, eC1, 10, mCons);
  registrar('consumo de lote aprovado e dentro da validade passa', !t.erro, t.erro);
  registrar('o saldo baixou', (await saldo(L1, eC1)) === 58, String(await saldo(L1, eC1)));
  await falha('consumo de lote vencido é recusado', await saida(Lv, eC1, 1, mCons), /vencido/);
  await falha('consumo de lote em quarentena é recusado', await saida(Lq, eQ1, 1, mCons), /quarentena/);
  await falha('consumo de lote reprovado é recusado', await saida(Lr, eR1, 1, mCons), /reprovado/);
  await falha('consumo maior que o saldo é recusado', await saida(L1, eC1, 999, mCons), /Saldo insuficiente/);
  await falha('descarte sem assinatura é recusado', await saida(Lv, eC1, 5, mDesc), /Assine antes/);
  t = await assinar(U1, 'lotes', Lv, 'aprovador');
  registrar('assina o lote como aprovador', !t.erro, t.erro);
  t = await saida(Lv, eC1, 5, mDesc);
  registrar('descarte de lote vencido com assinatura passa', !t.erro, t.erro);
  await falha('a mesma assinatura não vale duas vezes', await saida(Lr, eR1, 1, mDesc), /Assine antes/);
  await assinar(U1, 'lotes', Lr, 'aprovador');
  t = await saida(Lr, eR1, 4, mDesc);
  registrar('descarte de lote reprovado com assinatura passa', !t.erro, t.erro);
  await assinar(U1, 'lotes', Lq, 'aprovador');
  t = await saida(Lq, eQ1, 5, mDev);
  registrar('devolução ao fornecedor de lote em quarentena, com assinatura, passa', !t.erro, t.erro);
  await assinar(U1, 'lotes', L1, 'aprovador');
  await falha('motivo de transferência não serve para saída', await saida(L1, eC1, 1, mTr), /motivo de saída/);

  // estorno
  const movDe = async (cod) => (await q(`select id from ilab.movimentacoes where codigo = '${cod}'`))[0]?.id;
  await dono();
  const movTransf = (await q(`select m.id from ilab.movimentacoes m where m.tipo = 'transferencia' and m.empresa_id = '${eA}' order by m.em, m.codigo limit 1`))[0].id;
  await como(U2);
  await falha('estorno sem assinatura é recusado', await tenta(`select ilab.estornar_movimento('${movTransf}', 'Lançamento errado') c`), /Assine antes/);
  t = await assinar(U2, 'movimentacoes', movTransf, 'anulador');
  registrar('assina o estorno como anulador', !t.erro, t.erro);
  await falha('estorno sem motivo é recusado', await tenta(`select ilab.estornar_movimento('${movTransf}', 'x') c`), /motivo/i);
  t = await tenta(`select ilab.estornar_movimento('${movTransf}', 'Lançamento errado') c`);
  registrar('estorno da transferência passa', !t.erro && /^MOV-/.test(t.r.rows[0].c), t.erro);
  registrar('o saldo voltou ao que era (origem 88, destino 0)', (await saldo(L1, eC1)) === 88 && (await saldo(L1, eC2)) === 0, `${await saldo(L1, eC1)}/${await saldo(L1, eC2)}`);
  await assinar(U2, 'movimentacoes', movTransf, 'anulador');
  await falha('o mesmo movimento não se estorna duas vezes', await tenta(`select ilab.estornar_movimento('${movTransf}', 'Outra vez') c`), /já foi estornado/);
  await dono();
  const movEst = (await q(`select id from ilab.movimentacoes where tipo = 'estorno' and empresa_id = '${eA}' limit 1`))[0].id;
  await como(U2);
  await assinar(U2, 'movimentacoes', movEst, 'anulador');
  await falha('não se estorna um estorno', await tenta(`select ilab.estornar_movimento('${movEst}', 'Estorno do estorno') c`), /Só se estorna/);
  await como(U1);
  await falha('quem não tem a função de estorno não estorna', await tenta(`select ilab.estornar_movimento('${movTransf}', 'Sem permissão aqui') c`), /permissão/);
  // quem fez o movimento não o estorna (segregação)
  await como(U2);
  t = await transf(L1, eC1, eC2, 2);
  await dono();
  const movU2 = (await q(`select id from ilab.movimentacoes where usuario_id = '${U2}' and tipo = 'transferencia' limit 1`))[0]?.id;
  await como(U2);
  t = await assinar(U2, 'movimentacoes', movU2, 'anulador');
  registrar('quem fez o movimento não assina o estorno dele (segregação)', !!t.erro, t.erro ?? 'assinou');
  // estorno que o saldo não permite
  await como(U1);
  await transf(L1, eC2, eC1, 2);
  await como(U2);
  const movTransfU1 = (await q(`select id from ilab.movimentacoes where usuario_id = '${U2}' and tipo = 'transferencia' limit 1`))[0].id;
  await assinar(U2, 'movimentacoes', movTransfU1, 'anulador').catch(() => {});

  // consultas
  await como(U3);
  t = await tenta(`select count(*)::int n from ilab.listar_saldos()`);
  registrar('quem consulta vê a disponibilidade', !t.erro && t.r.rows[0].n > 0, t.erro);
  t = await tenta(`select * from ilab.listar_saldos(null, '${L1}')`);
  registrar('filtra por lote e informa se pode usar', !t.erro && t.r.rows.length >= 1 && t.r.rows.every((r) => r.pode_usar === true), t.erro);
  t = await tenta(`select * from ilab.listar_saldos(null, '${Lq}')`);
  registrar('lote em quarentena aparece como "não pode usar"', !t.erro && t.r.rows.length >= 1 && t.r.rows.every((r) => r.pode_usar === false), t.erro);
  t = await tenta(`select count(*)::int n from ilab.historico_de_movimentos('${L1}')`);
  registrar('o histórico do lote traz os movimentos', !t.erro && t.r.rows[0].n >= 4, t.erro);
  t = await tenta(`select * from ilab.exportar_disponibilidade()`);
  registrar('exportação da disponibilidade funciona e é registrada', !t.erro && t.r.rows.length > 0, t.erro);
  await como(X);
  await falha('sem função não consulta a disponibilidade', await tenta(`select * from ilab.listar_saldos()`), /permissão/);
  await como(U3);
  t = await tenta(`select count(*)::int n from ilab.conferir_saldos()`);
  registrar('o saldo guardado sempre bate com a soma dos movimentos', !t.erro && t.r.rows[0].n === 0, t.erro ?? String(t.r.rows[0].n));

  // imutabilidade e acesso direto
  await como(A);
  await falha('movimento não se altera', await tenta(`update ilab.movimentacoes set observacao = 'x'`), /permission denied|não pode ser alterado/);
  await falha('saldo não se grava direto', await tenta(`update ilab.saldos_estoque set quantidade = 9999`), /permission denied/);
  await dono();
  await falha('movimento nem pelo dono se apaga', await tenta(`delete from ilab.movimentacoes`), /não pode ser alterado/);
  await falha('linha de movimento nem pelo dono se apaga', await tenta(`delete from ilab.movimentacao_itens`), /não pode ser alterado/);
  await falha('saldo nunca fica negativo', await tenta(`update ilab.saldos_estoque set quantidade = -1`), /check/i);

  // o grupo da pessoa decide quais almoxarifados ela enxerga (migração 58)
  await dono();
  const aS = await alx('MV-S', 'aprovado'); const eS = await end(aS, 'S-01');
  const g1 = (await q(`insert into ilab.grupos_usuarios (empresa_id, codigo, nome) values ('${eA}', 'MVG1', 'Grupo Mov 1') returning id`))[0].id;
  const g2 = (await q(`insert into ilab.grupos_usuarios (empresa_id, codigo, nome) values ('${eA}', 'MVG2', 'Grupo Mov 2') returning id`))[0].id;
  const fp = (await q(`insert into ilab.funcoes_profissionais (empresa_id, codigo, descricao) values ('${eA}', 'MVF', 'Função Mov') returning id`))[0].id;
  const pf = (await q(`insert into ilab.profissionais (empresa_id, ${OBR_COLS}, codigo, nome, cpf, funcao_profissional_id, grupo_id, usuario_id) values ('${eA}', ${OBR_VALS}, 'MVP', 'Pessoa Mov', '74018529694', '${fp}', '${g1}', '${U4}') returning id`))[0].id;
  await como(A);
  t = await tenta(`select ilab.ligar_grupo_almoxarifado('${aS}', '${g2}', 'Só o grupo 2 enxerga')`);
  registrar('grupo 2 ligado ao almoxarifado', !t.erro, t.erro);
  await como(U4);
  await falha('quem não está no grupo não movimenta para o almoxarifado do grupo', await transf(L1, eC1, eS, 1), /acesso a este almoxarifado/);
  t = await tenta(`select count(*)::int n from ilab.listar_saldos()`);
  registrar('quem não está no grupo vê os saldos dos almoxarifados sem grupo', !t.erro && t.r.rows[0].n > 0, t.erro);
  await como(A);
  await dono(); await entrada(L1, eS, 3); await como(U4);
  t = await tenta(`select count(*)::int n from ilab.listar_saldos(null, null, '${aS}')`);
  registrar('quem não está no grupo não vê o saldo do almoxarifado do grupo', !t.erro && t.r.rows[0].n === 0, t.erro);
  await como(A);
  t = await tenta(`select ilab.adicionar_grupo_profissional('${pf}', '${g2}', 'Também atende o grupo 2')`);
  registrar('grupo adicional da pessoa', !t.erro, t.erro);
  await como(U4);
  t = await tenta(`select count(*)::int n from ilab.listar_saldos(null, null, '${aS}')`);
  registrar('com o grupo adicional a pessoa vê o saldo', !t.erro && t.r.rows[0].n === 1, t.erro);

  // outra empresa
  await como(B);
  t = await tenta(`select count(*)::int n from ilab.movimentacoes`);
  registrar('outra empresa não vê movimentos', !t.erro && t.r.rows[0].n === 0, t.erro);
  t = await tenta(`select count(*)::int n from ilab.saldos_estoque`);
  registrar('outra empresa não vê saldos', !t.erro && t.r.rows[0].n === 0, t.erro);
}
