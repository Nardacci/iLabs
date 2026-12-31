// Testes da migração 53: remessa de material (E6).
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  // consultas de apoio do teste rodam como dono e devolvem o papel que estava ativo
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
  console.log('\nMigração 53: Remessa de material');
  const SENHA = 'Senha-Correta-123';
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  const U = Array.from({ length: 5 }, (_, i) => `00000000-0000-0000-0000-00000000e05${i + 1}`);
  const [U1, U2, U3, U4, U5] = U;
  await dono();
  for (const [i, id] of U.entries()) {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', 'r${i}@rem.com', 'h:${SENHA}')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', 'Rem ${i + 1}', 'r${i}@rem.com')`);
  }
  const perfil = async (nome, fs) => {
    await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', '${nome}')`);
    const id = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
    for (const f of fs) await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${id}', '${f}', true, true, true, true, true)`);
    return id;
  };
  const pMonta = await perfil('T-Rem monta', ['estoque.remessa']);
  const pLibera = await perfil('T-Rem libera', ['estoque.remessa', 'estoque.remessa_liberar', 'assinatura.autor']);
  const pEstorna = await perfil('T-Rem estorna', ['estoque.remessa', 'estoque.remessa_estornar', 'assinatura.anulador']);
  const pMisto = await perfil('T-Rem misto', ['estoque.remessa', 'estoque.remessa_liberar', 'estoque.remessa_estornar', 'assinatura.autor', 'assinatura.anulador', 'estoque.inventario']);
  const pNada = await perfil('T-Rem nada', ['cadastros.unidades_medida']);
  for (const [u, p] of [[U1, pMonta], [U2, pLibera], [U3, pEstorna], [U4, pMisto], [U5, pNada]]) await db.exec(`insert into ilab.usuario_perfis values ('${u}', '${p}')`);
  const interna = async (uuid, sql) => { await dono(); await db.exec(`select set_config('request.jwt.claim.sub', '${uuid}', false)`); return tenta(sql); };
  const mat = (await q(`select id, unidade_id from ilab.materiais where empresa_id = '${eA}' and codigo = 'REC-S'`))[0];
  let seq = 0;
  const lote = async (dias) => {
    const id = (await interna(U2, `select ilab_interno.criar_lote('${mat.id}', 'REM-${++seq}', null, 500, '${mat.unidade_id}') id`)).r.rows[0].id;
    await dono();
    await db.exec(`alter table ilab.lotes disable trigger user; update ilab.lotes set validade = current_date + ${dias} where id = '${id}'; alter table ilab.lotes enable trigger user`);
    return id;
  };
  const entrada = async (l, e, qtd) => { await dono(); await db.query(`select ilab_interno.gravar_movimento('${eA}', 'entrada', null, 'Saldo de teste', 'teste', gen_random_uuid()::text, null, null, '[{"lote":"${l}","endereco":"${e}","sentido":"entrada","quantidade":${qtd}}]'::jsonb)`); };
  const saldo = async (l, e) => Number((await q(`select coalesce(sum(quantidade), 0) n from ilab.saldos_estoque where lote_id = '${l}' and endereco_id = '${e}'`))[0].n);
  const assinar = async (u, id, sig) => { await como(u, 'aal2'); const r = await tenta(`select * from ilab.assinar_registro('remessas', '${id}', '${sig}', 'Assinatura de teste', '${SENHA}')`); await como(u); return r; };
  const ver = async (id) => (await q(`select situacao, versao from ilab.remessas where id = '${id}'`))[0];

  await dono();
  const alx = (await q(`insert into ilab.almoxarifados (empresa_id, codigo, nome, tipo) values ('${eA}', 'REM-AL', 'Almox remessa', 'aprovado') returning id`))[0].id;
  const end = async (c) => (await q(`insert into ilab.enderecos_almoxarifado (empresa_id, almoxarifado_id, codigo) values ('${eA}', '${alx}', '${c}') returning id`))[0].id;
  const e1 = await end('R-01'), e2 = await end('R-02'), e3 = await end('R-03'), e4 = await end('R-04');
  const L1 = await lote(30), L2 = await lote(90), L3 = await lote(60), L4 = await lote(60), L5 = await lote(60);
  await entrada(L1, e1, 100); await entrada(L2, e2, 100); await entrada(L3, e3, 20); await entrada(L4, e4, 20); await entrada(L5, e3, 20);
  await db.exec(`alter table ilab.lotes disable trigger user; update ilab.lotes set validade = current_date - 1 where id = '${L3}'; update ilab.lotes set situacao = 'quarentena' where id = '${L4}'; alter table ilab.lotes enable trigger user`);
  const dest = (await q(`insert into ilab.pessoas_juridicas (empresa_id, cnpj, razao_social, tipos) values ('${eA}', '31415926000171', 'Distribuidora Teste', array['cliente']) returning id`))[0].id;
  const transp = (await q(`insert into ilab.pessoas_juridicas (empresa_id, cnpj, razao_social, tipos) values ('${eA}', '27182818000129', 'Transportadora Teste', array['transportadora']) returning id`))[0].id;
  const inativo = (await q(`insert into ilab.pessoas_juridicas (empresa_id, cnpj, razao_social, tipos) values ('${eA}', '16180339000157', 'Destino Inativo', array['cliente']) returning id`))[0].id;
  await db.exec(`alter table ilab.pessoas_juridicas disable trigger user; update ilab.pessoas_juridicas set situacao = 'inativo' where id = '${inativo}'; alter table ilab.pessoas_juridicas enable trigger user`);

  console.log('  montar');
  const nova = (u, args) => tenta(`select ilab.criar_remessa(${args}) id`);
  await como(U5);
  falha('sem a função não monta', await nova(U5, `'${alx}', '${dest}', null, 'venda', 'Rua A, 10'`), /permissão/);
  await como(U1);
  falha('motivo fora da lista', await nova(U1, `'${alx}', '${dest}', null, 'qualquer', 'Rua A, 10'`), /motivo/i);
  falha('motivo outro exige observação', await nova(U1, `'${alx}', '${dest}', null, 'outro', 'Rua A, 10'`), /observação/);
  falha('local de entrega obrigatório', await nova(U1, `'${alx}', '${dest}', null, 'venda', ''`), /local de entrega/);
  falha('destino inativo', await nova(U1, `'${alx}', '${inativo}', null, 'venda', 'Rua A, 10'`), /destino/);
  falha('transportadora do tipo errado', await nova(U1, `'${alx}', '${dest}', '${dest}', 'venda', 'Rua A, 10'`), /transportadora/);
  let t = await nova(U1, `'${alx}', '${dest}', '${transp}', 'venda', 'Rua A, 10', 'NF 123'`);
  const R1 = t.r?.rows[0]?.id;
  registrar('a remessa é montada', !t.erro && !!R1, t.erro);

  console.log('  itens e reserva');
  const inc = (r, l, e, qtd, extra = '') => tenta(`select ilab.incluir_item_remessa('${r}', '${l}', '${e}', ${qtd}${extra}) id`);
  falha('quantidade zero', await inc(R1, L1, e1, 0), /maior que zero/);
  falha('lote vencido não entra', await inc(R1, L3, e3, 5), /vencido/);
  falha('lote em quarentena não entra', await inc(R1, L4, e4, 5), /quarentena/);
  falha('quantidade acima do saldo', await inc(R1, L1, e1, 101), /Só há/);
  falha('lote mais novo exige justificativa (FEFO)', await inc(R1, L2, e2, 10), /vence antes/);
  falha('justificativa curta', await inc(R1, L2, e2, 10, `, null, 'ab'`), /vence antes/);
  t = await inc(R1, L2, e2, 10, `, 1.5, 'Pedido do cliente pede este lote'`);
  const I2 = t.r?.rows[0]?.id;
  registrar('com justificativa o lote mais novo entra', !t.erro && !!I2, t.erro);
  t = await inc(R1, L1, e1, 40);
  const I1 = t.r?.rows[0]?.id;
  registrar('o lote que vence antes entra sem justificativa', !t.erro && !!I1, t.erro);
  falha('o mesmo lote não entra duas vezes', await inc(R1, L1, e1, 5), /já está na remessa/);
  await dono();
  falha('a reserva impede a saída do saldo reservado', await tenta(`select ilab_interno.gravar_movimento('${eA}', 'saida', null, 'Tentativa', 'teste', gen_random_uuid()::text, null, null, '[{"lote":"${L1}","endereco":"${e1}","sentido":"saida","quantidade":70}]'::jsonb)`), /Saldo insuficiente/);
  await como(U1);
  falha('outra remessa não passa do saldo livre', await (async () => { const o = await nova(U1, `'${alx}', '${dest}', null, 'venda', 'Rua B, 20'`); return inc(o.r.rows[0].id, L1, e1, 61); })(), /Só há 60/);

  console.log('  liberar');
  await como(U1);
  falha('quem montou não libera (sem permissão)', await tenta(`select ilab.liberar_remessa('${R1}', 1)`), /permissão/);
  await como(U4);
  falha('liberar sem assinatura', await tenta(`select ilab.liberar_remessa('${R1}', ${(await ver(R1)).versao})`), /Assine antes/);
  falha('versão antiga é recusada', await tenta(`select ilab.liberar_remessa('${R1}', 1)`), /mudou desde que você abriu/);
  // quem monta e tem a função de liberar também não libera a própria remessa
  const Rm = (await (async () => { await como(U4); return nova(U4, `'${alx}', '${dest}', null, 'doacao', 'Rua C, 30'`); })()).r.rows[0].id;
  await inc(Rm, L5, e3, 5);
  await assinar(U4, Rm, 'autor');
  falha('quem montou não libera a própria remessa', await tenta(`select ilab.liberar_remessa('${Rm}', ${(await ver(Rm)).versao})`), /Quem montou/);
  const aS = await assinar(U2, R1, 'autor');
  registrar('assinatura de quem libera', !aS.erro, aS.erro);
  await como(U2);
  t = await tenta(`select ilab.liberar_remessa('${R1}', ${(await ver(R1)).versao}) c`);
  const cod = t.r?.rows[0]?.c;
  registrar('a liberação baixa o saldo num só movimento assinado', !t.erro && (await saldo(L1, e1)) === 60 && (await saldo(L2, e2)) === 90 && /MOV/.test(cod ?? ''), t.erro);
  await dono();
  registrar('um movimento de saída com o motivo REMESSA e a origem na remessa', (await q(`select count(*)::int n from ilab.movimentacoes m join ilab.motivos_movimentacao x on x.id = m.motivo_id where m.origem_tabela = 'remessas' and m.origem_id = '${R1}' and x.codigo = 'REMESSA' and m.tipo = 'saida' and m.assinatura_id is not null`))[0].n === 1);
  await como(U2);
  falha('remessa liberada não recebe item', await inc(R1, L1, e1, 1), /não está aberta/);
  falha('remessa liberada não se cancela', await tenta(`select ilab.cancelar_remessa('${R1}', ${(await ver(R1)).versao}, 'Quero cancelar')`), /não pode passar de liberada/);

  console.log('  cancelar');
  await como(U1);
  const Rc = (await nova(U1, `'${alx}', '${dest}', null, 'transferencia', 'Filial 2'`)).r.rows[0].id;
  await inc(Rc, L1, e1, 50);
  t = await inc(Rc, L1, e1, 5);
  falha('item repetido na remessa', t, /já está/);
  falha('cancelar sem permissão de montar', await (async () => { await como(U5); return tenta(`select ilab.cancelar_remessa('${Rc}', ${(await ver(Rc)).versao}, 'Quero cancelar')`); })(), /permissão/);
  await como(U1);
  falha('cancelar sem motivo', await tenta(`select ilab.cancelar_remessa('${Rc}', ${(await ver(Rc)).versao}, '')`), /motivo/i);
  t = await tenta(`select ilab.cancelar_remessa('${Rc}', ${(await ver(Rc)).versao}, 'Pedido desfeito pelo cliente')`);
  registrar('cancelar libera a reserva', !t.erro && (await ver(Rc)).situacao === 'cancelada', t.erro);
  const Rr = (await nova(U1, `'${alx}', '${dest}', null, 'venda', 'Rua D, 40'`)).r.rows[0].id;
  t = await inc(Rr, L1, e1, 60);
  registrar('depois do cancelamento o saldo livre volta', !t.erro, t.erro);
  t = await tenta(`select ilab.remover_item_remessa('${t.r?.rows[0]?.id}')`);
  registrar('remover item da remessa aberta', !t.erro, t.erro);
  falha('remessa sem itens não se libera', await (async () => { await como(U2); return tenta(`select ilab.liberar_remessa('${Rr}', ${(await ver(Rr)).versao})`); })(), /não tem itens/);

  console.log('  estorno');
  await como(U2);
  falha('quem liberou não tem a função de estornar', await tenta(`select ilab.estornar_remessa('${R1}', ${(await ver(R1)).versao}, 'Carga voltou do portão')`), /permissão/);
  await como(U3);
  falha('estorno sem motivo', await tenta(`select ilab.estornar_remessa('${R1}', ${(await ver(R1)).versao}, '')`), /motivo/i);
  falha('estorno sem assinatura', await tenta(`select ilab.estornar_remessa('${R1}', ${(await ver(R1)).versao}, 'Carga voltou do portão')`), /Assine antes/);
  await assinar(U3, R1, 'anulador');
  await como(U3);
  t = await tenta(`select ilab.estornar_remessa('${R1}', ${(await ver(R1)).versao}, 'Carga voltou do portão') c`);
  registrar('o estorno devolve o saldo aos mesmos endereços', !t.erro && (await saldo(L1, e1)) === 100 && (await saldo(L2, e2)) === 100, t.erro);
  registrar('a remessa fica estornada', (await ver(R1)).situacao === 'estornada');
  falha('não se estorna duas vezes', await tenta(`select ilab.estornar_remessa('${R1}', ${(await ver(R1)).versao}, 'Outra vez')`), /não pode passar de estornada/);

  console.log('  prazo, quem libera e inventário');
  await como(U1);
  const R3 = (await nova(U1, `'${alx}', '${dest}', null, 'venda', 'Rua E, 50'`)).r.rows[0].id;
  await inc(R3, L1, e1, 10);
  await assinar(U2, R3, 'autor');
  await como(U2);
  await tenta(`select ilab.liberar_remessa('${R3}', ${(await ver(R3)).versao})`);
  await dono();
  await db.exec(`alter table ilab.remessas disable trigger user; update ilab.remessas set liberado_em = now() - interval '10 days' where id = '${R3}'; alter table ilab.remessas enable trigger user`);
  await assinar(U3, R3, 'anulador');
  await como(U3);
  falha('depois do prazo não se estorna', await tenta(`select ilab.estornar_remessa('${R3}', ${(await ver(R3)).versao}, 'Fora do prazo')`), /prazo de estorno/);
  await como(U4);
  falha('quem liberou não estorna', await (async () => { await como(U2); await db.exec(`select 1`); await dono(); await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar) values ('${pLibera}', 'estoque.remessa_estornar', true, true, true)`); await como(U2); return tenta(`select ilab.estornar_remessa('${R3}', ${(await ver(R3)).versao}, 'Eu mesmo')`); })(), /Quem liberou/);
  // inventário aberto no endereço trava a montagem
  await como(U4);
  const inv = await tenta(`select ilab.abrir_inventario('${alx}', array['${e2}']::uuid[], 'Inventário do endereço R-02') id`);
  registrar('o inventário abre num endereço sem reserva', !inv.erro, inv.erro);
  await como(U1);
  const R4 = (await nova(U1, `'${alx}', '${dest}', null, 'venda', 'Rua F, 60'`)).r.rows[0].id;
  falha('endereço em inventário recusa o item', await inc(R4, L2, e2, 1, `, null, 'Pedido do cliente'`), /em inventário/);

  console.log('  consultas');
  await como(U1);
  t = await tenta(`select * from ilab.destinos_do_lote('${L1}')`);
  registrar('os destinos do lote mostram a remessa liberada e a estornada', !t.erro && t.r.rows.length === 2 && t.r.rows.every((x) => x.destino === 'Distribuidora Teste'), t.erro);
  t = await tenta(`select * from ilab.listar_remessas('liberada')`);
  registrar('a lista filtra por situação', !t.erro && t.r.rows.length === 1, t.erro);
  const f = (await tenta(`select ilab.ficha_da_remessa('${R1}') f`)).r.rows[0].f;
  registrar('a ficha traz o destino, a transportadora e os itens', f.remessa.destino === 'Distribuidora Teste' && f.remessa.transportadora === 'Transportadora Teste' && f.itens.length === 2);
  t = await tenta(`select * from ilab.exportar_remessas('estornada')`);
  registrar('a exportação traz os itens e registra a emissão', !t.erro && t.r.rows.length === 2, t.erro);
  await como(U5);
  falha('sem a função não consulta', await tenta(`select * from ilab.listar_remessas()`), /permissão/);
  await como(B);
  t = await tenta(`select count(*)::int n from ilab.remessas`);
  registrar('outra empresa não enxerga as remessas', !t.erro && t.r.rows[0].n === 0, t.erro);

  console.log('  aviso de remessa parada (migração 61)');
  await como(U1);
  t = await tenta(`select * from ilab.minhas_notificacoes('pendencias') where tipo = 'remessa_parada'`);
  registrar('remessa aberta recente não gera aviso', !t.erro && t.r.rows.length === 0, t.erro);
  await dono();
  await db.exec(`alter table ilab.remessas disable trigger user; update ilab.remessas set atualizado_em = now() - interval '60 hours' where id = '${Rr}'; alter table ilab.remessas enable trigger user`);
  await como(U1);
  t = await tenta(`select * from ilab.minhas_notificacoes('pendencias') where tipo = 'remessa_parada'`);
  registrar('remessa aberta há 60 h avisa como crítico', !t.erro && t.r.rows.length === 1 && t.r.rows[0].gravidade === 'critico' && /aberta e sem andamento/.test(t.r.rows[0].mensagem), t.erro ?? JSON.stringify(t.r?.rows));
  await como(U5);
  t = await tenta(`select * from ilab.minhas_notificacoes('pendencias') where tipo = 'remessa_parada'`);
  registrar('quem não tem a função de remessa não vê o aviso', !t.erro && t.r.rows.length === 0, t.erro);
  await como(B);
  t = await tenta(`select * from ilab.minhas_notificacoes('pendencias') where tipo = 'remessa_parada'`);
  registrar('a outra empresa não vê o aviso', !t.erro && t.r.rows.length === 0, t.erro);
}
