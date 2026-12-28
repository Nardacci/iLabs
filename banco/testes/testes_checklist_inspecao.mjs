// Testes da migração 35: Checklist e inspeção do veículo.
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 35: Checklist e inspeção do veículo');
  const SO = '00000000-0000-0000-0000-000000000073'; // só consulta inspeção
  const cnpj = (base) => {
    const d = base.split('').map(Number);
    const dv = (arr, pesos) => { const s = arr.reduce((a, x, i) => a + x * pesos[i], 0) % 11; return s < 2 ? 0 : 11 - s; };
    const d1 = dv(d, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    const d2 = dv([...d, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    return base + d1 + d2;
  };
  await dono();
  await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${SO}', 'so-insp@a.com', 'h:x')`);
  await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${SO}', '${eA}', 'Só consulta inspeção', 'so-insp@a.com')`);
  await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', 'T-Só consulta inspeção')`);
  const pf = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = 'T-Só consulta inspeção'`))[0].id;
  await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar) values ('${pf}', 'estoque.inspecao_veiculo', true)`);
  await db.exec(`insert into ilab.usuario_perfis values ('${SO}', '${pf}')`);
  const transp = (await q(`insert into ilab.pessoas_juridicas (empresa_id, cnpj, razao_social, tipos) values ('${eA}', '${cnpj('910000010001')}', 'Transportes Rápidos Ltda', array['transportadora']) returning id`))[0].id;
  const forn = (await q(`insert into ilab.pessoas_juridicas (empresa_id, cnpj, razao_social, tipos) values ('${eA}', '${cnpj('910000020002')}', 'Só Fornecedor Ltda', array['fornecedor']) returning id`))[0].id;

  const perguntas = [
    { texto: 'O baú está limpo e sem odores?', obrigatoria: true },
    { texto: 'O lacre está intacto?', obrigatoria: true },
    { texto: 'O motorista usa identificação?', obrigatoria: false },
  ];
  const salvar = (id, cod, nome, ativo, perg, motivo = 'Criação do modelo') =>
    tenta(`select ilab.salvar_checklist_modelo(${id ? `'${id}'` : 'null'}, '${cod}', '${nome}', ${ativo}, '${JSON.stringify(perg)}'::jsonb, '${motivo}') id`);

  console.log('  modelos de checklist');
  await como(A);
  let t = await salvar(null, 'CK-1', 'Inspeção padrão', true, perguntas);
  const mod = t.r?.rows[0]?.id;
  registrar('cria o modelo com perguntas', !t.erro && !!mod, t.erro);
  t = await salvar(null, 'CK-1', 'Outro', true, perguntas);
  registrar('código repetido é recusado', !!t.erro && /Já existe/.test(t.erro), t.erro);
  t = await salvar(null, 'CK-2', 'Sem perguntas', true, []);
  registrar('modelo sem perguntas é recusado', !!t.erro && /pelo menos uma pergunta/.test(t.erro), t.erro);
  t = await salvar(null, 'CK-3', 'Pergunta em branco', true, [{ texto: '  ', obrigatoria: true }]);
  registrar('pergunta em branco é recusada', !!t.erro && /em branco/.test(t.erro), t.erro);
  let l = await q(`select * from ilab.listar_checklist_modelos(true) where codigo = 'CK-1'`);
  const pergs = l[0].perguntas;
  registrar('a lista traz as perguntas em ordem', pergs.length === 3 && pergs[0].ordem === 1 && pergs[2].obrigatoria === false);
  // alterar: troca o texto da segunda, remove a terceira, acrescenta uma nova
  const novaLista = [
    { id: pergs[0].id, texto: pergs[0].texto, obrigatoria: true },
    { id: pergs[1].id, texto: 'O lacre está intacto e conferido com o documento?', obrigatoria: true },
    { texto: 'Há sinais de infestação?', obrigatoria: true },
  ];
  t = await salvar(mod, 'CK-1', 'Inspeção padrão', true, novaLista, '');
  registrar('alterar exige motivo', !!t.erro && /motivo/.test(t.erro), t.erro);
  t = await salvar(mod, 'CK-1', 'Inspeção padrão', true, novaLista, 'Inclui infestação');
  registrar('altera o modelo', !t.erro, t.erro);
  const todas = await q(`select texto, ativo from ilab.checklist_modelo_perguntas where modelo_id = '${mod}' order by ordem, criado_em`);
  registrar('a pergunta removida fica inativa (não se apaga)', todas.length === 4 && todas.filter((x) => !x.ativo).length === 1, JSON.stringify(todas));
  t = await salvar(mod, 'CK-1', 'Inspeção padrão', true, [{ id: '00000000-0000-0000-0000-000000000099', texto: 'x', obrigatoria: true }], 'Teste de pergunta alheia');
  registrar('pergunta de outro modelo é recusada', !!t.erro && /não pertence/.test(t.erro), t.erro);

  console.log('  inspeção do veículo');
  const modelo = (await q(`select * from ilab.listar_checklist_modelos(true) where codigo = 'CK-1'`))[0];
  let ps = modelo.perguntas;
  const resp = (v = 'conforme', ex = {}) => ps.map((p, i) => ({ pergunta_id: p.id, resposta: ex[i] ?? v, observacao: ex[i] === 'nao_conforme' ? 'Baú sujo' : null }));
  const inspecionar = (placa, respostas, extra = {}) =>
    tenta(`select * from ilab.registrar_inspecao_veiculo('${extra.modelo ?? mod}', '${placa}', '${extra.condutor ?? 'Carlos Souza'}', '12345', ${extra.transp === null ? 'null' : `'${extra.transp ?? transp}'`}, '${JSON.stringify(respostas)}'::jsonb, null)`);
  t = await inspecionar('ABC-1D23', resp());
  const i1 = t.r?.rows[0]?.id;
  registrar('inspeção com tudo conforme sai aprovada', !t.erro && t.r.rows[0].parecer === 'aprovado', t.erro);
  registrar('a placa é guardada sem hífen e em maiúsculas', (await q(`select placa from ilab.inspecoes_veiculo where id = '${i1}'`))[0].placa === 'ABC1D23');
  t = await inspecionar('ABC1D24', resp('conforme', { 0: 'nao_conforme' }));
  const i2 = t.r?.rows[0]?.id;
  registrar('pergunta obrigatória não conforme reprova', !t.erro && t.r.rows[0].parecer === 'reprovado', t.erro);
  t = await inspecionar('ABC1D25', resp('conforme', { 2: 'nao_conforme' }));
  registrar('não conforme em pergunta obrigatória (a nova) reprova', t.r?.rows[0]?.parecer === 'reprovado', t.erro);
  t = await inspecionar('ABC1D26', resp().slice(0, 2));
  registrar('pergunta sem resposta impede salvar (DV-EST-004)', !!t.erro && /Responda todas/.test(t.erro), t.erro);
  t = await inspecionar('ABC1D26', resp().map((r, i) => (i === 0 ? { pergunta_id: r.pergunta_id, resposta: '', observacao: null } : r)));
  registrar('resposta em branco impede salvar', !!t.erro && /Responda todas/.test(t.erro), t.erro);
  t = await inspecionar('ABC1D26', [{ pergunta_id: ps[0].id, resposta: 'nao_conforme', observacao: '' }, ...resp().slice(1)]);
  registrar('não conformidade sem explicação é recusada', !!t.erro && /Explique/.test(t.erro), t.erro);
  t = await inspecionar('AB12', resp());
  registrar('placa inválida é recusada', !!t.erro && /Placa inválida/.test(t.erro), t.erro);
  t = await inspecionar('ABC1D27', resp(), { condutor: ' ' });
  registrar('condutor em branco é recusado', !!t.erro && /condutor/.test(t.erro), t.erro);
  t = await inspecionar('ABC1D27', resp(), { transp: forn });
  registrar('quem não é transportadora é recusado', !!t.erro && /transportadora/.test(t.erro), t.erro);
  t = await inspecionar('ABC1D27', resp(), { transp: null });
  registrar('transportadora é opcional', !t.erro, t.erro);
  await dono();
  await db.exec(`alter table ilab.checklist_modelos disable trigger user; update ilab.checklist_modelos set ativo = false where id = '${mod}'; alter table ilab.checklist_modelos enable trigger user;`);
  await como(A);
  t = await inspecionar('ABC1D28', resp());
  registrar('modelo inativo não permite inspeção', !!t.erro && /inativo/.test(t.erro), t.erro);
  await dono();
  await db.exec(`alter table ilab.checklist_modelos disable trigger user; update ilab.checklist_modelos set ativo = true where id = '${mod}'; alter table ilab.checklist_modelos enable trigger user;`);
  await como(A);

  console.log('  texto da época e imutabilidade');
  t = await tenta(`select * from ilab.respostas_da_inspecao('${i1}')`);
  registrar('a inspeção guarda as perguntas da época', t.r.rows.length === 3 && t.r.rows.every((r) => r.pergunta), JSON.stringify(t.erro));
  await tenta(`select ilab.salvar_checklist_modelo('${mod}', 'CK-1', 'Inspeção padrão', true, '${JSON.stringify([{ id: ps[0].id, texto: 'Texto novo da primeira pergunta', obrigatoria: true }])}'::jsonb, 'Mudando o texto depois')`);
  t = await tenta(`select pergunta from ilab.respostas_da_inspecao('${i1}') where ordem = 1`);
  registrar('mudar o modelo não muda a inspeção já feita', t.r.rows[0].pergunta !== 'Texto novo da primeira pergunta', JSON.stringify(t.r?.rows));
  t = await tenta(`update ilab.inspecoes_veiculo set parecer = 'aprovado'`);
  registrar('não se altera o parecer direto', !!t.erro, t.erro);
  await dono();
  t = await tenta(`update ilab.inspecoes_veiculo set parecer = 'aprovado' where id = '${i2}'`);
  registrar('nem pelo dono do banco', !!t.erro && /não pode ser alterada/.test(t.erro), t.erro);
  t = await tenta(`delete from ilab.inspecao_respostas`);
  registrar('as respostas não se apagam', !!t.erro, t.erro);
  t = await tenta(`truncate ilab.inspecoes_veiculo cascade`);
  registrar('nem por truncate', !!t.erro, t.erro);
  t = await tenta(`update ilab.inspecoes_veiculo set recebimento_id = gen_random_uuid() where id = '${i1}'`);
  registrar('só o vínculo com o recebimento pode mudar', !t.erro, t.erro);
  t = await tenta(`update ilab.inspecoes_veiculo set recebimento_id = gen_random_uuid() where id = '${i1}'`);
  registrar('o vínculo não troca depois de feito', !!t.erro && /já está ligada/.test(t.erro), t.erro);

  console.log('  pode ser usada pelo recebimento');
  const imp = async (id) => { await dono(); const v = (await q(`select ilab_interno.inspecao_impedimento('${id}') v`))[0].v; await como(A); return v; };
  await como(A);
  ps = (await q(`select * from ilab.listar_checklist_modelos(true) where codigo = 'CK-1'`))[0].perguntas;
  const i3 = (await inspecionar('ABC1D29', resp())).r.rows[0].id;
  registrar('aprovada, recente e livre pode ser usada', (await imp(i3)) === null);
  registrar('reprovada não pode (M-01)', /reprovada ou não encontrada/.test(await imp(i2)));
  registrar('já ligada a recebimento não pode', /já foi usada/.test(await imp(i1)));
  registrar('inexistente não pode', /reprovada ou não encontrada/.test(await imp('00000000-0000-0000-0000-000000000098')));
  await dono();
  await db.exec(`alter table ilab.inspecoes_veiculo disable trigger user; alter table ilab.inspecoes_veiculo disable trigger inspecoes_veiculo_protegida; update ilab.inspecoes_veiculo set inspecionado_em = now() - interval '30 hours' where id = '${i3}'; alter table ilab.inspecoes_veiculo enable trigger inspecoes_veiculo_protegida; alter table ilab.inspecoes_veiculo enable trigger user;`);
  await como(A);
  registrar('passou do prazo (24 h) não pode', /passou do prazo de 24/.test(await imp(i3)));
  await tenta(`select ilab.salvar_parametros('{"validade_inspecao_veiculo_horas": 48}'::jsonb, 'Prazo maior no teste')`);
  registrar('o prazo é parâmetro da empresa', (await imp(i3)) === null);
  await tenta(`select ilab.salvar_parametros('{"validade_inspecao_veiculo_horas": 24}'::jsonb, 'Volta ao padrão')`);

  console.log('  lista, exportação e permissões');
  t = await tenta(`select * from ilab.listar_inspecoes_veiculo('reprovado')`);
  registrar('a lista filtra por parecer', !t.erro && t.r.rows.length >= 2 && t.r.rows.every((r) => r.parecer === 'reprovado'), t.erro);
  t = await tenta(`select * from ilab.listar_inspecoes_veiculo(null, 'abc-1d23')`);
  registrar('a busca por placa ignora hífen e maiúsculas', !t.erro && t.r.rows.length === 1 && t.r.rows[0].vinculada === true, t.erro);
  const antesX = (await q(`select count(*)::int n from ilab.auditoria where acao = 'X' and tabela = 'inspecoes_veiculo'`))[0].n;
  t = await tenta(`select * from ilab.exportar_inspecoes_veiculo()`);
  registrar('exporta com rótulos em português', !t.erro && t.r.rows.length >= 4 && t.r.rows.some((r) => r.parecer === 'Reprovado'), t.erro);
  registrar('a exportação fica registrada (X)', (await q(`select count(*)::int n from ilab.auditoria where acao = 'X' and tabela = 'inspecoes_veiculo'`))[0].n === antesX + 1);
  await como(SO);
  t = await tenta(`select * from ilab.listar_inspecoes_veiculo()`);
  registrar('quem só consulta vê a lista', !t.erro && t.r.rows.length >= 4, t.erro);
  t = await inspecionar('ZZZ1A11', resp());
  registrar('quem só consulta não registra inspeção', !!t.erro && /permissão/.test(t.erro), t.erro);
  t = await tenta(`select * from ilab.exportar_inspecoes_veiculo()`);
  registrar('quem só consulta não exporta', !!t.erro, t.erro);
  t = await salvar(null, 'CK-9', 'Sem permissão', true, perguntas);
  registrar('quem só consulta não cria modelo', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(C);
  t = await tenta(`select * from ilab.listar_inspecoes_veiculo()`);
  registrar('quem não tem a função não consulta', !!t.erro, t.erro);
  await como(B);
  t = await tenta(`select * from ilab.listar_inspecoes_veiculo()`);
  registrar('a empresa B não vê inspeções da A', !t.erro && t.r.rows.length === 0, t.erro);
  t = await tenta(`select * from ilab.respostas_da_inspecao('${i1}')`);
  registrar('a empresa B não vê respostas da A', !t.erro && t.r.rows.length === 0, t.erro);
  t = await tenta(`select * from ilab.registrar_inspecao_veiculo('${mod}', 'ABC1D23', 'Invasor', null, null, '${JSON.stringify(resp())}'::jsonb, null)`);
  registrar('a B não usa modelo da A', !!t.erro, t.erro);
  await como(A);
  t = await tenta(`update ilab.checklist_modelos set nome = 'x'`);
  registrar('o modelo não se grava direto', !!t.erro, t.erro);
  await dono();
}
