// Testes da migração 46: Perfil por setor.
export async function rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 46: Perfil por setor');
  const U1 = '00000000-0000-0000-0000-00000000009b'; // perfil restrito
  const U2 = '00000000-0000-0000-0000-00000000009c'; // dois perfis restritos
  const U3 = '00000000-0000-0000-0000-00000000009d'; // restrito + todos
  const U4 = '00000000-0000-0000-0000-00000000009e'; // sem perfil
  const U5 = '00000000-0000-0000-0000-00000000009f'; // só consulta perfis
  const setoresDe = (id, locais, motivo = 'Liberando setores do perfil') =>
    tenta(`select ilab.definir_setores_perfil('${id}', array[${locais.map((l) => `'${l}'::uuid`).join(',')}]::uuid[], '${motivo}')`);
  const abrang = (id, v, motivo = 'Mudando a abrangência do perfil') => tenta(`select ilab.definir_abrangencia_perfil('${id}', '${v}', '${motivo}')`);
  const permitido = async (u, local) => { await como(u); const t = await tenta(`select ilab.setor_permitido(${local ? `'${local}'` : 'null'}) ok`); return t.r?.rows[0]?.ok; };

  await dono();
  const no = async (emp, cod, nome, tipo, pai) => (await q(`insert into ilab.estrutura_organizacional (empresa_id, codigo, nome, tipo${pai ? ', pai_id' : ''}) values ('${emp}', '${cod}', '${nome}', '${tipo}'${pai ? `, '${pai}'` : ''}) returning id`))[0].id;
  const planta1 = await no(eA, 'PRFP1', 'Planta 1', 'planta');
  const predio1 = await no(eA, 'PRFB1', 'Prédio 1', 'predio', planta1);
  const setor1 = await no(eA, 'PRFS1', 'Setor 1', 'setor', predio1);
  const planta2 = await no(eA, 'PRFP2', 'Planta 2', 'planta');
  const setor2 = await no(eA, 'PRFS2', 'Setor 2', 'setor', planta2);
  const plantaB = await no(eB, 'PRFPB', 'Planta da B', 'planta');
  const perfil = async (emp, nome) => (await q(`insert into ilab.perfis (empresa_id, nome) values ('${emp}', '${nome}') returning id`))[0].id;
  const pR1 = await perfil(eA, 'T-Restrito planta 1');
  const pR2 = await perfil(eA, 'T-Restrito planta 2');
  const pTodos = await perfil(eA, 'T-Todos setores');
  const pBloc = await perfil(eA, 'T-Perfis alterar');
  const pConsulta = await perfil(eA, 'T-Perfis consultar');
  const pB = await perfil(eB, 'T-Perfil da B');
  await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, alterar) values ('${pBloc}', 'acesso.perfis', true, true), ('${pConsulta}', 'acesso.perfis', true, false)`);
  const usuario = async (id, email, perfis) => {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', '${email}', 'h:x')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', 'Teste ${email}', '${email}')`);
    for (const p of perfis) await db.exec(`insert into ilab.usuario_perfis values ('${id}', '${p}')`);
  };
  await db.exec(`update ilab.perfis set abrangencia = 'setores' where id in ('${pBloc}', '${pConsulta}')`);
  await usuario(U1, 'prf1@prf.com', [pR1, pBloc]);
  await usuario(U2, 'prf2@prf.com', [pR1, pR2]);
  await usuario(U3, 'prf3@prf.com', [pR1, pTodos]);
  await usuario(U4, 'prf4@prf.com', []);
  await usuario(U5, 'prf5@prf.com', [pConsulta]);

  console.log('  abrangência');
  registrar('perfil novo nasce com abrangência "todos"', (await q(`select abrangencia from ilab.perfis where id = '${pR1}'`))[0].abrangencia === 'todos');
  await como(U5);
  let t = await abrang(pR1, 'setores');
  registrar('quem só consulta perfis não muda a abrangência', !!t.erro && /Sem permissão/.test(t.erro), t.erro);
  t = await setoresDe(pR1, [planta1]);
  registrar('quem só consulta perfis não liga setores', !!t.erro && /Sem permissão/.test(t.erro), t.erro);
  t = await tenta(`select * from ilab.setores_do_perfil('${pR1}')`);
  registrar('quem consulta perfis vê a abrangência e os setores', !t.erro && t.r.rows[0].abrangencia === 'todos', t.erro);
  t = await tenta(`update ilab.perfis set abrangencia = 'setores' where id = '${pR1}'`);
  registrar('a coluna não se grava direto pela API', !!t.erro, t.erro);
  await como(U1);
  t = await abrang(pR1, 'qualquer');
  registrar('abrangência inválida é recusada', !!t.erro && /deve ser/.test(t.erro), t.erro);
  t = await abrang(pR1, 'setores', '');
  registrar('mudar abrangência sem motivo é recusado', !!t.erro, t.erro);
  t = await abrang(pB, 'setores');
  registrar('perfil de outra empresa não é encontrado', !!t.erro && /Perfil não encontrado/.test(t.erro), t.erro);
  for (const p of [pR1, pR2]) {
    t = await abrang(p, 'setores');
    registrar('administrador do perfil muda a abrangência para "setores"', !t.erro, t.erro);
  }

  console.log('  setores do perfil');
  t = await setoresDe(pR1, [plantaB]);
  registrar('setor de outra empresa é recusado', !!t.erro && /setor deve existir/.test(t.erro), t.erro);
  t = await setoresDe(pR1, [planta1], '');
  registrar('ligar setor sem motivo é recusado', !!t.erro, t.erro);
  registrar('perfil restrito sem setor não acessa nenhum', (await permitido(U1, setor1)) === false);
  t = await setoresDe(pR1, [predio1]);
  registrar('liga o prédio ao perfil restrito', !t.erro, t.erro);
  registrar('o prédio liberado vale para ele mesmo', (await permitido(U1, predio1)) === true);
  registrar('o prédio liberado vale para o setor dentro dele', (await permitido(U1, setor1)) === true);
  registrar('o prédio liberado não vale para o nível de cima', (await permitido(U1, planta1)) === false);
  registrar('o prédio liberado não vale para outra planta', (await permitido(U1, setor2)) === false);
  registrar('setor nulo não é permitido a perfil restrito', (await permitido(U1, null)) === false);
  await como(U1);
  t = await setoresDe(pR1, [predio1, plantaB]);
  registrar('lista com setor inválido não grava nada', !!t.erro, t.erro);
  registrar('o prédio continua ligado depois da recusa', (await q(`select count(*)::int n from ilab.perfil_locais where perfil_id = '${pR1}' and situacao = 'ativo'`))[0].n === 1);
  t = await setoresDe(pR1, [planta1]);
  registrar('trocar a lista desliga o que saiu e liga o que entrou', !t.erro, t.erro);
  const lig = await q(`select local_id, situacao from ilab.perfil_locais where perfil_id = '${pR1}' order by situacao`);
  registrar('a ligação desfeita fica no histórico (inativa), não some', lig.length === 2 && lig.some((l) => l.local_id === predio1 && l.situacao === 'inativo'));
  registrar('a planta liberada vale para o setor dentro dela', (await permitido(U1, setor1)) === true);
  t = await setoresDe(pR1, [planta1, predio1]);
  registrar('religa a ligação desfeita (mesma linha)', !t.erro && (await q(`select count(*)::int n from ilab.perfil_locais where perfil_id = '${pR1}'`))[0].n === 2, t.erro);
  await como(U1);
  t = await tenta(`select * from ilab.setores_do_perfil('${pR1}')`);
  registrar('lista as ligações ativas', !t.erro && t.r.rows[0].abrangencia === 'setores' && t.r.rows[0].locais.length === 2, t.erro);
  t = await tenta(`insert into ilab.perfil_locais (perfil_id, local_id) values ('${pR1}', '${setor1}')`);
  registrar('a tabela não aceita escrita direta pela API', !!t.erro, t.erro);
  t = await tenta(`delete from ilab.perfil_locais where perfil_id = '${pR1}'`);
  registrar('a tabela não aceita exclusão pela API', !!t.erro, t.erro);
  await dono();
  t = await tenta(`update ilab.perfil_locais set local_id = '${setor2}' where perfil_id = '${pR1}'`);
  registrar('o gatilho barra a troca de perfil ou setor da ligação', !!t.erro, t.erro);

  console.log('  vários perfis e casos de borda');
  await como(U1);
  t = await setoresDe(pR2, [planta2]);
  registrar('liga a outra planta ao segundo perfil restrito', !t.erro, t.erro);
  registrar('dois perfis restritos somam os setores (planta 1)', (await permitido(U2, setor1)) === true);
  registrar('dois perfis restritos somam os setores (planta 2)', (await permitido(U2, setor2)) === true);
  registrar('quem tem um perfil "todos" vale para qualquer setor', (await permitido(U3, setor2)) === true);
  registrar('usuário sem perfil não acessa setor', (await permitido(U4, setor1)) === false);
  await dono();
  await db.exec(`update ilab.perfis set abrangencia = 'todos' where id = '${pTodos}'`);
  await db.exec(`update ilab.perfis set ativo = false where id = '${pR2}'`);
  registrar('perfil inativo não libera setor', (await permitido(U2, setor2)) === false);
  await dono();
  await db.exec(`update ilab.perfis set ativo = false where id = '${pTodos}'`);
  registrar('perfil "todos" inativo não vale mais', (await permitido(U3, setor2)) === false);
  await dono();
  await db.exec(`update ilab.perfis set ativo = true where id in ('${pR2}', '${pTodos}')`);
  await como(A);
  t = await tenta(`select ilab.mudar_situacao('estrutura_organizacional', '${planta1}', 'inativo', 'Planta desativada no teste')`);
  registrar('nó liberado inativo deixa de valer (a ligação continua gravada)', (await permitido(U1, planta1)) === false && (await permitido(U1, setor1)) === true, t.erro);
  await como(A);
  t = await tenta(`select ilab.mudar_situacao('estrutura_organizacional', '${predio1}', 'inativo', 'Prédio desativado no teste')`);
  registrar('sem nó liberado ativo, o setor dentro fica sem acesso', (await permitido(U1, setor1)) === false, t.erro);
  await como(U1);
  await setoresDe(pR1, []);
  t = await setoresDe(pR1, [planta1]);
  registrar('nó inativo não se liga de novo', !!t.erro && /setor deve existir/.test(t.erro), t.erro);

  console.log('  auditoria e isolamento');
  await dono();
  const aud = (await q(`select count(*)::int n from ilab.auditoria where tabela = 'perfil_locais'`))[0].n;
  registrar('ligar, desligar e religar ficaram na auditoria', aud >= 5, aud);
  const audP = (await q(`select count(*)::int n from ilab.auditoria where tabela = 'perfis' and acao = 'A'`))[0].n;
  registrar('a mudança de abrangência ficou na auditoria do perfil', audP >= 2, audP);
  await como(B);
  t = await tenta(`select count(*)::int n from ilab.perfil_locais`);
  registrar('a empresa B não vê as ligações da A', !t.erro && t.r.rows[0].n === 0, t.erro);
  t = await setoresDe(pR1, [plantaB]);
  registrar('a empresa B não mexe em perfil da A', !!t.erro, t.erro);
  void X;
}
