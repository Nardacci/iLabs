// Testes da migração 37: Ficha do lote (só consulta).
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 37: Ficha do lote');
  const SENHA = 'Senha-Correta-123';
  const L1 = '00000000-0000-0000-0000-000000000086'; // só lotes (consultar)
  const L2 = '00000000-0000-0000-0000-000000000087'; // lotes+histórico e recebimento sem histórico
  await dono();
  for (const [id, nome] of [[L1, 'Só lotes'], [L2, 'Lotes e recebimento sem histórico']]) {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', '${id.slice(-2)}@fic.com', 'h:${SENHA}')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', '${nome}', '${id.slice(-2)}@fic.com')`);
  }
  const perfil = async (nome, linhas) => {
    await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', '${nome}')`);
    const id = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
    for (const [f, h, i] of linhas) await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, consultar_historico, imprimir) values ('${id}', '${f}', true, ${h}, ${i})`);
    return id;
  };
  const p1 = await perfil('T-Ficha só lotes', [['estoque.lotes', false, false]]);
  const p2 = await perfil('T-Ficha lotes e recebimento', [['estoque.lotes', true, false], ['estoque.recebimento', false, false]]);
  await db.exec(`insert into ilab.usuario_perfis values ('${L1}', '${p1}'), ('${L2}', '${p2}')`);

  const lote = async (fab) => (await q(`select id, situacao from ilab.lotes where empresa_id = '${eA}' and lote_fabricante = '${fab}'`))[0];
  const lq = await lote('TESTE-LOTE-001'); // recebido, em quarentena, endereçado
  const ls = await lote('LOTE-S-1');       // recebido, aprovado, endereçado
  registrar('há lotes vindos do recebimento para a ficha', !!lq && !!ls);
  const mat = (await q(`select id, unidade_id from ilab.materiais where empresa_id = '${eA}' and codigo = 'REC-S'`))[0];
  await como(A);
  await dono();
  const avulso = await tenta(`select ilab_interno.criar_lote('${mat.id}', 'FICHA-AVULSO', null, 10, '${mat.unidade_id}') id`);
  const lav = avulso.r?.rows[0]?.id;
  if (avulso.erro) console.log('    criar_lote:', avulso.erro);

  const ficha = async (id) => {
    const t = await tenta(`select ilab.ficha_do_lote('${id}') f`);
    return t.erro ? { erro: t.erro } : { f: t.r.rows[0].f };
  };
  await como(A);
  let r = await ficha(lq.id);
  registrar('a ficha do lote recebido abre', !r.erro, r.erro);
  const f = r.f;
  registrar('traz o lote com número interno, situação e quantidade conferida', f.lote.situacao === 'quarentena' && /^\d{4}-\d{6}$/.test(f.lote.numero_interno) && Number(f.lote.quantidade_inicial) === 95, JSON.stringify(f.lote));
  registrar('a origem traz fornecedor, fabricante nulo, documento e número do recebimento', f.origem.fornecedor === 'Fornecedor Alfa Ltda' && f.origem.documento_numero === 'NF-1001' && /^REC-/.test(f.origem.recebimento), JSON.stringify(f.origem));
  registrar('a inspeção do veículo aparece com o parecer', f.inspecao.parecer === 'aprovado' && !!f.inspecao.placa, JSON.stringify(f.inspecao));
  registrar('mostra quem registrou, quem conferiu e quem autorizou', f.responsaveis.conferido_por === 'Conferente' && f.responsaveis.autorizado_por === 'Autorizador' && !!f.responsaveis.registrado_por, JSON.stringify(f.responsaveis));
  registrar('mostra a divergência de quantidade e a justificativa', Number(f.responsaveis.quantidade_recebida) === 100 && Number(f.responsaveis.quantidade_conferida) === 95 && /Cinco quilos/.test(f.responsaveis.justificativa_divergencia));
  registrar('a localização é o endereço do recebimento, em quarentena', f.localizacao.enderecado === true && f.localizacao.tipo_almoxarifado === 'quarentena' && f.localizacao.endereco === 'A-01' && /Onda 3/.test(f.localizacao.nota), JSON.stringify(f.localizacao));
  registrar('a solicitação de análise aparece aberta', f.analise.existe === true && f.analise.situacao === 'aberta');
  registrar('lote em quarentena: "não pode ser usado", com o motivo do banco', f.disponibilidade.pode === false && /quarentena/.test(f.disponibilidade.motivo), JSON.stringify(f.disponibilidade));
  const fs = (await ficha(ls.id)).f;
  registrar('lote aprovado sem validade: "pode ser usado"', fs.disponibilidade.pode === true && fs.disponibilidade.motivo === null && fs.analise.existe === false, JSON.stringify(fs.disponibilidade));
  const tl = f.linha_do_tempo;
  const quando = tl.passos.map((p) => p.em);
  registrar('a linha do tempo junta recebimento e lote, em ordem', tl.permitido && tl.passos.some((p) => p.fonte === 'Recebimento') && tl.passos.some((p) => p.fonte === 'Lote') && JSON.stringify(quando) === JSON.stringify([...quando].sort()), JSON.stringify(tl.passos.map((p) => p.fonte + ':' + p.para)));
  registrar('a linha do tempo marca os passos assinados', tl.passos.filter((p) => p.assinada).length === 2);
  registrar('a ficha não mostra senha nem IP', !/senha|origem_ip|segundo_fator/i.test(JSON.stringify(f)));

  console.log('  lote sem recebimento, vencido, outra empresa');
  if (lav) {
    const a = (await ficha(lav)).f;
    registrar('lote sem recebimento abre como "entrada avulsa", sem erro', a && a.origem.avulsa === true && a.localizacao.avulsa === true && a.lote.lote_fabricante === 'FICHA-AVULSO', JSON.stringify(a?.origem));
    await dono();
    await db.exec(`alter table ilab.lotes disable trigger user; update ilab.lotes set validade = current_date - 1, situacao = 'aprovado' where id = '${lav}'; alter table ilab.lotes enable trigger user;`);
    await como(A);
    const v = (await ficha(lav)).f;
    registrar('lote aprovado e vencido: "não pode ser usado: vencido"', v.lote.vencido === true && v.disponibilidade.pode === false && /vencido/.test(v.disponibilidade.motivo), JSON.stringify(v.disponibilidade));
  } else registrar('lote avulso criado para o teste', false);
  r = await ficha('00000000-0000-0000-0000-0000000000f7');
  registrar('lote inexistente: "Lote não encontrado"', /Lote não encontrado/.test(r.erro ?? ''), r.erro);
  await como(B);
  r = await ficha(lq.id);
  registrar('a empresa B não vê a ficha de lote da A', /Lote não encontrado/.test(r.erro ?? ''), r.erro);

  console.log('  permissões por parte');
  await como(L1);
  r = await ficha(lq.id);
  registrar('só com a função de lotes: vê o lote e a disponibilidade', !r.erro && r.f.lote.situacao === 'quarentena' && r.f.disponibilidade.pode === false, r.erro);
  registrar('sem a função de recebimento: origem, responsáveis, localização e análise ficam "sem permissão"', [r.f.origem, r.f.inspecao, r.f.responsaveis, r.f.localizacao, r.f.analise].every((p) => p.permitido === false));
  registrar('sem histórico: a linha do tempo fica "sem permissão"', r.f.linha_do_tempo.permitido === false && r.f.linha_do_tempo.passos.length === 0);
  await como(L2);
  r = await ficha(lq.id);
  registrar('com histórico só de lotes: a linha do tempo traz só passos do lote', r.f.linha_do_tempo.permitido && r.f.linha_do_tempo.passos.every((p) => p.fonte === 'Lote') && r.f.origem.permitido === true, JSON.stringify(r.f.linha_do_tempo.passos.map((p) => p.fonte)));
  await como(SO_SEM_LOTES());
  function SO_SEM_LOTES() { return '00000000-0000-0000-0000-000000000085'; }
  r = await ficha(lq.id);
  registrar('quem tem só o recebimento e não a função de lotes não vê a ficha', !!r.erro && /permissão/.test(r.erro), r.erro);
  await como(X);
  r = await ficha(lq.id);
  registrar('quem não tem perfil não vê a ficha', !!r.erro, r.erro);

  console.log('  exportação');
  await como(A);
  const antes = (await q(`select count(*)::int n from ilab.auditoria where acao = 'X' and tabela = 'lotes'`))[0].n;
  let t = await tenta(`select * from ilab.exportar_ficha_do_lote('${lq.id}')`);
  registrar('exporta a ficha em seção, campo e valor', !t.erro && t.r.rows.length > 20 && t.r.rows.some((x) => x.secao === 'Origem' && x.campo === 'fornecedor') && t.r.rows.some((x) => x.secao === 'Linha do tempo'), t.erro);
  registrar('a exportação fica registrada (X)', (await q(`select count(*)::int n from ilab.auditoria where acao = 'X' and tabela = 'lotes'`))[0].n === antes + 1);
  await como(L2);
  t = await tenta(`select * from ilab.exportar_ficha_do_lote('${lq.id}')`);
  registrar('sem a função de imprimir a exportação é recusada (M-03)', !!t.erro && /imprimir ou exportar/.test(t.erro), t.erro);
  await como(A);
  const sit = (await q(`select situacao from ilab.lotes where id = '${lq.id}'`))[0].situacao;
  registrar('a ficha não altera o lote', sit === 'quarentena');
  await dono();
}
