// Testes da migração 50: devolução da sobra da produção e devolução ao fornecedor (E3).
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 50: Devolução da sobra e ao fornecedor');
  const SENHA = 'Senha-Correta-123';
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  const U1 = '00000000-0000-0000-0000-00000000e021';
  const U2 = '00000000-0000-0000-0000-00000000e022';
  const U3 = '00000000-0000-0000-0000-00000000e023';
  await dono();
  for (const [id, nome] of [[U1, 'Dev Um'], [U2, 'Dev Dois'], [U3, 'Dev Sem']]) {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', '${id.slice(-3)}@dev.com', 'h:${SENHA}')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', '${nome}', '${id.slice(-3)}@dev.com')`);
  }
  const funcoes = ['estoque.solicitacao', 'estoque.solicitacao_aprovar', 'estoque.separacao', 'estoque.atendimento', 'estoque.devolucao',
    'estoque.devolucao_aprovar', 'estoque.entrada', 'estoque.disponibilidade', 'estoque.movimentacao', 'assinatura.aprovador', 'assinatura.autor'];
  const perfil = async (nome, fs) => {
    await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', '${nome}')`);
    const id = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
    for (const f of fs) await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${id}', '${f}', true, true, true, true, true)`);
    return id;
  };
  const p1 = await perfil('T-Dev tudo', funcoes);
  const p3 = await perfil('T-Dev nada', ['cadastros.unidades_medida']);
  for (const [u, p] of [[U1, p1], [U2, p1], [U3, p3]]) await db.exec(`insert into ilab.usuario_perfis values ('${u}', '${p}')`);

  const alx = (await q(`insert into ilab.almoxarifados (empresa_id, codigo, nome, tipo) values ('${eA}', 'DEV-AL', 'Almox devoluções', 'aprovado') returning id`))[0].id;
  const end = async (c) => (await q(`insert into ilab.enderecos_almoxarifado (empresa_id, almoxarifado_id, codigo) values ('${eA}', '${alx}', '${c}') returning id`))[0].id;
  const e1 = await end('D-01'), e2 = await end('D-02');
  const cc = (await q(`insert into ilab.centros_custo (empresa_id, codigo, descricao) values ('${eA}', 'CC-DEV', 'Centro devoluções') returning id`))[0].id;
  const mat = (await q(`select id, unidade_id from ilab.materiais where empresa_id = '${eA}' and codigo = 'REC-S'`))[0];
  const forn = (await q(`insert into ilab.pessoas_juridicas (empresa_id, cnpj, razao_social, tipos) values ('${eA}', '99888777000100', 'Fornecedor Dev', array['fornecedor']) returning id`))[0].id;
  const fornInativo = (await q(`insert into ilab.pessoas_juridicas (empresa_id, cnpj, razao_social, tipos) values ('${eA}', '55444333000100', 'Fornecedor Inativo', array['fornecedor']) returning id`))[0].id;
  await como(A); await db.exec(`select ilab.mudar_situacao('pessoas_juridicas', '${fornInativo}', 'inativo', 'Teste de inativo')`); await dono();
  const fornB = (await q(`insert into ilab.pessoas_juridicas (empresa_id, cnpj, razao_social, tipos) values ('${eB}', '77666555000100', 'Fornecedor B', array['fornecedor']) returning id`))[0].id;
  if ((await q(`select count(*)::int n from ilab.motivos_entrada where empresa_id = '${eA}' and ativo and tipo_aplicavel in ('todos','devolucao')`))[0].n === 0)
    await db.exec(`insert into ilab.motivos_entrada (empresa_id, codigo, nome, tipo_aplicavel) values ('${eA}', 'DEV-T', 'Devolução de teste', 'devolucao')`);
  await como(A); await dono();
  const dia = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
  const novoLote = async (nome, validade) => {
    const id = (await q(`select ilab_interno.criar_lote('${mat.id}', '${nome}', null, 500, '${mat.unidade_id}') id`))[0].id;
    await db.exec(`alter table ilab.lotes disable trigger user; update ilab.lotes set validade = '${validade}' where id = '${id}'; alter table ilab.lotes enable trigger user`);
    return id;
  };
  const L1 = await novoLote('DEV-L1', dia(90)), L2 = await novoLote('DEV-L2', dia(120));
  const entrada = (lote, e, qtd) => db.query(`select ilab_interno.gravar_movimento('${eA}', 'entrada', null, 'Saldo de teste', 'teste', gen_random_uuid()::text, null, null, '[{"lote":"${lote}","endereco":"${e}","sentido":"entrada","quantidade":${qtd}}]'::jsonb)`);
  await entrada(L1, e1, 100); await entrada(L2, e1, 40);
  const saldo = async (lote, e) => Number((await q(`select coalesce(sum(quantidade), 0) n from ilab.saldos_estoque where lote_id = '${lote}' and endereco_id = '${e}'`))[0].n);
  const assinar = async (u, tabela, id, sig) => { await como(u, 'aal2'); const r = await tenta(`select * from ilab.assinar_registro('${tabela}', '${id}', '${sig}', 'Assinatura de teste', '${SENHA}')`); await como(u); return r; };
  const itensSol = (lista) => `'${JSON.stringify(lista.map(([m, qtd]) => ({ material: m, quantidade: qtd })))}'::jsonb`;
  const sit = async (t, id) => (await q(`select situacao, versao from ilab.${t} where id = '${id}'`))[0];
  const itDev = (lista) => `'${JSON.stringify(lista)}'::jsonb`;

  // uma solicitação atendida: 30 do lote curto L1 (aprovada por U2, separada e entregue por U1)
  console.log('  preparar solicitação atendida');
  await como(U1);
  const SOL = (await tenta(`select ilab.salvar_solicitacao(null, null, 'producao', 'normal', '${alx}', '${cc}', null, 'OP-D', 'teste', ${itensSol([[mat.id, 30]])}) id`)).r.rows[0].id;
  await como(U2); await assinar(U2, 'solicitacoes_material', SOL, 'aprovador');
  await tenta(`select ilab.aprovar_solicitacao('${SOL}', 1)`);
  await como(U1);
  const SP = (await tenta(`select ilab.iniciar_separacao('${SOL}', 2) id`)).r.rows[0].id;
  const item = (await q(`select id from ilab.solicitacao_itens where solicitacao_id = '${SOL}'`))[0].id;
  await tenta(`select ilab.separar_item('${SP}', '${item}', '${L1}', '${e1}', 30)`);
  await tenta(`select ilab.confirmar_separacao('${SP}', 3)`);
  await assinar(U1, 'solicitacoes_material', SOL, 'autor');
  const ent = await tenta(`select ilab.entregar_solicitacao('${SOL}', 4) c`);
  registrar('solicitação de apoio atendida', !ent.erro && (await sit('solicitacoes_material', SOL)).situacao === 'atendida', ent.erro);

  console.log('  sobra da produção');
  await como(U3);
  falha('sem a função não registra', await tenta(`select ilab.registrar_devolucao('sobra', '${SOL}', null, null, 'Sobra do turno', ${itDev([{ lote: L1, quantidade: 5 }])})`), /permissão/);
  await como(U1);
  falha('tipo inválido', await tenta(`select ilab.registrar_devolucao('x', '${SOL}', null, null, 'Sobra do turno', ${itDev([{ lote: L1, quantidade: 5 }])})`), /tipo/);
  falha('justificativa curta', await tenta(`select ilab.registrar_devolucao('sobra', '${SOL}', null, null, 'ab', ${itDev([{ lote: L1, quantidade: 5 }])})`), /justificativa/i);
  falha('sem itens', await tenta(`select ilab.registrar_devolucao('sobra', '${SOL}', null, null, 'Sobra do turno', '[]'::jsonb)`), /pelo menos um item/);
  falha('solicitação que não foi atendida', await tenta(`select ilab.registrar_devolucao('sobra', gen_random_uuid(), null, null, 'Sobra do turno', ${itDev([{ lote: L1, quantidade: 5 }])})`), /solicitação atendida/);
  falha('lote que não foi entregue na solicitação', await tenta(`select ilab.registrar_devolucao('sobra', '${SOL}', null, null, 'Sobra do turno', ${itDev([{ lote: L2, quantidade: 5 }])})`), /não foi entregue/);
  falha('quantidade acima do entregue', await tenta(`select ilab.registrar_devolucao('sobra', '${SOL}', null, null, 'Sobra do turno', ${itDev([{ lote: L1, quantidade: 31 }])})`), /ainda podem voltar 30/);
  let t = await tenta(`select ilab.registrar_devolucao('sobra', '${SOL}', null, null, 'Sobra do turno', ${itDev([{ lote: L1, quantidade: 20 }])}) id`);
  const D1 = t.r?.rows[0]?.id;
  registrar('sobra de 20 é registrada', !t.erro && !!D1, t.erro);
  falha('duas devoluções somadas não passam do entregue', await tenta(`select ilab.registrar_devolucao('sobra', '${SOL}', null, null, 'Outra sobra', ${itDev([{ lote: L1, quantidade: 11 }])})`), /ainda podem voltar 10/);
  t = await tenta(`select * from ilab.sobras_da_solicitacao('${SOL}')`);
  registrar('a lista de sobras mostra entregue 30, devolvido 20, pode 10', !t.erro && t.r.rows.length === 1 && Number(t.r.rows[0].pode_devolver) === 10, t.erro);
  falha('quem registrou não aprova', await tenta(`select ilab.aprovar_devolucao('${D1}', 1)`), /Quem registrou/);
  await como(U3);
  falha('sem a função não aprova', await tenta(`select ilab.aprovar_devolucao('${D1}', 1)`), /permissão/);
  await como(U2);
  falha('versão antiga é recusada', await tenta(`select ilab.aprovar_devolucao('${D1}', 9)`), /mudou desde que você abriu/);
  falha('concluir antes de aprovar é recusado', await tenta(`select ilab.concluir_devolucao('${D1}', 1)`), /não pode passar de registrada/);
  t = await tenta(`select ilab.aprovar_devolucao('${D1}', 1)`);
  registrar('outra pessoa aprova', !t.erro && (await sit('devolucoes', D1)).situacao === 'aprovada', t.erro);
  await como(U1);
  falha('conclusão sem assinatura é recusada', await tenta(`select ilab.concluir_devolucao('${D1}', 2)`), /Assine antes/);
  await assinar(U1, 'devolucoes', D1, 'autor');
  t = await tenta(`select ilab.concluir_devolucao('${D1}', 2) c`);
  registrar('conclusão (modo com análise) cria a entrada de devolução', !t.erro && /./.test(t.r?.rows[0]?.c ?? ''), t.erro);
  const ficha = (await q(`select ilab.ficha_da_devolucao('${D1}') f`))[0].f;
  registrar('a ficha mostra a entrada, a situação concluída e o histórico', ficha.devolucao.situacao === 'concluida' && !!ficha.devolucao.entrada && ficha.linha_do_tempo.length >= 3, JSON.stringify(ficha.devolucao));
  registrar('o item da entrada aponta para o lote de origem', (await q(`select count(*)::int n from ilab.entrada_itens where lote_origem_id = '${L1}' and quantidade = 20`))[0].n === 1);
  falha('devolução concluída não se cancela', await tenta(`select ilab.cancelar_devolucao('${D1}', 3, 'Quero cancelar')`), /não pode passar de concluida/);

  console.log('  retorno direto da sobra (parâmetro ligado)');
  await dono();
  await db.exec(`insert into ilab.parametros_empresa (empresa_id, chave, valor) values ('${eA}', 'devolucao_sobra_direta', 'true')`);
  await como(U1);
  const D2 = (await tenta(`select ilab.registrar_devolucao('sobra', '${SOL}', null, null, 'Resto do lote', ${itDev([{ lote: L1, quantidade: 10 }])}) id`)).r.rows[0].id;
  await como(U2); await tenta(`select ilab.aprovar_devolucao('${D2}', 1)`);
  await como(U1); await assinar(U1, 'devolucoes', D2, 'autor');
  falha('sem destino a conclusão é recusada', await tenta(`select ilab.concluir_devolucao('${D2}', 2)`), /endereço de destino/);
  const itemD2 = (await q(`select id from ilab.devolucao_itens where devolucao_id = '${D2}'`))[0].id;
  const antes = await saldo(L1, e2);
  await dono();
  await como(U1);
  t = await tenta(`select ilab.concluir_devolucao('${D2}', 2, '[{"item":"${itemD2}","endereco":"${e2}"}]'::jsonb) c`);
  await dono();
  registrar('retorno direto grava a entrada no mesmo lote', !t.erro && (await saldo(L1, e2)) === antes + 10, t.erro);
  registrar('o movimento aponta para a devolução', (await q(`select count(*)::int n from ilab.movimentacoes where origem_tabela = 'devolucoes' and origem_id = '${D2}'`))[0].n === 1);
  await como(U1);
  // lote vencido não volta direto
  await dono();
  await db.exec(`update ilab.parametros_empresa set valor = 'false' where chave = 'devolucao_sobra_direta'`);

  console.log('  devolução ao fornecedor');
  await como(U1);
  const reg = (f, nota, itens, just = 'Lote fora de especificação') => tenta(`select ilab.registrar_devolucao('fornecedor', null, ${f ? `'${f}'` : 'null'}, ${nota ? `'${nota}'` : 'null'}, '${just}', ${itDev(itens)}) id`);
  falha('sem fornecedor é recusado', await reg(null, 'NF-1', [{ lote: L2, endereco: e1, quantidade: 10 }]), /fornecedor ativo/);
  falha('fornecedor inativo é recusado', await reg(fornInativo, 'NF-1', [{ lote: L2, endereco: e1, quantidade: 10 }]), /fornecedor ativo/);
  falha('fornecedor de outra empresa é recusado', await reg(fornB, 'NF-1', [{ lote: L2, endereco: e1, quantidade: 10 }]), /fornecedor ativo/);
  falha('sem nota é recusado', await reg(forn, null, [{ lote: L2, endereco: e1, quantidade: 10 }]), /número da nota/);
  falha('sem endereço é recusado', await reg(forn, 'NF-1', [{ lote: L2, quantidade: 10 }]), /endereço/);
  falha('mais que o saldo é recusado', await reg(forn, 'NF-1', [{ lote: L2, endereco: e1, quantidade: 41 }]), /Saldo insuficiente: há 40 livres/);
  t = await reg(forn, 'NF-123', [{ lote: L2, endereco: e1, quantidade: 15 }]);
  const D4 = t.r?.rows[0]?.id;
  registrar('devolução ao fornecedor é registrada', !t.erro && !!D4, t.erro);
  falha('quem registrou não aprova a própria', await tenta(`select ilab.aprovar_devolucao('${D4}', 1)`), /Quem registrou/);
  await como(U2);
  falha('recusa sem motivo é recusada', await tenta(`select ilab.recusar_devolucao('${D4}', 1, 'x')`), /motivo/i);
  await tenta(`select ilab.aprovar_devolucao('${D4}', 1)`);
  await como(U1);
  falha('sem assinatura não conclui', await tenta(`select ilab.concluir_devolucao('${D4}', 2)`), /Assine antes/);
  await assinar(U1, 'devolucoes', D4, 'autor');
  t = await tenta(`select ilab.concluir_devolucao('${D4}', 2) c`);
  registrar('conclusão gera a saída e devolve o código MOV', !t.erro && /^MOV-\d{6}$/.test(t.r?.rows[0]?.c ?? ''), t.erro);
  await dono();
  registrar('o saldo do lote caiu 15', (await saldo(L2, e1)) === 25);
  registrar('o movimento usa o motivo DEV-FORN', (await q(`select count(*)::int n from ilab.movimentacoes m join ilab.motivos_movimentacao mo on mo.id = m.motivo_id where m.origem_tabela = 'devolucoes' and m.origem_id = '${D4}' and mo.codigo = 'DEV-FORN'`))[0].n === 1);
  await como(U1);
  // a assinatura já usada não vale para outra devolução
  t = await reg(forn, 'NF-124', [{ lote: L2, endereco: e1, quantidade: 5 }]);
  const D5 = t.r.rows[0].id;
  await como(U2); await tenta(`select ilab.aprovar_devolucao('${D5}', 1)`);
  await como(U1);
  falha('assinatura de outra devolução não vale', await tenta(`select ilab.concluir_devolucao('${D5}', 2)`), /Assine antes/);
  t = await tenta(`select ilab.cancelar_devolucao('${D5}', 2, 'Fornecedor pediu para esperar')`);
  registrar('devolução aprovada pode ser cancelada com motivo', !t.erro && (await sit('devolucoes', D5)).situacao === 'cancelada', t.erro);

  console.log('  consultas, isolamento e imutabilidade');
  t = await tenta(`select * from ilab.listar_devolucoes()`);
  registrar('a lista traz as devoluções', !t.erro && t.r.rows.length === 4, t.erro ?? String(t.r?.rows.length));
  t = await tenta(`select * from ilab.listar_devolucoes('fornecedor', 'concluida')`);
  registrar('filtra por tipo e situação', !t.erro && t.r.rows.length === 1, t.erro);
  t = await tenta(`select * from ilab.exportar_devolucoes()`);
  registrar('exporta e registra', !t.erro && t.r.rows.length === 4, t.erro);
  await como(A);
  t = await tenta(`select count(*)::int n from ilab.conferir_saldos()`);
  registrar('o saldo guardado ainda bate com os movimentos', !t.erro && t.r.rows[0].n === 0, t.erro);
  falha('ninguém altera devolução direto', await tenta(`update ilab.devolucoes set situacao = 'concluida'`), /permission denied/);
  falha('ninguém apaga item direto', await tenta(`delete from ilab.devolucao_itens`), /permission denied/);
  await como(B);
  t = await tenta(`select count(*)::int n from ilab.devolucoes`);
  registrar('outra empresa não vê devoluções', !t.erro && t.r.rows[0].n === 0, t.erro);
  falha('outra empresa não aprova devolução alheia', await tenta(`select ilab.aprovar_devolucao('${D4}', 1)`), /permissão|não encontrada/);
}
