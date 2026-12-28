// Testes da migração 30: gravação do material "tudo ou nada" e exportações de Material e Classificação do material.
export async function rodar({ db, registrar, como, tenta, dono, A, B, C, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 30: salvar material (tudo ou nada) e exportações');
  const j = (v) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  const un = async (sigla) => (await q(`select id from ilab.unidades_medida where sigla = '${sigla}'`))[0].id;
  const salvar = async (id, dados, ext, forn, motivo = '') => {
    const r = await tenta(`select ilab.salvar_material(${id ? `'${id}'` : 'null'}, ${j(dados)}, ${ext ? j(ext) : 'null'}, ${forn ? j(forn) : 'null'}, '${motivo}') v`);
    return { ...r, id: r.r?.rows[0]?.v };
  };
  const contar = async (tabela, where = 'true') => (await q(`select count(*)::int n from ilab.${tabela} where ${where}`))[0].n;

  await como(A);
  const kg = await un('kg');
  const base = (codigo, descricao, tipo, extra = {}) => ({ codigo, descricao, tipo, unidade_id: kg, ...extra });

  console.log('  criar');
  let t = await salvar(null, base('S-EXC', 'Lactose salvar', 'excipiente'));
  registrar('grava o excipiente só com o núcleo', !t.erro && t.id, t.erro);
  const exc = t.id;
  t = await salvar(null, base('S-ATV', 'Ativo sem DCB', 'insumo_ativo'));
  registrar('insumo ativo sem DCB é recusado', !!t.erro && /DCB/.test(t.erro), t.erro);
  registrar('e nada fica gravado do material recusado', (await contar('materiais', `codigo = 'S-ATV'`)) === 0);
  t = await salvar(null, base('S-ATV', 'Ativo com DCB', 'insumo_ativo'), { dcb: 'Dipirona', importado: true });
  registrar('grava o insumo ativo com a DCB', !t.erro, t.erro);
  const atv = t.id;
  registrar('a extensão do insumo foi gravada junto', (await contar('materiais_insumo', `material_id = '${atv}'`)) === 1);
  t = await salvar(null, base('S-MED', 'Medicamento sem dados', 'produto_acabado'));
  registrar('produto acabado sem os dados de medicamento é recusado', !!t.erro && /medicamento/.test(t.erro), t.erro);
  t = await salvar(null, base('S-MED', 'Medicamento vencido', 'produto_acabado'), { registro_anvisa: '1234567890', registro_validade: '2020-01-01' });
  registrar('registro ANVISA vencido é recusado e nada fica gravado', !!t.erro && /vencido/.test(t.erro) && (await contar('materiais', `codigo = 'S-MED'`)) === 0, t.erro);
  t = await salvar(null, base('S-MED', 'Medicamento válido', 'produto_acabado'), { registro_anvisa: '1234567890', registro_validade: '2099-01-01', gtin: '7891000100103' });
  registrar('grava o medicamento com registro válido e GTIN', !t.erro, t.erro);
  const med = t.id;
  t = await salvar(null, base('S-MED2', 'Medicamento GTIN ruim', 'produto_acabado'), { notificacao_simplificada: true, gtin: '7891000100104' });
  registrar('GTIN com dígito errado é recusado e nada fica gravado', !!t.erro && (await contar('materiais', `codigo = 'S-MED2'`)) === 0, t.erro);
  t = await salvar(null, base('S-MED3', 'Notificado', 'produto_acabado'), { notificacao_simplificada: true });
  registrar('notificação simplificada dispensa o registro', !t.erro, t.erro);
  t = await salvar(null, base('S-EMB', 'Embalagem sem dados', 'embalagem_primaria'));
  registrar('embalagem sem acondicionamento nem apresentação é recusada', !!t.erro && /acondicionamento/.test(t.erro), t.erro);
  t = await salvar(null, base('S-EMB', 'Frasco âmbar', 'embalagem_primaria'), { acondicionamento: 'Frasco', apresentacao: '100 mL' });
  registrar('grava a embalagem', !t.erro, t.erro);
  t = await salvar(null, base('S-APO', 'Detergente', 'material_apoio'), { dcb: 'x' });
  registrar('dados complementares num tipo que não tem são recusados', !!t.erro && /não tem dados complementares/.test(t.erro), t.erro);
  t = await salvar(null, base('S-EXC', 'Outra', 'excipiente'));
  registrar('código repetido é recusado com mensagem clara', !!t.erro && /Já existe um material/.test(t.erro), t.erro);
  t = await salvar(null, base('S-EXC9', 'lactose SALVAR', 'excipiente'));
  registrar('descrição repetida (outra caixa) é recusada', !!t.erro && /Já existe um material/.test(t.erro), t.erro);
  t = await salvar(null, { ...base('S-X', 'Campo proibido', 'excipiente'), situacao: 'inativo' });
  registrar('campo fora da lista é recusado', !!t.erro && /não pode ser gravado/.test(t.erro), t.erro);
  t = await salvar(null, { ...base('S-Y', 'Estoque trocado', 'excipiente'), estoque_minimo: 10, estoque_maximo: 5 });
  registrar('estoque mínimo maior que o máximo é recusado', !!t.erro, t.erro);

  console.log('  fornecedores');
  const forn = (await q(`select id from ilab.pessoas_juridicas where 'fornecedor' = any (tipos) limit 1`))[0]?.id
    ?? (await tenta(`insert into ilab.pessoas_juridicas (cnpj, razao_social, tipos) values ('45997418000153', 'Alfa Química', '{fornecedor}') returning id`)).r.rows[0].id;
  const cli = (await tenta(`insert into ilab.pessoas_juridicas (cnpj, razao_social, tipos) values ('11444777000161', 'Só Cliente SA', '{cliente}') returning id`)).r?.rows[0]?.id;
  t = await salvar(null, base('S-F1', 'Com fornecedor', 'excipiente'), null, [{ pessoa_juridica_id: forn, papel: 'fornecedor', codigo_no_fornecedor: 'ALF-1' }]);
  registrar('grava o material com o fornecedor junto', !t.erro, t.erro);
  const f1 = t.id;
  t = await salvar(null, base('S-F2', 'Fornecedor errado', 'excipiente'), null, [{ pessoa_juridica_id: cli, papel: 'fornecedor' }]);
  registrar('fornecedor sem o papel é recusado e o material não fica gravado', !!t.erro && /não está cadastrada como/.test(t.erro) && (await contar('materiais', `codigo = 'S-F2'`)) === 0, t.erro);

  console.log('  alterar');
  t = await salvar(f1, { descricao: 'Com fornecedor 2' }, null, null, '');
  registrar('alterar sem motivo é recusado', !!t.erro, t.erro);
  t = await salvar(f1, {}, null, null, 'Nada a mudar aqui');
  registrar('alterar sem mudar nada é recusado ("Nada mudou")', !!t.erro && /Nada mudou/.test(t.erro), t.erro);
  t = await salvar(f1, { descricao: 'Com fornecedor 2', refrigerado: true }, null, null, 'Ajuste da descrição e da refrigeração');
  registrar('alterar com motivo grava', !t.erro, t.erro);
  const aud = await q(`select count(*)::int n from ilab.auditoria where tabela = 'materiais' and registro_id = '${f1}' and acao = 'A' and motivo = 'Ajuste da descrição e da refrigeração'`);
  registrar('o motivo e a alteração ficam na auditoria', aud[0].n >= 1, JSON.stringify(aud));
  t = await salvar(f1, {}, null, [{ pessoa_juridica_id: forn, papel: 'fornecedor', codigo_no_fornecedor: 'ALF-2' }], 'Código no fornecedor mudou');
  registrar('alterar só o código do fornecedor grava', !t.erro, t.erro);
  registrar('o código novo ficou', (await contar('materiais_fornecedores', `material_id = '${f1}' and codigo_no_fornecedor = 'ALF-2' and situacao = 'ativo'`)) === 1);
  t = await salvar(f1, {}, null, [], 'Retirando o fornecedor');
  registrar('lista vazia inativa o vínculo', !t.erro && (await contar('materiais_fornecedores', `material_id = '${f1}' and situacao = 'ativo'`)) === 0, t.erro);
  t = await salvar(f1, {}, null, [{ pessoa_juridica_id: forn, papel: 'fornecedor' }], 'Voltou o fornecedor');
  registrar('o mesmo fornecedor volta (reativa o vínculo, sem duplicar)', !t.erro && (await contar('materiais_fornecedores', `material_id = '${f1}'`)) === 1, t.erro);
  t = await salvar(atv, { descricao: 'Ativo trocado' }, { dcb: '' }, null, 'Tentando apagar a DCB');
  registrar('apagar a DCB do insumo ativo é recusado e nada muda', !!t.erro && (await q(`select descricao from ilab.materiais where id = '${atv}'`))[0].descricao === 'Ativo com DCB', t.erro);
  t = await salvar(med, {}, { registro_anvisa: '9876543210', registro_validade: '2099-06-01' }, null, 'Registro renovado');
  registrar('renovar o registro do medicamento grava', !t.erro, t.erro);
  t = await salvar(exc, { tipo: 'produto_acabado' }, null, null, 'Trocando o tipo');
  registrar('trocar o tipo sem os dados do novo tipo é recusado', !!t.erro, t.erro);
  t = await salvar('00000000-0000-0000-0000-000000000000', { descricao: 'x' }, null, null, 'Não existe');
  registrar('material que não existe é recusado', !!t.erro && /não encontrado/.test(t.erro), t.erro);

  console.log('  exportações, permissão e empresas');
  t = await tenta(`select count(*)::int n from ilab.exportar_materiais()`);
  registrar('exporta os materiais', !t.erro && t.r.rows[0].n >= 6, t.erro);
  t = await tenta(`select count(*)::int n from ilab.exportar_materiais(null, null, 'excipiente')`);
  registrar('exporta só um tipo', !t.erro && t.r.rows[0].n >= 2, t.erro);
  t = await tenta(`select count(*)::int n from ilab.exportar_classificacoes_material()`);
  registrar('exporta as classificações', !t.erro, t.erro);
  const em = await q(`select count(*)::int n from ilab.auditoria where acao = 'X' and tabela in ('materiais', 'classificacoes_material')`);
  registrar('as exportações ficam registradas', em[0].n >= 3, JSON.stringify(em));
  await como(C);
  t = await salvar(null, base('S-C', 'Quem só consulta', 'excipiente'));
  registrar('quem só consulta não grava material', !!t.erro && /permissão/.test(t.erro), t.erro);
  await como(B);
  t = await salvar(exc, { descricao: 'Invasão' }, null, null, 'Outra empresa');
  registrar('a empresa B não altera o material da A', !!t.erro, t.erro);
  const vis = await q(`select count(*)::int n from ilab.materiais where codigo like 'S-%'`);
  registrar('a empresa B não enxerga os materiais da A', vis[0].n === 0, JSON.stringify(vis));
  await como(A);
}
