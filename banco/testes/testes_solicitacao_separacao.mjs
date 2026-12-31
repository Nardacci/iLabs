// Testes da migração 49: Solicitação, separação e atendimento de material (E2).
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 49: Solicitação, separação e atendimento');
  const SENHA = 'Senha-Correta-123';
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  const S1 = '00000000-0000-0000-0000-00000000e011'; // pede
  const S2 = '00000000-0000-0000-0000-00000000e012'; // aprova
  const S3 = '00000000-0000-0000-0000-00000000e013'; // separa e entrega
  const S4 = '00000000-0000-0000-0000-00000000e014'; // sem permissão
  await dono();
  for (const [id, nome] of [[S1, 'Solicitante'], [S2, 'Aprovador'], [S3, 'Almoxarife'], [S4, 'Sem permissao']]) {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', '${id.slice(-3)}@sol.com', 'h:${SENHA}')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', '${nome}', '${id.slice(-3)}@sol.com')`);
  }
  const perfil = async (nome, funcoes) => {
    await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', '${nome}')`);
    const id = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
    for (const f of funcoes) await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${id}', '${f}', true, true, true, true, true)`);
    return id;
  };
  const p1 = await perfil('T-Sol pede', ['estoque.solicitacao', 'estoque.disponibilidade']);
  const p2 = await perfil('T-Sol aprova', ['estoque.solicitacao', 'estoque.solicitacao_aprovar', 'assinatura.aprovador']);
  const p3 = await perfil('T-Sol separa', ['estoque.solicitacao', 'estoque.separacao', 'estoque.atendimento', 'estoque.disponibilidade', 'estoque.movimentacao', 'assinatura.autor']);
  const p4 = await perfil('T-Sol nada', ['cadastros.unidades_medida']);
  for (const [u, p] of [[S1, p1], [S2, p2], [S3, p3], [S4, p4]]) await db.exec(`insert into ilab.usuario_perfis values ('${u}', '${p}')`);

  const alx = (await q(`insert into ilab.almoxarifados (empresa_id, codigo, nome, tipo) values ('${eA}', 'SOL-AL', 'Almox solicitações', 'aprovado') returning id`))[0].id;
  const end = async (c) => (await q(`insert into ilab.enderecos_almoxarifado (empresa_id, almoxarifado_id, codigo) values ('${eA}', '${alx}', '${c}') returning id`))[0].id;
  const e1 = await end('S-01'), e2 = await end('S-02');
  const cc = (await q(`insert into ilab.centros_custo (empresa_id, codigo, descricao) values ('${eA}', 'CC-SOL', 'Centro de solicitações') returning id`))[0].id;
  const mat = (await q(`select id, unidade_id from ilab.materiais where empresa_id = '${eA}' and codigo = 'REC-S'`))[0];
  await como(A); await dono();
  const dia = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
  const novoLote = async (nome, validade) => {
    const id = (await q(`select ilab_interno.criar_lote('${mat.id}', '${nome}', null, 500, '${mat.unidade_id}') id`))[0].id;
    await db.exec(`alter table ilab.lotes disable trigger user; update ilab.lotes set validade = ${validade ? `'${validade}'` : 'null'} where id = '${id}'; alter table ilab.lotes enable trigger user`);
    return id;
  };
  const Lc = await novoLote('SOL-CURTO', dia(30)), Ll = await novoLote('SOL-LONGO', dia(90));
  const entrada = (lote, e, qtd) => db.query(`select ilab_interno.gravar_movimento('${eA}', 'entrada', null, 'Saldo de teste', 'teste', gen_random_uuid()::text, null, null, '[{"lote":"${lote}","endereco":"${e}","sentido":"entrada","quantidade":${qtd}}]'::jsonb)`);
  await entrada(Lc, e1, 50); await entrada(Ll, e1, 100);
  const saldo = async (lote, e) => Number((await q(`select coalesce(sum(quantidade), 0) n from ilab.saldos_estoque where lote_id = '${lote}' and endereco_id = '${e}'`))[0].n);
  const assinar = async (u, tabela, id, sig) => { await como(u, 'aal2'); const r = await tenta(`select * from ilab.assinar_registro('${tabela}', '${id}', '${sig}', 'Assinatura de teste', '${SENHA}')`); await como(u); return r; };
  const itens = (lista) => `'${JSON.stringify(lista.map(([m, qtd]) => ({ material: m, quantidade: qtd })))}'::jsonb`;
  const salvar = (id, ver, qtd = 30, extra = {}) => tenta(`select ilab.salvar_solicitacao(${id ? `'${id}'` : 'null'}, ${ver ?? 'null'}, '${extra.tipo ?? 'producao'}', 'normal', '${alx}', '${cc}', null, 'OP-0142', 'teste', ${extra.itens ?? itens([[mat.id, qtd]])}) id`);
  const sit = async (id) => (await q(`select situacao, versao from ilab.solicitacoes_material where id = '${id}'`))[0];
  const ficha = async (id) => (await q(`select ilab.ficha_da_solicitacao('${id}') f`))[0].f;

  console.log('  pedir');
  await como(S4);
  falha('sem a função não pede', await salvar(null, null), /permissão/);
  await como(S1);
  falha('tipo inválido é recusado', await salvar(null, null, 30, { tipo: 'cliente' }), /tipo/);
  falha('sem itens é recusado', await salvar(null, null, 30, { itens: `'[]'::jsonb` }), /pelo menos um item/);
  falha('material repetido é recusado', await salvar(null, null, 30, { itens: itens([[mat.id, 1], [mat.id, 2]]) }), /não pode repetir/);
  falha('quantidade zero é recusada', await salvar(null, null, 0), /maior que zero/);
  let t = await salvar(null, null, 30);
  const R1 = t.r?.rows[0]?.id;
  registrar('pedido válido é gravado', !t.erro && !!R1, t.erro);
  let f = await ficha(R1);
  registrar('nasce aberta, com código SOL-', f.solicitacao.situacao === 'aberta' && /^SOL-\d{6}$/.test(f.solicitacao.codigo) && f.itens.length === 1, JSON.stringify(f.solicitacao));
  t = await tenta(`select ilab.salvar_solicitacao('${R1}', 1, 'producao', 'alta', '${alx}', '${cc}', null, 'OP-0142', 'mudei', ${itens([[mat.id, 40]])})`);
  registrar('quem pediu altera enquanto aberta', !t.erro && (await sit(R1)).versao === 2, t.erro);
  await como(S2);
  falha('outra pessoa não altera o pedido', await tenta(`select ilab.salvar_solicitacao('${R1}', 2, 'producao', 'alta', '${alx}', '${cc}', null, null, null, ${itens([[mat.id, 41]])})`), /Só quem pediu/);
  await como(S1);
  falha('versão antiga é recusada', await tenta(`select ilab.salvar_solicitacao('${R1}', 1, 'producao', 'alta', '${alx}', '${cc}', null, null, null, ${itens([[mat.id, 41]])})`), /mudou desde que você abriu/);

  console.log('  aprovar e recusar');
  falha('quem não tem a função de aprovar não aprova', await tenta(`select ilab.aprovar_solicitacao('${R1}', 2)`), /permissão/);
  await como(A);
  const RA = (await salvar(null, null, 5)).r.rows[0].id;
  falha('quem pediu não aprova a própria solicitação (administrador também)', await tenta(`select ilab.aprovar_solicitacao('${RA}', 1)`), /Quem pediu/);
  await como(S1);
  const R1b = (await salvar(null, null, 10)).r.rows[0].id; // pedido do próprio S1 para testar a aprovação por outro
  await como(S2);
  falha('aprovação sem assinatura é recusada', await tenta(`select ilab.aprovar_solicitacao('${R1}', 2)`), /Assine antes/);
  t = await assinar(S2, 'solicitacoes_material', R1, 'aprovador');
  registrar('aprovador assina', !t.erro, t.erro);
  t = await tenta(`select ilab.aprovar_solicitacao('${R1}', 2)`);
  registrar('aprovação passa', !t.erro && (await sit(R1)).situacao === 'aprovada', t.erro);
  falha('a mesma assinatura não vale duas vezes', await tenta(`select ilab.aprovar_solicitacao('${R1b}', 1)`), /Assine antes/);
  await como(S1);
  falha('depois de aprovada não se altera', await tenta(`select ilab.salvar_solicitacao('${R1}', 3, 'producao', 'alta', '${alx}', '${cc}', null, null, null, ${itens([[mat.id, 41]])})`), /Só se altera solicitação aberta/);
  await como(S2);
  falha('recusa sem motivo é recusada', await tenta(`select ilab.recusar_solicitacao('${R1b}', 1, 'x')`), /motivo/i);
  t = await tenta(`select ilab.recusar_solicitacao('${R1b}', 1, 'Pedido duplicado')`);
  registrar('recusa com motivo passa', !t.erro && (await sit(R1b)).situacao === 'recusada', t.erro);
  falha('solicitação recusada não se aprova', await tenta(`select ilab.aprovar_solicitacao('${R1b}', 2)`), /não pode passar de recusada/);

  console.log('  separar com reserva e primeiro a vencer');
  await como(S3);
  t = await tenta(`select ilab.iniciar_separacao('${R1}', 3) id`);
  const SP = t.r?.rows[0]?.id;
  registrar('separação inicia e a solicitação vai a "em separação"', !t.erro && (await sit(R1)).situacao === 'em_separacao', t.erro);
  const item = (await q(`select id from ilab.solicitacao_itens where solicitacao_id = '${R1}'`))[0].id;
  t = await tenta(`select * from ilab.sugerir_lotes('${item}')`);
  registrar('a sugestão põe primeiro o lote que vence antes', !t.erro && t.r.rows.length === 2 && t.r.rows[0].lote_id === Lc && t.r.rows[0].ordem === 1, t.erro ?? JSON.stringify(t.r?.rows.map((r) => r.numero_interno)));
  const sep = (lote, qtd, just = 'null') => tenta(`select ilab.separar_item('${SP}', '${item}', '${lote}', '${e1}', ${qtd}, ${just}) id`);
  falha('lote que vence depois sem justificativa é recusado', await sep(Ll, 10), /vence depois do lote/);
  t = await sep(Ll, 10, `'O lote curto está com a embalagem danificada'`);
  const linhaLonga = t.r?.rows[0]?.id;
  registrar('lote que vence depois com justificativa passa', !t.erro, t.erro);
  t = await tenta(`select ilab.remover_linha_da_separacao('${linhaLonga}')`);
  registrar('a linha se remove enquanto a separação está em andamento', !t.erro, t.erro);
  falha('mais que o pedido é recusado', await sep(Lc, 41), /não pode passar da pedida/);
  falha('mais que o livre é recusado', await sep(Lc, 40.5), /não pode passar da pedida|livres/);
  t = await sep(Lc, 40);
  registrar('separa 40 do lote curto', !t.erro && (await saldo(Lc, e1)) === 50, t.erro);
  t = await tenta(`select quantidade, reservado, livre from ilab.listar_saldos(null, '${Lc}')`);
  registrar('a disponibilidade mostra 40 reservados e 10 livres', !t.erro && Number(t.r.rows[0].reservado) === 40 && Number(t.r.rows[0].livre) === 10, t.erro);
  await dono();
  const mTr = (await q(`select id from ilab.motivos_movimentacao where codigo = 'TRANSF-ORG' and empresa_id = '${eA}'`))[0].id;
  await como(S3);
  const transf = () => tenta(`select ilab.transferir_estoque('${Lc}', '${e1}', '${e2}', 20, '${mTr}')`);
  falha('transferir o que está reservado é recusado', await transf(), /livres.*reservados/);
  falha('quem não é do estoque não separa', await (async () => { await como(S1); const r = await sep(Lc, 1); await como(S3); return r; })(), /permissão/);

  console.log('  segundo pedido disputando o mesmo saldo');
  await como(S1);
  const R2 = (await salvar(null, null, 30)).r.rows[0].id;
  await como(S2);
  await assinar(S2, 'solicitacoes_material', R2, 'aprovador');
  await tenta(`select ilab.aprovar_solicitacao('${R2}', 1)`);
  await como(S3);
  const SP2 = (await tenta(`select ilab.iniciar_separacao('${R2}', 2) id`)).r.rows[0].id;
  const item2 = (await q(`select id from ilab.solicitacao_itens where solicitacao_id = '${R2}'`))[0].id;
  falha('o segundo pedido não pega o que está reservado', await tenta(`select ilab.separar_item('${SP2}', '${item2}', '${Lc}', '${e1}', 20)`), /Só há 10 livres/);
  t = await tenta(`select * from ilab.sugerir_lotes('${item2}')`);
  registrar('a sugestão do segundo pedido já mostra só o livre', !t.erro && Number(t.r.rows.find((r) => r.lote_id === Lc).livre) === 10, t.erro);
  t = await tenta(`select ilab.separar_item('${SP2}', '${item2}', '${Ll}', '${e1}', 30, 'Lote curto reservado por outro pedido') id`);
  registrar('o segundo pedido usa o outro lote com justificativa', !t.erro, t.erro);
  t = await tenta(`select ilab.cancelar_separacao('${SP2}', 'Pedido refeito pela produção')`);
  registrar('cancelar a separação devolve o pedido a aprovada e libera a reserva', !t.erro && (await sit(R2)).situacao === 'aprovada', t.erro);
  t = await tenta(`select livre from ilab.listar_saldos(null, '${Ll}')`);
  registrar('a reserva do lote longo voltou', !t.erro && Number(t.r.rows[0].livre) === 100, t.erro);
  await como(S1);
  await tenta(`select ilab.cancelar_solicitacao('${R2}', ${(await sit(R2)).versao}, 'Não é mais necessário')`);
  registrar('solicitação aprovada se cancela com motivo', (await sit(R2)).situacao === 'cancelada');

  console.log('  confirmar e entregar');
  await como(S3);
  falha('entregar antes de separar é recusado', await tenta(`select ilab.entregar_solicitacao('${R1}', ${(await sit(R1)).versao})`), /não pode passar de em separacao/);
  t = await tenta(`select ilab.confirmar_separacao('${SP}', 4)`);
  registrar('confirmar a separação leva a "separada"', !t.erro && (await sit(R1)).situacao === 'separada', t.erro);
  const v5 = (await sit(R1)).versao;
  falha('sem assinatura a entrega é recusada', await tenta(`select ilab.entregar_solicitacao('${R1}', ${v5}, 'x')`), /Assine antes/);
  await assinar(S3, 'solicitacoes_material', R1, 'autor');
  // lote que perde a validade depois da separação
  await dono();
  await db.exec(`alter table ilab.lotes disable trigger user; update ilab.lotes set validade = current_date - 1 where id = '${Lc}'; alter table ilab.lotes enable trigger user`);
  await como(S3);
  falha('lote que venceu depois da separação trava a entrega', await tenta(`select ilab.entregar_solicitacao('${R1}', ${v5})`), /vencido|não pode mais ser usado/);
  await dono();
  registrar('nada foi baixado e a reserva continua', (await saldo(Lc, e1)) === 50 && Number((await q(`select ilab_interno.reservado('${Lc}', '${e1}') n`))[0].n) === 40);
  await db.exec(`alter table ilab.lotes disable trigger user; update ilab.lotes set validade = '${dia(30)}' where id = '${Lc}'; alter table ilab.lotes enable trigger user`);
  await como(S3);
  await assinar(S3, 'solicitacoes_material', R1, 'autor');
  t = await tenta(`select ilab.entregar_solicitacao('${R1}', ${v5}) c`);
  registrar('entrega passa e devolve o código do movimento', !t.erro && /^MOV-\d{6}$/.test(t.r.rows[0].c), t.erro);
  await dono();
  registrar('o saldo do lote caiu 40 e a reserva acabou', (await saldo(Lc, e1)) === 10 && Number((await q(`select ilab_interno.reservado('${Lc}', '${e1}') n`))[0].n) === 0);
  await como(S3);
  f = await ficha(R1);
  registrar('a solicitação está atendida, com item entregue e linha do tempo', f.solicitacao.situacao === 'atendida' && Number(f.itens[0].entregue) === 40 && f.linha_do_tempo.length >= 4, JSON.stringify(f.linha_do_tempo?.map((p) => p.passo)));
  registrar('o movimento da saída aponta para a solicitação', (await q(`select count(*)::int n from ilab.movimentacoes where origem_tabela = 'solicitacoes_material' and origem_id = '${R1}' and tipo = 'saida'`))[0].n === 1);
  await como(S1);
  falha('solicitação atendida não se cancela', await tenta(`select ilab.cancelar_solicitacao('${R1}', ${f.solicitacao.versao}, 'Quero cancelar')`), /atendida não se cancela/);

  console.log('  entrega parcial e conferência');
  const R3 = (await salvar(null, null, 80)).r.rows[0].id;
  await como(S2); await assinar(S2, 'solicitacoes_material', R3, 'aprovador'); await tenta(`select ilab.aprovar_solicitacao('${R3}', 1)`);
  await como(S3);
  const SP3 = (await tenta(`select ilab.iniciar_separacao('${R3}', 2) id`)).r.rows[0].id;
  const item3 = (await q(`select id from ilab.solicitacao_itens where solicitacao_id = '${R3}'`))[0].id;
  falha('confirmar sem nenhuma linha é recusado', await tenta(`select ilab.confirmar_separacao('${SP3}', 3)`), /pelo menos um item/);
  await tenta(`select ilab.separar_item('${SP3}', '${item3}', '${Lc}', '${e1}', 10, 'x')`);
  t = await tenta(`select ilab.separar_item('${SP3}', '${item3}', '${Ll}', '${e1}', 60) id`);
  registrar('separa 70 de 80 (falta 10)', !t.erro, t.erro);
  await dono();
  await db.exec(`insert into ilab.parametros_empresa (empresa_id, chave, valor) values ('${eA}', 'separacao_exige_conferencia', 'true')`);
  await como(S3);
  falha('com a conferência ligada, quem separou não confirma', await tenta(`select ilab.confirmar_separacao('${SP3}', 3)`), /outra pessoa/);
  await dono();
  await db.exec(`update ilab.parametros_empresa set valor = 'false' where chave = 'separacao_exige_conferencia'`);
  await como(S3);
  await tenta(`select ilab.confirmar_separacao('${SP3}', 3)`);
  const v3 = (await sit(R3)).versao;
  await assinar(S3, 'solicitacoes_material', R3, 'autor');
  falha('entrega parcial sem justificativa é recusada', await tenta(`select ilab.entregar_solicitacao('${R3}', ${v3})`), /Entrega parcial/);
  t = await tenta(`select ilab.entregar_solicitacao('${R3}', ${v3}, 'Falta de saldo no almoxarifado') c`);
  registrar('entrega parcial com justificativa passa', !t.erro, t.erro);
  f = await ficha(R3);
  registrar('o item fica marcado como não atendido por inteiro', f.itens[0].nao_atendido === true && Number(f.itens[0].entregue) === 70 && /Falta de saldo/.test(f.solicitacao.justificativa_parcial), JSON.stringify(f.itens[0]));

  console.log('  consultas, isolamento e imutabilidade');
  t = await tenta(`select * from ilab.listar_solicitacoes()`);
  registrar('a lista traz as solicitações da empresa', !t.erro && t.r.rows.length === 5 && Number(t.r.rows[0].total) === 5, t.erro ?? String(t.r?.rows.length));
  t = await tenta(`select * from ilab.listar_solicitacoes('atendida')`);
  registrar('filtra por situação', !t.erro && t.r.rows.length === 2, t.erro);
  t = await tenta(`select * from ilab.exportar_solicitacoes()`);
  registrar('exporta e registra', !t.erro && t.r.rows.length === 5, t.erro);
  await como(S2);
  t = await tenta(`select count(*)::int n from ilab.conferir_saldos()`).catch(() => ({ erro: 'x' }));
  await como(A);
  t = await tenta(`select count(*)::int n from ilab.conferir_saldos()`);
  registrar('o saldo guardado ainda bate com a soma dos movimentos', !t.erro && t.r.rows[0].n === 0, t.erro ?? String(t.r.rows[0].n));
  falha('ninguém grava solicitação direto', await tenta(`update ilab.solicitacoes_material set situacao = 'atendida'`), /permission denied/);
  falha('ninguém grava reserva direto', await tenta(`insert into ilab.separacao_itens (empresa_id, separacao_id, solicitacao_item_id, lote_id, endereco_id, quantidade) select empresa_id, separacao_id, solicitacao_item_id, lote_id, endereco_id, 1 from ilab.separacao_itens limit 1`), /permission denied/);
  await como(B);
  t = await tenta(`select count(*)::int n from ilab.solicitacoes_material`);
  registrar('outra empresa não vê as solicitações', !t.erro && t.r.rows[0].n === 0, t.erro);
  falha('outra empresa não aprova solicitação alheia', await tenta(`select ilab.aprovar_solicitacao('${R1b}', 1)`), /permissão|não encontrada/);
}
