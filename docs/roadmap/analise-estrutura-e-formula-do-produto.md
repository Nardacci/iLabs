# Estrutura e fórmula no cadastro de Produto: separar em duas abas (AR-PRD-02)

**Rascunho de 02/01/2027, para validação do responsável.** Pedido: no legado a tela "Fórmula Padrão" (Produção, Cadastro, Cadastro de produto) tem campos que o nosso produto novo não mostra; e estrutura e fórmula não devem ficar na mesma aba. Fonte do legado: `2.producao/app/LaboSys_UI/administrativas/produto_ed.aspx` e `.aspx.cs`, tabelas `TBL_ITENS_FORMULA`, `TBL_FORMULA_PRODUTO`, `TBL_TIPO_EXCIPIENTE` (só leitura; nada copiado).

## 1. Duas coisas diferentes

| | **Fórmula padrão** (o que o produto é) | **Estrutura** (o que se gasta para fabricar) |
|---|---|---|
| Pergunta | O que tem dentro de **uma unidade** do produto? | Quanto de cada item entra em **uma quantidade-base** (o lote)? |
| Exemplo | Paracetamol 500 mg; excipientes a 1,5%, 3%…; revestimento | Para 100.000 comprimidos: 50 kg de paracetamol, 1,5 kg de amido, 2% de perda |
| Campos no legado | tipo (substância ativa ou excipiente), tipo de excipiente, insumo, **DCB** (automático), **concentração e unidade**, **percentual**; revestimento à parte | não existia como tela própria (a quantidade ficava na ordem de produção) |
| Regra | soma dos percentuais entre **98% e 102%** (abaixo ou acima pede confirmação) | rendimento mínimo e máximo; perda; excesso e correção por teor |
| Quem usa | Registro na ANVISA, rotulagem e bula, Garantia da Qualidade | Produção (pesagem), Estoque (reserva) e custo |
| Norma | RDC 658/2022, art. 134 (fórmula-mestre) | art. 134, IV (rendimento) e arts. 137 e 199 |

## 2. O que o iLabs já tem e o que falta

- **Banco:** a composição (versão, assinatura, histórico) já guarda, por item, quantidade, perda, excesso, teor **e também concentração, unidade, percentual e parte (núcleo ou revestimento)** (migrações 64 e 67). Ou seja, **o banco já cobre a fórmula do legado**; falta a tela.
- **Tela do produto novo:** a grade só pede item, quantidade e perda. Faltam tipo (ativo ou excipiente), DCB, concentração e unidade, percentual, parte, e o aviso da soma 98% a 102%.
- **Produto já gravado:** a tela de composições mostra tudo junto, num só bloco.

## 3. Proposta

Duas abas no cadastro de Produto, **Fórmula** e **Estrutura**, na ordem em que o usuário pensa:
1. **Fórmula** (primeiro, porque define o produto): linha única com tipo, insumo (busca por código e descrição, como já fizemos), DCB automático, concentração e unidade, percentual, parte (núcleo ou revestimento) e botão "Adicionar"; grade sempre visível com o total dos percentuais e o aviso "soma abaixo de 98%" ou "acima de 102%".
2. **Estrutura:** o que já está pronto (itens, quantidade, perda, quantidade-base e rendimento), mais excesso e teor.

## 4. Decisões para o responsável

| # | Decisão | Recomendação |
|---|---|---|
| D-FOR-01 | Os itens da fórmula e da estrutura são **uma lista só** (o mesmo insumo aparece nas duas abas, com campos diferentes) ou **duas listas independentes**? | **Uma lista, duas visões**: o insumo é escolhido uma vez; a aba Fórmula mostra tipo, concentração e percentual, a aba Estrutura mostra quantidade, perda, excesso e teor. Evita digitar duas vezes e evita as duas divergirem (o legado errava assim). A versão, a assinatura e o histórico são os mesmos |
| D-FOR-02 | O aviso da soma de 98% a 102% **bloqueia** ou **avisa**? | Regra no banco, com **parâmetro por empresa**: padrão "avisa e exige confirmação registrada", como no legado; a empresa pode escolher bloquear |
| D-FOR-03 | Tipo de excipiente (lista do legado: diluente, aglutinante etc.) | Lista de apoio pequena, só para excipiente; opcional |
| D-FOR-04 | O revestimento fica na mesma aba Fórmula (parte "revestimento") ou numa terceira aba? | Mesma aba, como parte do item (já está no banco) |
| D-FOR-05 | A aba Estrutura pode **calcular a quantidade** a partir do percentual e da quantidade-base? | Sim, como sugestão na tela (o banco confere); depois da validação das abas |

**Decidido em 02/01/2027:** D-FOR-01 = **uma lista, duas abas** (escolha do responsável). As demais seguem a recomendação até nova palavra. **Feito no produto novo:** abas Fórmula e Estrutura sobre a mesma lista; o produto já gravado segue com "Estrutura e fórmula" junto (tela de composições), a separar num passo seguinte.

## 5. Substitui / atende

Substitui 1 tela do legado (Fórmula Padrão e o revestimento dentro do produto) e 2 tabelas (`TBL_ITENS_FORMULA` e a de revestimento), sem tabela nova no iLabs. Atende a RDC 658/2022, art. 134.

## 6. Passos (a confirmar)

1. Tela: aba Fórmula no produto novo e no já gravado, com os campos do legado (só tela e, se D-FOR-02 pedir, um parâmetro).
2. Aba Estrutura separada, sem mudar o que já foi validado.
3. Depois, o cadastro do Lote.
