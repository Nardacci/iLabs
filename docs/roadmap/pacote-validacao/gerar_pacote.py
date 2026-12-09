"""Fase 0 do estudo 'ferramentas de validação para o cliente'.
Lê os requisitos RF-ACE (docs/seguranca-e-acesso.md) e os testes etiquetados
(banco/testes/testes_login_seguranca.mjs) e gera a planilha do pacote.
Uso: python3 docs/roadmap/pacote-validacao/gerar_pacote.py
"""
import re, pathlib
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation

raiz = pathlib.Path(__file__).resolve().parents[3]
doc = (raiz / 'docs/seguranca-e-acesso.md').read_text(encoding='utf-8')
teste = (raiz / 'banco/testes/testes_login_seguranca.mjs').read_text(encoding='utf-8').splitlines()

reqs = []
for l in doc.splitlines():
    m = re.match(r'\| (RF-ACE-\d{3}) \| (.+?) \| (.+?) \|$', l)
    if m: reqs.append(tuple(x.replace('**', '') for x in m.groups()))

# testes: cada registrar('descrição' ...) pertence ao último console.log('RF-ACE-nnn: ...')
testes, atual = [], None
for i, l in enumerate(teste, 1):
    m = re.search(r"console\.log\('(RF-ACE-\d{3}):", l)
    if m: atual = m.group(1); continue
    if re.search(r"console\.log\('(?!RF-ACE)", l): atual = None
    m = re.search(r"registrar\((['`])(.+?)\1\s*,", l)
    if m and atual: testes.append((atual, m.group(2), i))

wb = Workbook()
cab = PatternFill('solid', fgColor='D9D9D9')
def aba(nome, colunas, linhas, larg):
    ws = wb.create_sheet(nome)
    ws.append(colunas)
    for c in ws[1]: c.font = Font(bold=True); c.fill = cab; c.alignment = Alignment(wrap_text=True, vertical='top')
    for r in linhas: ws.append(r)
    for i, w in enumerate(larg): ws.column_dimensions[chr(65 + i)].width = w
    ws.freeze_panes = 'A2'
    for row in ws.iter_rows(min_row=2):
        for c in row: c.alignment = Alignment(wrap_text=True, vertical='top')
    return ws
wb.remove(wb.active)

aba('Requisitos', ['Código', 'Descrição', 'Origem', 'Módulo', 'Situação'],
    [[c, d, o, 'Acesso e assinatura', 'vigente'] for c, d, o in reqs], [14, 70, 34, 22, 12])
aba('Testes', ['Código', 'Requisito', 'Verificação (texto do teste automático)', 'Tipo', 'Automático', 'Arquivo:linha'],
    [[f'T-{r[-3:]}-{n:02d}', r, d, 'a classificar', 'sim', f'banco/testes/testes_login_seguranca.mjs:{ln}']
     for r in sorted({t[0] for t in testes})
     for n, (rr, d, ln) in enumerate([t for t in testes if t[0] == r], 1)],
    [12, 14, 80, 16, 11, 52])
n_t = len(testes)
ws = aba('Rastreabilidade', ['Requisito', 'Descrição', 'Nº de testes', 'Situação da prova'],
    [[c, d, f'=COUNTIF(Testes!B:B,A{i})', f'=IF(C{i}=0,"sem teste","com teste (sem execução assinada)")']
     for i, (c, d, o) in enumerate(reqs, 2)], [14, 70, 14, 38])
aba('Execuções', ['Código', 'Teste', 'Versão do sistema', 'Ambiente', 'Executor', 'Data e hora', 'Resultado', 'Evidência (arquivo)', 'Incidente', 'Aprovador'],
    [], [12, 12, 16, 18, 18, 18, 12, 30, 12, 18])
wx = wb['Execuções']
dv = DataValidation(type='list', formula1='"passou,falhou,bloqueado"', allow_blank=True); wx.add_data_validation(dv); dv.add('G2:G500')
for nome, cols in [('Riscos', ['Processo', 'Risco', 'Probabilidade (1-5)', 'Gravidade (1-5)', 'Índice', 'Controle', 'Requisito', 'Risco residual']),
                   ('Fornecedor', ['Pergunta', 'Resposta do fornecedor', 'Evidência', 'Avaliação do cliente', 'Risco', 'Decisão']),
                   ('Versões', ['Versão', 'Data', 'O que mudou', 'Requisitos afetados', 'Testes a repetir']),
                   ('Incidentes', ['Data', 'Descrição', 'Gravidade', 'Causa', 'Ação', 'Situação'])]:
    aba(nome, cols, [], [22] * len(cols))
p = aba('Painel', ['Indicador', 'Valor', 'Observação'], [
    ['Requisitos vigentes', '=COUNTA(Requisitos!A:A)-1', ''],
    ['Requisitos com ao menos um teste', '=COUNTIF(Rastreabilidade!C:C,">0")', ''],
    ['Cobertura de requisitos', '=IF(B2=0,0,B3/B2)', 'meta proposta: 100% nos de risco alto'],
    ['Execuções registradas', '=COUNTA(Execuções!A:A)-1', ''],
    ['Taxa de aprovação', '=IF(B5=0,"sem execução",COUNTIF(Execuções!G:G,"passou")/B5)', 'só conta o que foi executado e registrado'],
    ['Verificações automáticas ligadas aos requisitos', '=COUNTA(Testes!A:A)-1', 'o resto do arquivo de testes não tem etiqueta'],
], [48, 18, 52])
p['B4'].number_format = '0%'; p['B6'].number_format = '0%'
out = raiz / 'docs/roadmap/pacote-validacao/pacote-acesso-e-assinatura.xlsx'
wb.save(out)
print(f'{len(reqs)} requisitos, {n_t} verificações etiquetadas -> {out.name}')
for r in sorted({t[0] for t in testes}): print(r, sum(1 for t in testes if t[0] == r))
