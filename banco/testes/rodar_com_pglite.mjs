// Testa a migração base num PostgreSQL de teste (PGlite), sem tocar no Supabase.
// Uso: na pasta banco/testes: npm install @electric-sql/pglite && node rodar_com_pglite.mjs
// Simula só o que o Supabase fornece (papéis anon/authenticated, tabela auth.users e auth.uid()).
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const aqui = dirname(fileURLToPath(import.meta.url));
import { readdirSync } from 'node:fs';
const pasta = join(aqui, '..', 'migracoes');
const migracao = readdirSync(pasta).filter((f) => f.endsWith('.sql')).sort().map((f) => readFileSync(join(pasta, f), 'utf8')).join('\n');
const db = new PGlite();

await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin; create role authenticator nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, encrypted_password text);
  create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid);
  create table auth.mfa_factors (id uuid primary key default gen_random_uuid(), user_id uuid, status text);
  create schema extensions;
  create function extensions.crypt(senha text, hash text) returns text language sql immutable as $$ select 'h:' || senha $$;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  grant usage on schema auth to anon, authenticated;
  
`);
await db.exec(migracao);

let ok = 0, falhas = 0;
const registrar = (nome, passou, detalhe = '') => {
  if (passou) { ok++; console.log('  ok     ' + nome); }
  else { falhas++; console.log('  FALHOU ' + nome + (detalhe ? ' -> ' + detalhe : '')); }
};
const como = async (uuid, aal = 'aal1') => {
  await db.exec('reset role');
  await db.exec(`select set_config('request.jwt.claims', '{"aal":"${aal}"}', false)`);
  if (uuid === 'anon') { await db.exec("select set_config('request.jwt.claim.sub', '', false); set role anon"); return; }
  await db.exec(`select set_config('request.jwt.claim.sub', '${uuid}', false); set role authenticated`);
};
const tenta = async (sql) => { try { const r = await db.query(sql); return { r }; } catch (e) { return { erro: e.message }; } };
const dono = async () => { await db.exec('reset role'); };
const n = async (sql) => (await db.query(sql)).rows[0].n;

const A = '00000000-0000-0000-0000-0000000000a1';   // administrador da empresa A
const B = '00000000-0000-0000-0000-0000000000b1';   // administrador da empresa B
const C = '00000000-0000-0000-0000-0000000000c1';   // só consulta, empresa A
const X = '00000000-0000-0000-0000-0000000000d1';   // sem perfil, empresa A
const PERFIL_C = '00000000-0000-0000-0000-00000000c0f1';

console.log('Preparação');
await db.exec(`insert into auth.users values ('${A}','a@a.com'),('${B}','b@b.com'),('${C}','c@a.com'),('${X}','x@a.com')`);
const eA = (await db.query(`select ilab_interno.criar_empresa('EMP-A','Empresa A','${A}','Admin A','a@a.com') id`)).rows[0].id;
const eB = (await db.query(`select ilab_interno.criar_empresa('EMP-B','Empresa B','${B}','Admin B','b@b.com') id`)).rows[0].id;
await db.exec(`
  insert into ilab.usuarios (id, empresa_id, nome, email) values ('${C}','${eA}','Consulta A','c@a.com'),('${X}','${eA}','Sem perfil A','x@a.com');
  insert into ilab.perfis (id, empresa_id, nome) values ('${PERFIL_C}','${eA}','Consulta');
  insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar) values ('${PERFIL_C}','cadastros.unidades_medida', true);
  insert into ilab.usuario_perfis values ('${C}','${PERFIL_C}');
`);

console.log('Isolamento por empresa');
await como(A);
registrar('administrador A vê só as unidades da empresa A (6)', await n('select count(*)::int n from ilab.unidades_medida') === 6);
registrar('administrador A vê só a própria empresa', await n('select count(*)::int n from ilab.empresas') === 1);
let t = await tenta(`insert into ilab.unidades_medida (empresa_id, sigla, nome, grandeza) values ('${eB}','cx','Caixa','unidade')`);
registrar('A não consegue gravar na empresa B', !!t.erro);
t = await tenta(`insert into ilab.unidades_medida (sigla, nome, grandeza) values ('cx','Caixa','unidade')`);
registrar('A grava sem informar a empresa (preenchida pelo banco)', !t.erro, t.erro);
await como(B);
registrar('administrador B vê só as unidades da empresa B (6)', await n('select count(*)::int n from ilab.unidades_medida') === 6);
t = await tenta(`insert into ilab.unidades_medida (sigla, nome, grandeza) values ('cx','Caixa','unidade')`);
registrar('B pode ter a mesma sigla que A (empresas diferentes)', !t.erro, t.erro);
t = await tenta(`insert into ilab.unidades_medida (sigla, nome, grandeza) values ('cx','Caixa 2','unidade')`);
registrar('B não repete a sigla dentro da própria empresa', !!t.erro);

console.log('Permissão por função e ação');
await como(C);
registrar('perfil só de consulta lê unidades (7)', await n('select count(*)::int n from ilab.unidades_medida') === 7);
t = await tenta(`insert into ilab.unidades_medida (sigla, nome, grandeza) values ('t','Tonelada','massa')`);
registrar('perfil só de consulta não inclui', !!t.erro);
t = await tenta(`update ilab.unidades_medida set nome = 'x' where sigla = 'kg'`);
registrar('perfil só de consulta não altera (nenhuma linha)', !t.erro && t.r.affectedRows === 0);
registrar('perfil só de consulta não lê materiais', await n('select count(*)::int n from ilab.materiais') === 0);
registrar('perfil só de consulta não lê a auditoria', await n('select count(*)::int n from ilab.auditoria') === 0);
registrar('minhas_permissoes devolve a permissão do perfil', (await db.query('select * from ilab.minhas_permissoes()')).rows.length === 1);
await como(X);
registrar('usuário sem perfil lê o próprio cadastro', await n('select count(*)::int n from ilab.usuarios') === 1);
registrar('usuário sem perfil não lê unidades', await n('select count(*)::int n from ilab.unidades_medida') === 0);
await como('anon');
t = await tenta('select count(*)::int n from ilab.unidades_medida');
registrar('visitante sem login não lê nada', !!t.erro || t.r.rows[0].n === 0, t.erro);

console.log('Integridade entre empresas e cadastros');
await dono();
const uB = (await db.query(`select id from ilab.unidades_medida where empresa_id='${eB}' and sigla='kg'`)).rows[0].id;
await como(A);
t = await tenta(`insert into ilab.materiais (codigo, descricao, tipo, unidade_id) values ('M1','Lactose','excipiente','${uB}')`);
registrar('material não usa unidade de outra empresa', !!t.erro);
const uA = (await db.query(`select id from ilab.unidades_medida where sigla='kg'`)).rows[0].id;
t = await tenta(`insert into ilab.materiais (codigo, descricao, tipo, unidade_id) values ('M1','Lactose','excipiente','${uA}')`);
registrar('material com unidade da própria empresa grava', !t.erro, t.erro);
t = await tenta(`insert into ilab.pessoas_juridicas (cnpj, razao_social, tipos) values ('123','Fornecedor','{fornecedor}')`);
registrar('CNPJ inválido é recusado', !!t.erro);
t = await tenta(`insert into ilab.pessoas_juridicas (cnpj, razao_social, tipos) values ('11222333000181','Fornecedor T','{fornecedor,fabricante}')`);
registrar('pessoa jurídica válida grava', !t.erro, t.erro);
t = await tenta(`update ilab.unidades_medida set empresa_id = '${eB}' where sigla = 'kg'`);
registrar('empresa de um registro não muda', !!t.erro);
t = await tenta(`delete from ilab.unidades_medida where sigla = 'cx'`);
registrar('cadastros não têm exclusão física', !!t.erro);

console.log('Trilha de auditoria');
await como(A);
t = await tenta(`select ilab.alterar_cadastro('unidades_medida', (select id from ilab.unidades_medida where sigla = 'kg'), '{"nome": "Quilograma (kg)"}'::jsonb, 'Padronização do nome da unidade')`);
registrar('alteração de cadastro grava (agora pela função, com motivo)', !t.erro, t.erro);
const aud = (await db.query(`select acao, antes->>'nome' antes, depois->>'nome' depois, usuario_id from ilab.auditoria where tabela='unidades_medida' and acao='A' order by id desc limit 1`)).rows[0];
registrar('auditoria guarda valor anterior, novo e autor', !!aud && aud.antes === 'Quilograma' && aud.depois === 'Quilograma (kg)' && aud.usuario_id === A, JSON.stringify(aud));
registrar('administrador A lê só a auditoria da própria empresa',
  await n('select count(*)::int n from ilab.auditoria') > 0 && await n(`select count(*)::int n from ilab.auditoria where empresa_id <> '${eA}'`) === 0);
t = await tenta(`update ilab.auditoria set motivo = 'x'`);
registrar('auditoria não aceita alteração pela API', !!t.erro);
t = await tenta(`delete from ilab.auditoria`);
registrar('auditoria não aceita exclusão pela API', !!t.erro);
await dono();
t = await tenta(`update ilab.auditoria set motivo = 'x'`);
registrar('nem o dono do banco altera a auditoria', !!t.erro);
t = await tenta(`delete from ilab.auditoria`);
registrar('nem o dono do banco apaga a auditoria', !!t.erro);
t = await tenta(`truncate ilab.auditoria`);
registrar('nem o dono do banco esvazia a auditoria', !!t.erro);
await db.exec(`set ilab.motivo = 'Correção de sigla'`);
await db.exec(`update ilab.unidades_medida set nome = 'Quilograma' where sigla = 'kg' and empresa_id = '${eA}'`);
registrar('motivo da alteração vai para a auditoria quando informado',
  (await db.query(`select motivo from ilab.auditoria where tabela='unidades_medida' order by id desc limit 1`)).rows[0].motivo === 'Correção de sigla');

console.log('Primeira empresa');
t = await tenta(`select ilab_interno.criar_empresa('EMP-A','Duplicada','${A}','x','x@x.com')`);
registrar('empresa com código repetido é recusada', !!t.erro);

const { rodar } = await import('./testes_login_seguranca.mjs');
await rodar({ db, registrar, como, tenta, dono, n, A, B, X, eA, eB });

const m4 = await import('./testes_criar_empresa.mjs');
await m4.rodar({ db, registrar, como, tenta, dono });
const m5 = await import('./testes_inativar_cadastro.mjs');
await m5.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m6 = await import('./testes_inatividade_servidor.mjs');
await m6.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m7 = await import('./testes_regras_no_banco.mjs');
await m7.rodar({ db, registrar, como, tenta, dono, eA });
const m8 = await import('./testes_proximo_passo_sem_empresa.mjs');
await m8.rodar({ db, registrar, como, tenta, dono, eA });
const m9 = await import('./testes_situacao_tres_valores.mjs');
await m9.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m10 = await import('./testes_motivo_na_alteracao.mjs');
await m10.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m11 = await import('./testes_governanca_acesso.mjs');
await m11.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m12 = await import('./testes_governanca_organizacional.mjs');
await m12.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m13 = await import('./testes_conta_de_usuario.mjs');
await m13.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m14 = await import('./testes_setor_e_novo_login.mjs');
await m14.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m15 = await import('./testes_base_conhecimento.mjs');
await m15.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m16 = await import('./testes_kb_importacao.mjs');
await m16.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m17 = await import('./testes_kb_busca.mjs');
await m17.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m18 = await import('./testes_kb_regras.mjs');
await m18.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m19 = await import('./testes_kb_imagens_e_modulo.mjs');
await m19.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m20 = await import('./testes_profissional_completo.mjs');
await m20.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const mExp = await import('./testes_exportar_profissionais.mjs');
await mExp.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });
const m23 = await import('./testes_kb_ia_perguntar.mjs');
await m23.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });

const m24 = await import('./testes_material_cadastro_unico.mjs');
await m24.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });

const m25 = await import('./testes_avaliacao_do_cliente.mjs');
await m25.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });

const m27 = await import('./testes_pessoas_juridicas.mjs');
await m27.rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB });

const m28 = await import('./testes_condicoes_e_conversoes.mjs');
await m28.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });

const m29 = await import('./testes_almoxarifados_enderecos.mjs');
await m29.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });

const m30 = await import('./testes_salvar_material.mjs');
await m30.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });

const m31 = await import('./testes_configuracao.mjs');
await m31.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });

const m32 = await import('./testes_notificacoes.mjs');
await m32.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });

const m33 = await import('./testes_lote.mjs');
await m33.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });

const m34 = await import('./testes_qualificacao_fornecedor.mjs');
await m34.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });

const m35 = await import('./testes_checklist_inspecao.mjs');
await m35.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });

const m36 = await import('./testes_recebimento.mjs');
await m36.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });

const m37 = await import('./testes_ficha_lote.mjs');
await m37.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });

const m38 = await import('./testes_entrada_etiquetas.mjs');
await m38.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });

const m39 = await import('./testes_amostras.mjs');
await m39.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m40 = await import('./testes_regras.mjs');
await m40.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m41 = await import('./testes_amostragem.mjs');
await m41.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m42 = await import('./testes_listas.mjs');
await m42.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m43 = await import('./testes_ambientes.mjs');
await m43.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m44 = await import('./testes_bens.mjs');
await m44.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m45 = await import('./testes_plano_contas.mjs');
await m45.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m46 = await import('./testes_perfil_setor.mjs');
await m46.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m47 = await import('./testes_filial_unidade.mjs');
await m47.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m48 = await import('./testes_saldo_movimentacao.mjs');
await m48.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m49 = await import('./testes_solicitacao_separacao.mjs');
await m49.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m50 = await import('./testes_devolucao.mjs');
await m50.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m51 = await import('./testes_reanalise.mjs');
await m51.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m52 = await import('./testes_inventario.mjs');
await m52.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m53 = await import('./testes_remessa.mjs');
await m53.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m54 = await import('./testes_pesagem.mjs');
await m54.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m55 = await import('./testes_composicao.mjs');
await m55.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m56 = await import('./testes_analise.mjs');
await m56.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m57 = await import('./testes_laudo.mjs');
await m57.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });

const m58 = await import('./testes_grupos_almoxarifado.mjs');
await m58.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m59 = await import('./testes_painel_assinado.mjs');
await m59.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m62 = await import('./testes_estabilidade.mjs');
await m62.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m63 = await import('./testes_produto_medicamento.mjs');
await m63.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m64 = await import('./testes_formula_concentracao.mjs');
await m64.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m65 = await import('./testes_produto_item.mjs');
await m65.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m66 = await import('./testes_produto_duplicar.mjs');
await m66.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m67 = await import('./testes_formula_perda_excesso.mjs');
await m67.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m68 = await import('./testes_produto_com_estrutura.mjs');
await m68.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m69 = await import('./testes_teor_do_lote.mjs');
await m69.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
const m70 = await import('./testes_cliente_do_local.mjs');
await m70.rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB });
console.log(`\n${ok} testes passaram, ${falhas} falharam.`);
process.exit(falhas ? 1 : 0);
