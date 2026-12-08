// Cabeçalho e rodapé padrão dos relatórios do iLabs.
// Toda a estrutura é a mesma; o que muda vem da DEFINIÇÃO do relatório (um .json por relatório).
// Na versão real, a definição fica num cadastro de relatórios com versão, e a EMISSÃO (número, data,
// hora, usuário, páginas) é gerada pelo banco. Aqui os dados da emissão são fictícios.
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const EMISSAO_EXEMPLO = { numero: '2026-000123', data_hora: '08/12/2026 14:32', usuario: 'Usuário Exemplo' };

const CSS = `
.ch{border:1px solid #333;margin-bottom:5px;display:grid;grid-template-columns:30mm 1fr 2.4fr 1.3fr;font-family:Arial,Helvetica,sans-serif;color:#111}
.ch-cel{padding:3px 6px;border-right:1px solid #bbb}.ch-cel:last-child{border-right:0}
.ch-rot{display:block;font-size:6.5pt;color:#555;text-transform:uppercase;letter-spacing:.03em;margin-top:3px}
.ch-rot:first-child{margin-top:0}
.ch-val{font-weight:bold;font-size:9pt;display:block}.ch-val.n{font-weight:normal}
.ch-logo{display:flex;align-items:center;justify-content:center;padding:4px}
.ch-caixa-logo{width:100%;height:100%;min-height:15mm;border:1px dashed #888;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:bold;font-size:11pt;color:#888;text-align:center}
.ch-caixa-logo span{font-weight:normal;font-size:6.5pt;margin-top:2px}
.ch-tit{text-align:center;padding:6px 4px 4px;display:flex;flex-direction:column;justify-content:center;align-items:center}
.ch-sup{font-weight:bold;font-size:10pt;letter-spacing:.06em}
.ch-nome{font-weight:bold;font-size:11.5pt;margin:2px 0}
.ch-sub{font-size:8pt;color:#444;margin-top:2px}
.ch-selo{display:inline-block;border:1px solid #333;padding:2px 28px;font-weight:bold;margin-top:4px;font-size:8.5pt}
.ch-aviso{background:#fff4d6;border:1px solid #d9a400;padding:2px 6px;font-size:7.5pt;margin-top:4px;display:inline-block}
.ch-assin{display:flex;gap:40px;margin-top:22px;font-family:Arial,Helvetica,sans-serif}
.ch-assin div{flex:1;border-top:1px solid #000;text-align:center;padding-top:3px;font-size:7.5pt}
`;

function referencia(r, filtros) {
  let h = '';
  const m = r.modo;
  if (m === 'periodo' || m === 'periodo_e_posicao') {
    h += `<span class="ch-rot">Período</span><span class="ch-val">${esc(r.periodo)}</span>`;
    h += `<span class="ch-rot">Tipo de período</span><span class="ch-val n">${esc(r.tipo_periodo)}</span>`;
  }
  if (m === 'posicao' || m === 'periodo_e_posicao') h += `<span class="ch-rot">Posição em</span><span class="ch-val">${esc(r.posicao)}</span>`;
  if (m === 'mes') h += `<span class="ch-rot">Mês de referência</span><span class="ch-val">${esc(r.mes)}</span>`;
  if (filtros) h += `<span class="ch-rot">Filtros</span><span class="ch-val n">${esc(filtros)}</span>`;
  if (r.aberto) h += `<span class="ch-aviso">Período em aberto: vale até a hora de emissão</span>`;
  return h;
}

function cabecalho(d) {
  const sup = d.titulo_superior ? `<div class="ch-sup">${esc(d.titulo_superior)}</div>` : '';
  const sub = d.subtitulo ? `<div class="ch-sub">${esc(d.subtitulo)}</div>` : '';
  const selo = d.selo ? `<div class="ch-selo">${esc(d.selo)}</div>` : '';
  const origem = d.origem ? `<span class="ch-rot">Origem</span><span class="ch-val n">${esc(d.origem)}</span>` : '';
  return `<div class="ch">
  <div class="ch-cel ch-logo"><div class="ch-caixa-logo">LOGO<br><span>da empresa<br>até 30 × 18 mm</span></div></div>
  <div class="ch-cel"><span class="ch-rot">Código do relatório</span><span class="ch-val">${esc(d.codigo)} · layout v${esc(d.versao_layout)}</span><span class="ch-rot">Tipo</span><span class="ch-val n">${esc(d.tipo)}</span>${origem}</div>
  <div class="ch-cel ch-tit">${sup}<div class="ch-nome">${esc(d.titulo)}</div>${sub}${selo}</div>
  <div class="ch-cel">${referencia(d.referencia, d.filtros)}</div>
</div>`;
}

function assinaturas(d) {
  return d.assinaturas && d.assinaturas.length ? `<div class="ch-assin">${d.assinaturas.map(a => `<div>${esc(a)}</div>`).join('')}</div>` : '';
}

function rodape(d, e = EMISSAO_EXEMPLO) {
  return `<div style="width:100%;font-size:7px;font-family:Arial;padding:0 10mm;display:flex;justify-content:space-between;border-top:1px solid #999;padding-top:3px"><span>Emissão nº <b>${esc(e.numero)}</b> · ${esc(e.data_hora)} (hora do servidor) · emitido por <b>${esc(e.usuario)}</b> · Classificação: <b>${esc(d.classificacao)}</b></span><span>${esc(d.codigo)} · layout v${esc(d.versao_layout)} · Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`;
}

module.exports = { CSS, cabecalho, assinaturas, rodape, EMISSAO_EXEMPLO, esc };
