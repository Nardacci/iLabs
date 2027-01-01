// Apoio dos testes: dados completos de um produto acabado (o que o legado exigia e o banco passa a exigir, migração 63).
export async function valorDeLista(q, lista, codigo) {
  return (await q(`select id from ilab.lista_valores where lista = '${lista}' and codigo = '${codigo}' limit 1`))[0]?.id;
}

/** Uma classificação qualquer da empresa (cria uma se não houver). */
export async function umaClassificacao(q) {
  const ja = (await q(`select id from ilab.classificacoes_material where situacao = 'ativo' limit 1`))[0];
  if (ja) return ja.id;
  return (await q(`insert into ilab.classificacoes_material (codigo, nome) values ('PRD-CL', 'Produtos acabados') returning id`))[0].id;
}

/** Dados do medicamento completos e válidos; `extra` sobrescreve qualquer campo. */
export async function medicamentoCompleto(q, extra = {}) {
  const v = (lista, codigo) => valorDeLista(q, lista, codigo);
  return {
    registro_anvisa: '1234567890123',
    data_registro: '2020-01-01',
    registro_validade: '2099-01-01',
    validade_produto_valor: 24,
    validade_produto_unidade: 'meses',
    uso_adulto: true,
    classe_terapeutica_id: await v('classe_terapeutica', 'ATC-N'),
    forma_farmaceutica_id: await v('forma_farmaceutica', 'COMP'),
    via_administracao_id: await v('via_administracao', 'ORAL'),
    restricao_venda_id: await v('restricao_venda', 'PRESC'),
    destinacoes: [await v('destinacao_produto', 'COMERC')],
    acondicionamento_id: await v('acondicionamento', 'BLISTER'),
    apresentacao_id: await v('apresentacao_embalagem', 'CARTUCHO'),
    cuidados_conservacao: [await v('cuidado_conservacao', 'AMBIENTE')],
    ...extra,
  };
}
