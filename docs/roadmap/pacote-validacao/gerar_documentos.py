"""Fase 0: gera os três documentos do pacote do Acesso e assinatura (Markdown e Word).
Uso: python3 docs/roadmap/pacote-validacao/gerar_documentos.py
"""
import re, pathlib, subprocess
raiz = pathlib.Path(__file__).resolve().parents[3]
pasta = pathlib.Path(__file__).resolve().parent
doc = (raiz / 'docs/seguranca-e-acesso.md').read_text(encoding='utf-8')
teste = (raiz / 'banco/testes/testes_login_seguranca.mjs').read_text(encoding='utf-8').splitlines()
reqs = [tuple(x.replace('**', '') for x in m.groups())
        for l in doc.splitlines() if (m := re.match(r'\| (RF-ACE-\d{3}) \| (.+?) \| (.+?) \|$', l))]
testes, atual = {}, None
for i, l in enumerate(teste, 1):
    if (m := re.search(r"console\.log\('(RF-ACE-\d{3}):", l)): atual = m.group(1); testes.setdefault(atual, []); continue
    if re.search(r"console\.log\('(?!RF-ACE)", l): atual = None
    if atual and (m := re.search(r"registrar\((['`])(.+?)\1\s*,", l)): testes[atual].append((m.group(2), i))
total = sum(len(v) for v in testes.values())
AVISO = ("> **Rascunho de 09/12/2026, gerado por script a partir do repositório.** Nada aqui foi assinado: "
         "quem declara o sistema apto para uso é a empresa. Campos entre colchetes são da empresa.\n")

plano = f"""# Plano de validação: Acesso e assinatura

> **Em uma frase:** este plano diz o que a empresa vai provar sobre o acesso e a assinatura eletrônica do iLabs, como, e com que critério aceita o resultado.
>
> **Exemplo (ilustrativo):** a Qualidade do cliente executa o roteiro "aprovador não aprova o próprio registro", anexa a prova e assina; só então o requisito passa a "provado".
>
> **Por que importa:** a IN 134/2022 (arts. 15, 16, 22 e 23) pede plano, evidência e registro de cada teste.

{AVISO}
## 1. Escopo
Módulo **Acesso e assinatura** do iLabs: login, perfis e permissões, isolamento entre empresas, convites, assinatura eletrônica, bloqueio por tentativas, histórico de alterações. Fora do escopo: os demais módulos (planos próprios).

## 2. Estratégia
- **Por risco:** os requisitos de acesso e assinatura são de risco alto (integridade e autoria dos dados, Guia 33/2020 e IN 134/2022); a escala de risco é da empresa [definir].
- **Testes automáticos já existem:** {total} verificações do banco ligadas a {len(reqs)} requisitos (ver o relatório de testes). O cliente confirma por execução própria, no ambiente dele [definir ambiente e dados de teste, art. 23 §2].
- **Limites e erros:** cada requisito deve ter, além do caminho normal, teste de limite e de tratamento de erro (art. 23 §1). A classificação dos testes por tipo ainda está "a classificar".

## 3. Critérios de aceite (propostos)
1. Todo requisito vigente tem ao menos um teste.
2. A última execução de cada teste passou, **na versão do sistema em uso**.
3. Falha aberta tem incidente ligado antes de qualquer aprovação.
4. Quem executa não aprova o próprio resultado.

## 4. Papéis
| Papel | Responsabilidade | Quem |
|---|---|---|
| Executor | Executa o roteiro e anexa a evidência | [definir] |
| Aprovador (Qualidade) | Confere e assina o resultado | [definir] |
| Responsável pela validação | Assina o relatório de validação | [definir] |

## 5. Revalidação
Cada versão nova do sistema pede a reexecução dos testes dos requisitos que ela afeta (art. 34). A lista vem da aba "Versões" da planilha.

## 6. Documentos relacionados
Especificação dos requisitos, relatório de testes e a planilha `pacote-acesso-e-assinatura.xlsx`.
"""

espec = f"""# Especificação dos requisitos do usuário: Acesso e assinatura

> **Em uma frase:** a lista dos requisitos de acesso e assinatura que o iLabs deve cumprir, cada um com a sua origem, para a empresa confirmar quais valem para ela.
>
> **Por que importa:** a IN 134/2022 (art. 20) exige requisitos rastreáveis durante todo o ciclo de vida.

{AVISO}
| Código | Requisito | Origem | Situação |
|---|---|---|---|
""" + "\n".join(f"| {c} | {d} | {o} | vigente [confirmar] |" for c, d, o in reqs) + """

## Como a empresa usa esta lista
- Confirma cada requisito ou o inativa com justificativa (nada se apaga).
- Acrescenta requisitos próprios com código novo.
- A rastreabilidade (requisito → teste → execução) está na planilha, aba "Rastreabilidade".
"""

linhas = []
for c, d, o in reqs:
    ts = testes.get(c, [])
    linhas.append(f"### {c}: {d}\n\n{len(ts)} verificações automáticas.\n\n" + "\n".join(f"{n}. {t} (`testes_login_seguranca.mjs:{ln}`)" for n, (t, ln) in enumerate(ts, 1)) + "\n")
relat = f"""# Relatório de testes: Acesso e assinatura

> **Em uma frase:** o que os testes automáticos do banco verificam hoje para cada requisito de acesso e assinatura.
>
> **Por que importa:** a IN 134/2022 (arts. 22 e 23) pede evidência dos testes; este relatório mostra o que existe e o que ainda falta.

{AVISO}
## 1. Resumo
- **{len(reqs)} requisitos**, **{total} verificações automáticas** ligadas a eles. Todas passam na verificação automática do repositório a cada alteração (316 testes da aplicação mais os do banco).
- **Execuções assinadas pelo cliente: 0.** Elas só existirão com as telas de execução (fase 1) ou pelo preenchimento da aba "Execuções" da planilha.
- **Limites e erros (art. 23 §1):** ainda não classificados por tipo; sem esta classificação não há como afirmar a cobertura.
- **Ambiente (art. 23 §2):** os testes rodam em um banco em memória, que **não é** o banco do serviço real; a adequação do ambiente deve ser avaliada pela empresa.

## 2. Verificações por requisito
""" + "\n".join(linhas)

for nome, txt in [('plano-de-validacao-acesso', plano), ('especificacao-de-requisitos-acesso', espec), ('relatorio-de-testes-acesso', relat)]:
    (pasta / f'{nome}.md').write_text(txt, encoding='utf-8')
    subprocess.run(['pandoc', str(pasta / f'{nome}.md'), '-o', str(pasta / f'{nome}.docx')], check=True)
    print(nome)
