// Testes da migração 25: avaliação do iLabs pelo cliente (formulários A a D e painel).
export async function rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB }) {
  const q = async (sql, params) => (await db.query(sql, params)).rows;
  console.log('\nMigração 25: Avaliação do cliente');
  const novo = async (sql) => { const r = await tenta(sql + ' returning id'); return { ...r, id: r.r?.rows[0]?.id }; };
  const num = async (sql) => Number((await q(sql))[0].v);

  console.log('  A: avaliação do fornecedor');
  await como(A);
  const f1 = await novo(`insert into ilab.avaliacoes_fornecedor (fornecedor) values ('Fornecedor iLabs')`);
  registrar('abre a avaliação do fornecedor', !f1.erro, f1.erro);
  const item = (p, av) => tenta(`insert into ilab.avaliacoes_fornecedor_itens (avaliacao_id, pergunta, avaliacao, resposta_fornecedor) values ('${f1.id}', '${p}', ${av ? `'${av}'` : 'null'}, 'resposta')`);
  let t = await item('A13', 'atende');
  registrar('pergunta fora de A1 a A12 é recusada', !!t.erro, t.erro);
  t = await item('A1', 'talvez');
  registrar('avaliação fora da escala é recusada', !!t.erro, t.erro);
  t = await item('A1', 'atende');
  registrar('grava a pergunta A1', !t.erro, t.erro);
  t = await item('A1', 'atende');
  registrar('a mesma pergunta duas vezes na avaliação é recusada', !!t.erro, t.erro);
  t = await tenta(`update ilab.avaliacoes_fornecedor set situacao = 'concluida' where id = '${f1.id}'`);
  registrar('não conclui com perguntas sem avaliar', !!t.erro && /Faltam 11 das 12/.test(t.erro), t.erro);
  const notas = ['atende', 'atende_em_parte', 'nao_atende', 'nao_se_aplica'];
  for (let i = 2; i <= 12; i++) await item(`A${i}`, notas[i % 4]);
  // A1 atende(2) + A2..A12 pelas notas[i%4]
  t = await tenta(`update ilab.avaliacoes_fornecedor set situacao = 'concluida' where id = '${f1.id}'`);
  registrar('conclui com as 12 avaliadas', !t.erro, t.erro);
  t = await tenta(`update ilab.avaliacoes_fornecedor_itens set avaliacao = 'atende' where avaliacao_id = '${f1.id}' and pergunta = 'A3'`);
  registrar('depois de concluída, o item não muda', !!t.erro && /já foi concluída/.test(t.erro), t.erro);
  t = await tenta(`update ilab.avaliacoes_fornecedor set fornecedor = 'Outro' where id = '${f1.id}'`);
  registrar('depois de concluída, a avaliação não muda', !!t.erro && /já foi concluída/.test(t.erro), t.erro);
  t = await tenta(`delete from ilab.avaliacoes_fornecedor where id = '${f1.id}'`);
  registrar('a avaliação não se exclui', !!t.erro);
  const hist = await num(`select count(*)::int v from ilab.auditoria where tabela = 'avaliacoes_fornecedor' and registro_id = '${f1.id}'`);
  registrar('a avaliação deixa trilha de auditoria (abertura e conclusão)', hist >= 2, String(hist));

  console.log('  B: avaliação de função');
  const fn = (extra) => novo(`insert into ilab.avaliacoes_funcao (modulo, tela, tarefa, resultado, mensagens_nota, nota_geral, tipo, gravidade ${extra.cols || ''}) values ('Estoque', 'Recebimento', ${extra.v})`);
  t = await fn({ v: `'sim', 'atende', 4, 4, null, null` });
  registrar('grava a avaliação de uma função', !t.erro, t.erro);
  const bImut = t.id;
  t = await fn({ v: `'sim', 'atende', 6, 4, null, null` });
  registrar('nota fora de 1 a 5 é recusada', !!t.erro, t.erro);
  t = await fn({ v: `'sim', 'atende', 4, 4, 'defeito', null` });
  registrar('defeito sem gravidade é recusado', !!t.erro, t.erro);
  t = await fn({ v: `'sim', 'atende', 4, 4, 'melhoria', 'pequeno'` });
  registrar('gravidade em uma melhoria é recusada', !!t.erro, t.erro);
  t = await fn({ v: `'nao', 'nao_atende', 2, 2, 'defeito', 'impede_uso'` });
  registrar('defeito com gravidade grava', !t.erro, t.erro);
  t = await fn({ v: `'com_ajuda', 'atende_em_parte', 3, 2, 'melhoria', null` });
  t = await tenta(`update ilab.avaliacoes_funcao set nota_geral = 5 where id = '${bImut}'`);
  registrar('a avaliação enviada não se altera', !!t.erro, t.erro);

  console.log('  C: aceite de versão');
  const ac = (v, li, rep, reg, def, dec, rest = 'null') => tenta(`insert into ilab.aceites_versao (versao, li_o_que_mudou, testes_repetidos, regressao, defeito_impede_uso_aberto, decisao, restricao) values ('${v}', ${li}, '${rep}', ${reg}, ${def}, '${dec}', ${rest})`);
  t = await ac('1.0', true, 'atende', false, false, 'aceita');
  registrar('aceita a versão quando nada impede', !t.erro, t.erro);
  t = await ac('1.0', true, 'atende', false, false, 'aceita');
  registrar('a mesma versão não é aceita duas vezes', !!t.erro, t.erro);
  t = await ac('1.1', true, 'atende', false, true, 'aceita');
  registrar('não aceita com defeito que impede o uso', !!t.erro, t.erro);
  t = await ac('1.1', true, 'atende', false, true, 'aceita_com_restricao', `'só leitura'`);
  registrar('nem com restrição quando há defeito que impede o uso', !!t.erro, t.erro);
  t = await ac('1.1', false, 'atende', false, false, 'aceita');
  registrar('não aceita sem ter lido o que mudou', !!t.erro, t.erro);
  t = await ac('1.1', true, 'atende_em_parte', false, false, 'aceita');
  registrar('não aceita sem sucesso na repetição dos testes', !!t.erro, t.erro);
  t = await ac('1.1', true, 'atende_em_parte', false, false, 'aceita_com_restricao');
  registrar('aceitar com restrição exige dizer a restrição', !!t.erro, t.erro);
  t = await ac('1.1', true, 'atende_em_parte', true, false, 'aceita_com_restricao', `'repetir o teste de recebimento'`);
  registrar('aceita com restrição quando a restrição é dita', !t.erro, t.erro);
  t = await ac('1.2', true, 'nao_atende', true, true, 'nao_aceita');
  registrar('registra a recusa de uma versão', !t.erro, t.erro);
  t = await ac('1.2', true, 'atende', false, false, 'aceita');
  registrar('depois de recusar, a mesma versão pode ser aceita em novo registro', !t.erro, t.erro);
  t = await tenta(`update ilab.aceites_versao set decisao = 'aceita' where versao = '1.2'`);
  registrar('o aceite não se altera', !!t.erro, t.erro);

  console.log('  D: avaliação periódica');
  const pe = (per, inc, res, sat, rec, rev = 'false', quais = 'null') => tenta(`insert into ilab.avaliacoes_periodicas (periodo, adequado, incidentes_no_periodo, incidentes_resolvidos, satisfacao, recomendacao, revalidar, revalidar_quais) values ('${per}', 'atende', ${inc}, ${res}, ${sat}, ${rec}, ${rev}, ${quais})`);
  t = await pe('2026-S1', 3, 3, 4, 9);
  registrar('grava a avaliação periódica', !t.erro, t.erro);
  t = await pe('2026-S2', 3, 4, 4, 9);
  registrar('resolvidos acima do total de incidentes é recusado', !!t.erro, t.erro);
  t = await pe('2026-S2', 1, 1, 4, 11);
  registrar('recomendação acima de 10 é recusada', !!t.erro, t.erro);
  t = await pe('2026-S2', 1, 1, 4, 5, 'true');
  registrar('revalidar exige dizer o quê', !!t.erro, t.erro);
  t = await pe('2026-S2', 1, 1, 3, 5, 'true', `'recebimento'`);
  registrar('grava pedindo revalidação com o motivo', !t.erro, t.erro);

  console.log('  E: painel');
  // desde a migração 59 o painel só conta aceite com assinatura de aprovador: assina os quatro aceites deste teste
  await dono();
  await db.exec(`insert into ilab.assinaturas (empresa_id, usuario_id, significado, tabela, registro_id, motivo)
    select empresa_id, criado_por, 'aprovador', 'aceites_versao', id::text, 'Aprovação de teste' from ilab.aceites_versao where empresa_id = '${eA}'`);
  await como(A);
  const painel = async () => Object.fromEntries((await q('select indicador, valor from ilab.painel_avaliacoes()')).map((r) => [r.indicador, r.valor === null ? null : Number(r.valor)]));
  let p = await painel();
  // A1 atende (2) + A2 em parte(1) + A3 não atende(0)... pelos notas[i%4]: i=2 não atende... recalcula abaixo
  let pts = 2, max = 24;
  for (let i = 2; i <= 12; i++) { const n = notas[i % 4]; if (n === 'nao_se_aplica') { max -= 2; continue; } pts += n === 'atende' ? 2 : n === 'atende_em_parte' ? 1 : 0; }
  registrar('pontuação do fornecedor confere com a conta', Math.abs(p.pontuacao_fornecedor - Math.round((pts / max) * 10000) / 10000) < 0.0001, `${p.pontuacao_fornecedor} x ${pts}/${max}`);
  registrar('funções avaliadas = 3 (a quarta tentativa foi recusada)', p.funcoes_avaliadas === 3, String(p.funcoes_avaliadas));
  registrar('nota média das funções = (4+2+2)/3', p.nota_media_funcoes === 2.67, String(p.nota_media_funcoes));
  registrar('funções que atendem = 1 de 3', Math.abs(p.funcoes_que_atendem - 0.3333) < 0.0001, String(p.funcoes_que_atendem));
  registrar('conclusão da tarefa = 1 de 3', Math.abs(p.conclusao_da_tarefa - 0.3333) < 0.0001, String(p.conclusao_da_tarefa));
  registrar('1 defeito que impede o uso', p.defeitos_que_impedem_o_uso === 1);
  registrar('versões avaliadas = 4 (1.0, 1.1 com restrição, 1.2 recusada e 1.2 aceita)', p.versoes_avaliadas === 4, String(p.versoes_avaliadas));
  registrar('aceite sem regressão = 2 de 4', p.aceite_sem_regressao === 0.5, String(p.aceite_sem_regressao));
  registrar('satisfação média = (4+3)/2', p.satisfacao_media === 3.5, String(p.satisfacao_media));
  registrar('NPS = (1 promotor − 1 detrator) de 2 = 0', p.nps === 0, String(p.nps));

  console.log('  isolamento entre empresas');
  await como(B);
  p = await painel();
  registrar('a empresa B não vê nada da A no painel', p.funcoes_avaliadas === 0 && p.versoes_avaliadas === 0 && p.nps === null);
  registrar('a empresa B não lê as avaliações da A', (await num(`select count(*)::int v from ilab.avaliacoes_funcao`)) === 0 && (await num(`select count(*)::int v from ilab.avaliacoes_fornecedor_itens`)) === 0);
  t = await tenta(`insert into ilab.avaliacoes_fornecedor_itens (avaliacao_id, pergunta, avaliacao) values ('${f1.id}', 'A1', 'atende')`);
  registrar('a empresa B não grava item na avaliação da A', !!t.erro, t.erro);
  await como(X);
  registrar('quem não tem a função não grava avaliação', !!(await tenta(`insert into ilab.avaliacoes_funcao (modulo, tela, tarefa, resultado, mensagens_nota, nota_geral) values ('Estoque', 'T', 'sim', 'atende', 3, 3)`)).erro);
  await dono();
}
