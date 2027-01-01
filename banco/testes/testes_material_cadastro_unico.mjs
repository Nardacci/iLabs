// Testes da migração 24: Cadastro único de material (núcleo, classificação em árvore, extensões e fornecedores).
export async function rodar({ db, registrar, como, tenta, dono, A, B, X, eA, eB }) {
  const q = async (sql, params) => (await db.query(sql, params)).rows;
  console.log('\nMigração 24: Cadastro único de material');
  const esc = (v) => JSON.stringify(v).replace(/'/g, "''");
  const alterar = (tabela, id, valores, motivo) => tenta(`select ilab.alterar_cadastro('${tabela}', '${id}', '${esc(valores)}'::jsonb, '${motivo}')`);
  const mudar = (tabela, id, situacao, motivo) => tenta(`select ilab.mudar_situacao('${tabela}', '${id}', '${situacao}', '${motivo}')`);
  const novo = async (sql) => { const r = await tenta(sql + ' returning id'); return { ...r, id: r.r?.rows[0]?.id }; };
  const un = "(select id from ilab.unidades_medida where sigla = 'kg')";
  // extras: colunas a mais no próprio insert (a alteração direta pela API é recusada de propósito), em SQL
  const mat = (codigo, descricao, tipo, extras = {}) => {
    const cols = ['codigo', 'descricao', 'tipo', 'unidade_id', ...Object.keys(extras)].join(', ');
    const vals = [`'${codigo}'`, `'${descricao}'`, `'${tipo}'`, un, ...Object.values(extras)].join(', ');
    return novo(`insert into ilab.materiais (${cols}) values (${vals})`);
  };
  const cls = (codigo, nome, pai = null) =>
    novo(`insert into ilab.classificacoes_material (codigo, nome, pai_id) values ('${codigo}', '${nome}', ${pai ? `'${pai}'` : 'null'})`);

  console.log('  classificação do material (uma árvore)');
  await como(A);
  const c1 = await cls('MP', 'Matéria-prima');
  registrar('cria a classificação de cima (sem pai)', !c1.erro, c1.erro);
  const c2 = await cls('MP.ATIVO', 'Insumos ativos', c1.id);
  const c3 = await cls('MP.ATIVO.ANTI', 'Antibióticos', c2.id);
  const c4 = await cls('MP.ATIVO.ANTI.B', 'Betalactâmicos', c3.id);
  registrar('aceita quatro níveis', !c2.erro && !c3.erro && !c4.erro, [c2.erro, c3.erro, c4.erro].filter(Boolean).join(' | '));
  let t = await cls('N5', 'Quinto nível', c4.id);
  registrar('o quinto nível é recusado (máximo de 4)', !!t.erro && /no máximo 4 níveis/.test(t.erro), t.erro);
  t = await alterar('classificacoes_material', c1.id, { pai_id: c4.id }, 'Tentando criar um ciclo na árvore');
  registrar('não deixa a classificação entrar dentro de uma que está dentro dela (ciclo)', !!t.erro, t.erro);
  t = await cls('mp', 'Código repetido com outra caixa');
  registrar('código repetido (mesmo com outra caixa) é recusado', !!t.erro, t.erro);
  t = await cls('MP 2', 'Código com espaço');
  registrar('código com espaço é recusado', !!t.erro, t.erro);
  const outra = await cls('EMB', 'Embalagens');
  t = await cls('EMB.X', 'Insumos ativos', outra.id);
  registrar('o mesmo nome em outro lugar da árvore é aceito', !t.erro, t.erro);
  t = await cls('MP.DUP', '  insumos ATIVOS ', c1.id);
  registrar('o mesmo nome no mesmo lugar é recusado', !!t.erro, t.erro);
  t = await alterar('classificacoes_material', c2.id, { pai_id: c1.id }, 'Mantém o lugar e acrescenta nada');
  registrar('alteração que não muda nada é recusada', !!t.erro && /Nada mudou/.test(t.erro), t.erro);
  // mover uma classificação com filhos para um lugar que estoura os 4 níveis
  const alvo = await cls('ALVO', 'Alvo fundo', outra.id);
  const alvo2 = await cls('ALVO2', 'Alvo fundo 2', alvo.id);
  t = await alterar('classificacoes_material', c2.id, { pai_id: alvo2.id }, 'Mover o ramo para um lugar fundo demais');
  registrar('mover um ramo que passaria de 4 níveis é recusado', !!t.erro && /no máximo 4 níveis/.test(t.erro), t.erro);

  console.log('  núcleo do material');
  const m1 = await mat('MU-001', 'Amoxicilina tri-hidratada', 'insumo_ativo');
  registrar('material novo grava com os padrões dos controles', !m1.erro, m1.erro);
  const padroes = (await q(`select controla_lote, controla_validade, exige_analise, controla_destruicao, controle_anvisa, exige_fornecedor_aprovado, exige_fabricante from ilab.materiais where id = $1`, [m1.id]))[0];
  registrar('padrões: controla lote e validade, exige análise e fornecedor aprovado; o resto desligado',
    padroes.controla_lote && padroes.controla_validade && padroes.exige_analise && padroes.exige_fornecedor_aprovado
    && !padroes.controla_destruicao && !padroes.controle_anvisa && !padroes.exige_fabricante, JSON.stringify(padroes));
  t = await mat('MU-002', 'Material de limpeza do piso', 'material_apoio');
  registrar('o tipo "material de apoio" (limpeza e consumo, o antigo Insumos diversos) existe', !t.erro, t.erro);
  t = await tenta(`insert into ilab.materiais (codigo, descricao, tipo, unidade_id) values ('MU-003', 'Tipo inventado', 'kit', ${un})`);
  registrar('tipo fora da lista é recusado (o legado tinha Kits; o iLabs não)', !!t.erro, t.erro);
  t = await mat('MU 004', 'Código com espaço', 'excipiente');
  registrar('código com espaço é recusado', !!t.erro, t.erro);
  t = await mat('MU.005-A_1', 'Código com ponto, hífen e sublinhado', 'excipiente');
  registrar('código com ponto, hífen e sublinhado é aceito e guardado como foi digitado', !t.erro && (await q(`select codigo from ilab.materiais where id = $1`, [t.id]))[0].codigo === 'MU.005-A_1', t.erro);
  t = await mat('MU-006', '  AMOXICILINA   TRI-HIDRATADA'.replace(/\s+/g, ' '), 'excipiente');
  registrar('a mesma descrição (outra caixa e espaços) é recusada', !!t.erro, t.erro);
  t = await mat('MU-007', 'NCM errado', 'excipiente', { ncm: "'3004.90'" });
  registrar('NCM fora do formato de 8 dígitos é recusado', !!t.erro, t.erro);
  t = await mat('MU-008', 'NCM certo', 'excipiente', { ncm: "'30049099'" });
  registrar('NCM de 8 dígitos é aceito', !t.erro, t.erro);
  t = await mat('MU-009', 'Estoque invertido', 'excipiente', { estoque_minimo: '100', estoque_maximo: '10' });
  registrar('estoque mínimo maior que o máximo é recusado (o legado aceitava)', !!t.erro, t.erro);
  t = await mat('MU-010', 'Estoque certo', 'excipiente', { estoque_minimo: '10', estoque_maximo: '100' });
  registrar('estoque mínimo menor que o máximo é aceito', !t.erro, t.erro);
  t = await mat('MU-011', 'Estoque negativo', 'excipiente', { estoque_minimo: '-1' });
  registrar('estoque negativo é recusado', !!t.erro, t.erro);
  t = await mat('MU-012', 'Com classificação', 'excipiente', { classificacao_id: `'${c3.id}'` });
  registrar('material com classificação da própria empresa grava', !t.erro, t.erro);
  const almox = (await q(`select id from ilab.almoxarifados limit 1`))[0]?.id;
  const condRef = await novo(`insert into ilab.condicoes_armazenagem (nome, temperatura_min, temperatura_max) values ('Entre 2 e 8 °C', 2, 8)`);
  t = await alterar('materiais', m1.id, { controle_anvisa: true, controle_policia_federal: true, substancia_controlada: true, refrigerado: true, condicao_armazenagem_id: condRef.id }, 'Antibiótico controlado, guardado refrigerado');
  registrar('altera os controles regulatórios e a armazenagem pela função, com motivo', !t.erro, t.erro);
  t = await tenta(`update ilab.materiais set controle_anvisa = false where id = '${m1.id}'`);
  registrar('alterar direto pela API é recusado', !!t.erro && /só vale pela função de alteração/.test(t.erro), t.erro);
  t = await alterar('materiais', m1.id, { empresa_id: eB }, 'Tentando mudar a empresa');
  registrar('a empresa de um material não muda', !!t.erro, t.erro);
  await como(B);
  t = await tenta(`insert into ilab.materiais (codigo, descricao, tipo, unidade_id, classificacao_id) values ('MB-1', 'Classificação de outra empresa', 'excipiente', (select id from ilab.unidades_medida where sigla = 'kg'), '${c1.id}')`);
  registrar('a empresa B não usa a classificação da empresa A', !!t.erro, t.erro);
  await como(A);

  console.log('  extensão: insumo farmacêutico');
  const mi = await mat('MU-020', 'Lactose monoidratada', 'excipiente');
  t = await novo(`insert into ilab.materiais_insumo (material_id, importado) values ('${mi.id}', true)`);
  registrar('excipiente grava os dados de insumo sem DCB', !t.erro, t.erro);
  t = await tenta(`insert into ilab.materiais_insumo (material_id) values ('${m1.id}')`);
  registrar('insumo ATIVO sem DCB é recusado', !!t.erro && /precisa da DCB/.test(t.erro), t.erro);
  t = await tenta(`insert into ilab.materiais_insumo (material_id, dcb) values ('${m1.id}', 'Amoxicilina')`);
  registrar('insumo ativo com DCB grava', !t.erro, t.erro);
  t = await tenta(`insert into ilab.materiais_insumo (material_id, dcb) values ('${m1.id}', 'Amoxicilina 2')`);
  registrar('um material não tem duas extensões de insumo', !!t.erro, t.erro);
  const pa = await mat('MU-021', 'Comprimido de amoxicilina 500 mg', 'produto_acabado');
  t = await tenta(`insert into ilab.materiais_insumo (material_id, dcb) values ('${pa.id}', 'Amoxicilina')`);
  registrar('produto acabado não tem dados de insumo farmacêutico', !!t.erro && /não valem para este tipo/.test(t.erro), t.erro);
  t = await tenta(`insert into ilab.materiais_insumo (material_id, dcb) values ('00000000-0000-0000-0000-000000000000', 'x')`);
  registrar('extensão de material que não existe é recusada', !!t.erro, t.erro);

  console.log('  extensão: medicamento (registro na ANVISA, GTIN)');
  t = await tenta(`insert into ilab.materiais_medicamento (material_id, registro_anvisa, registro_validade) values ('${pa.id}', '1.0000.0001.001-1', current_date + 400)`);
  registrar('medicamento com registro e validade futura grava', !t.erro, t.erro);
  const pa2 = await mat('MU-022', 'Xarope de amoxicilina', 'produto_acabado');
  t = await tenta(`insert into ilab.materiais_medicamento (material_id, registro_anvisa, registro_validade) values ('${pa2.id}', '1.0000.0002.001-2', current_date - 1)`);
  registrar('registro vencido é recusado (o legado aceitava)', !!t.erro && /vencido/.test(t.erro), t.erro);
  t = await tenta(`insert into ilab.materiais_medicamento (material_id) values ('${pa2.id}')`);
  registrar('medicamento sem registro e sem notificação simplificada é recusado', !!t.erro, t.erro);
  t = await tenta(`insert into ilab.materiais_medicamento (material_id, notificacao_simplificada) values ('${pa2.id}', true)`);
  registrar('produto com notificação simplificada não precisa de registro', !t.erro, t.erro);
  const pa3 = await mat('MU-023', 'Pomada com GTIN', 'produto_acabado');
  t = await tenta(`insert into ilab.materiais_medicamento (material_id, notificacao_simplificada, gtin) values ('${pa3.id}', true, '4006381333932')`);
  registrar('GTIN com dígito verificador errado é recusado', !!t.erro, t.erro);
  t = await tenta(`insert into ilab.materiais_medicamento (material_id, notificacao_simplificada, gtin) values ('${pa3.id}', true, '40063813339AB')`);
  registrar('GTIN com letras é recusado', !!t.erro, t.erro);
  t = await tenta(`insert into ilab.materiais_medicamento (material_id, notificacao_simplificada, gtin) values ('${pa3.id}', true, '4006381333931')`);
  registrar('GTIN-13 válido grava', !t.erro, t.erro);
  t = await tenta(`insert into ilab.materiais_medicamento (material_id, notificacao_simplificada) values ('${m1.id}', true)`);
  registrar('insumo não tem dados de medicamento', !!t.erro && /não valem para este tipo/.test(t.erro), t.erro);
  const medPa = (await q(`select id from ilab.materiais_medicamento where material_id = $1`, [pa.id]))[0].id;
  t = await alterar('materiais_medicamento', medPa, { ium_cuidados: 'Manter em local seco, abaixo de 25 °C' }, 'Texto de conservação conforme a bula');
  registrar('altera a extensão pela função, com motivo', !t.erro, t.erro);
  t = await alterar('materiais_medicamento', medPa, { registro_validade: '2020-01-01' }, 'Tentando pôr um registro vencido');
  registrar('não deixa trocar a validade do registro por uma data vencida', !!t.erro && /vencido/.test(t.erro), t.erro);
  t = await alterar('materiais_medicamento', medPa, { material_id: pa2.id }, 'Tentando passar os dados para outro material');
  registrar('os dados não passam de um material para outro', !!t.erro, t.erro);
  t = await tenta(`update ilab.materiais_medicamento set ium_cuidados = 'direto' where id = '${medPa}'`);
  registrar('alterar a extensão direto pela API é recusado', !!t.erro && /só vale pela função de alteração/.test(t.erro), t.erro);

  console.log('  extensão: embalagem');
  const eb = await mat('MU-030', 'Frasco âmbar 100 mL', 'embalagem_primaria');
  t = await tenta(`insert into ilab.materiais_embalagem (material_id, acondicionamento_id, apresentacao_id) values ('${eb.id}', (select id from ilab.lista_valores where lista = 'acondicionamento' and codigo = 'FRVIDRO'), (select id from ilab.lista_valores where lista = 'apresentacao_embalagem' and codigo = 'CAIXA'))`);
  registrar('embalagem primária grava acondicionamento e apresentação', !t.erro, t.erro);
  const eb2 = await mat('MU-031', 'Caixa de papelão', 'embalagem_secundaria');
  t = await tenta(`insert into ilab.materiais_embalagem (material_id) values ('${eb2.id}')`);
  registrar('embalagem sem acondicionamento e sem apresentação é recusada', !!t.erro, t.erro);
  t = await tenta(`insert into ilab.materiais_embalagem (material_id, apresentacao_id) values ('${mi.id}', (select id from ilab.lista_valores where lista = 'apresentacao_embalagem' and codigo = 'POTE'))`);
  registrar('excipiente não tem dados de embalagem', !!t.erro && /não valem para este tipo/.test(t.erro), t.erro);

  console.log('  tipo e controles não mudam depois do uso; extensões acompanham o tipo');
  t = await alterar('materiais', mi.id, { tipo: 'produto_acabado' }, 'Tentando mudar o tipo de quem tem dados de insumo');
  registrar('não muda o tipo de um material que tem dados incompatíveis com o novo tipo', !!t.erro && /insumo farmacêutico/.test(t.erro), t.erro);
  const livre = await mat('MU-040', 'Material sem nada', 'excipiente');
  t = await alterar('materiais', livre.id, { tipo: 'insumo_ativo', controla_lote: false }, 'Correção do tipo e do controle de lote de um material nunca usado');
  registrar('um material nunca usado muda de tipo e de controle, com motivo', !t.erro, t.erro);
  // simula o uso por outro registro (lote, fórmula, regra de análise): uma tabela de teste que aponta para o material
  await dono();
  await db.exec(`create table ilab.teste_uso_material (id uuid primary key default gen_random_uuid(), empresa_id uuid not null,
    material_id uuid not null, foreign key (material_id, empresa_id) references ilab.materiais (id, empresa_id))`);
  await db.exec(`insert into ilab.teste_uso_material (empresa_id, material_id) select empresa_id, id from ilab.materiais where codigo = 'MU-040'`);
  await como(A);
  t = await alterar('materiais', livre.id, { tipo: 'excipiente' }, 'Voltando o tipo depois do uso do material');
  registrar('depois de usado por outro registro, o tipo não muda mais', !!t.erro && /já foi usado/.test(t.erro), t.erro);
  t = await alterar('materiais', livre.id, { controla_validade: false }, 'Desligando a validade depois do uso');
  registrar('depois de usado, o controle de validade não muda mais', !!t.erro && /já foi usado/.test(t.erro), t.erro);
  t = await alterar('materiais', livre.id, { controla_destruicao: true }, 'Controle que não trava depois do uso');
  registrar('os outros controles (destruição) ainda mudam, com motivo e na auditoria', !t.erro, t.erro);
  t = await mudar('materiais', livre.id, 'excluido', 'Tentando excluir material já usado');
  registrar('material usado não se exclui (só se inativa)', !!t.erro && /já foi usado em/.test(t.erro), t.erro);
  t = await mudar('materiais', livre.id, 'inativo', 'Material descontinuado, o histórico fica');
  registrar('material usado se inativa, com motivo', !t.erro, t.erro);
  // as extensões não contam como "uso"
  t = await mudar('materiais', eb.id, 'excluido', 'Embalagem criada por engano, nunca usada');
  registrar('material só com dados de extensão (nunca usado) se exclui', !t.erro, t.erro);
  // classificação usada por material
  t = await mudar('classificacoes_material', c3.id, 'excluido', 'Tentando excluir classificação em uso');
  registrar('classificação usada por um material não se exclui', !!t.erro && /já foi usado em/.test(t.erro), t.erro);
  t = await mat('MU-041', 'Com classificação excluída', 'excipiente');
  const cvazia = await cls('VAZIA', 'Classificação sem uso');
  t = await mudar('classificacoes_material', cvazia.id, 'excluido', 'Criada por engano, nunca usada');
  registrar('classificação nunca usada se exclui', !t.erro, t.erro);
  t = await tenta(`insert into ilab.materiais (codigo, descricao, tipo, unidade_id, classificacao_id) values ('MU-042', 'Em classificação excluída', 'excipiente', ${un}, '${cvazia.id}')`);
  registrar('não usa classificação excluída', !!t.erro, t.erro);

  console.log('  fornecedores e fabricantes do material');
  const pj = (await q(`select id from ilab.pessoas_juridicas where 'fornecedor' = any (tipos) and 'fabricante' = any (tipos) limit 1`))[0]?.id;
  registrar('há uma pessoa jurídica fornecedora e fabricante para o teste', !!pj);
  t = await tenta(`insert into ilab.materiais_fornecedores (material_id, pessoa_juridica_id, papel, codigo_no_fornecedor) values ('${m1.id}', '${pj}', 'fornecedor', 'AMX-500')`);
  registrar('vincula o fornecedor ao material, com o código dele', !t.erro, t.erro);
  t = await tenta(`insert into ilab.materiais_fornecedores (material_id, pessoa_juridica_id, papel) values ('${m1.id}', '${pj}', 'fabricante')`);
  registrar('a mesma pessoa jurídica também pode ser o fabricante (outro papel)', !t.erro, t.erro);
  t = await tenta(`insert into ilab.materiais_fornecedores (material_id, pessoa_juridica_id, papel) values ('${m1.id}', '${pj}', 'fornecedor')`);
  registrar('o mesmo vínculo repetido é recusado', !!t.erro, t.erro);
  const pjCliente = (await novo(`insert into ilab.pessoas_juridicas (cnpj, razao_social, tipos) values ('45997418000153', 'Só Cliente Ltda', '{cliente}')`)).id;
  t = await tenta(`insert into ilab.materiais_fornecedores (material_id, pessoa_juridica_id, papel) values ('${m1.id}', '${pjCliente}', 'fornecedor')`);
  registrar('quem não é cadastrado como fornecedor não vira fornecedor do material', !!t.erro && /não está cadastrada como fornecedor/.test(t.erro), t.erro);
  const vinc = (await q(`select id from ilab.materiais_fornecedores where material_id = $1 and papel = 'fornecedor'`, [m1.id]))[0].id;
  t = await alterar('materiais_fornecedores', vinc, { codigo_no_fornecedor: 'AMX-500-B' }, 'Fornecedor mudou o código do produto');
  registrar('muda o código no fornecedor, com motivo', !t.erro, t.erro);
  t = await alterar('materiais_fornecedores', vinc, { papel: 'fabricante' }, 'Tentando trocar o papel');
  registrar('o papel não é alterável (inativa e cria outro)', !!t.erro, t.erro);
  await como(B);
  const pjB = (await novo(`insert into ilab.pessoas_juridicas (cnpj, razao_social, tipos) values ('11444777000161', 'Fornecedor B', '{fornecedor}')`)).id;
  await como(A);
  t = await tenta(`insert into ilab.materiais_fornecedores (material_id, pessoa_juridica_id, papel) values ('${m1.id}', '${pjB}', 'fornecedor')`);
  registrar('não usa fornecedor de OUTRA empresa', !!t.erro, t.erro);

  console.log('  alerta de vencimento do registro na ANVISA');
  const pa4 = await mat('MU-050', 'Cápsula com registro perto de vencer', 'produto_acabado');
  await tenta(`insert into ilab.materiais_medicamento (material_id, registro_anvisa, registro_validade) values ('${pa4.id}', '1.0000.0050.001-5', current_date + 30)`);
  const pa5 = await mat('MU-051', 'Solução vencendo hoje', 'produto_acabado');
  await tenta(`insert into ilab.materiais_medicamento (material_id, registro_anvisa, registro_validade) values ('${pa5.id}', '1.0000.0051.001-6', current_date)`);
  const alerta90 = await q(`select codigo, dias_restantes from ilab.registros_a_vencer(90) order by dias_restantes`);
  registrar('o alerta de 90 dias lista os registros que vencem em até 90 dias, do mais próximo ao mais distante',
    JSON.stringify(alerta90.map((x) => [x.codigo, x.dias_restantes])) === JSON.stringify([['MU-051', 0], ['MU-050', 30]]), JSON.stringify(alerta90));
  const alerta10 = await q(`select codigo from ilab.registros_a_vencer(10)`);
  registrar('o alerta de 10 dias lista só o que vence em até 10 dias', alerta10.length === 1 && alerta10[0].codigo === 'MU-051', JSON.stringify(alerta10));
  registrar('o registro de 400 dias não aparece no alerta de 90', !alerta90.some((x) => x.codigo === 'MU-021'));
  registrar('produto com notificação simplificada não entra no alerta', !alerta90.some((x) => x.codigo === 'MU-022'));
  await como(B);
  registrar('a empresa B não vê os registros da empresa A no alerta', (await q(`select count(*)::int n from ilab.registros_a_vencer(9999)`))[0].n === 0);

  console.log('  situação, auditoria e exclusão');
  await como(A);
  t = await tenta(`delete from ilab.materiais_medicamento where id = '${medPa}'`);
  registrar('não há exclusão física das extensões', !!t.erro, t.erro);
  t = await tenta(`delete from ilab.classificacoes_material where id = '${c1.id}'`);
  registrar('não há exclusão física da classificação', !!t.erro, t.erro);
  await dono();
  const aud = await q(`select count(*)::int n from ilab.auditoria where tabela = 'materiais_medicamento' and registro_id = $1`, [medPa]);
  registrar('a extensão do medicamento tem inclusão e alteração na auditoria', aud[0].n >= 2, String(aud[0].n));
  const audMotivo = await q(`select motivo from ilab.auditoria where tabela = 'materiais_medicamento' and registro_id = $1 and acao = 'A' order by id desc limit 1`, [medPa]);
  registrar('o motivo da alteração da extensão fica na auditoria', /conforme a bula/.test(audMotivo[0]?.motivo || ''), audMotivo[0]?.motivo);
  const audMat = await q(`select antes->>'controle_anvisa' a, depois->>'controle_anvisa' d from ilab.auditoria where tabela = 'materiais' and registro_id = $1 and acao = 'A' and depois->>'controle_anvisa' = 'true'`, [m1.id]);
  registrar('a mudança de controle regulatório do material guarda o valor anterior e o novo', audMat.length === 1 && audMat[0].a === 'false' && audMat[0].d === 'true', JSON.stringify(audMat));

  console.log('  isolamento e permissão');
  await como(B);
  registrar('a empresa B não vê material, extensão, classificação nem fornecedor da empresa A',
    (await q(`select (select count(*) from ilab.classificacoes_material)::int + (select count(*) from ilab.materiais_insumo)::int
              + (select count(*) from ilab.materiais_medicamento)::int + (select count(*) from ilab.materiais_embalagem)::int
              + (select count(*) from ilab.materiais_fornecedores where material_id = '${m1.id}')::int n`))[0].n === 0);
  t = await tenta(`insert into ilab.materiais_insumo (material_id, dcb) values ('${mi.id}', 'Cruzando empresas')`);
  registrar('a empresa B não grava extensão em material da empresa A', !!t.erro, t.erro);
  await como(X);
  registrar('quem não tem a função não lê classificação nem extensões',
    (await q(`select (select count(*) from ilab.classificacoes_material)::int + (select count(*) from ilab.materiais_medicamento)::int n`))[0].n === 0);
  t = await tenta(`insert into ilab.classificacoes_material (codigo, nome) values ('SEMPERM', 'Sem permissão')`);
  registrar('quem não tem a função não inclui classificação', !!t.erro, t.erro);
  await como('anon');
  t = await tenta(`select count(*)::int n from ilab.materiais_medicamento`);
  registrar('visitante não lê', !!t.erro || t.r.rows[0].n === 0, t.erro);
  t = await tenta(`select * from ilab.registros_a_vencer(90)`);
  registrar('visitante não chama o alerta de vencimento', !!t.erro, t.erro);

  console.log('  GTIN (função pura)');
  await dono();
  const g = async (v) => (await q(`select ilab_interno.gtin_valido($1) ok`, [v]))[0].ok;
  registrar('GTIN-13 válido', (await g('4006381333931')) === true);
  registrar('GTIN-8 válido', (await g('96385074')) === true);
  registrar('GTIN-13 com um dígito trocado é inválido', (await g('4006381333932')) === false);
  registrar('GTIN com tamanho de 10 dígitos é inválido', (await g('4006381333')) === false);
  registrar('GTIN com letras é inválido', (await g('40063813339AB')) === false);

  console.log('  função no catálogo e no perfil Administrador');
  const adm = (e) => q(`select count(*)::int n from ilab.perfil_funcoes pf join ilab.perfis p on p.id = pf.perfil_id where p.empresa_id = $1 and p.nome = 'Administrador' and pf.funcao_chave = 'cadastros.classificacoes_material'`, [e]);
  registrar('o Administrador da empresa A recebeu a função da classificação', (await adm(eA))[0].n === 1);
  registrar('o Administrador da empresa B também', (await adm(eB))[0].n === 1);
  await db.exec(`insert into auth.users values ('00000000-0000-0000-0000-0000000024a1','h24@h.com')`);
  const eH = (await q(`select ilab_interno.criar_empresa('EMP-H24','Empresa H24','00000000-0000-0000-0000-0000000024a1','Admin H24','h24@h.com') id`))[0].id;
  registrar('empresa criada depois da migração já nasce com a função', (await adm(eH))[0].n === 1);
  await db.exec('drop table ilab.teste_uso_material');
}
