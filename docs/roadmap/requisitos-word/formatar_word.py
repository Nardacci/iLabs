"""Deixa os .docx gerados pelo pandoc legíveis: página deitada, margens estreitas, tabelas com grade e cabeçalho cinza.
Uso: python3 docs/roadmap/requisitos-word/formatar_word.py arquivo.docx [...]"""
import sys
from docx import Document
from docx.enum.section import WD_ORIENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt

def sombrear(celula, cor):
    tc = celula._tc.get_or_add_tcPr()
    sh = OxmlElement('w:shd'); sh.set(qn('w:val'), 'clear'); sh.set(qn('w:color'), 'auto'); sh.set(qn('w:fill'), cor)
    tc.append(sh)

def bordas(tabela):
    tblPr = tabela._tbl.tblPr
    b = OxmlElement('w:tblBorders')
    for lado in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        e = OxmlElement(f'w:{lado}'); e.set(qn('w:val'), 'single'); e.set(qn('w:sz'), '4'); e.set(qn('w:color'), '9A9A9A'); b.append(e)
    tblPr.append(b)

for arq in sys.argv[1:]:
    d = Document(arq)
    for s in d.sections:
        s.orientation = WD_ORIENT.LANDSCAPE
        s.page_width, s.page_height = Cm(29.7), Cm(21.0)
        s.left_margin = s.right_margin = Cm(1.5); s.top_margin = s.bottom_margin = Cm(1.5)
    for t in d.tables:
        bordas(t)
        t.autofit = True
        for i, linha in enumerate(t.rows):
            for c in linha.cells:
                for p in c.paragraphs:
                    p.paragraph_format.space_after = Pt(1); p.paragraph_format.space_before = Pt(1)
                    for r in p.runs:
                        r.font.size = Pt(8.5)
                        if i == 0: r.font.bold = True
                if i == 0: sombrear(c, 'E6E6E6')
    d.save(arq)
