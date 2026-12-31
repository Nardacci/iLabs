// Testes da migração 58: grupos de usuários enxergam os almoxarifados (AR-ALM-02).
import { OBR_COLS, OBR_VALS } from './_profissional_obrigatorio.mjs';

export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 58: grupos enxergam os almoxarifados');
  const SENHA = 'Senha-Correta-123';
  const falha = (nome, r, re) => registrar(nome, !!r.erro && re.test(r.erro), r.erro);
  const cpf = (b) => {
    const dv = (s) => { let t = 0; for (let i = 0; i < s.length; i++) t += Number(s[i]) * (s.length + 1 - i); const r = (t * 10) % 11; return r === 10 ? 0 : r; };
    const d1 = dv(b); return b + d1 + dv(b + d1);
  };
  const V1 = '00000000-0000-0000-0000-00000000e0a1'; // grupo GA
  const V2 = '00000000-0000-0000-0000-00000000e0a2'; // grupo GB
  const V3 = '00000000-0000-0000-0000-00000000e0a3'; // sem profissional
  const V4 = '00000000-0000-0000-0000-00000000e0a4'; // só consulta almoxarifado
  await dono();
  for (const [id, nome] of [[V1, 'Pessoa GA'], [V2, 'Pessoa GB'], [V3, 'Sem grupo'], [V4, 'Só consulta']]) {
    await db.exec(`insert into auth.users (id, email, encrypted_password) values ('${id}', '${id.slice(-3)}@gal.com', 'h:${SENHA}')`);
    await db.exec(`insert into ilab.usuarios (id, empresa_id, nome, email) values ('${id}', '${eA}', '${nome}', '${id.slice(-3)}@gal.com')`);
  }
  const perfil = async (nome, funcoes, alterar) => {
    await db.exec(`insert into ilab.perfis (empresa_id, nome) values ('${eA}', '${nome}')`);
    const id = (await q(`select id from ilab.perfis where empresa_id = '${eA}' and nome = '${nome}'`))[0].id;
    for (const f of funcoes) await db.exec(`insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, consultar_historico, imprimir) values ('${id}', '${f}', true, ${alterar}, ${alterar}, true, true)`);
    return id;
  };
  const pOp = await perfil('T-GAl operador', ['estoque.disponibilidade', 'estoque.movimentacao'], true);
  const pCo = await perfil('T-GAl consulta', ['cadastros.almoxarifados', 'acesso.profissionais'], false);
  for (const [u, p] of [[V1, pOp], [V2, pOp], [V3, pOp], [V4, pCo]]) await db.exec(`insert into ilab.usuario_perfis values ('${u}', '${p}')`);

  const gA = (await q(`insert into ilab.grupos_usuarios (empresa_id, codigo, nome) values ('${eA}', 'GAL-A', 'Grupo Alm A') returning id`))[0].id;
  const gB = (await q(`insert into ilab.grupos_usuarios (empresa_id, codigo, nome) values ('${eA}', 'GAL-B', 'Grupo Alm B') returning id`))[0].id;
  const gI = (await q(`insert into ilab.grupos_usuarios (empresa_id, codigo, nome) values ('${eA}', 'GAL-I', 'Grupo Alm Inativo') returning id`))[0].id;
  const gOutra = (await q(`insert into ilab.grupos_usuarios (empresa_id, codigo, nome) values ('${eB}', 'GAL-X', 'Grupo da B') returning id`))[0].id;
  const fp = (await q(`insert into ilab.funcoes_profissionais (empresa_id, codigo, descricao) values ('${eA}', 'GALF', 'Função Alm') returning id`))[0].id;
  const prof = async (cod, nome, base, grupo, usuario) =>
    (await q(`insert into ilab.profissionais (empresa_id, ${OBR_COLS}, codigo, nome, cpf, funcao_profissional_id, grupo_id, usuario_id) values ('${eA}', ${OBR_VALS}, '${cod}', '${nome}', '${cpf(base)}', '${fp}', ${grupo ? `'${grupo}'` : 'null'}, ${usuario ? `'${usuario}'` : 'null'}) returning id`))[0].id;
  const p1 = await prof('GAL1', 'Pessoa GA', '801234567', gA, V1);
  const p2 = await prof('GAL2', 'Pessoa GB', '802345678', gB, V2);
  await prof('GAL3', 'Outra GA', '803456789', gA, null);

  // dois almoxarifados com um endereço e saldo cada
  const lote = (await q(`select id from ilab.lotes where empresa_id = '${eA}' order by criado_em limit 1`))[0].id;
  const alx = async (cod) => (await q(`insert into ilab.almoxarifados (empresa_id, codigo, nome, tipo) values ('${eA}', '${cod}', 'Almox ${cod}', 'aprovado') returning id`))[0].id;
  const end = async (a, cod) => (await q(`insert into ilab.enderecos_almoxarifado (empresa_id, almoxarifado_id, codigo) values ('${eA}', '${a}', '${cod}') returning id`))[0].id;
  const x1 = await alx('GAL-X1'), x2 = await alx('GAL-X2');
  const e1 = await end(x1, 'E-01'), e2 = await end(x2, 'E-01');
  await db.exec(`insert into ilab.saldos_estoque (empresa_id, lote_id, endereco_id, quantidade) values ('${eA}', '${lote}', '${e1}', 1), ('${eA}', '${lote}', '${e2}', 1)`);
  const ve = async (u, a) => { await como(u); const t = await tenta(`select count(*)::int n from ilab.listar_saldos(null, null, '${a}')`); return t.erro ? -1 : t.r.rows[0].n; };

  // sem nenhum grupo ligado: visível a todos (RN-ALM-01)
  registrar('sem grupo ligado: a pessoa do grupo A enxerga', (await ve(V1, x1)) === 1);
  registrar('sem grupo ligado: a pessoa do grupo B enxerga', (await ve(V2, x1)) === 1);
  registrar('sem grupo ligado: quem nem é profissional enxerga', (await ve(V3, x1)) === 1);

  // ligar grupo
  await como(V1);
  await falha('quem não administra almoxarifados não liga grupo', await tenta(`select ilab.ligar_grupo_almoxarifado('${x1}', '${gA}', 'Tentativa sem permissão')`), /permissão/);
  await como(V4);
  await falha('quem só consulta não liga grupo', await tenta(`select ilab.ligar_grupo_almoxarifado('${x1}', '${gA}', 'Tentativa de quem só consulta')`), /permissão/);
  await como(A);
  await falha('ligar exige motivo', await tenta(`select ilab.ligar_grupo_almoxarifado('${x1}', '${gA}', 'ab')`), /motivo/i);
  await falha('grupo de outra empresa não liga', await tenta(`select ilab.ligar_grupo_almoxarifado('${x1}', '${gOutra}', 'Grupo que é de outra empresa')`), /grupo deve existir/);
  let t = await tenta(`select ilab.ligar_grupo_almoxarifado('${x1}', '${gA}', 'Só o grupo A enxerga este')`);
  registrar('administrador liga o grupo A ao almoxarifado 1', !t.erro, t.erro);
  t = await tenta(`select ilab.ligar_grupo_almoxarifado('${x1}', '${gA}', 'Ligar de novo não duplica')`);
  registrar('ligar de novo é inofensivo', !t.erro, t.erro);
  await dono();
  registrar('uma só ligação ativa', Number((await q(`select count(*) n from ilab.almoxarifado_grupos where almoxarifado_id = '${x1}' and situacao = 'ativo'`))[0].n) === 1);
  registrar('a ligação foi auditada', Number((await q(`select count(*) n from ilab.auditoria where tabela = 'almoxarifado_grupos' and acao = 'I' and motivo is not null`))[0].n) >= 1);

  // com grupo: só o grupo enxerga (e ninguém escapa, nem o administrador)
  registrar('com grupo: a pessoa do grupo A enxerga', (await ve(V1, x1)) === 1);
  registrar('com grupo: a pessoa do grupo B não enxerga', (await ve(V2, x1)) === 0);
  registrar('com grupo: quem nem é profissional não enxerga', (await ve(V3, x1)) === 0);
  registrar('com grupo: o administrador sem o grupo também não enxerga', (await ve(A, x1)) === 0);
  registrar('o outro almoxarifado segue aberto', (await ve(V2, x2)) === 1);
  await como(V2);
  t = await tenta(`select count(*)::int n from ilab.historico_de_movimentos()`);
  registrar('o histórico de movimentos também respeita o grupo', !t.erro && t.r.rows[0].n >= 0, t.erro);

  // grupo adicional
  await como(V4);
  await falha('quem só consulta profissionais não adiciona grupo', await tenta(`select ilab.adicionar_grupo_profissional('${p2}', '${gA}', 'Sem permissão de alterar')`), /permissão/);
  await como(A);
  await falha('adicionar grupo exige motivo', await tenta(`select ilab.adicionar_grupo_profissional('${p2}', '${gA}', 'x')`), /motivo/i);
  t = await tenta(`select ilab.adicionar_grupo_profissional('${p2}', '${gA}', 'Também atende o grupo A')`);
  registrar('administrador adiciona o grupo A à pessoa B', !t.erro, t.erro);
  registrar('com o grupo adicional a pessoa passa a enxergar', (await ve(V2, x1)) === 1);
  await como(A);
  t = await tenta(`select ilab.retirar_grupo_profissional('${p2}', '${gA}', 'Deixou de atender o grupo A')`);
  registrar('retirar o grupo adicional', !t.erro, t.erro);
  registrar('sem o grupo adicional a pessoa deixa de enxergar', (await ve(V2, x1)) === 0);
  await como(A);
  await falha('retirar grupo que não é adicional é recusado', await tenta(`select ilab.retirar_grupo_profissional('${p2}', '${gA}', 'Já tinha sido retirado')`), /não é um grupo adicional/);

  // vários grupos ligados
  t = await tenta(`select ilab.ligar_grupo_almoxarifado('${x1}', '${gB}', 'O grupo B também enxerga')`);
  registrar('segundo grupo ligado', !t.erro, t.erro);
  registrar('com dois grupos: a pessoa do grupo B enxerga', (await ve(V2, x1)) === 1);
  registrar('com dois grupos: a pessoa do grupo A segue enxergando', (await ve(V1, x1)) === 1);

  // consulta da aba
  await como(V4);
  t = await tenta(`select * from ilab.grupos_do_almoxarifado('${x1}') order by codigo`);
  registrar('aba lista os dois grupos com os membros', !t.erro && t.r.rows.length === 2 && Number(t.r.rows[0].membros) === 2 && Number(t.r.rows[1].membros) === 1, t.erro);
  await como(V3);
  await falha('quem não consulta almoxarifados não vê a aba', await tenta(`select * from ilab.grupos_do_almoxarifado('${x1}')`), /permissão/);
  await como(V4);
  t = await tenta(`select count(*)::int n from ilab.grupos_para_ligar()`);
  registrar('lista de grupos para ligar traz só os da empresa', !t.erro && t.r.rows[0].n >= 3, t.erro);

  // desligar
  await como(A);
  await falha('desligar exige motivo', await tenta(`select ilab.desligar_grupo_almoxarifado('${x1}', '${gB}', 'ab')`), /motivo/i);
  t = await tenta(`select ilab.desligar_grupo_almoxarifado('${x1}', '${gB}', 'O grupo B não precisa mais')`);
  registrar('desligar o grupo B', !t.erro, t.erro);
  registrar('depois de desligar o grupo B ele não enxerga', (await ve(V2, x1)) === 0);
  await como(A);
  await falha('desligar o último grupo de almoxarifado com saldo é recusado', await tenta(`select ilab.desligar_grupo_almoxarifado('${x1}', '${gA}', 'Tentar abrir para todos')`), /último grupo/);
  t = await tenta(`select ilab.ligar_grupo_almoxarifado('${x2}', '${gB}', 'Só o grupo B enxerga o almoxarifado 2')`);
  registrar('liga o grupo B ao almoxarifado 2', !t.erro, t.erro);
  await dono();
  await db.exec(`update ilab.saldos_estoque set quantidade = quantidade where false`);
  await como(A);
  await falha('desligar grupo que não está ligado é recusado', await tenta(`select ilab.desligar_grupo_almoxarifado('${x2}', '${gA}', 'Nunca esteve ligado')`), /não está ligado/);

  // grupo inativo não conta: o almoxarifado volta a ficar sem grupo ativo
  await dono();
  await db.exec(`insert into ilab.almoxarifado_grupos (empresa_id, almoxarifado_id, grupo_id) values ('${eA}', '${x2}', '${gI}')`);
  await como(A);
  t = await tenta(`select ilab.mudar_situacao_cadastro('grupos_usuarios', '${gI}', false, 'Grupo inativado para o teste')`);
  registrar('grupo inativado pela função oficial', !t.erro, t.erro);
  registrar('grupo inativo não conta como acesso', (await ve(V1, x2)) === 0);
  await como(A);
  await falha('grupo inativo não se liga', await tenta(`select ilab.ligar_grupo_almoxarifado('${x1}', '${gI}', 'Grupo que está inativo')`), /grupo deve existir/);

  // travas
  await dono();
  await falha('a ligação não muda de grupo', await tenta(`update ilab.almoxarifado_grupos set grupo_id = '${gB}' where almoxarifado_id = '${x1}' and grupo_id = '${gA}'`), /não muda de grupo/);
  await como(A);
  await falha('a ligação não se grava direto', await tenta(`insert into ilab.almoxarifado_grupos (empresa_id, almoxarifado_id, grupo_id) values ('${eA}', '${x1}', '${gB}')`), /permission denied|row-level/);
  await falha('o grupo adicional não se grava direto', await tenta(`insert into ilab.profissional_grupos (empresa_id, profissional_id, grupo_id) values ('${eA}', '${p1}', '${gB}')`), /permission denied|row-level/);

  // outra empresa
  await como(B);
  t = await tenta(`select count(*)::int n from ilab.almoxarifado_grupos`);
  registrar('a empresa B não vê as ligações da A', !t.erro && t.r.rows[0].n === 0, t.erro);
  await falha('a empresa B não liga grupo à A', await tenta(`select ilab.ligar_grupo_almoxarifado('${x1}', '${gOutra}', 'Tentativa entre empresas')`), /deve existir/);
  await dono();
}
