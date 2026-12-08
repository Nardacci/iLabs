const {chromium}=require('playwright');
const rel=[['rm03-modelo','RM03 · layout v1.0'],['mapa-movimentacao-modelo','MOV-01 · layout v1.0']];
(async()=>{const b=await chromium.launch();
for(const [n,c] of rel){const p=await b.newPage();await p.goto('file://'+process.cwd()+'/'+n+'.html');
await p.pdf({path:n+'.pdf',format:'A4',landscape:true,printBackground:true,displayHeaderFooter:true,headerTemplate:'<span></span>',
footerTemplate:'<div style="width:100%;font-size:7px;font-family:Arial;padding:0 10mm;display:flex;justify-content:space-between;border-top:1px solid #999;padding-top:3px"><span>Emissão nº <b>2026-000123</b> · 08/12/2026 14:32 (hora do servidor) · emitido por <b>Usuário Exemplo</b> · Classificação: <b>Interna</b></span><span>'+c+' · Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>',margin:{top:'10mm',bottom:'16mm',left:'10mm',right:'10mm'}});}
await b.close()})()
