# Análise dos relatórios (antes de definir o modelo)

**Rascunho de 08/12/2026, para validação do responsável.** Relatórios vistos até agora, ambos do ambiente de teste (dados fictícios): **RM03** (relação mensal de movimentação de medicamentos de controle especial) e **Mapa de movimentação de material**. O objetivo é decidir o cabeçalho de **todos** os relatórios do iLabs.

## 1. Os dois lado a lado

| Item | RM03 | Mapa de movimentação de material |
|---|---|---|
| Natureza | **Formulário oficial** da autoridade sanitária | **Gerencial**, interno |
| Logo | Não tem | Caixa "sua logo aqui" |
| Empresa | Nome genérico; AFE, licença e AE **em branco** | Nome genérico; sem CNPJ |
| Período | "De ... até hoje", sem dizer se é mês fechado | "Mês: 12/2026", com o mês ainda aberto |
| Emissão | Nenhuma | "Emitido em: 08/12/2026" (só a data) |
| Quem emitiu, filtros, versão | Não tem | Não tem |
| Página | "1 de 1" | "1" (sem o total) |
| Largura | Colunas cortadas (UF) | Cabe na página |
| Assinatura | Dois campos de responsável, **sem nome** | Rótulos soltos "estoque1" a "estoque6" na última página |

**O que se repete:** nenhum dos dois diz **quem emitiu**, **com quais filtros**, **de qual versão do layout** nem tem **número de emissão**. Isso vira o núcleo do cabeçalho padrão.

## 2. Problemas de conteúdo no Mapa de movimentação (além do cabeçalho)

1. **Os valores não fecham.** Saldo anterior + aquisição − consumo bate com o saldo atual **em quantidade** (conferi item a item e nos totais), mas **não em valor**: o total geral de valor deveria dar R$ 81.947,89 e o relatório mostra **R$ 84.459,80**, uma diferença de **R$ 2.511,91**. A diferença está em três itens (1000, HR260001 e HR260002). Isso indica reavaliação ou ajuste que **não aparece em nenhuma coluna**.
2. **Soma de unidades diferentes.** O total do grupo e o total geral somam kg, caixas, comprimidos e bisnagas na mesma coluna (38.781,752 "de tudo"). A quantidade total não tem significado; só o **valor** pode ser somado.
3. **Estoque com custo zero.** Paracetamol com 30.000 kg adquiridos e valor 0,000; o item T.C2IT01 recebeu 220 com valor 0,000. O saldo em valor fica **subavaliado** sem aviso.
4. **Saldo sem situação.** Não separa **quarentena, aprovado, reprovado e vencido**: o item "com quarentena" e o item "vencido" entram no saldo como se fossem disponíveis. Para as boas práticas de fabricação, o saldo precisa dizer o que **pode ser usado**.
5. **Faltam movimentações.** Só há aquisição e consumo. Devolução, transferência, perda, ajuste de inventário, descarte e vencimento não têm coluna, o que explica em parte o item 1.
6. **Valor com três casas decimais** ("139,600"), sem moeda indicada.
7. **A segunda página começa no meio de um grupo**, sem repetir o nome dele: quem lê a folha solta não sabe a que grupo pertence.
8. **O mês está aberto** (12/2026 emitido no dia 08), mas o saldo atual **não diz até que data** vale.
9. **Descrições muito longas** de itens de teste estouram a célula; o relatório real precisa de largura fixa e quebra.

## 3. O que isso muda na proposta do cabeçalho

O padrão em três faixas continua de pé (empresa, relatório, emissão no rodapé). O que a segunda análise acrescenta:

- **"Posição em" (data e hora):** relatório de saldo mostra **até quando** vale; período em aberto sai com **aviso**.
- **Tipo do relatório** no cabeçalho: **oficial** (segue o formulário da autoridade) ou **gerencial** (cabeçalho padrão, sem exigir AFE e licença; a faixa regulatória só aparece quando o tipo exige).
- **Logo opcional** em ambos, no mesmo lugar.
- **Paginação "x de y"** e **repetição do grupo** em quebra de página, com "(continuação)".
- **Regra de conferência no banco** para relatório de saldo: **o relatório não sai** se saldo anterior + entradas − saídas ± ajustes **não fechar**, ou, se fechar com ajuste, **mostra a coluna de ajuste**.
- **Não somar unidades diferentes:** total por unidade, ou só valor.

## 4. Perguntas para o responsável
1. Os relatórios **gerenciais** devem trazer AFE e licença no cabeçalho ou só razão social e CNPJ? **Padrão proposto:** só razão social e CNPJ; AFE, licença e AE só nos oficiais.
2. O que explica a diferença de valor no Mapa (custo médio, reavaliação, ajuste)? **No iLabs:** valor guardado **a cada movimentação**, com o critério de custo escolhido pela empresa (padrão: custo médio).
3. Os rótulos "estoque1" a "estoque6" da última página têm algum uso (assinaturas por almoxarifado?)? Sem resposta, o iLabs **não os reproduz**.
4. Há outros relatórios a analisar antes de fechar o modelo?
