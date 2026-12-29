// Testes da migração 31: Configuração da Plataforma (parâmetros por empresa).
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 31: Configuração da Plataforma');
  const j = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  const salvar = (valores, motivo = 'Ajuste de teste', lido = null) =>
    tenta(`select ilab.salvar_parametros(${j(valores)}, '${motivo}', ${lido ? `'${lido}'` : 'null'}) v`);
  const lista = async () => Object.fromEntries((await q('select * from ilab.listar_parametros()')).map((r) => [r.chave, r]));

  await como(A);
  console.log('  leitura');
  let p = await lista();
  registrar('a lista traz os 23 parâmetros do catálogo', Object.keys(p).length === 23, String(Object.keys(p).length));
  registrar('obrigatório sem padrão aparece como não definido', p.prazo_estorno_horas.definido === false && p.prazo_estorno_horas.valor === null);
  registrar('parâmetro com padrão aparece definido pelo padrão', p.dias_aviso_registro_anvisa.definido === true && p.dias_aviso_registro_anvisa.padrao === '90');
  registrar('sem valor próprio não é "diferente do padrão"', p.fefo_exige_justificativa.diferente_do_padrao === false);

  console.log('  gravar');
  let t = await salvar({ prazo_estorno_horas: 24 }, '');
  registrar('sem motivo é recusado', !!t.erro && /motivo/i.test(t.erro), t.erro);
  t = await salvar({ prazo_estorno_horas: 24, limite_divergencia_inventario_pct: '2,5' });
  registrar('grava dois parâmetros juntos', !t.erro && t.r.rows[0].v === 2, t.erro);
  p = await lista();
  registrar('o inteiro foi gravado', p.prazo_estorno_horas.valor === '24' && p.prazo_estorno_horas.definido);
  registrar('o decimal com vírgula foi normalizado', p.limite_divergencia_inventario_pct.valor === '2.5');
  t = await salvar({ prazo_estorno_horas: 24 });
  registrar('gravar o mesmo valor é "Nada mudou"', !!t.erro && /Nada mudou/.test(t.erro), t.erro);
  t = await salvar({ prazo_estorno_horas: 12, margem_remessa_pct: 500 });
  registrar('uma mudança inválida derruba todas (tudo ou nada)', !!t.erro && /faixa/.test(t.erro), t.erro);
  registrar('e a válida não foi gravada', (await lista()).prazo_estorno_horas.valor === '24');
  t = await salvar({ prazo_estorno_horas: 'abc' });
  registrar('texto no lugar de número é recusado', !!t.erro && /inteiro/.test(t.erro), t.erro);
  t = await salvar({ nao_existe: 1 });
  registrar('parâmetro desconhecido é recusado', !!t.erro && /não existe/.test(t.erro), t.erro);
  t = await salvar({});
  registrar('lista vazia é recusada', !!t.erro, t.erro);
  t = await salvar({ uf_padrao: 'XX' });
  registrar('UF inexistente é recusada', !!t.erro && /UF inválida/.test(t.erro), t.erro);
  t = await salvar({ uf_padrao: 'rj', cidade_padrao: ' Rio de Janeiro ' });
  registrar('UF vai para maiúsculas e o texto é aparado', !t.erro && (await lista()).uf_padrao.valor === 'RJ' && (await lista()).cidade_padrao.valor === 'Rio de Janeiro', t.erro);
  t = await salvar({ nome_exibicao: '' });
  registrar('o nome de exibição não pode ficar vazio', !!t.erro && /não pode ficar vazio/.test(t.erro), t.erro);
  t = await salvar({ nome_exibicao: 'x'.repeat(101) });
  registrar('texto maior que o limite é recusado', !!t.erro && /passa de/.test(t.erro), t.erro);
  t = await salvar({ fefo_exige_justificativa: 'talvez' });
  registrar('Sim/Não inválido é recusado', !!t.erro && /Sim ou Não/.test(t.erro), t.erro);

  console.log('  afrouxar o padrão');
  t = await salvar({ fefo_exige_justificativa: false }, 'Fábrica pequena, um lote por vez');
  registrar('afrouxar grava', !t.erro, t.erro);
  p = await lista();
  registrar('e fica marcado como afrouxou e diferente do padrão', p.fefo_exige_justificativa.afrouxou && p.fefo_exige_justificativa.diferente_do_padrao);
  let h = await q(`select * from ilab.historico_do_parametro('fefo_exige_justificativa')`);
  registrar('o histórico guarda antes, depois, motivo e quem', h.length === 1 && h[0].depois === 'false' && h[0].afrouxou === true && h[0].motivo === 'Fábrica pequena, um lote por vez' && h[0].quem === 'Admin A', JSON.stringify(h));
  t = await salvar({ fefo_exige_justificativa: true }, 'Voltou ao padrão');
  registrar('voltar ao rigor grava e desmarca o afrouxou', !t.erro && (await lista()).fefo_exige_justificativa.afrouxou === false, t.erro);
  h = await q(`select * from ilab.historico_do_parametro('fefo_exige_justificativa')`);
  registrar('o histórico tem as duas mudanças, a mais nova primeiro', h.length === 2 && h[0].depois === 'true', JSON.stringify(h));
  t = await salvar({ prazo_estorno_horas: 48 }, 'Política nova');
  registrar('mudar número não marca afrouxou (não há valor rigoroso)', !t.erro && (await lista()).prazo_estorno_horas.afrouxou === false, t.erro);

  console.log('  conflito de edição');
  const lido = (await q(`select now() - interval '1 hour' as v`))[0].v.toISOString();
  t = await salvar({ prazo_estorno_horas: 36 }, 'Conflito', lido);
  registrar('valor mudado depois que a tela abriu é recusado', !!t.erro && /mudou desde que você abriu/.test(t.erro), t.erro);
  const depois = (await q(`select now() + interval '1 hour' as v`))[0].v.toISOString();
  t = await salvar({ prazo_estorno_horas: 36 }, 'Sem conflito', depois);
  registrar('com leitura mais nova, grava', !t.erro, t.erro);

  console.log('  uso pelos módulos');
  t = await tenta(`select ilab.valor_do_parametro('prazo_estorno_horas') v`);
  registrar('o módulo lê o valor da empresa', !t.erro && t.r.rows[0].v === '36', t.erro);
  t = await tenta(`select ilab.valor_do_parametro('dias_aviso_registro_anvisa') v`);
  registrar('sem valor próprio, lê o padrão', !t.erro && t.r.rows[0].v === '90', t.erro);
  t = await tenta(`select ilab.valor_do_parametro('validade_kit_dias') v`);
  registrar('obrigatório não definido é recusado com mensagem clara', !!t.erro && /Defina «Validade padrão de um kit/.test(t.erro), t.erro);
  t = await tenta(`select ilab.valor_do_parametro('nao_existe') v`);
  registrar('chave desconhecida é recusada', !!t.erro, t.erro);
  await salvar({ dias_aviso_registro_anvisa: 10 }, 'Aviso curto');
  await dono();
  await como(A);
  const un = (await q(`select id from ilab.unidades_medida where sigla = 'kg'`))[0].id;
  const mat = await tenta(`select ilab.salvar_material(null, '{"codigo":"CFG-1","descricao":"Medicamento aviso","tipo":"produto_acabado","unidade_id":"${un}"}'::jsonb, jsonb_build_object('registro_anvisa','1234567890','registro_validade',(current_date + 40)::text), null, '')`);
  registrar('prepara um registro que vence em 40 dias', !mat.erro, mat.erro);
  let av = await q('select * from ilab.registros_a_vencer_da_empresa()');
  registrar('com aviso de 10 dias, o registro de 40 dias não aparece', !av.some((r) => r.codigo === 'CFG-1'), String(av.length));
  await salvar({ dias_aviso_registro_anvisa: 60 }, 'Aviso longo');
  av = await q('select * from ilab.registros_a_vencer_da_empresa()');
  registrar('com aviso de 60 dias, aparece', av.some((r) => r.codigo === 'CFG-1'), String(av.length));

  console.log('  exportação');
  t = await tenta('select * from ilab.exportar_parametros()');
  registrar('exporta todos os parâmetros', !t.erro && t.r.rows.length === 23, t.erro);
  const ex = t.r?.rows ?? [];
  registrar('mostra Sim/Não em palavras e a situação', ex.some((r) => r.parametro.startsWith('Exigir justificativa') && r.valor === 'Sim') && ex.some((r) => r.situacao === 'Não definido') && ex.some((r) => r.situacao === 'Diferente do padrão'));
  registrar('a exportação ficou na auditoria', (await q(`select count(*)::int n from ilab.auditoria where tabela = 'parametros_empresa' and acao = 'X'`))[0].n === 1);

  console.log('  acesso e isolamento');
  t = await tenta(`insert into ilab.parametros_empresa (chave, valor) values ('sigla', 'X')`);
  registrar('gravar direto na tabela é recusado', !!t.erro, t.erro);
  t = await tenta(`update ilab.parametros_empresa set valor = '1' where chave = 'prazo_estorno_horas'`);
  registrar('alterar direto na tabela é recusado', !!t.erro, t.erro);
  t = await tenta(`update ilab.parametros_catalogo set padrao = '1'`);
  registrar('ninguém altera o catálogo pela API', !!t.erro, t.erro);
  await como(C);
  t = await tenta('select * from ilab.listar_parametros()');
  registrar('quem não tem a função não vê a configuração', !!t.erro && /Sem permissão/.test(t.erro), t.erro);
  t = await salvar({ sigla: 'ZZ' });
  registrar('quem não tem a função não grava', !!t.erro && /Sem permissão/.test(t.erro), t.erro);
  await como(X);
  t = await tenta('select * from ilab.exportar_parametros()');
  registrar('quem não tem a função não exporta', !!t.erro, t.erro);
  await como(B);
  p = await lista();
  registrar('a empresa B não vê os valores da A', p.prazo_estorno_horas.valor === null && p.fefo_exige_justificativa.valor === null);
  t = await tenta(`select count(*)::int n from ilab.parametros_empresa where chave = 'prazo_estorno_horas'`);
  registrar('nem pela tabela (RLS)', t.r.rows[0].n === 0);
  t = await salvar({ prazo_estorno_horas: 7 }, 'B grava o seu');
  registrar('B grava o seu valor sem mexer no de A', !t.erro, t.erro);
  await como(A);
  registrar('o valor de A continua o mesmo', (await lista()).prazo_estorno_horas.valor === '36');

  console.log('  catálogo');
  await dono();
  t = await tenta(`insert into ilab.parametros_catalogo (chave, aba, grupo, rotulo, ajuda, tipo, obrigatorio, padrao, ordem) values ('quebra_regra', 'estoque', 'x', 'x', 'x', 'inteiro', true, '5', 999)`);
  registrar('obrigatório com padrão inventado é recusado pelo banco', !!t.erro, t.erro);
  t = await tenta(`delete from ilab.auditoria where tabela = 'parametros_empresa'`);
  registrar('a auditoria da configuração não se apaga', !!t.erro, t.erro);
}
