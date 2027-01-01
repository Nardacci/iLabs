// Testes da migração 62: Estabilidade do produto acabado (protocolo, estudo, tempos, retenção, interrupção e conclusão).
export async function rodar({ db, registrar, como, tenta, dono, A, B, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 62: Estabilidade');
  const SENHA = 'Senha-Correta-123';
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  const U = Array.from({ length: 5 }, (_, i) => `00000000-0000-0000-0000-00000000e10${i + 1}`);
  const [UE, UA, UB2, UC2, UN] = U; // UE escreve, UA aprova/assina, UB2 digita, UC2 segundo aprovador, UN só consulta
  await dono();
  for (const [i, id] of U.entries()) {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', 'e${i}@etb.com', 'h:${SENHA}')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', 'Etb ${i + 1}', 'e${i}@etb.com')`);
  }
  const perfil = async (nome, fs, tudo = true) => {
    await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', '${nome}')`);
    const id = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
    for (const f of fs) await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${id}', '${f}', true, ${tudo}, ${tudo}, true, ${tudo})`);
    return id;
  };
  const pE = await perfil('T-Etb escreve', ['qualidade.estabilidade']);
  const pA = await perfil('T-Etb aprova', ['qualidade.estabilidade', 'qualidade.estabilidade_aprovar', 'assinatura.aprovador']);
  const pB = await perfil('T-Etb digita', ['qualidade.estabilidade']);
  const pN = await perfil('T-Etb consulta', ['qualidade.estabilidade'], false);
  for (const [u, p] of [[UE, pE], [UA, pA], [UB2, pB], [UC2, pA], [UN, pN]]) await db.exec(`insert into ilab.usuario_perfis values ('${u}', '${p}')`);

  const un = (await q(`insert into ilab.unidades_medida (empresa_id, sigla, nome, grandeza) values ('${eA}', 'cpE', 'Comprimido etb', 'unidade') returning id`))[0].id;
  const mat = async (cod, tipo) => (await q(`insert into ilab.materiais (empresa_id, codigo, descricao, tipo, unidade_id, exige_analise, controla_validade) values ('${eA}', '${cod}', 'Produto ${cod}', '${tipo}', '${un}', false, false) returning id`))[0].id;
  const mPA = await mat('ETB-PA', 'produto_acabado'), mEx = await mat('ETB-EX', 'excipiente'), mPA2 = await mat('ETB-PB', 'produto_acabado');
  const novoLote = async (m, num, sit) => {
    await db.exec(`alter table ilab.lotes disable trigger user`);
    const id = (await q(`insert into ilab.lotes (empresa_id, material_id, numero_interno, lote_fabricante, validade, quantidade_inicial, unidade_id, situacao) values ('${eA}', '${m}', '${num}', 'F-${num}', current_date + 700, 1000, '${un}', '${sit}') returning id`))[0].id;
    await db.exec(`alter table ilab.lotes enable trigger user`);
    return id;
  };
  const L1 = await novoLote(mPA, 'ETB-L1', 'aprovado'), L2 = await novoLote(mPA, 'ETB-L2', 'aprovado'), Lq = await novoLote(mPA, 'ETB-LQ', 'quarentena'),
        Lx = await novoLote(mEx, 'ETB-LX', 'aprovado'), L3 = await novoLote(mPA, 'ETB-L3', 'aprovado');
  const dia = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
  const ensaios = `'[{"ensaio":"Teor","tipo_resultado":"faixa","minimo":95,"maximo":105,"metodo":"HPLC"},{"ensaio":"Aspecto","tipo_resultado":"conforme"}]'::jsonb`;
  const salva = (u, m, tipo, tempos = '{30,90}', ens = ensaios, cond = '25 C / 60% UR', extra = '') =>
    (async () => { await como(u, 'aal2'); return tenta(`select ilab.salvar_protocolo(null, null, '${m}', '${tipo}', '${cond}', 1, null, '${tempos}'::integer[], ${ens}) id`); })();
  const assina = async (u, tabela, id) => { await como(u, 'aal2'); return tenta(`select * from ilab.assinar_registro('${tabela}', '${id}', 'aprovador', 'Assinatura do teste', '${SENHA}')`); };
  const sit = async (tab, id) => (await dono(), (await q(`select situacao, versao from ilab.${tab} where id = '${id}'`))[0]);

  console.log('  protocolo');
  let t = await salva(UN, mPA, 'longa_duracao');
  falha('quem só consulta não grava protocolo', t, /permissão/);
  t = await salva(UE, mEx, 'longa_duracao');
  falha('protocolo é só de produto acabado', t, /só de produto acabado/);
  t = await salva(UE, mPA, 'longa_duracao', '{90,30}');
  falha('tempos fora de ordem', t, /positivos e em ordem crescente/);
  t = await salva(UE, mPA, 'longa_duracao', '{0,30}');
  falha('tempo zero', t, /positivos e em ordem crescente/);
  t = await salva(UE, mPA, 'longa_duracao', '{30,30}');
  falha('tempo repetido', t, /positivos e em ordem crescente/);
  t = await salva(UE, mPA, 'longa_duracao', '{30,90}', `'[]'::jsonb`);
  falha('sem ensaios', t, /de 1 a 40 ensaios/);
  t = await salva(UE, mPA, 'longa_duracao', '{30,90}', `'[{"ensaio":"Teor","tipo_resultado":"faixa"}]'::jsonb`);
  falha('faixa sem mínimo nem máximo', t, /precisa de mínimo ou máximo/);
  t = await salva(UE, mPA, 'outro');
  falha('tipo de estudo inválido', t, /tipo de estudo/);
  t = await salva(UE, mPA, 'longa_duracao', '{30,90}', ensaios, 'x');
  falha('condição curta', t, /condição/);
  t = await salva(UE, mPA, 'longa_duracao', `{${0},${dia(0).length}}`);
  registrar('(sanidade) tempo inválido em texto não passa', !!t.erro, t.erro);
  t = await salva(UE, mPA, 'longa_duracao');
  registrar('grava o protocolo em rascunho', !t.erro && !!t.r?.rows[0]?.id, t.erro);
  const P1 = t.r?.rows[0]?.id;
  t = await salva(UE, mPA, 'longa_duracao');
  falha('segundo protocolo igual é recusado', t, /Já existe um protocolo/);
  await dono();
  registrar('protocolo nasce em rascunho, versão 1', (await sit('protocolos_estabilidade', P1)).situacao === 'rascunho');

  console.log('  aprovação do protocolo');
  await como(UE, 'aal2');
  t = await tenta(`select ilab.aprovar_protocolo('${P1}', ${(await sit('protocolos_estabilidade', P1)).versao})`);
  falha('aprovar sem ter enviado', t, /enviado para aprovação|permissão/);
  t = await tenta(`select ilab.enviar_protocolo('${P1}', ${(await sit('protocolos_estabilidade', P1)).versao})`);
  registrar('envia para aprovação', !t.erro, t.erro);
  t = await tenta(`select ilab.salvar_protocolo('${P1}', ${(await sit('protocolos_estabilidade', P1)).versao}, '${mPA}', 'longa_duracao', '25 C', 1, null, '{30}'::integer[], ${ensaios})`);
  falha('protocolo enviado não se altera', t, /só se altera protocolo em rascunho/i);
  t = await tenta(`select ilab.aprovar_protocolo('${P1}', ${(await sit('protocolos_estabilidade', P1)).versao})`);
  falha('sem a função de aprovar não aprova', t, /permissão/);
  // o autor, mesmo com a função de aprovar, não aprova o próprio
  await dono();
  await db.exec(`insert into ilab.usuario_perfis values ('${UE}', '${pA}')`);
  await como(UE, 'aal2');
  t = await tenta(`select ilab.aprovar_protocolo('${P1}', ${(await sit('protocolos_estabilidade', P1)).versao})`);
  falha('quem escreveu não aprova', t, /Quem escreveu o protocolo não pode aprová-lo/);
  await dono();
  await db.exec(`delete from ilab.usuario_perfis where usuario_id = '${UE}' and perfil_id = '${pA}'`);
  await como(UA, 'aal2');
  t = await tenta(`select ilab.aprovar_protocolo('${P1}', ${(await sit('protocolos_estabilidade', P1)).versao})`);
  falha('aprovar sem assinar', t, /Assine com a sua senha/);
  t = await assina(UA, 'protocolos_estabilidade', P1);
  registrar('assina o protocolo', !t.erro, t.erro);
  await como(UA, 'aal2');
  t = await tenta(`select ilab.aprovar_protocolo('${P1}', 1)`);
  falha('versão velha da ficha é recusada', t, /mudou desde que você abriu/);
  t = await tenta(`select ilab.aprovar_protocolo('${P1}', ${(await sit('protocolos_estabilidade', P1)).versao})`);
  registrar('aprova o protocolo com assinatura', !t.erro && (await sit('protocolos_estabilidade', P1)).situacao === 'vigente', t.erro);

  console.log('  abrir o estudo');
  const abre = (u, prot, lote, qtd = 100, ini = dia(0)) => (async () => { await como(u, 'aal2'); return tenta(`select ilab.abrir_estudo('${prot}', '${lote}', null, ${qtd}, '${ini}') id`); })();
  t = await abre(UN, P1, L1);
  falha('quem só consulta não abre', t, /permissão/);
  t = await abre(UE, P1, Lq);
  falha('lote em quarentena não abre estudo', t, /lote liberado de produto acabado/);
  t = await abre(UE, P1, Lx);
  falha('lote de excipiente não abre estudo', t, /lote liberado de produto acabado/);
  t = await abre(UE, P1, L1, 0);
  falha('quantidade zero', t, /quantidade reservada/);
  t = await abre(UE, P1, L1, 100, dia(5));
  falha('início no futuro', t, /não pode ser futura/);
  // protocolo que não é vigente: cria outro material e não aprova
  t = await salva(UE, mPA2, 'acelerado');
  const P2 = t.r?.rows[0]?.id;
  t = await abre(UE, P2, L3);
  falha('sem protocolo vigente não abre (com a causa)', t, /protocolo vigente/);
  t = await abre(UE, P1, L1);
  registrar('abre o estudo do lote liberado', !t.erro && !!t.r?.rows[0]?.id, t.erro);
  const E1 = t.r?.rows[0]?.id;
  t = await abre(UE, P1, L1);
  falha('o mesmo lote não abre dois estudos', t, /já tem estudo aberto/);
  await dono();
  const tempos = await q(`select id, ordem, dias, data_prevista::text d from ilab.estudo_tempos where estudo_id = '${E1}' order by ordem`);
  registrar('nascem os tempos com a data prevista', tempos.length === 2 && tempos[0].dias === 30 && tempos[0].d === dia(30) && tempos[1].d === dia(90), JSON.stringify(tempos));

  console.log('  gerar o tempo');
  const gera = (u, est, tempo, just = null) => (async () => { await dono(); const v = (await sit('estudos_estabilidade', est)).versao; await como(u, 'aal2'); return tenta(`select ilab.gerar_tempo('${est}', ${v}, '${tempo}', ${just ? `'${just}'` : 'null'})`); })();
  t = await gera(UB2, E1, tempos[0].id);
  falha('antes da janela não gera', t, /ainda não chegou/);
  t = await gera(UB2, E1, tempos[1].id);
  falha('fora de ordem não gera', t, /ainda não chegou|tempo anterior/);
  // avança o tempo 1 para dentro da janela e depois para o atraso
  await dono();
  await db.exec(`alter table ilab.estudo_tempos disable trigger user; update ilab.estudo_tempos set data_prevista = current_date + 3 where id = '${tempos[0].id}'; alter table ilab.estudo_tempos enable trigger user`);
  t = await gera(UN, E1, tempos[0].id);
  falha('quem só consulta não gera', t, /permissão/);
  t = await gera(UB2, E1, tempos[0].id);
  registrar('dentro da janela gera a coleta', !t.erro, t.erro);
  await dono();
  const res = await q(`select id, ensaio, tipo_resultado from ilab.estudo_resultados where tempo_id = '${tempos[0].id}' order by ordem`);
  registrar('a coleta traz os ensaios do protocolo', res.length === 2 && res[0].ensaio === 'Teor' && res[1].tipo_resultado === 'conforme', JSON.stringify(res));
  t = await gera(UB2, E1, tempos[0].id);
  falha('o mesmo tempo não gera duas vezes', t, /já foi gerado/);

  console.log('  resultados e conclusão do tempo');
  const regRes = (u, est, r, v) => (async () => { await como(u, 'aal2'); return tenta(`select ilab.registrar_resultado_tempo('${est}', '${r}', '${v}') c`); })();
  t = await regRes(UB2, E1, res[0].id, 'abc');
  falha('resultado de faixa precisa ser número', t, /como número/);
  t = await regRes(UB2, E1, res[1].id, 'talvez');
  falha('resultado de "conforme" só aceita conforme ou nao_conforme', t, /conforme/);
  t = await regRes(UB2, E1, res[0].id, '99,5');
  registrar('teor 99,5 é classificado dentro (vírgula aceita)', !t.erro && t.r.rows[0].c === 'dentro', t.erro);
  const concluiT = (u, est, tempo) => (async () => { await dono(); const v = (await sit('estudos_estabilidade', est)).versao; await como(u, 'aal2'); return tenta(`select ilab.concluir_tempo('${est}', ${v}, '${tempo}') r`); })();
  t = await concluiT(UA, E1, tempos[0].id);
  falha('concluir com ensaio sem resultado', t, /ensaio sem resultado/);
  t = await regRes(UB2, E1, res[1].id, 'conforme');
  registrar('aspecto conforme', !t.erro && t.r.rows[0].c === 'dentro', t.erro);
  t = await concluiT(UA, E1, tempos[0].id);
  falha('concluir sem assinar', t, /Assine com a sua senha/);
  // quem digitou não conclui (mesmo tendo a função)
  await dono();
  await db.exec(`insert into ilab.usuario_perfis values ('${UB2}', '${pA}')`);
  t = await assina(UB2, 'estudos_estabilidade', E1);
  t = await concluiT(UB2, E1, tempos[0].id);
  falha('quem digitou os resultados não conclui o tempo', t, /Quem digitou/);
  await dono();
  await db.exec(`delete from ilab.usuario_perfis where usuario_id = '${UB2}' and perfil_id = '${pA}'`);
  t = await assina(UA, 'estudos_estabilidade', E1);
  t = await concluiT(UA, E1, tempos[0].id);
  registrar('conclui o tempo dentro da especificação', !t.erro && t.r.rows[0].r === 'conforme', t.erro);

  console.log('  fora da especificação retém o estudo');
  await dono();
  await db.exec(`alter table ilab.estudo_tempos disable trigger user; update ilab.estudo_tempos set data_prevista = current_date - 2 where id = '${tempos[1].id}'; alter table ilab.estudo_tempos enable trigger user`);
  t = await gera(UB2, E1, tempos[1].id);
  falha('tempo atrasado exige justificativa', t, /atrasado desde/);
  t = await gera(UB2, E1, tempos[1].id, 'Câmara em manutenção');
  registrar('tempo atrasado gera com justificativa', !t.erro, t.erro);
  await dono();
  const res2 = await q(`select id from ilab.estudo_resultados where tempo_id = '${tempos[1].id}' order by ordem`);
  await regRes(UB2, E1, res2[0].id, '90');
  await regRes(UB2, E1, res2[1].id, 'conforme');
  t = await assina(UA, 'estudos_estabilidade', E1);
  t = await concluiT(UA, E1, tempos[1].id);
  registrar('teor 90 conclui o tempo como fora da especificação', !t.erro && t.r.rows[0].r === 'fora_especificacao', t.erro);
  registrar('o estudo fica retido na mesma transação', (await sit('estudos_estabilidade', E1)).situacao === 'retido');
  const ver = async () => (await sit('estudos_estabilidade', E1)).versao;
  await como(UA, 'aal2');
  t = await tenta(`select ilab.concluir_estudo('${E1}', ${await ver()}, 'reprovado', 25, 'Conclusão de teste longa')`);
  falha('estudo retido não conclui', t, /retido/);
  t = await tenta(`select ilab.gerar_tempo('${E1}', ${await ver()}, '${tempos[0].id}', null)`);
  falha('estudo retido não gera coleta', t, /retido/);
  t = await tenta(`select ilab.liberar_estudo('${E1}', ${await ver()}, 'curta')`);
  falha('liberar sem investigação', t, /pelo menos 20 caracteres/);
  t = await tenta(`select ilab.liberar_estudo('${E1}', ${await ver()}, 'Investigação concluída: erro do método, repetição confirmou o desvio real')`);
  falha('liberar sem assinatura', t, /assine para liberar/);
  t = await assina(UC2, 'estudos_estabilidade', E1);
  await como(UC2, 'aal2');
  t = await tenta(`select ilab.liberar_estudo('${E1}', ${await ver()}, 'Investigação concluída: erro do método, repetição confirmou o desvio real')`);
  registrar('libera o estudo com investigação e assinatura', !t.erro && (await sit('estudos_estabilidade', E1)).situacao === 'em_andamento', t.erro);

  console.log('  concluir o estudo');
  await como(UA, 'aal2');
  t = await tenta(`select ilab.concluir_estudo('${E1}', ${await ver()}, 'aprovado', 25, 'Conclusão de teste longa')`);
  falha('tempo fora da especificação não conclui como aprovado', t, /só pode ser concluído como reprovado/);
  t = await tenta(`select ilab.concluir_estudo('${E1}', ${await ver()}, 'reprovado', null, 'Conclusão de teste longa')`);
  falha('temperatura obrigatória', t, /temperatura/);
  t = await tenta(`select ilab.concluir_estudo('${E1}', ${await ver()}, 'reprovado', 25, 'curta')`);
  falha('conclusão curta', t, /conclusão/);
  t = await tenta(`select ilab.concluir_estudo('${E1}', ${await ver()}, 'reprovado', 25, 'Conclusão de teste longa')`);
  falha('concluir sem assinar', t, /Assine com a sua senha/);
  t = await assina(UA, 'estudos_estabilidade', E1);
  await como(UA, 'aal2');
  t = await tenta(`select ilab.concluir_estudo('${E1}', ${await ver()}, 'reprovado', 25, 'Conclusão de teste longa')`);
  registrar('conclui como reprovado, com assinatura', !t.erro && (await sit('estudos_estabilidade', E1)).situacao === 'concluido', t.erro);
  t = await tenta(`update ilab.estudos_estabilidade set temperatura = 30 where id = '${E1}'`);
  registrar('estudo concluído não se altera (sem permissão de escrita)', !!t.erro, t.erro);
  await dono();
  t = await tenta(`update ilab.estudos_estabilidade set temperatura = 30 where id = '${E1}'`);
  falha('nem o dono altera estudo encerrado', t, /encerrado não pode ser alterado/);
  t = await tenta(`delete from ilab.estabilidade_historico`);
  falha('o histórico não se apaga', t, /não pode ser alterado nem apagado/);

  console.log('  interromper');
  // segundo estudo (L2) com o mesmo protocolo
  t = await abre(UE, P1, L2);
  const E2 = t.r?.rows[0]?.id;
  const ver2 = async () => (await sit('estudos_estabilidade', E2)).versao;
  await como(UE, 'aal2');
  t = await tenta(`select ilab.interromper_estudo('${E2}', ${await ver2()}, '')`);
  falha('interromper sem motivo', t, /motivo/i);
  t = await tenta(`select ilab.interromper_estudo('${E2}', ${await ver2()}, 'Lote descartado pela Qualidade')`);
  falha('interromper sem assinatura', t, /justificativa e assinatura/);
  // com coleta em andamento o banco recusa
  await dono();
  const t2 = await q(`select id from ilab.estudo_tempos where estudo_id = '${E2}' order by ordem`);
  await db.exec(`alter table ilab.estudo_tempos disable trigger user; update ilab.estudo_tempos set data_prevista = current_date where id = '${t2[0].id}'; alter table ilab.estudo_tempos enable trigger user`);
  t = await gera(UB2, E2, t2[0].id);
  registrar('gera a coleta do segundo estudo', !t.erro, t.erro);
  t = await assina(UA, 'estudos_estabilidade', E2);
  await como(UA, 'aal2');
  t = await tenta(`select ilab.interromper_estudo('${E2}', ${await ver2()}, 'Lote descartado pela Qualidade')`);
  falha('interromper com coleta em andamento é recusado pelo banco', t, /coleta em andamento/);
  // conclui o tempo (tudo conforme) e então interrompe
  await dono();
  const r3 = await q(`select id from ilab.estudo_resultados where tempo_id = '${t2[0].id}' order by ordem`);
  await regRes(UB2, E2, r3[0].id, '100');
  await regRes(UB2, E2, r3[1].id, 'conforme');
  t = await assina(UA, 'estudos_estabilidade', E2);
  t = await concluiT(UA, E2, t2[0].id);
  registrar('segundo estudo: tempo 1 conforme', !t.erro && t.r.rows[0].r === 'conforme', t.erro);
  t = await assina(UA, 'estudos_estabilidade', E2);
  await como(UA, 'aal2');
  t = await tenta(`select ilab.interromper_estudo('${E2}', ${await ver2()}, 'Lote descartado pela Qualidade')`);
  registrar('interrompe com justificativa e assinatura', !t.erro && (await sit('estudos_estabilidade', E2)).situacao === 'interrompido', t.erro);
  // lote liberado de novo pode abrir outro estudo depois da interrupção
  t = await abre(UE, P1, L2);
  registrar('depois de interrompido, o lote pode abrir novo estudo', !t.erro, t.erro);
  const E3 = t.r?.rows[0]?.id;
  // segregação: quem gerou sozinho as coletas não conclui o estudo (tempos pendentes => recusa antes); validada no fluxo abaixo
  await como(UA, 'aal2');
  t = await tenta(`select ilab.concluir_estudo('${E3}', ${(await sit('estudos_estabilidade', E3)).versao}, 'aprovado', 25, 'Conclusão de teste longa')`);
  falha('estudo com tempo pendente não conclui', t, /Todos os tempos/);

  console.log('  versão nova, consultas, avisos e isolamento');
  await como(UE, 'aal2');
  t = await tenta(`select ilab.nova_versao_protocolo('${P1}', ${(await sit('protocolos_estabilidade', P1)).versao}, 'Incluir o ensaio de dissolução')`);
  registrar('nova versão do protocolo vigente nasce em rascunho', !t.erro && (await sit('protocolos_estabilidade', t.r.rows[0].nova_versao_protocolo ?? Object.values(t.r.rows[0])[0])).situacao === 'rascunho', t.erro);
  t = await tenta(`select ilab.nova_versao_protocolo('${P1}', ${(await sit('protocolos_estabilidade', P1)).versao}, 'Outra')`);
  falha('só uma nova versão em andamento', t, /Já existe uma nova versão/);
  t = await tenta(`select * from ilab.listar_estudos('interrompido')`);
  registrar('lista filtra por situação', !t.erro && t.r.rows.length === 1, t.erro);
  t = await tenta(`select ilab.detalhe_do_estudo('${E1}') d`);
  registrar('detalhe traz tempos e resultados', !t.erro && t.r.rows[0].d.tempos.length === 2 && t.r.rows[0].d.tempos[0].resultados.length === 2, t.erro);
  t = await tenta(`select * from ilab.historico_da_estabilidade(null, '${E1}')`);
  registrar('histórico do estudo traz aberto, coletas, retido, liberado e concluído', !t.erro && ['aberto', 'tempo_gerado', 'retido', 'liberado', 'concluido'].every((p) => t.r.rows.some((r) => r.passo === p)), t.erro);
  t = await tenta(`select * from ilab.lotes_para_estudo()`);
  registrar('lotes para estudo não traz lote que já tem estudo', !t.erro && !t.r.rows.some((r) => r.lote === 'ETB-L1'), t.erro);
  t = await tenta(`select * from ilab.exportar_estudos('concluido')`);
  registrar('exporta o estudo e registra a emissão', !t.erro && t.r.rows.length >= 2, t.erro);
  await dono();
  await db.exec(`alter table ilab.estudo_tempos disable trigger user; update ilab.estudo_tempos set data_prevista = current_date - 1 where estudo_id = '${E3}' and ordem = 1; alter table ilab.estudo_tempos enable trigger user`);
  await como(UE, 'aal2');
  t = await tenta(`select * from ilab.minhas_notificacoes('pendencias') where tipo = 'estabilidade_tempo'`);
  registrar('tempo atrasado avisa como crítico', !t.erro && t.r.rows.length >= 1 && t.r.rows.some((r) => r.gravidade === 'critico'), t.erro ?? JSON.stringify(t.r?.rows));
  await como(B);
  t = await tenta(`select count(*)::int n from ilab.estudos_estabilidade`);
  registrar('outra empresa não enxerga os estudos', !t.erro && t.r.rows[0].n === 0, t.erro);
  t = await tenta(`select count(*)::int n from ilab.protocolos_estabilidade`);
  registrar('nem os protocolos', !t.erro && t.r.rows[0].n === 0, t.erro);

  console.log('  segregação na conclusão do estudo');
  t = await abre(UE, P1, L3);
  const E4 = t.r?.rows[0]?.id;
  await dono();
  const t4 = await q(`select id from ilab.estudo_tempos where estudo_id = '${E4}' order by ordem`);
  await db.exec(`alter table ilab.estudo_tempos disable trigger user; update ilab.estudo_tempos set data_prevista = current_date where estudo_id = '${E4}'; alter table ilab.estudo_tempos enable trigger user`);
  for (const tp of t4) {
    t = await gera(UA, E4, tp.id);
    registrar(`UA gera a coleta do tempo ${tp.id.slice(0, 4)}`, !t.erro, t.erro);
    const rs = await q(`select id from ilab.estudo_resultados where tempo_id = '${tp.id}' order by ordem`);
    await regRes(UB2, E4, rs[0].id, '100');
    await regRes(UB2, E4, rs[1].id, 'conforme');
    t = await assina(UA, 'estudos_estabilidade', E4);
    t = await concluiT(UA, E4, tp.id);
    registrar('tempo conforme concluído por quem não digitou', !t.erro, t.erro);
  }
  t = await assina(UA, 'estudos_estabilidade', E4);
  await como(UA, 'aal2');
  t = await tenta(`select ilab.concluir_estudo('${E4}', ${(await sit('estudos_estabilidade', E4)).versao}, 'aprovado', 25, 'Conclusão de teste longa')`);
  falha('quem gerou sozinho todas as coletas não conclui o estudo', t, /única pessoa que gerou/);
}
