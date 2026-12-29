// Testes da migração 36: Recebimento de material (registro, conferência, autorização, endereçamento).
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 36: Recebimento de material');
  const SENHA = 'Senha-Correta-123';
  const CF = '00000000-0000-0000-0000-000000000081';  // conferente
  const AU = '00000000-0000-0000-0000-000000000082';  // autorizador
  const EN = '00000000-0000-0000-0000-000000000083';  // endereça
  const AM = '00000000-0000-0000-0000-000000000084';  // conferente e autorizador
  const SO = '00000000-0000-0000-0000-000000000085';  // só consulta
  const cnpj = (base) => {
    const d = base.split('').map(Number);
    const dv = (arr, pesos) => { const s = arr.reduce((a, x, i) => a + x * pesos[i], 0) % 11; return s < 2 ? 0 : 11 - s; };
    const d1 = dv(d, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    const d2 = dv([...d, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    return base + d1 + d2;
  };
  const dia = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);

  await dono();
  const usuarios = [[CF, 'Conferente'], [AU, 'Autorizador'], [EN, 'Enderecador'], [AM, 'Conferente e autorizador'], [SO, 'Só consulta recebimento']];
  for (const [id, nome] of usuarios) {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', '${id.slice(-2)}@rec.com', 'h:${SENHA}')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', '${nome}', '${id.slice(-2)}@rec.com')`);
  }
  const perfil = async (nome, funcoes, assin) => {
    await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', '${nome}')`);
    const id = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
    for (const f of funcoes) await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, alterar, consultar_historico) values ('${id}', '${f}', true, true, true)`);
    for (const s of assin) await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, incluir) values ('${id}', 'assinatura.${s}', true)`);
    return id;
  };
  const pCF = await perfil('T-Conferente', ['estoque.recebimento', 'estoque.recebimento_conferir'], ['revisor']);
  const pAU = await perfil('T-Autorizador', ['estoque.recebimento', 'estoque.recebimento_autorizar'], ['aprovador']);
  const pEN = await perfil('T-Enderecador', ['estoque.recebimento', 'estoque.recebimento_enderecar'], []);
  const pAM = await perfil('T-Conferente e autorizador', ['estoque.recebimento', 'estoque.recebimento_conferir', 'estoque.recebimento_autorizar'], ['revisor', 'aprovador']);
  await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', 'T-Só consulta recebimento')`);
  const pSO = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = 'T-Só consulta recebimento'`))[0].id;
  await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar) values ('${pSO}', 'estoque.recebimento', true)`);
  for (const [u, p] of [[CF, pCF], [AU, pAU], [EN, pEN], [AM, pAM], [SO, pSO]]) await db.exec(`insert into ilab.usuario_perfis values ('${u}', '${p}')`);

  const un = (await q(`select id from ilab.unidades_medida where sigla = 'kg' and empresa_id = '${eA}'`))[0].id;
  const mat = async (codigo, analise, validade) =>
    (await q(`insert into ilab.materiais (empresa_id, codigo, descricao, tipo, unidade_id, exige_analise, controla_validade) values ('${eA}', '${codigo}', 'Material ${codigo}', 'excipiente', '${un}', ${analise}, ${validade}) returning id`))[0].id;
  const pj = async (base, nome, tipos) =>
    (await q(`insert into ilab.pessoas_juridicas (empresa_id, cnpj, razao_social, tipos) values ('${eA}', '${cnpj(base)}', '${nome}', array[${tipos.map((t) => `'${t}'`).join(',')}]) returning id`))[0].id;
  const vinculo = async (m, p, papel = 'fornecedor') =>
    (await q(`insert into ilab.materiais_fornecedores (empresa_id, material_id, pessoa_juridica_id, papel) values ('${eA}', '${m}', '${p}', '${papel}') returning id`))[0].id;
  const matQ = await mat('REC-Q', true, true);
  const matS = await mat('REC-S', false, false);
  const forn = await pj('920000010001', 'Fornecedor Alfa Ltda', ['fornecedor', 'fabricante']);
  const forn2 = await pj('920000020002', 'Fornecedor Beta Ltda', ['fornecedor']);
  const transp = await pj('920000030003', 'Transportes Rápidos Ltda', ['transportadora']);
  const vQ = await vinculo(matQ, forn);
  await vinculo(matQ, forn2);
  await vinculo(matQ, forn, 'fabricante');
  await db.exec(`insert into ilab.qualificacoes_fornecedor (empresa_id, vinculo_id, situacao, validade, avaliacao_pendente, avaliacao_resumo, avaliado_por) select '${eA}', '${vQ}', 'qualificado', '${dia(300)}', false, 'Qualificado para teste', '${CF}'`);
  const vF = (await q(`select id from ilab.materiais_fornecedores where material_id = '${matQ}' and papel = 'fabricante'`))[0].id;
  await db.exec(`insert into ilab.qualificacoes_fornecedor (empresa_id, vinculo_id, situacao, validade, avaliacao_pendente, avaliacao_resumo, avaliado_por) select '${eA}', '${vF}', 'qualificado', '${dia(300)}', false, 'Fabricante qualificado', '${CF}'`);
  const alx = async (codigo, tipo) => (await q(`insert into ilab.almoxarifados (empresa_id, codigo, nome, tipo) values ('${eA}', '${codigo}', 'Almox ${codigo}', '${tipo}') returning id`))[0].id;
  const end = async (almox, codigo) => (await q(`insert into ilab.enderecos_almoxarifado (empresa_id, almoxarifado_id, codigo) values ('${eA}', '${almox}', '${codigo}') returning id`))[0].id;
  const eQ = await end(await alx('RQ', 'quarentena'), 'A-01');
  const eG = await end(await alx('RG', 'geral'), 'B-01');
  const eR = await end(await alx('RR', 'reprovado'), 'C-01');

  // checklist e inspeções (pela API, como o estoque faria)
  await como(A);
  const modelo = (await tenta(`select ilab.salvar_checklist_modelo(null, 'REC-CK', 'Modelo do recebimento', true, '[{"texto":"O baú está limpo?","obrigatoria":true}]'::jsonb, null) id`)).r.rows[0].id;
  const perg = (await q(`select (perguntas->0->>'id') id from ilab.listar_checklist_modelos(true) where codigo = 'REC-CK'`))[0].id;
  let placaN = 0;
  const inspecao = async (resp = 'conforme') => {
    placaN += 1;
    const r = await tenta(`select * from ilab.registrar_inspecao_veiculo('${modelo}', 'REC${placaN}A${10 + placaN}', 'Condutor', null, '${transp}', '[{"pergunta_id":"${perg}","resposta":"${resp}","observacao":"Sujo"}]'::jsonb, null)`);
    return r.r?.rows[0]?.id;
  };

  const itemQ = (lote = 'TESTE-LOTE-001', qtd = 100, extra = {}) => ({ material_id: matQ, lote_fabricante: lote, validade: dia(365), quantidade: qtd, ...extra });
  const itemS = (lote = 'LOTE-S-1', qtd = 50) => ({ material_id: matS, lote_fabricante: lote, quantidade: qtd });
  const registrarRec = (insp, itens, extra = {}) =>
    tenta(`select ilab.registrar_recebimento('${extra.forn ?? forn}', ${extra.transp === null ? 'null' : `'${transp}'`}, '${insp}', '${extra.doc ?? 'NF-1001'}', '${extra.data ?? dia(0)}', null, '${JSON.stringify(itens)}'::jsonb) id`);
  const antes = async () => (await q(`select count(*)::int n from ilab.recebimentos`))[0].n;
  const sit = async (id) => (await q(`select situacao, versao from ilab.recebimentos where id = '${id}'`))[0];
  const assina = async (uuid, id, signif) => {
    await como(uuid, 'aal2');
    return (await q(`select * from ilab.assinar_registro('recebimentos', '${id}', '${signif}', 'Passo do recebimento', '${SENHA}')`))[0];
  };

  console.log('  registrar');
  await como(A);
  const i1 = await inspecao();
  let t = await registrarRec(i1, [itemQ('TESTE-LOTE-001', 100), itemS()]);
  const r1 = t.r?.rows[0]?.id;
  registrar('registra o recebimento com itens', !t.erro && !!r1, t.erro);
  const rec1 = (await q(`select * from ilab.recebimentos where id = '${r1}'`))[0];
  registrar('número REC-AAAA-NNNNNN e situação "registrado"', /^REC-\d{4}-\d{6}$/.test(rec1.numero) && rec1.situacao === 'registrado' && rec1.versao === 1);
  const it1 = await q(`select * from ilab.recebimento_itens where recebimento_id = '${r1}' order by ordem`);
  registrar('o lote e a quantidade ficam exatamente como digitados (DV-EST-001/002)', it1[0].lote_fabricante === 'TESTE-LOTE-001' && Number(it1[0].quantidade) === 100, JSON.stringify(it1[0]));
  registrar('a inspeção fica ligada ao recebimento', (await q(`select recebimento_id from ilab.inspecoes_veiculo where id = '${i1}'`))[0].recebimento_id === r1);
  registrar('nenhum lote existe antes da autorização', (await q(`select count(*)::int n from ilab.lotes where material_id in ('${matQ}','${matS}')`))[0].n === 0);
  registrar('o histórico registra o início', (await q(`select count(*)::int n from ilab.recebimento_historico where recebimento_id = '${r1}' and para = 'registrado'`))[0].n === 1);

  console.log('  recusas no registro');
  const n0 = await antes();
  const falha = async (nome, insp, itens, esperado, extra) => {
    const r = await registrarRec(insp, itens, extra);
    registrar(nome, !!r.erro && esperado.test(r.erro), r.erro);
  };
  await falha('inspeção já usada é recusada', i1, [itemQ('L-A')], /já foi usada/);
  await falha('inspeção inexistente é recusada (M-01)', '00000000-0000-0000-0000-0000000000f9', [itemQ('L-A')], /reprovada ou não encontrada/);
  const iRep = await inspecao('nao_conforme');
  await falha('inspeção reprovada é recusada (M-01)', iRep, [itemQ('L-A')], /reprovada ou não encontrada/);
  const i2 = await inspecao();
  await falha('fornecedor não qualificado é recusado (M-02)', i2, [itemQ('L-A')], /não está qualificado/, { forn: forn2 });
  await falha('lista de itens vazia é recusada', i2, [], /pelo menos um item/);
  await falha('validade em branco é recusada (virava 31/12/2099)', i2, [{ ...itemQ('L-A'), validade: null }], /controla validade/);
  await falha('lote vencido é recusado (M-03)', i2, [{ ...itemQ('L-A'), validade: dia(-1) }], /vencido/);
  await falha('lote em branco é recusado', i2, [itemQ('  ')], /lote do fabricante/);
  await falha('quantidade zero é recusada', i2, [itemQ('L-A', 0)], /maior que zero/);
  await falha('quantidade em texto é recusada', i2, [itemQ('L-A', 'dez')], /quantidade inválida/);
  await falha('lote repetido na mesma entrega é recusado', i2, [itemQ('L-A'), itemQ('L-A')], /repetido/);
  await falha('documento em branco é recusado', i2, [itemQ('L-A')], /número do documento/, { doc: ' ' });
  await falha('data futura do documento é recusada', i2, [itemQ('L-A')], /não pode ser futura/, { data: dia(3) });
  await falha('fabricante sem o papel é recusado', i2, [itemQ('L-A', 10, { fabricante_id: transp })], /fabricante/);
  await falha('o segundo item com erro desfaz tudo (nada pela metade)', i2, [itemQ('L-OK'), { ...itemQ('L-B'), quantidade: -1 }], /maior que zero/);
  registrar('depois das recusas não sobrou recebimento nem vínculo de inspeção', (await antes()) === n0 && (await q(`select recebimento_id from ilab.inspecoes_veiculo where id = '${i2}'`))[0].recebimento_id === null);
  t = await registrarRec(i2, [itemQ('L-FAB', 10, { fabricante_id: forn })], { transp: null });
  registrar('aceita fabricante qualificado e transportadora vazia', !t.erro, t.erro);
  const rFab = t.r?.rows[0]?.id;

  console.log('  conferir');
  let v = (await sit(r1)).versao;
  const conf = (qtdQ = 100, just = '', qtdS = 50) => JSON.stringify([
    { item_id: it1[0].id, quantidade_conferida: qtdQ, justificativa: just }, { item_id: it1[1].id, quantidade_conferida: qtdS, justificativa: '' }]);
  const conferir = (uuid, id, versao, c) => tenta(`select ilab.conferir_recebimento('${id}', ${versao}, '${c}'::jsonb)`);
  t = await conferir(A, r1, v, conf());
  registrar('quem registrou não confere (M-05)', !!t.erro && /não pode conferi-lo/.test(t.erro), t.erro);
  await como(CF);
  t = await conferir(CF, r1, v, conf());
  registrar('sem assinatura a conferência é recusada (M-09)', !!t.erro && /Assine a conferência/.test(t.erro), t.erro);
  await assina(CF, r1, 'revisor');
  t = await conferir(CF, r1, 99, conf());
  registrar('versão desatualizada é recusada (M-07)', !!t.erro && /mudou desde/.test(t.erro), t.erro);
  t = await conferir(CF, r1, v, conf(90, ''));
  registrar('divergência sem justificativa é recusada', !!t.erro && /justificativa da divergência/.test(t.erro), t.erro);
  t = await conferir(CF, r1, v, JSON.stringify([{ item_id: it1[0].id, quantidade_conferida: 100 }]));
  registrar('conferência de item faltando é recusada', !!t.erro && /Informe a conferência do item 2/.test(t.erro), t.erro);
  t = await conferir(CF, r1, v, conf(0));
  registrar('quantidade conferida zero é recusada', !!t.erro && /maior que zero/.test(t.erro), t.erro);
  t = await conferir(CF, r1, v, conf(95, 'Cinco quilos úmidos, descartados na portaria'));
  registrar('confere com divergência justificada', !t.erro, t.erro);
  registrar('situação vira "conferido" e a versão sobe', JSON.stringify(await sit(r1)) === JSON.stringify({ situacao: 'conferido', versao: v + 1 }));
  registrar('a divergência fica registrada', (await q(`select quantidade_conferida q, justificativa_divergencia j from ilab.recebimento_itens where id = '${it1[0].id}'`))[0].j.startsWith('Cinco quilos'));
  v += 1;
  t = await conferir(CF, r1, v, conf(95, 'x'));
  registrar('não se confere duas vezes', !!t.erro && /recém-registrado/.test(t.erro), t.erro);

  console.log('  autorizar');
  await como(A);
  t = await tenta(`select ilab.autorizar_recebimento('${r1}', ${v})`);
  registrar('quem registrou não autoriza (M-06)', !!t.erro && /Quem registrou/.test(t.erro), t.erro);
  await como(CF);
  t = await tenta(`select ilab.autorizar_recebimento('${r1}', ${v})`);
  registrar('quem só confere não tem a função de autorizar', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(AU);
  t = await tenta(`select ilab.autorizar_recebimento('${r1}', ${v})`);
  registrar('sem assinatura a autorização é recusada (M-09)', !!t.erro && /Assine a autorização/.test(t.erro), t.erro);
  await assina(AU, r1, 'aprovador');
  t = await tenta(`select ilab.autorizar_recebimento('${r1}', ${v + 5})`);
  registrar('versão desatualizada é recusada', !!t.erro && /mudou desde/.test(t.erro), t.erro);
  // a qualificação cai entre a conferência e a autorização: nada pode ser criado
  await dono();
  await db.exec(`alter table ilab.qualificacoes_fornecedor disable trigger user; update ilab.qualificacoes_fornecedor set situacao = 'desqualificado', validade = null, restricoes = null where vinculo_id = '${vQ}'; alter table ilab.qualificacoes_fornecedor enable trigger user;`);
  await como(AU, 'aal2');
  t = await tenta(`select ilab.autorizar_recebimento('${r1}', ${v})`);
  registrar('fornecedor desqualificado depois do registro: a autorização recusa (M-02)', !!t.erro && /não está qualificado/.test(t.erro), t.erro);
  registrar('e nenhum lote ficou criado (tudo ou nada)', (await q(`select count(*)::int n from ilab.lotes where material_id in ('${matQ}','${matS}')`))[0].n === 0);
  await dono();
  await db.exec(`alter table ilab.qualificacoes_fornecedor disable trigger user; update ilab.qualificacoes_fornecedor set situacao = 'qualificado', validade = '${dia(300)}' where vinculo_id = '${vQ}'; alter table ilab.qualificacoes_fornecedor enable trigger user;`);
  await como(AU, 'aal2');
  t = await tenta(`select ilab.autorizar_recebimento('${r1}', ${v})`);
  registrar('autoriza e cria os lotes', !t.erro, t.erro);
  await dono();
  const lotes = await q(`select l.*, it.ordem from ilab.recebimento_itens it join ilab.lotes l on l.id = it.lote_id where it.recebimento_id = '${r1}' order by it.ordem`);
  registrar('o lote de material com análise nasce em quarentena, com a quantidade conferida', lotes[0].situacao === 'quarentena' && Number(lotes[0].quantidade_inicial) === 95 && lotes[0].lote_fabricante === 'TESTE-LOTE-001', JSON.stringify(lotes[0]));
  registrar('o lote de material sem análise nasce aprovado', lotes[1].situacao === 'aprovado');
  await como(AU);
  registrar('situação "autorizado"', (await sit(r1)).situacao === 'autorizado');
  v = (await sit(r1)).versao;
  t = await tenta(`select ilab.autorizar_recebimento('${r1}', ${v})`);
  registrar('a assinatura não vale para uma segunda autorização', !!t.erro, t.erro);

  console.log('  conferente que também autoriza');
  await como(A);
  const i3 = await inspecao();
  const r3 = (await registrarRec(i3, [itemQ('TESTE-LOTE-003', 10)], { doc: 'NF-3' })).r.rows[0].id;
  const it3 = await q(`select id, quantidade from ilab.recebimento_itens where recebimento_id = '${r3}'`);
  await como(AM);
  await assina(AM, r3, 'revisor');
  t = await tenta(`select ilab.conferir_recebimento('${r3}', 1, '${JSON.stringify([{ item_id: it3[0].id, quantidade_conferida: 10 }])}'::jsonb)`);
  registrar('o segundo recebimento é conferido', !t.erro, t.erro);
  await assina(AM, r3, 'aprovador');
  t = await tenta(`select ilab.autorizar_recebimento('${r3}', 2)`);
  registrar('quem conferiu não autoriza (M-06)', !!t.erro && /Quem conferiu/.test(t.erro), t.erro);

  console.log('  endereçar');
  await como(EN);
  const itensR1 = await q(`select id, ordem from ilab.recebimento_itens where recebimento_id = '${r1}' order by ordem`);
  t = await tenta(`select ilab.enderecar_item_recebimento('${it3[0].id}', '${eQ}')`);
  registrar('não se endereça antes da autorização', !!t.erro && /recebimento autorizado/.test(t.erro), t.erro);
  t = await tenta(`select ilab.enderecar_item_recebimento('${itensR1[0].id}', '${eG}')`);
  registrar('material com análise em almoxarifado comum é recusado (M-08)', !!t.erro && /exige análise/.test(t.erro), t.erro);
  t = await tenta(`select ilab.enderecar_item_recebimento('${itensR1[1].id}', '${eQ}')`);
  registrar('material sem análise em quarentena é recusado', !!t.erro && /não exige análise/.test(t.erro), t.erro);
  t = await tenta(`select ilab.enderecar_item_recebimento('${itensR1[1].id}', '${eR}')`);
  registrar('material aprovado em almoxarifado de reprovados é recusado', !!t.erro && /não exige análise/.test(t.erro), t.erro);
  t = await tenta(`select ilab.enderecar_item_recebimento('${itensR1[0].id}', '00000000-0000-0000-0000-0000000000f8')`);
  registrar('endereço inexistente é recusado', !!t.erro && /Endereço não encontrado/.test(t.erro), t.erro);
  t = await tenta(`select ilab.enderecar_item_recebimento('${itensR1[0].id}', '${eQ}') s`);
  registrar('endereça o item de análise em quarentena', !t.erro && t.r.rows[0].s === 'autorizado', t.erro);
  registrar('a solicitação de análise nasce sozinha', (await q(`select count(*)::int n from ilab.solicitacoes_analise where recebimento_item_id = '${itensR1[0].id}' and situacao = 'aberta'`))[0].n === 1);
  t = await tenta(`select ilab.enderecar_item_recebimento('${itensR1[0].id}', '${eQ}')`);
  registrar('o mesmo item não se endereça duas vezes', !!t.erro && /já foi endereçado/.test(t.erro), t.erro);
  t = await tenta(`select ilab.enderecar_item_recebimento('${itensR1[1].id}', '${eG}') s`);
  registrar('o último item fecha o recebimento como "endereçado"', !t.erro && t.r.rows[0].s === 'enderecado', t.erro);
  registrar('material sem análise não abre solicitação', (await q(`select count(*)::int n from ilab.solicitacoes_analise where recebimento_item_id = '${itensR1[1].id}'`))[0].n === 0);
  registrar('o histórico traz os quatro passos', (await q(`select count(*)::int n from ilab.recebimento_historico where recebimento_id = '${r1}'`))[0].n === 4);
  await dono();
  registrar('o lote continua em quarentena depois do endereçamento', (await q(`select situacao from ilab.lotes where id = (select lote_id from ilab.recebimento_itens where id = '${itensR1[0].id}')`))[0].situacao === 'quarentena');

  console.log('  recusar');
  await como(A);
  v = (await sit(rFab)).versao;
  t = await tenta(`select ilab.recusar_recebimento('${rFab}', ${v}, '')`);
  registrar('recusar exige motivo', !!t.erro && /motivo/.test(t.erro), t.erro);
  t = await tenta(`select ilab.recusar_recebimento('${rFab}', 99, 'Carga em desacordo')`);
  registrar('recusar com versão desatualizada é recusado', !!t.erro && /mudou desde/.test(t.erro), t.erro);
  t = await tenta(`select ilab.recusar_recebimento('${rFab}', ${v}, 'Carga em desacordo com o pedido')`);
  registrar('recusa o recebimento com motivo', !t.erro, t.erro);
  registrar('situação "recusado" com o motivo guardado', (await q(`select situacao, motivo_recusa m from ilab.recebimentos where id = '${rFab}'`))[0].m.startsWith('Carga em desacordo'));
  t = await tenta(`select ilab.recusar_recebimento('${r1}', ${(await sit(r1)).versao}, 'Tentando depois de pronto')`);
  registrar('depois da autorização não se recusa (usa-se a retenção do lote)', !!t.erro && /antes da autorização/.test(t.erro), t.erro);
  registrar('a inspeção de um recebimento recusado continua ligada a ele', (await q(`select recebimento_id from ilab.inspecoes_veiculo where id = '${i2}'`))[0].recebimento_id === rFab);

  console.log('  consulta e exportação');
  await como(A);
  t = await tenta(`select * from ilab.listar_recebimentos('enderecado')`);
  registrar('a lista filtra por situação', !t.erro && t.r.rows.length === 1 && t.r.rows[0].numero === rec1.numero && t.r.rows[0].placa, t.erro);
  t = await tenta(`select * from ilab.listar_recebimentos(null, 'teste-lote-003')`);
  registrar('a busca acha pelo lote do fabricante', !t.erro && t.r.rows.length === 1, t.erro);
  t = await tenta(`select * from ilab.itens_do_recebimento('${r1}')`);
  registrar('os itens trazem lote interno, situação e endereço', !t.erro && t.r.rows.length === 2 && t.r.rows[0].lote_numero && t.r.rows[0].endereco === 'RQ / A-01' && t.r.rows[0].solicitacao_analise === 'aberta', JSON.stringify(t.r?.rows[0]));
  t = await tenta(`select * from ilab.historico_do_recebimento('${r1}')`);
  registrar('o histórico mostra quem fez e se foi assinado', !t.erro && t.r.rows.length === 4 && t.r.rows[1].assinada === true && t.r.rows[1].quem === 'Conferente', JSON.stringify(t.r?.rows[1]));
  const antesX = (await q(`select count(*)::int n from ilab.auditoria where acao = 'X' and tabela = 'recebimentos'`))[0].n;
  t = await tenta(`select * from ilab.exportar_recebimentos()`);
  registrar('exporta com rótulos em português', !t.erro && t.r.rows.length >= 3 && t.r.rows.some((r) => r.situacao === 'Endereçado'), t.erro);
  registrar('a exportação fica registrada (X)', (await q(`select count(*)::int n from ilab.auditoria where acao = 'X' and tabela = 'recebimentos'`))[0].n === antesX + 1);

  console.log('  permissões, outra empresa e imutabilidade');
  const iSO = await inspecao();
  await como(SO);
  t = await tenta(`select * from ilab.listar_recebimentos()`);
  registrar('quem só consulta vê a lista', !t.erro && t.r.rows.length >= 3, t.erro);
  t = await registrarRec(iSO, [itemQ('L-SO')]);
  registrar('quem só consulta não registra', !!t.erro && /permissão/.test(t.erro), t.erro);
  t = await tenta(`select * from ilab.historico_do_recebimento('${r1}')`);
  registrar('quem só consulta não vê o histórico', !!t.erro, t.erro);
  t = await tenta(`select * from ilab.exportar_recebimentos()`);
  registrar('quem só consulta não exporta', !!t.erro, t.erro);
  await como(C);
  t = await tenta(`select * from ilab.listar_recebimentos()`);
  registrar('quem não tem a função não consulta', !!t.erro, t.erro);
  await como(B);
  t = await tenta(`select * from ilab.listar_recebimentos()`);
  registrar('a empresa B não vê recebimentos da A', !t.erro && t.r.rows.length === 0, t.erro);
  t = await tenta(`select * from ilab.itens_do_recebimento('${r1}')`);
  registrar('a empresa B não vê os itens da A', !t.erro && t.r.rows.length === 0, t.erro);
  t = await tenta(`select ilab.recusar_recebimento('${r3}', 3, 'Invasão de outra empresa')`);
  registrar('a empresa B não recusa recebimento da A', !!t.erro, t.erro);
  await como(A);
  t = await tenta(`update ilab.recebimentos set situacao = 'enderecado'`);
  registrar('a situação não se grava direto', !!t.erro, t.erro);
  t = await tenta(`insert into ilab.recebimento_enderecamentos (empresa_id, item_id, lote_id, endereco_id, quantidade) select empresa_id, item_id, lote_id, endereco_id, quantidade from ilab.recebimento_enderecamentos`);
  registrar('o endereçamento não se grava direto', !!t.erro, t.erro);
  await dono();
  t = await tenta(`update ilab.recebimento_historico set motivo = 'adulterado'`);
  registrar('o histórico não se altera nem pelo dono do banco', !!t.erro && /não pode ser alterado/.test(t.erro), t.erro);
  t = await tenta(`delete from ilab.recebimento_enderecamentos`);
  registrar('o endereçamento não se apaga', !!t.erro, t.erro);
  t = await tenta(`truncate ilab.recebimento_historico cascade`);
  registrar('nem por truncate', !!t.erro, t.erro);

  console.log('  aviso de recebimento parado');
  await como(A);
  const avisos = async () => (await q(`select * from ilab.minhas_notificacoes('pendencias') where tipo = 'recebimento_parado'`));
  registrar('recebimento recente não gera aviso', (await avisos()).length === 0);
  await dono();
  await db.exec(`alter table ilab.recebimento_historico disable trigger user; update ilab.recebimento_historico set em = now() - interval '30 hours' where recebimento_id = '${r3}'; alter table ilab.recebimento_historico enable trigger user;`);
  await como(A);
  let av = await avisos();
  registrar('recebimento parado há 30 h avisa como atenção', av.length === 1 && av[0].gravidade === 'atencao' && /aguardando autorização/.test(av[0].mensagem), JSON.stringify(av.map((x) => x.mensagem)));
  await dono();
  await db.exec(`alter table ilab.recebimento_historico disable trigger user; update ilab.recebimento_historico set em = now() - interval '60 hours' where recebimento_id = '${r3}'; alter table ilab.recebimento_historico enable trigger user;`);
  await como(A);
  av = await avisos();
  registrar('parado há mais do dobro do prazo avisa como crítico', av.length === 1 && av[0].gravidade === 'critico');
  registrar('recebimento endereçado ou recusado não gera aviso', av.every((x) => x.referencia !== r1 && x.referencia !== rFab));
  await dono();
}
