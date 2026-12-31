// Testes da migração 59: o painel de avaliações só conta o aceite de versão assinado.
export async function rodar({ db, registrar, como, tenta, dono, A, B, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 59: painel só com aceite assinado');
  const painel = async () => Object.fromEntries((await q('select indicador, valor from ilab.painel_avaliacoes()')).map((r) => [r.indicador, r.valor === null ? null : Number(r.valor)]));

  await como(A);
  const antes = await painel();
  let t = await tenta(`insert into ilab.aceites_versao (versao, li_o_que_mudou, testes_repetidos, regressao, defeito_impede_uso_aberto, decisao) values ('9.0', true, 'atende', false, false, 'aceita') returning id`);
  registrar('registra um aceite novo', !t.erro, t.erro);
  const id = t.r?.rows[0]?.id;
  let p = await painel();
  registrar('aceite sem assinatura não entra em "versões avaliadas"', p.versoes_avaliadas === antes.versoes_avaliadas, `${p.versoes_avaliadas} x ${antes.versoes_avaliadas}`);
  registrar('aceite sem assinatura não muda "aceite sem regressão"', p.aceite_sem_regressao === antes.aceite_sem_regressao, `${p.aceite_sem_regressao} x ${antes.aceite_sem_regressao}`);

  await dono();
  await db.exec(`insert into ilab.assinaturas (empresa_id, usuario_id, significado, tabela, registro_id, motivo)
    values ('${eA}', '${A}', 'revisor', 'aceites_versao', '${id}', 'Revisão de teste')`);
  await como(A);
  p = await painel();
  registrar('assinatura de revisor não vale como aceite', p.versoes_avaliadas === antes.versoes_avaliadas, String(p.versoes_avaliadas));

  await dono();
  await db.exec(`insert into ilab.assinaturas (empresa_id, usuario_id, significado, tabela, registro_id, motivo)
    values ('${eA}', '${A}', 'aprovador', 'aceites_versao', '${id}', 'Aprovação de teste')`);
  await como(A);
  p = await painel();
  registrar('com a assinatura de aprovador o aceite passa a contar', p.versoes_avaliadas === antes.versoes_avaliadas + 1, String(p.versoes_avaliadas));
  registrar('o aceite assinado entra na conta sem regressão', p.aceite_sem_regressao > antes.aceite_sem_regressao, `${p.aceite_sem_regressao} x ${antes.aceite_sem_regressao}`);

  await dono();
  await db.exec(`insert into ilab.assinaturas (empresa_id, usuario_id, significado, tabela, registro_id, motivo)
    values ('${eB}', '${B}', 'aprovador', 'aceites_versao', '${id}', 'Outra empresa tenta assinar')`);
  await como(B);
  p = await painel();
  registrar('a assinatura de outra empresa não faz o aceite contar lá', p.versoes_avaliadas === 0, String(p.versoes_avaliadas));
}
