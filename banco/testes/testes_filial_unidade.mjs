// Testes da migração 47: Filial e unidade própria da pessoa jurídica.
export async function rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB }) {
  const q = async (sql) => (await db.query(sql)).rows;
  console.log('\nMigração 47: Filial e unidade própria');
  const cnpj = (base) => {
    const d = base.split('').map(Number);
    const dv = (arr, pesos) => { const s = arr.reduce((a, x, i) => a + x * pesos[i], 0) % 11; return s < 2 ? 0 : 11 - s; };
    const d1 = dv(d, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    const d2 = dv([...d, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    return base + d1 + d2;
  };
  const esc = (v) => JSON.stringify(v).replace(/'/g, "''");
  const salvar = (id, dados, motivo = 'Ajuste de teste') =>
    tenta(`select ilab.salvar_pessoa_juridica(${id ? `'${id}'` : 'null'}, '${esc(dados)}'::jsonb, null, '[{"nome":"Contato","email":"c@c.com"}]'::jsonb, '${motivo}')`);
  const mudar = (tabela, id, situacao, motivo) => tenta(`select ilab.mudar_situacao('${tabela}', '${id}', '${situacao}', '${motivo}')`);
  const pjDireto = async (emp, base, filial, nome, tipos = "array['cliente']", matriz = null) =>
    (await q(`insert into ilab.pessoas_juridicas (empresa_id, cnpj, razao_social, tipos${matriz ? ', matriz_id' : ''}) values ('${emp}', '${cnpj(base + filial)}', '${nome}', ${tipos}${matriz ? `, '${matriz}'` : ''}) returning id`))[0].id;
  // base de 8 dígitos + 4 de filial = 12 antes dos dígitos verificadores
  await dono();
  const matriz = await pjDireto(eA, '95000001', '0001', 'Matriz Filial SA');
  const outra = await pjDireto(eA, '95000002', '0001', 'Outra Empresa SA');
  const matrizB = await pjDireto(eB, '95000003', '0001', 'Matriz da B');
  const inativa = await pjDireto(eA, '95000004', '0001', 'Matriz Inativa SA');
  await como(A);
  await mudar('pessoas_juridicas', inativa, 'inativo', 'Matriz inativa de teste');

  console.log('  filial');
  await como(A);
  let t = await salvar(null, { razao_social: 'Filial 2', cnpj: cnpj('950000010002'), tipos: ['cliente'], matriz_id: matriz });
  registrar('filial com a mesma raiz da matriz grava', !t.erro, t.erro);
  const filial = t.r?.rows[0]?.salvar_pessoa_juridica;
  t = await salvar(null, { razao_social: 'Filial X', cnpj: cnpj('950000020002'), tipos: ['cliente'], matriz_id: matriz });
  registrar('CNPJ com raiz diferente da matriz é recusado', !!t.erro && /mesma raiz/.test(t.erro), t.erro);
  t = await salvar(null, { razao_social: 'Filial Y', cnpj: cnpj('950000010003'), tipos: ['cliente'], matriz_id: matrizB });
  registrar('matriz de outra empresa é recusada', !!t.erro && /matriz escolhida/.test(t.erro), t.erro);
  t = await salvar(null, { razao_social: 'Filial Z', cnpj: cnpj('950000040002'), tipos: ['cliente'], matriz_id: inativa });
  registrar('matriz inativa é recusada', !!t.erro && /matriz escolhida/.test(t.erro), t.erro);
  t = await salvar(null, { razao_social: 'Filial W', cnpj: cnpj('950000010004'), tipos: ['cliente'], matriz_id: filial });
  registrar('filial não pode ser matriz de outra', !!t.erro && /Uma filial não pode/.test(t.erro), t.erro);
  t = await salvar(matriz, { matriz_id: matriz });
  registrar('ninguém é matriz de si mesmo', !!t.erro && /de si mesma/.test(t.erro), t.erro);
  t = await salvar(matriz, { matriz_id: outra });
  registrar('quem já tem filiais não passa a ser filial', !!t.erro && /já tem filiais/.test(t.erro), t.erro);
  t = await salvar(filial, { matriz_id: outra }, 'Trocando a matriz');
  registrar('trocar para matriz de raiz diferente é recusado', !!t.erro && /mesma raiz/.test(t.erro), t.erro);
  t = await salvar(filial, { nome_fantasia: 'Filial Campinas' }, '');
  registrar('alterar a filial sem motivo é recusado', !!t.erro, t.erro);
  t = await salvar(filial, { matriz_id: null }, 'Desligando da matriz');
  registrar('filial pode virar independente (com motivo)', !t.erro, t.erro);
  t = await salvar(filial, { matriz_id: matriz }, 'Religando à matriz');
  registrar('e voltar à matriz', !t.erro, t.erro);
  t = await mudar('pessoas_juridicas', matriz, 'inativo', 'Encerrando a matriz');
  registrar('matriz com filial ativa não se inativa', !!t.erro && /filiais ativas/.test(t.erro), t.erro);
  t = await mudar('pessoas_juridicas', filial, 'inativo', 'Encerrando a filial');
  registrar('a filial se inativa', !t.erro, t.erro);
  t = await mudar('pessoas_juridicas', matriz, 'inativo', 'Encerrando a matriz');
  registrar('sem filial ativa a matriz se inativa', !t.erro, t.erro);
  t = await mudar('pessoas_juridicas', filial, 'ativo', 'Reabrindo a filial');
  registrar('filial não reativa com a matriz inativa', !!t.erro && /matriz está inativa/.test(t.erro), t.erro);
  t = await mudar('pessoas_juridicas', matriz, 'ativo', 'Reabrindo a matriz');
  registrar('a matriz reativa', !t.erro, t.erro);
  t = await mudar('pessoas_juridicas', filial, 'ativo', 'Reabrindo a filial');
  registrar('e então a filial reativa', !t.erro, t.erro);
  await dono();
  const aud = (await q(`select count(*)::int n from ilab.auditoria where tabela = 'pessoas_juridicas' and registro_id = '${filial}'`))[0].n;
  registrar('as mudanças da filial ficaram na auditoria', aud >= 4, aud);

  console.log('  unidade própria');
  await como(A);
  t = await salvar(null, { razao_social: 'Unidade Campinas', cnpj: cnpj('950000010005'), tipos: ['laboratorio', 'unidade_propria'], matriz_id: matriz });
  registrar('filial pode ser unidade própria e laboratório', !t.erro, t.erro);
  const unidade = t.r?.rows[0]?.salvar_pessoa_juridica;
  t = await salvar(null, { razao_social: 'Papel Errado', cnpj: cnpj('950000050001'), tipos: ['inexistente'] });
  registrar('papel fora da lista continua recusado', !!t.erro, t.erro);
  const local = (nome, un) => tenta(`insert into ilab.locais_fisicos (nome, unidade_id) values ('${nome}', '${un}') returning id`);
  t = await local('Galpão 2', matriz);
  registrar('local físico em quem não é unidade própria é recusado', !!t.erro && /unidade própria/.test(t.erro), t.erro);
  t = await local('Galpão 2', matrizB);
  registrar('local físico em unidade de outra empresa é recusado', !!t.erro && /unidade própria/.test(t.erro), t.erro);
  t = await local('Galpão 2', unidade);
  registrar('local físico em unidade própria grava', !t.erro, t.erro);
  t = await salvar(unidade, { tipos: ['laboratorio'] }, 'Retirando o papel');
  registrar('retirar unidade própria com local físico ativo é recusado', !!t.erro && /Unidade própria/.test(t.erro), t.erro);
  await mudar('locais_fisicos', t.r ? '' : (await q(`select id from ilab.locais_fisicos where unidade_id = '${unidade}'`))[0].id, 'inativo', 'Local encerrado');
  t = await salvar(unidade, { tipos: ['laboratorio'] }, 'Retirando o papel');
  registrar('sem local físico ativo o papel sai', !t.erro, t.erro);

  console.log('  exportação e acesso');
  t = await tenta(`select * from ilab.exportar_pessoas_juridicas(null, null, null, 'filiais')`);
  registrar('exportação traz a coluna Matriz e filtra só filiais', !t.erro && t.r.rows.length >= 2 && t.r.rows.every((r) => r.matriz), t.erro);
  t = await tenta(`select * from ilab.exportar_pessoas_juridicas(null, null, null, 'matrizes')`);
  registrar('exportação filtra só matrizes', !t.erro && t.r.rows.length >= 1 && t.r.rows.every((r) => !r.matriz), t.erro);
  t = await tenta(`select * from ilab.exportar_pessoas_juridicas(null, null, 'unidade_propria', null)`);
  registrar('exportação filtra pelo papel novo', !t.erro, t.erro);
  t = await tenta(`select * from ilab.exportar_pessoas_juridicas(null, null, null, 'qualquer')`);
  registrar('vínculo inválido é recusado', !!t.erro, t.erro);
  await como(B);
  t = await tenta(`select count(*)::int n from ilab.pessoas_juridicas where matriz_id is not null`);
  registrar('a empresa B não vê as filiais da A', !t.erro && t.r.rows[0].n === 0, t.erro);
  void X;
}
