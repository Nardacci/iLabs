// Cabeçalho e rodapé padrão dos relatórios do iLabs.
// Toda a estrutura é a mesma; o que muda vem da DEFINIÇÃO do relatório (um .json por relatório).
// Na versão real, a definição fica num cadastro de relatórios com versão, e a EMISSÃO (número, data,
// hora, usuário, páginas) é gerada pelo banco. Aqui os dados da emissão são fictícios.
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const LOGO_SVG = `<svg viewBox="0 0 851 162" style="width:46mm;height:auto;display:block" role="img" aria-label="iLabPharma"><defs><linearGradient id="chl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8015"/><stop offset=".55" stop-color="#d9dde5"/><stop offset="1" stop-color="#ff8015"/></linearGradient></defs><g font-family="Arial, Helvetica, sans-serif" font-weight="800" letter-spacing="-7"><text x="0" y="125" font-size="154" fill="url(#chl)">i</text><text x="43" y="125" font-size="154" fill="#ff8015" textLength="340" lengthAdjust="spacingAndGlyphs">Lab</text><text x="398" y="125" font-size="154" fill="#1f2937" textLength="440" lengthAdjust="spacingAndGlyphs">Pharma</text></g></svg>`;
const EMISSAO_EXEMPLO = { numero: '2026-000123', data_hora: '08/12/2026 14:32', usuario: 'Usuário Exemplo' };

const CSS = `
.ch{border:1px solid #333;margin-bottom:5px;display:grid;grid-template-columns:58mm 1fr 58mm;font-family:Arial,Helvetica,sans-serif;color:#111}
.ch-cel{padding:3px 6px;border-right:1px solid #bbb}.ch-cel:last-child{border-right:0}
.ch-rot{display:block;font-size:6.5pt;color:#555;text-transform:uppercase;letter-spacing:.03em;margin-top:3px}
.ch-rot:first-child{margin-top:0}
.ch-val{font-weight:bold;font-size:9pt;display:block}.ch-val.n{font-weight:normal}
.ch-logo{display:flex;align-items:center;justify-content:flex-start;padding:4px 8px}
.ch-tit{text-align:center;padding:6px 4px 4px;display:flex;flex-direction:column;justify-content:center;align-items:center}
.ch-sup{font-weight:bold;font-size:10pt;letter-spacing:.06em}
.ch-nome{font-weight:bold;font-size:11.5pt;margin:2px 0}
.ch-sub{font-size:8pt;color:#444;margin-top:2px}
.ch-selo{display:inline-block;border:1px solid #333;padding:2px 28px;font-weight:bold;margin-top:4px;font-size:8.5pt}
.ch-aviso{background:#fff4d6;border:1px solid #d9a400;padding:2px 6px;font-size:7.5pt;margin-top:4px;display:inline-block}
.ch-assin{display:flex;gap:40px;margin-top:22px;font-family:Arial,Helvetica,sans-serif}
.ch-assin div{flex:1;border-top:1px solid #000;text-align:center;padding-top:3px;font-size:7.5pt}
`;

function referencia(r) {
  let h = '';
  const m = r.modo;
  if (m === 'periodo' || m === 'periodo_e_posicao') {
    h += `<span class="ch-rot">Período</span><span class="ch-val">${esc(r.periodo)}</span>`;
    h += `<span class="ch-rot">Tipo de período</span><span class="ch-val n">${esc(r.tipo_periodo)}</span>`;
  }
  if (m === 'posicao' || m === 'periodo_e_posicao') h += `<span class="ch-rot">Posição em</span><span class="ch-val">${esc(r.posicao)}</span>`;
  if (m === 'mes') h += `<span class="ch-rot">Mês de referência</span><span class="ch-val">${esc(r.mes)}</span>`;
  return h;
}

function cabecalho(d) {
  const sup = d.titulo_superior ? `<div class="ch-sup">${esc(d.titulo_superior)}</div>` : '';
  const sub = d.subtitulo ? `<div class="ch-sub">${esc(d.subtitulo)}</div>` : '';
  const selo = d.selo ? `<div class="ch-selo">${esc(d.selo)}</div>` : '';
  return `<div class="ch">
  <div class="ch-cel ch-logo">${LOGO_SVG}</div>
  <div class="ch-cel ch-tit">${sup}<div class="ch-nome">${esc(d.titulo)}</div>${sub}${selo}</div>
  <div class="ch-cel">${referencia(d.referencia)}</div>
</div>`;
}

function assinaturas(d) {
  return d.assinaturas && d.assinaturas.length ? `<div class="ch-assin">${d.assinaturas.map(a => `<div>${esc(a)}</div>`).join('')}</div>` : '';
}

function rodape(d, e = EMISSAO_EXEMPLO) {
  return `<div style="width:100%;font-size:7px;font-family:Arial;padding:0 10mm;display:flex;justify-content:space-between;border-top:1px solid #999;padding-top:3px"><span>Emissão nº <b>${esc(e.numero)}</b> · ${esc(e.data_hora)} (hora do servidor) · emitido por <b>${esc(e.usuario)}</b> · Classificação: <b>${esc(d.classificacao)}</b></span><span>${esc(d.codigo)} · layout v${esc(d.versao_layout)} · Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`;
}

module.exports = { CSS, cabecalho, assinaturas, rodape, EMISSAO_EXEMPLO, esc };
