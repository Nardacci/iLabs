#!/usr/bin/env python3
"""Inventário das tabelas do legado (LabMedSys) e das entidades da versão nova.
Só leitura. Uso: python3 inventario_tabelas.py <pasta do labmedsys_homol> <pasta de saída>
Gera inventario-tabelas.csv e resumo.json."""
import csv, json, os, re, sys, collections

raiz, saida = sys.argv[1], sys.argv[2]
MODULOS = {'1.principal': 'Principal', '2.producao': 'Produção', '3.estoque': 'Estoque',
           '4.controle_qualidade': 'Controle da Qualidade', '5.garantia_qualidade': 'Garantia da Qualidade',
           '6.controle_documento': 'Controle de Documentos', '7.comercial': 'Comercial'}
linhas = []
for pasta, modulo in MODULOS.items():
    for dp, _, fs in os.walk(os.path.join(raiz, pasta)):
        if not dp.replace('\\', '/').endswith('DB/Tables'):
            continue
        for f in fs:
            if not f.lower().endswith('.sql'):
                continue
            txt = open(os.path.join(dp, f), encoding='utf-8-sig', errors='ignore').read()
            m = re.search(r'CREATE TABLE\s+\[dbo\]\.\[([^\]]+)\]', txt, re.I)
            if not m:
                continue
            nome = m.group(1)
            cols = re.findall(r'^\s*\[([^\]]+)\]\s+[A-Za-z]', txt, re.M)
            cols = [c for c in cols if c.upper() not in ('CONSTRAINT',)]
            fks = re.findall(r'REFERENCES\s+\[dbo\]\.\[([^\]]+)\]', txt, re.I)
            linhas.append({'modulo': modulo, 'tabela': nome, 'colunas': len(cols), 'fks_saida': len(fks),
                           'aponta_para': ';'.join(sorted(set(fks)))})
# quantas tabelas apontam para cada tabela (dentro do mesmo módulo)
entrada = collections.Counter()
for l in linhas:
    for t in l['aponta_para'].split(';'):
        if t:
            entrada[(l['modulo'], t)] += 1
def norm(n):
    n = n.upper()
    for p in ('TBL_', 'SIS_', 'GBL_', 'STQ_', 'PRD_'):
        if n.startswith(p):
            n = n[len(p):]
    return re.sub(r'[^A-Z0-9]', '', n)
por_nome = collections.defaultdict(set)
for l in linhas:
    por_nome[norm(l['tabela'])].add(l['modulo'])
for l in linhas:
    l['fks_entrada'] = entrada[(l['modulo'], l['tabela'])]
    l['conceito'] = norm(l['tabela'])
    l['modulos_com_mesmo_nome'] = len(por_nome[l['conceito']])
    n = l['tabela'].upper()
    l['pista'] = ('log/histórico/auditoria' if re.search(r'(^|_)(LOG|HIST|HISTORICO|AUDIT|AUDITORIA|TRILHA)(_|$)', n)
                  else 'temporária' if re.search(r'(^|_)(TMP|TEMP|TEMPORARIA|BKP|BACKUP|OLD)(_|$)', n)
                  else 'lista pequena' if l['colunas'] <= 4 and l['fks_saida'] == 0
                  else '')
with open(os.path.join(saida, 'inventario-tabelas.csv'), 'w', newline='', encoding='utf-8') as fh:
    w = csv.DictWriter(fh, fieldnames=list(linhas[0].keys()), delimiter=';')
    w.writeheader(); w.writerows(sorted(linhas, key=lambda x: (x['modulo'], x['tabela'])))
res = {'total': len(linhas), 'por_modulo': collections.Counter(l['modulo'] for l in linhas),
       'pistas': collections.Counter(l['pista'] or 'outras' for l in linhas),
       'mesmo_nome_em_2_ou_mais_modulos': sum(1 for c, m in por_nome.items() if len(m) > 1),
       'tabelas_nessas': sum(1 for l in linhas if l['modulos_com_mesmo_nome'] > 1)}
json.dump(res, open(os.path.join(saida, 'resumo-inventario.json'), 'w'), ensure_ascii=False, indent=1)
print(json.dumps(res, ensure_ascii=False, indent=1))
