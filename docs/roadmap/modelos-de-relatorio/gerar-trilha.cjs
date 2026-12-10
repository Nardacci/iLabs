// Gera o modelo do Relatório de trilha de auditoria (log) e a versão limpa. Dados FICTÍCIOS.
// Uso (precisa do Playwright): NODE_PATH=/opt/node-tools/node_modules node gerar-trilha.cjs
// Fica separado do gerar.cjs para não regerar (e mudar) os outros PDFs.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ch = require('./cabecalho.cjs');
const d = JSON.parse(fs.readFileSync(path.join(__dirname, 'definicoes', 'trilha-auditoria.json'), 'utf-8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const MARGEM = { top: '10mm', bottom: '16mm', left: '10mm', right: '10mm' };

// Módulo do iLabs a que cada tela pertence (o relatório agrupa por módulo e, dentro dele, por tela).
const MODULO_DA_TELA = { 'Material': 'Principal', 'Pessoa jurídica': 'Principal', 'Perfil': 'Principal', 'Usuário': 'Principal', 'Almoxarifado': 'Estoque', 'Endereço de almoxarifado': 'Estoque' };

// Um registro do log (seq) pode mudar vários campos de uma vez: vira uma linha por campo.
const EVENTOS = [
  { seq: 1248, quando: '08/12/2026 08:41:07', usuario: 'Carla Mendes', acao: 'Inclusão', tela: 'Material', registro: 'MU-014 · Lactose monoidratada', campos: [['Registro criado', '', '']], motivo: '' },
  { seq: 1249, quando: '08/12/2026 08:43:52', usuario: 'Carla Mendes', acao: 'Alteração', tela: 'Material', registro: 'MU-014 · Lactose monoidratada', campos: [['Estoque mínimo', '100', '150']], motivo: 'Ajuste conforme o consumo do trimestre' },
  { seq: 1250, quando: '08/12/2026 10:15:30', usuario: 'Bruno Alves', acao: 'Alteração', tela: 'Material', registro: 'MU-007 · Amoxicilina tri-hidratada', campos: [['Prazo de reanálise (dias)', '180', '365'], ['Condição de armazenagem', '15 a 25 °C', '2 a 8 °C'], ['Observação do material', 'Usar somente em área classificada', null]], motivo: 'Estudo de estabilidade aprovado pela Garantia da Qualidade' },
  { seq: 1251, quando: '08/12/2026 11:02:18', usuario: 'Bruno Alves', acao: 'Inativação', tela: 'Pessoa jurídica', registro: 'PJ-032 · Fornecedor Exemplo Ltda', campos: [['Situação', 'Ativo', 'Inativo']], motivo: 'Fornecedor reprovado na qualificação' },
  { seq: 1252, quando: '08/12/2026 14:20:45', usuario: 'Diego Lima', acao: 'Alteração', tela: 'Perfil', registro: 'Analista de CQ', campos: [['Permissão: liberar lote', 'Não', 'Sim']], motivo: 'Substituição da analista em férias (15 dias)' },
  { seq: 1253, quando: '08/12/2026 14:22:09', usuario: 'Diego Lima', acao: 'Alteração', tela: 'Usuário', registro: 'usuario.exemplo', campos: [['Perfil', 'Analista de CQ', 'Revisor de CQ']], motivo: 'Mudança de função' },
  { seq: 1254, quando: '09/12/2026 09:05:33', usuario: 'Ana Souza', acao: 'Inclusão', tela: 'Almoxarifado', registro: 'ALM-03 · Quarentena B', campos: [['Registro criado', '', '']], motivo: '' },
  { seq: 1255, quando: '09/12/2026 16:48:12', usuario: 'Ana Souza', acao: 'Reativação', tela: 'Pessoa jurídica', registro: 'PJ-032 · Fornecedor Exemplo Ltda', campos: [['Situação', 'Inativo', 'Ativo']], motivo: 'Requalificado após ação corretiva (CAPA-2026-011)' },
  { seq: 1256, quando: '09/12/2026 17:10:25', usuario: 'Bruno Alves', acao: 'Exclusão', tela: 'Pessoa jurídica', registro: 'PJ-041 · Fornecedor Duplicado ME', campos: [['Situação', 'Inativo', 'Excluído']], motivo: 'Cadastro duplicado; mantido o PJ-032',
    guardado: [['Código', 'PJ-041'], ['Razão social', 'Fornecedor Duplicado ME'], ['CNPJ', '00.000.000/0001-91 (fictício)'], ['Papel', 'Fornecedor'], ['Situação antes da exclusão', 'Inativo']] },
  { seq: 1257, quando: '09/12/2026 17:32:48', usuario: 'Carla Mendes', acao: 'Exclusão', tela: 'Material', registro: 'MU-015 · Teste de cadastro', campos: [['Situação', 'Ativo', 'Excluído']], motivo: 'Cadastro feito por engano, sem nenhuma movimentação',
    guardado: [['Código', 'MU-015'], ['Descrição', 'Teste de cadastro'], ['Tipo', 'Material de apoio'], ['Unidade', 'kg'], ['Estoque mínimo', '0'], ['Situação antes da exclusão', 'Ativo']] },
  { seq: 1258, quando: '09/12/2026 17:50:02', usuario: 'Ana Souza', acao: 'Alteração', tela: 'Endereço de almoxarifado', registro: 'ALM-03 · A-01-02', campos: [['Capacidade (paletes)', '4', '6']], motivo: 'Reforço da prateleira' },
];

EVENTOS.forEach(e => { e.modulo = MODULO_DA_TELA[e.tela]; });
const linhas = EVENTOS.flatMap(e => e.campos.map(([campo, antes, depois], i) => ({ ...e, campo, antes, depois, primeira: i === 0, n: e.campos.length })));
const porAcao = {}, porUsuario = {};
EVENTOS.forEach(e => { porAcao[e.acao] = (porAcao[e.acao] || 0) + 1; porUsuario[e.usuario] = (porUsuario[e.usuario] || 0) + 1; });
const seqs = EVENTOS.map(e => e.seq), min = Math.min(...seqs), max = Math.max(...seqs);
const semLacunas = seqs.length === max - min + 1;

const v = (x, vazio) => x === null ? `<i class="rem">${vazio}</i>` : x ? esc(x) : '—';
const excluidos = EVENTOS.filter(e => e.guardado);
// Agrupa as linhas por módulo e, dentro dele, por tela, na ordem em que aparecem (a numeração do log segue a data).
const agrupar = (itens) => {
  const mods = [];
  for (const it of itens) {
    let m = mods.find(x => x.nome === it.modulo); if (!m) mods.push(m = { nome: it.modulo, telas: [] });
    let t = m.telas.find(x => x.nome === it.tela); if (!t) m.telas.push(t = { nome: it.tela, itens: [] });
    t.itens.push(it);
  }
  return mods;
};
const contaLogs = (itens) => new Set(itens.map(i => i.seq)).size;
const cabecalhoDeGrupo = (cols, nome, n, tipo) => `<tr class="${tipo === 'm' ? 'gm' : 'gt'}"><td colspan="${cols}">${tipo === 'm' ? 'Módulo' : 'Tela'}: <b>${esc(nome)}</b> · ${n} registro${n === 1 ? '' : 's'} do log</td></tr>`;
const corpoAgrupado = (itens, cols, linha) => agrupar(itens).map(m =>
  cabecalhoDeGrupo(cols, m.nome, contaLogs(m.telas.flatMap(t => t.itens)), 'm') +
  m.telas.map(t => cabecalhoDeGrupo(cols, t.nome, contaLogs(t.itens), 't') + t.itens.map(linha).join('')).join('')).join('');

const tabela = `<table><thead><tr>
<th style="width:5%">Nº do log</th><th style="width:10%">Data e hora (servidor)</th><th style="width:10%">Usuário</th><th style="width:7%">Ação</th>
<th style="width:19%">Registro</th><th style="width:13%">Campo</th><th style="width:10%">Valor anterior</th><th style="width:10%">Valor novo</th><th>Motivo</th></tr></thead><tbody>
${corpoAgrupado(linhas, 9, l => `<tr>${l.primeira ? `<td class="c" rowspan="${l.n}">${l.seq}</td><td rowspan="${l.n}">${l.quando}</td><td rowspan="${l.n}">${esc(l.usuario)}</td><td rowspan="${l.n}">${l.acao}</td><td rowspan="${l.n}">${esc(l.registro)}</td>` : ''}<td>${esc(l.campo)}</td><td>${v(l.antes, '(vazio)')}</td><td>${v(l.depois, '(removido)')}</td>${l.primeira ? `<td rowspan="${l.n}">${l.motivo ? esc(l.motivo) : '—'}</td>` : ''}</tr>`)}
</tbody></table>`;

const quadroExcluidos = excluidos.length ? `<h3>Registros excluídos no período: conteúdo guardado</h3>
<table><thead><tr><th style="width:6%">Nº do log</th><th style="width:11%">Excluído em</th><th style="width:10%">Por</th><th style="width:20%">Registro</th><th>Conteúdo do registro no momento da exclusão</th></tr></thead><tbody>
${corpoAgrupado(excluidos, 5, e => `<tr><td class="c">${e.seq}</td><td>${e.quando}</td><td>${esc(e.usuario)}</td><td>${esc(e.registro)}</td><td>${e.guardado.map(([c, x]) => `<b>${esc(c)}:</b> ${esc(x)}`).join(' · ')}</td></tr>`)}
</tbody></table>` : '';

const resumo = `<h3>Resumo do período</h3><div class="dois"><table><thead><tr><th>Ação</th><th>Registros do log</th></tr></thead><tbody>${Object.entries(porAcao).map(([a, n]) => `<tr><td>${a}</td><td class="n">${n}</td></tr>`).join('')}<tr class="total"><td>Total</td><td class="n">${EVENTOS.length}</td></tr></tbody></table>
<table><thead><tr><th>Usuário</th><th>Registros do log</th></tr></thead><tbody>${Object.entries(porUsuario).map(([u, n]) => `<tr><td>${esc(u)}</td><td class="n">${n}</td></tr>`).join('')}</tbody></table></div>
<div class="conf">Conferência: sequência do log de ${min} a ${max}, ${semLacunas ? '<b>sem lacunas</b>' : '<b class="flag">com lacunas</b>'}. Campos alterados no período: ${linhas.length}.</div>`;

const CSS = `@page{size:A4 landscape;margin:10mm 10mm 16mm 10mm}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;font-size:8.5pt;color:#111;margin:0}
table{border-collapse:collapse;width:100%;table-layout:fixed}thead{display:table-header-group}
th{background:#e9e9e9;border:1px solid #333;font-size:7pt;padding:2px 3px;text-align:center}
td{border:1px solid #999;padding:2px 4px;font-size:7.5pt;vertical-align:top}td.n{text-align:right}td.c{text-align:center}tr{page-break-inside:avoid}
i.rem{color:#8a1f11}tr.gm td{background:#3d4752;color:#fff;font-size:8pt;border-color:#333}tr.gt td{background:#d9d9d9;font-size:7.5pt;border-color:#999}tr.total td{background:#f1f1f1;font-weight:bold}.flag{color:#b00020}
.conf{margin:6px 0;padding:3px 8px;border:1px solid #2e7d32;background:#eaf5ea;font-size:8pt}
h3{font-size:9pt;margin:8px 0 3px;break-after:avoid;page-break-after:avoid}.dois{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.marca{position:fixed;top:40%;left:12%;font-size:70pt;color:rgba(200,0,0,.08);transform:rotate(-20deg);font-weight:bold;pointer-events:none}
.nota{page-break-before:always}.nota h2{font-size:13pt;margin:0 0 4px}.nota p{margin:2px 0 8px;font-size:9pt}.nota table{table-layout:auto}.nota td,.nota th{font-size:8pt}`;

const NOTA = `<div class="nota"><h2>Modelo: como ler e de onde vem cada coluna</h2>
<p>Dados <b>fictícios</b>. O cabeçalho e o rodapé seguem o <b>padrão dos relatórios</b>; o que é próprio deste relatório está abaixo. A página só existe no modelo.</p>
<table><thead><tr><th style="width:16%">Coluna</th><th style="width:26%">De onde vem</th><th>Regra</th></tr></thead><tbody>
<tr><td>Nº do log</td><td>Trilha de auditoria (<code>auditoria.id</code>)</td><td>Numeração contínua gerada pelo banco. O relatório confere se não há lacunas no período.</td></tr>
<tr><td>Data e hora</td><td>Hora do servidor</td><td>Nunca a hora do computador de quem usou.</td></tr>
<tr><td>Usuário</td><td>Quem estava autenticado</td><td>Nome e função; nunca digitado.</td></tr>
<tr><td>Ação</td><td>Inclusão, alteração, inativação, reativação e exclusão</td><td>A exclusão é <b>lógica</b>: o registro sai das listas, mas nada se apaga do banco. A trilha guarda quem excluiu, quando e por quê.</td></tr>
<tr><td>Grupos: módulo e tela</td><td>Módulo do iLabs a que a tela pertence (Principal, Estoque…) e o nome da tela</td><td>O relatório agrupa por <b>módulo</b> e, dentro dele, por <b>tela</b>, com o número de registros do log em cada grupo. A numeração do log segue a data, por isso pode saltar entre grupos.</td></tr>
<tr><td>Registro</td><td>Identificador legível</td><td>Mostra o código e o nome, não o número interno.</td></tr>
<tr><td>Campo, valor anterior e valor novo</td><td>Diferença entre "antes" e "depois" do registro</td><td>Uma linha por campo alterado; um registro do log com vários campos repete o número e agrupa as linhas.</td></tr>
<tr><td>(removido) e (vazio)</td><td>Campo esvaziado na alteração</td><td>Quando alguém apaga o conteúdo de um campo, o valor anterior continua visível e o novo aparece como <i>(removido)</i>.</td></tr>
<tr><td>Registros excluídos: conteúdo guardado</td><td>Cópia do registro no momento da exclusão (campo <code>antes</code> da trilha)</td><td>Permite saber o que foi excluído mesmo depois que o registro sai das listas. Sem exclusão física, o conteúdo nunca se perde.</td></tr>
<tr><td>Motivo</td><td>Justificativa informada na alteração</td><td>Obrigatória nas alterações e inativações.</td></tr>
<tr><td>Resumo e conferência</td><td>Calculados na emissão</td><td>Totais por ação e usuário, e a verificação de lacunas na numeração.</td></tr></tbody></table>
<p style="margin-top:8px"><b>Filtros previstos na emissão:</b> período, módulo, tela, registro, usuário e ação. <b>Variações do mesmo layout:</b> registro de acessos (entradas, falhas e bloqueios) e assinaturas eletrônicas (quem assinou, com qual significado). <b>A validar:</b> classificação "Confidencial" e as assinaturas do rodapé.</p></div>`;

const corpo = (modelo) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório de trilha de auditoria (log)${modelo ? ' · Modelo' : ''}</title><style>${ch.CSS}${CSS}</style></head><body>
${modelo ? '<div class="marca">MODELO</div>' : ''}${ch.cabecalho(d)}${tabela}${quadroExcluidos}${resumo}${ch.assinaturas(d)}${modelo ? NOTA : ''}</body></html>`;

(async () => {
  const b = await chromium.launch();
  for (const [nome, modelo] of [['trilha-auditoria-modelo', true], ['trilha-auditoria-relatorio', false]]) {
    const f = path.join(__dirname, nome + '.html'); fs.writeFileSync(f, corpo(modelo));
    const p = await b.newPage(); await p.goto('file://' + f);
    await p.pdf({ path: path.join(__dirname, nome + '.pdf'), format: 'A4', landscape: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: ch.rodape(d), margin: MARGEM });
    await p.close();
  }
  await b.close();
})();
