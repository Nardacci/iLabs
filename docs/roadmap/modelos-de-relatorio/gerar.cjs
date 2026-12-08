// Regenera os PDFs de modelo. Uso (precisa do Playwright): node gerar.cjs
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ch = require('./cabecalho.cjs');
const def = n => JSON.parse(fs.readFileSync(path.join(__dirname, 'definicoes', n + '.json'), 'utf-8'));
const MARGEM = { top: '10mm', bottom: '16mm', left: '10mm', right: '10mm' };

function injeta(html, d) {
  const sub = (tag, conteudo) => html = html.replace(new RegExp(`<!--${tag}-->[\\s\\S]*?<!--/${tag}-->`), `<!--${tag}-->${conteudo}<!--/${tag}-->`);
  sub('CHCSS', `<style>${ch.CSS}</style>`); sub('CH', ch.cabecalho(d)); sub('AS', ch.assinaturas(d));
  return html;
}

const ORIGEM = { E: ['Sistema', '#e3f2fd'], D: ['Definição do relatório', '#fff4d6'], C: ['Cadastro da empresa', '#e8f5e9'], M: ['Escolha na emissão', '#f3e5f5'] };
const CAMPOS = [
  ['Cabeçalho', null],
  ['Logo', 'C', 'Opcional', 'Imagem PNG ou SVG até 30 × 18 mm. Sem logo, a caixa fica em branco'],
  ['Código do relatório', 'D', 'Obrigatório', 'MOV-01'],
  ['Versão do layout', 'D', 'Obrigatório', 'v1.0 (muda quando o layout muda; cada emissão guarda a versão que usou)'],
  ['Tipo', 'D', 'Obrigatório', 'Oficial, regulatório, gerencial ou operacional'],
  ['Origem ou norma', 'D', 'Opcional', 'Formulário oficial da autoridade sanitária'],
  ['Linha acima do título', 'D', 'Opcional', 'AUTORIDADE SANITÁRIA'],
  ['Título', 'D', 'Obrigatório', 'MAPA DE MOVIMENTAÇÃO DE MATERIAL'],
  ['Subtítulo', 'D', 'Opcional', 'Visão por material · valores em R$'],
  ['Selo', 'D', 'Opcional', 'INDÚSTRIA / DISTRIBUIDORA'],
  ['Modo de referência', 'D', 'Obrigatório', 'Período; posição em; período e posição; mês de referência; ou nenhum'],
  ['Período, posição ou mês', 'M', 'Conforme o modo', '01/12/2026 a 08/12/2026'],
  ['Tipo de período', 'E', 'Automático', 'Mês fechado, em aberto ou livre'],
  ['Aviso de período em aberto', 'E', 'Automático', 'Aparece quando o período não terminou'],
  ['Filtros por extenso', 'M', 'Conforme a definição', 'Todos os grupos · todas as situações (o sistema escreve o que foi escolhido)'],
  ['Faixa da empresa', 'D', 'Desligada (padrão)', 'Razão social, CNPJ, AFE, licença; só se a norma ou o cliente exigir'],
  ['Corpo', null],
  ['Assinaturas', 'D', 'Opcional', 'Lista de papéis; as linhas ficam sempre em branco'],
  ['Rodapé (toda página)', null],
  ['Número da emissão', 'E', 'Automático', '2026-000123'],
  ['Data e hora', 'E', 'Automático', 'Hora do servidor, nunca do navegador'],
  ['Emitido por', 'E', 'Automático', 'Usuário que emitiu'],
  ['Classificação', 'D', 'Obrigatório', 'Pública, interna ou confidencial'],
  ['Código e versão do layout', 'D', 'Obrigatório', 'MOV-01 · layout v1.0'],
  ['Página x de y', 'E', 'Automático', 'Página 1 de 3'],
];

function paginaPadrao() {
  const linhas = CAMPOS.map(c => c[1] === null
    ? `<tr class="sec"><td colspan="4">${c[0]}</td></tr>`
    : `<tr><td>${c[0]}</td><td style="background:${ORIGEM[c[1]][1]}">${ORIGEM[c[1]][0]}</td><td>${c[2]}</td><td>${c[3]}</td></tr>`).join('');
  const leg = Object.values(ORIGEM).map(([n, cor]) => `<span style="background:${cor};border:1px solid #999;padding:1px 8px;margin-right:6px">${n}</span>`).join('');
  const variacoes = ['rm03', 'mapa-movimentacao', 'rc08', 'cadastro-de-enderecos'].map(n => { const d = def(n); return `<div class="var"><div class="vt">${d.codigo} · ${d.tipo} · referência: ${d.referencia.modo.replace(/_/g, ' ')}</div>${ch.cabecalho(d)}${ch.assinaturas(d) ? '' : ''}</div>`; }).join('');
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Cabeçalho e rodapé padrão dos relatórios</title><style>${ch.CSS}
@page{size:A4 landscape;margin:10mm 10mm 14mm 10mm}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;font-size:8.5pt;margin:0}
h1{font-size:14pt;margin:0 0 2px}h2{font-size:10.5pt;margin:8px 0 4px}p{margin:2px 0 6px;font-size:8.5pt}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:2px 5px;font-size:7.8pt;text-align:left;vertical-align:top}th{background:#e9e9e9}
tr.sec td{background:#d0d0d0;font-weight:bold}.pg{page-break-after:always}.var{margin-bottom:8px}.vt{font-size:7.5pt;color:#555;margin-bottom:2px}
.caixa{border:1px solid #888;background:#f7f7f7;padding:4px 8px;margin-top:6px;font-size:8pt}
.rod{border-top:1px solid #999;padding-top:3px;margin-top:6px}</style></head><body>
<div class="pg"><h1>Cabeçalho e rodapé padrão dos relatórios do iLabs</h1>
<p>A estrutura é <b>a mesma em todos os relatórios</b>. O que muda vem da <b>definição do relatório</b> (título, tipo, tipo de referência, assinaturas...); o resto é gerado pelo sistema na emissão. O relatório nunca monta o próprio cabeçalho. <b>Dados fictícios.</b></p>
<h2>Como fica (exemplo: Mapa de movimentação)</h2>
${ch.cabecalho(def('mapa-movimentacao'))}
<div style="height:34mm;border:1px dashed #bbb;display:flex;align-items:center;justify-content:center;color:#999">corpo do relatório: tabelas, totais e conferências de cada relatório</div>
${ch.assinaturas(def('mapa-movimentacao'))}
<div class="rod">${ch.rodape(def('mapa-movimentacao')).replace('width:100%;','').replace('padding:0 10mm;','').replace('<span class="pageNumber"></span>','1').replace('<span class="totalPages"></span>','2')}</div>
<div class="caixa"><b>Como pensar:</b> cada relatório tem uma <b>definição</b> guardada no cadastro de relatórios, com versão. A <b>emissão</b> (número, data e hora, usuário, páginas, aviso de período, filtros por extenso) é registrada pelo banco e é ela que dá o número do rodapé. <b>Mudar o layout cria uma versão nova</b>; as emissões antigas continuam mostrando a versão que usaram. Relatório oficial pode ter regras próprias, e o cabeçalho padrão <b>só acrescenta</b> sem mudar o formulário.</div></div>
<div class="pg"><h1>Parâmetros: de onde vem cada informação</h1><p>${leg}</p><table><tr><th style="width:20%">Campo</th><th style="width:16%">Origem</th><th style="width:14%">Obrigatoriedade</th><th>Exemplo ou regra</th></tr>${linhas}</table></div>
<div><h1>O mesmo cabeçalho em relatórios diferentes</h1><p>Só mudam os parâmetros: título, tipo, selo, subtítulo e o <b>modo de referência</b> (período, período e posição, ou só posição). A estrutura, o rodapé e a ordem dos campos são iguais.</p>${variacoes}</div></body></html>`;
}

(async () => {
  const b = await chromium.launch();
  const imprime = async (html, saida, rodape) => {
    const p = await b.newPage(); await p.setContent(html, { waitUntil: 'load' });
    await p.pdf({ path: path.join(__dirname, saida), format: 'A4', landscape: true, printBackground: true, displayHeaderFooter: !!rodape, headerTemplate: '<span></span>', footerTemplate: rodape || '<span></span>', margin: MARGEM });
    await p.close();
  };
  for (const [html, defn] of [['rm03-modelo', 'rm03'], ['mapa-movimentacao-modelo', 'mapa-movimentacao']]) {
    const f = path.join(__dirname, html + '.html'); const d = def(defn);
    const novo = injeta(fs.readFileSync(f, 'utf-8'), d); fs.writeFileSync(f, novo);
    const p = await b.newPage(); await p.goto('file://' + f);
    await p.pdf({ path: path.join(__dirname, html + '.pdf'), format: 'A4', landscape: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: ch.rodape(d), margin: MARGEM }); await p.close();
  }
  // Relatório limpo (sem marca "MODELO", sem página de nota, sem cor de exemplo)
  {
    const d = def('mapa-movimentacao');
    let h = fs.readFileSync(path.join(__dirname, 'mapa-movimentacao-modelo.html'), 'utf-8');
    h = h.replace(/<div class="marca">MODELO<\/div>/, '').replace(/<div class="nota">[\s\S]*<\/div>\s*<\/body>/, '</body>').replace('.exemplo{color:#8a5a00}', '.exemplo{color:inherit}');
    h = h.replace(/(<style>[\s\S]*?\.exemplo\{)color:#8a5a00(\})/g, '$1color:inherit$2');
    h = h.replace(/<div class="ch-caixa-logo">[\s\S]*?<\/span><\/div>/, '<div class="ch-caixa-logo" style="border:0"></div>');
    const f = path.join(__dirname, 'mapa-movimentacao-relatorio.html'); fs.writeFileSync(f, h);
    const pg = await b.newPage(); await pg.goto('file://' + f);
    await pg.pdf({ path: path.join(__dirname, 'mapa-movimentacao-relatorio.pdf'), format: 'A4', landscape: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: ch.rodape(d), margin: MARGEM }); await pg.close();
  }
  const html = paginaPadrao(); fs.writeFileSync(path.join(__dirname, 'padrao-cabecalho-rodape.html'), html);
  await imprime(html, 'padrao-cabecalho-rodape.pdf', ch.rodape(def('mapa-movimentacao')).replace('MOV-01', 'Padrão'));
  await b.close();
})();
