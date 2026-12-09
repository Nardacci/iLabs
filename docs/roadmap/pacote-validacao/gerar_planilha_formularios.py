"""Gera a planilha dos quatro formulários de avaliação do cliente e do painel.
As perguntas vêm de docs/roadmap/formularios-de-avaliacao-do-cliente.md (fonte única).
Uso: python3 docs/roadmap/pacote-validacao/gerar_planilha_formularios.py
"""
import re, pathlib
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation

pasta = pathlib.Path(__file__).resolve().parent
md = (pasta.parent / 'formularios-de-avaliacao-do-cliente.md').read_text(encoding='utf-8')

def perguntas(letra):
    sec = md.split(f'### Formulário {letra} ')[1].split('\n### ')[0].split('\n## ')[0]
    return [[c.strip().replace('**', '') for c in l.strip('|').split('|')]
            for l in sec.splitlines() if re.match(rf'\| {letra}\d+ ', l)]

wb = Workbook(); wb.remove(wb.active)
cab = PatternFill('solid', fgColor='D9D9D9')
def aba(nome, cols, larg, linhas=()):
    ws = wb.create_sheet(nome); ws.append(cols)
    for c in ws[1]: c.font = Font(bold=True); c.fill = cab; c.alignment = Alignment(wrap_text=True, vertical='top')
    for l in linhas: ws.append(l)
    for i, w in enumerate(larg): ws.column_dimensions[chr(65 + i)].width = w
    ws.freeze_panes = 'A2'
    return ws
def lista(ws, itens, faixa):
    dv = DataValidation(type='list', formula1='"' + ','.join(itens) + '"', allow_blank=True)
    ws.add_data_validation(dv); dv.add(faixa)

ESC = ['Atende', 'Atende em parte', 'Não atende', 'Não se aplica']
# A: uma linha por pergunta
A = perguntas('A')
wa = aba('A Fornecedor', ['#', 'Pergunta', 'Artigo', 'Resposta do fornecedor', 'Evidência (arquivo)', 'Avaliação do cliente', 'Pontos'],
         [6, 70, 10, 40, 28, 20, 9], [[a, p, art, '', '', '', f'=IF(F{i}="Atende",2,IF(F{i}="Atende em parte",1,IF(F{i}="Não atende",0,"")))']
                                       for i, (a, p, art) in enumerate(A, 2)])
lista(wa, ESC, f'F2:F{len(A)+1}')
for r in wa.iter_rows(min_row=2):
    for c in r: c.alignment = Alignment(wrap_text=True, vertical='top')
# B: uma linha por avaliação
wb_ = aba('B Funções', ['Data', 'Módulo e tela', 'Avaliador', 'B1 Consegui fazer a tarefa?', 'B2 Resultado esperado?', 'B3 Mensagens claras (1-5)',
                        'B4 Faltou algo?', 'B5 Nota geral (1-5)', 'B6 Tipo', 'B7 Gravidade (se defeito)', 'Ação aberta (código)'],
          [12, 30, 18, 16, 18, 14, 40, 12, 14, 20, 18])
lista(wb_, ['Sim', 'Com ajuda', 'Não'], 'D2:D1000'); lista(wb_, ESC[:3], 'E2:E1000')
lista(wb_, ['1', '2', '3', '4', '5'], 'F2:F1000'); lista(wb_, ['1', '2', '3', '4', '5'], 'H2:H1000')
lista(wb_, ['defeito', 'melhoria', 'dúvida'], 'I2:I1000'); lista(wb_, ['impede o uso', 'atrapalha', 'pequeno'], 'J2:J1000')
# C: uma linha por versão
wc = aba('C Aceite', ['Versão', 'Data', 'C1 Li o que mudou?', 'C2 Testes repetidos?', 'C3 Regressão?', 'C4 Defeito que impede o uso aberto?',
                      'C5 Decisão', 'C6 Assinado por (eletrônico)'], [12, 12, 16, 20, 16, 22, 22, 28])
lista(wc, ['Sim', 'Não'], 'C2:C200'); lista(wc, ESC[:3], 'D2:D200'); lista(wc, ['Sim', 'Não'], 'E2:E200')
lista(wc, ['Sim', 'Não'], 'F2:F200'); lista(wc, ['Aceita', 'Aceita com restrição', 'Não aceita'], 'G2:G200')
# D: uma linha por avaliação periódica
wd = aba('D Periódica', ['Período', 'D1 Adequado ao procedimento?', 'D2 Incidentes no período', 'D2 Incidentes resolvidos', 'D3 Mudança de processo não acompanhada',
                         'D4 Satisfação (1-5)', 'D5 Recomendaria (0-10)', 'D6 Revalidar algo?'], [14, 26, 14, 14, 40, 14, 14, 24])
lista(wd, ESC[:3], 'B2:B100'); lista(wd, ['1', '2', '3', '4', '5'], 'F2:F100'); lista(wd, [str(i) for i in range(11)], 'G2:G100')

# Painel (as contas da seção 3.1 do documento)
rows = [
 ['Pontuação do fornecedor', "=IFERROR(SUM('A Fornecedor'!G2:G200)/(2*COUNT('A Fornecedor'!G2:G200)),\"sem respostas\")", '80% ou mais adequado; 60 a 79% com ressalvas; abaixo de 60% inadequado'],
 ['Faixa do fornecedor', '=IF(ISNUMBER(B2),IF(B2>=0.8,"adequado",IF(B2>=0.6,"adequado com ressalvas","inadequado: pedir auditoria")),"")', ''],
 ['Funções avaliadas (respostas)', "=COUNTA('B Funções'!A2:A1000)", ''],
 ['Nota média das funções', "=IFERROR(AVERAGE('B Funções'!H2:H1000),\"sem respostas\")", '4 a 5 boa; 3 a 3,9 rever; abaixo de 3 crítica'],
 ['Funções que atendem', "=IFERROR(COUNTIF('B Funções'!E2:E1000,\"Atende\")/COUNTA('B Funções'!E2:E1000),\"sem respostas\")", ''],
 ['Taxa de conclusão da tarefa', "=IFERROR(COUNTIF('B Funções'!D2:D1000,\"Sim\")/COUNTA('B Funções'!D2:D1000),\"sem respostas\")", ''],
 ['Defeitos que impedem o uso', "=COUNTIFS('B Funções'!I2:I1000,\"defeito\",'B Funções'!J2:J1000,\"impede o uso\")", 'qualquer um bloqueia o aceite da versão'],
 ['Versões avaliadas', "=COUNTA('C Aceite'!A2:A200)", ''],
 ['Versões aceitas sem regressão', "=IFERROR(COUNTIFS('C Aceite'!E2:E200,\"Não\",'C Aceite'!G2:G200,\"Aceita\")/COUNTA('C Aceite'!A2:A200),\"sem respostas\")", ''],
 ['Satisfação média', "=IFERROR(AVERAGE('D Periódica'!F2:F100),\"sem respostas\")", ''],
 ['Recomendação (NPS)', "=IFERROR((COUNTIF('D Periódica'!G2:G100,\">=9\")-COUNTIF('D Periódica'!G2:G100,\"<=6\"))/COUNT('D Periódica'!G2:G100)*100,\"sem respostas\")", 'de -100 a 100'],
]
wp = aba('Painel', ['Indicador', 'Valor', 'Faixa proposta (a empresa ajusta)'], [36, 22, 64], rows)
for c in ('B2', 'B6', 'B7', 'B10'): wp[c].number_format = '0%'
for c in ('B5', 'B11'): wp[c].number_format = '0.0'
wb.move_sheet('Painel', offset=-4)
out = pasta / 'planilha-formularios-de-avaliacao.xlsx'; wb.save(out)
print(f'{len(A)} perguntas do formulário A; {out.name}')
