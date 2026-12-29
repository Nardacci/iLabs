"""Prepara o Markdown de um documento de análise para o gerador de Word do modelo da equipe.

Uso: python3 preparar_fonte.py <entrada.md> <saida.md>
Depois, com o repositório do legado (labmedsys_homol) ao lado:
  python3 homologacao/ferramentas/gerar_docx.py --modelo "homologacao/modelos/LabMedSys - Modulo Principal - analise v1.0.docx" \
     --fonte <saida.md> --saida <arquivo.docx> --titulo "<título>" --data <dd/mm/aaaa> --descricao "<o que mudou>" \
     --modulo "iLabs – <área>" --sigla XXX
A capa, o histórico e os acrônimos vêm do modelo; por isso saem daqui a Ficha e a seção de acrônimos.
"""
import re, sys
s = open(sys.argv[1], encoding="utf-8").read()
s = re.sub(r"(?ms)^## Ficha do documento.*?(?=^## )", "", s)
s = re.sub(r"(?ms)^## 1\. Acrônimos.*?(?=^## )", "", s)
out = []
for l in s.split("\n"):
    if l.startswith("# ") or l.startswith(">"):
        continue
    m = re.match(r"^(#{2,3}) (.*)", l)
    if m:
        t = m.group(2)
        if m.group(1) == "##":
            l = "# " + re.sub(r"^\d+\.\s+", "", t).upper()
        else:
            l = "## " + t
    l = re.sub(r"(?<!!)\[([^\]]+)\]\([^)]+\)", r"\1", l)
    l = re.sub(r"!\[([^\]]*)\]\((?!/)([^)]+)\)", lambda m: "![%s](%s)" % (m.group(1), __import__("os").path.abspath(__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(sys.argv[1])), m.group(2)))), l)
    out.append(l)
open(sys.argv[2], "w", encoding="utf-8").write("\n".join(out))
