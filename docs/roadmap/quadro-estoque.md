# Quadro de decisão do Estoque: 165 tabelas do legado, uma linha cada (AR-EST-00)

> **Versão 0.2 de 31/12/2026 (decisões D-EST-01 a 07 aprovadas).** Segue o mesmo modelo do [quadro do Principal](quadro-principal.md). Lista completa, tabela por tabela: [quadro-estoque.csv](quadro-estoque.csv).

**Leitura do legado.** Fonte: `Hsolutions.Estoque.DB/Tables` (165 arquivos) e as páginas `.aspx` do módulo. Não vi dados nem abri as telas em funcionamento. Uma parte grande do Estoque **já foi construída no iLabs** (material, almoxarifado e endereços, recebimento, ficha do lote, entrada avulsa, amostras, qualificação de fornecedor): por isso a maioria das tabelas já tem destino.

## 1. Resultado
| Classe | Tabelas do legado | O que fazer |
|---|---|---|
| Já no iLabs | 53 | Já existem (material, almoxarifado, endereço, recebimento, lote, amostra, qualificação). Nada a construir. |
| Plataforma (serviço comum) | 15 | Já resolvidas (parâmetros, funções, avisos, perfis). |
| Lista (estrutura única) | 22 | Entram na tabela única de listas, sem tabela nova. |
| **Novo no Estoque** | **30** | **Viram 16 tabelas novas**: saldos, movimentos, solicitação, separação, remessa, inventário, pesagem e kits. |
| Outro módulo | 10 | Análise do CQ, evento ANVISA (Rastreabilidade) e produção: ficam para o módulo dono. |
| A decidir | 11 | Compras, limite por centro de custo, planejamento e acesso por almoxarifado (D-EST-02 a 05). |
| Descartar | 24 | Imposto e financeiro, log próprio, curva ABC e saldo do dia gravados, carga e tabelas temporárias. |

**De 165 tabelas para 16 novas.** Somadas ao que já existe do Estoque no iLabs (cerca de 25 tabelas), o módulo fica perto de 40, contra 165 no legado.

## 2. As 16 tabelas novas
| # | Tabela nova | Substitui (legado) | Para quê |
|---|---|---|---|
| 1 | `saldos_estoque` | `LOTE_ENDERECO` | Saldo por lote e endereço, mexido só pelos movimentos |
| 2-3 | `movimentacoes`, `movimentacao_itens` | `MOVIMENTACAO`, `MOVIMENTACAO_ITEM`, `SAIDA` | Livro de movimentos (entrada, saída, transferência, ajuste), com motivo e quem fez |
| 4-5 | `solicitacoes_material`, `solicitacao_itens` | 7 tabelas de solicitação, atendimento e vínculo com nota | Pedido de material, aprovação e atendimento |
| 6-7 | `separacoes`, `separacao_itens` | 4 tabelas de separação | Separação por lote e endereço (primeiro que vence, primeiro que sai) |
| 8-9 | `remessas`, `remessa_itens` | `REMESSA`, `REMESSA_ITEM`, `REMESSA_LOTE` | Expedição |
| 10-12 | `inventarios`, `inventario_itens`, `inventario_contagens` | 4 tabelas de inventário | Contagem, recontagem e ajuste |
| 13-14 | `pesagens`, `pesagem_itens` | `PESAGEM`, `PESAGEM_ITEM`, `CONTROLE_PESAGEM` | Pesagem e dispensação de insumo |
| 15-16 | `kits`, `kit_itens` | 5 tabelas de kit e reposição | Kit de material |

## 3. Telas
O Estoque tem **302 páginas** `.aspx`: 96 em `estoque` (movimento do dia a dia), 95 em tabelas de apoio, 28 relatórios, 17 de kit, 16 de administração, 9 de gestão, 8 de CQ, 7 de inventário. As **95 de apoio** e a maior parte dos relatórios já estão cobertas pelo que o iLabs construiu ou viram consulta e impressão (um relatório por tela, sem tabela). Falta construir as telas do movimento: solicitação e aprovação, separação e atendimento, movimentação interna, devolução, saída, reprovado e reanálise, inventário, remessa, pesagem e kit.

## 4. Decisões para o responsável
| # | Pergunta | Proposta |
|---|---|---|
| D-EST-01 | Imposto e financeiro (CFOP, CST, TIPI, conta, pagamento, frete) saem do iLabs? | **Sim**: fica só número, série, data e valor da nota no recebimento. O fiscal é de outro sistema. |
| D-EST-02 | Compras (pedido, itens, recebimento do pedido) ficam onde? | **No Comercial**, não no Estoque: o Estoque só recebe, e o recebimento passa a ligar ao pedido quando o Comercial existir. |
| D-EST-03 | Limite de consumo por centro de custo e período (`CENTRO_CUSTO_ITEM`) entra? | **Não agora**: regra da empresa, vira parâmetro depois, se pedirem. |
| D-EST-04 | Planejamento de kits e análises por cliente entra? | **Não no Estoque**: analisar no Comercial. |
| D-EST-05 | Quem acessa qual almoxarifado? | **Usar o perfil por setor (P5)**: o almoxarifado aponta para um nível da estrutura organizacional e `setor_permitido` decide. As tabelas `ITEM_ALMOXARIFADO` e `ITEM_LOCAL` somem (o material já tem almoxarifado padrão). |
| D-EST-06 | Curva ABC, saldo e custo do dia deixam de ser tabelas e viram relatório calculado na hora? | **Sim** (o legado gravava um retrato por dia). |
| D-EST-07 | Ordem de construção? | **E1** saldo e movimentação · **E2** solicitação, separação e atendimento · **E3** devolução e saída · **E4** reprovado, reanálise e revalidação (usa o lote e o CQ) · **E5** inventário · **E6** remessa · **E7** pesagem. A **E8 (kit) foi retirada** em 31/12/2026, conforme a decisão de 19/11/2026 ("Kits não existe mais"); o Estoque termina na E7. |

## 5. O que já está feito e o que isso evita
Recebimento, lote, entrada avulsa, etiqueta, amostras e qualificação já gravam o que o legado gravava em cerca de 50 tabelas. Falta o **saldo** (hoje o iLabs sabe onde cada entrada foi endereçada, mas ainda não tem o saldo vivo por endereço); ele é a primeira fatia (E1), porque tudo o mais (separação, inventário, remessa) lê ou muda o saldo.

## 6. Falhas do legado que as fatias corrigem (a detalhar em cada análise)
Saldo e movimento em tabelas separadas que podiam divergir; saída sem motivo obrigatório; ajuste de inventário sem segregação de quem conta e quem aprova; separação sem a regra de primeiro que vence; log próprio que podia ser alterado. Cada análise (AR-EST-01 em diante) cita o achado de origem.
