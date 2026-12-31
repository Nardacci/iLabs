# Requisitos da Remessa de material (AR-EST-06, fatia E6)

> **Em uma frase:** registrar a saída de lotes para fora da empresa (cliente, consignatário, outra unidade), com destino, transportadora e motivo, baixando o saldo só quando alguém diferente de quem montou liberar e assinar, e deixando o rastro de para onde cada lote foi.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Ana monta a remessa REM-000012 para a Distribuidora Alfa: 40 caixas do lote 2027-000310, pela transportadora Rápida. O sistema recusa um lote vencido e avisa que existe outro lote do mesmo material que vence antes. O Paulo, que não montou, libera e assina. O saldo baixa de uma vez. Se a carga voltar do portão, a Marta estorna com assinatura dentro do prazo, e o saldo volta ao lote.
>
> **Por que importa:** sem o registro do destino não dá para fazer um recolhimento de lote. A RDC 658/2022 exige rastreabilidade do lote até o destino; o Guia 33/2020 exige trilha de auditoria e assinatura.

> **Versão 0.2 de 31/12/2026 (decisões D-REM-01 a 10 aprovadas; construído, migração 53 aguarda autorização).** Sexta fatia do Estoque ([quadro](quadro-estoque.md), D-EST-07), em cima do saldo, da reserva e da movimentação (E1 a E5). Fluxo de origem: [ficha 9](fluxo-09-remessa-e-expedicao.md).

## Ficha do documento
| Campo | Valor |
|---|---|
| Código | AR-EST-06 |
| Telas | Remessa de material (montar, liberar, cancelar, estornar); Destinos do lote (consulta de rastreio) |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (E6) |
| Fonte no legado | Fluxo "Remessa e expedição" (CT-EST-110 a 120; achados DV-EST-002, 034, 046, 058, 072, 073, 078, 100, 121); ficha 9 |

## 1. Escopo
- **Já existe e não se refaz:** saldo por lote e endereço, reserva, movimentação com motivo e estorno, assinatura, pessoa jurídica (cliente, transportadora), pergunta única do lote (`lote_impedimento`: quarentena, reprovado, bloqueado, reanálise e **vencido**).
- **Entra nesta fatia:** remessa com itens; reserva do saldo ao montar; liberação assinada com baixa numa transação; cancelamento e estorno com motivo; consulta "para onde foi este lote"; lista e exportação.
- **Tabelas novas (2):** `remessas` e `remessa_itens` (o legado espalhava isso em 8 ou mais). A baixa usa a movimentação existente (motivo novo `REMESSA`).
- **Não entra:** pedido, fatura e nota fiscal (Comercial; D-EST-01: sem dados fiscais no Estoque); envio de dados à ANVISA (módulo Rastreabilidade, ainda não analisado); remessa de kit (o kit foi descartado); guia GMM e saída por nota como telas separadas (viram **motivo** e **número do documento** da mesma remessa).

## 2. Requisitos funcionais
- **RF-REM-001** **Montar** a remessa: almoxarifado de origem, destino (pessoa jurídica ativa), transportadora (opcional, pessoa jurídica do tipo transportadora), motivo (lista fixa), local de entrega e número do documento de saída (texto, opcional).
- **RF-REM-002** **Incluir itens:** lote, endereço de origem, quantidade e valor unitário (informativo, opcional). O mesmo lote e endereço não entram duas vezes.
- **RF-REM-003** **Reserva:** o item incluído reserva a quantidade no endereço; ninguém mais a separa, transfere ou dá saída enquanto a remessa estiver aberta.
- **RF-REM-004** **Aviso de validade (FEFO):** se existe outro lote do mesmo material, com saldo livre e validade anterior, o item exige uma justificativa.
- **RF-REM-005** **Liberar:** baixa o saldo de todos os itens num só movimento de saída (motivo `REMESSA`), grava quem liberou e quando, com **assinatura**; a remessa deixa de ser editável.
- **RF-REM-006** **Cancelar** (remessa aberta) e **estornar** (remessa liberada), ambos com motivo; o estorno é assinado, devolve o saldo aos mesmos endereços e só vale dentro do prazo.
- **RF-REM-007** **Destinos do lote:** dado um lote, mostrar todas as remessas liberadas (destino, data, quantidade, quem liberou, situação), para um recolhimento.
- **RF-REM-008** **Lista, ficha e exportação** das remessas, com registro da emissão.

## 3. Regras de negócio (conferidas no banco, em toda gravação)
- **RN-REM-001** Só lote **disponível** entra: não pode estar em quarentena, reprovado, bloqueado, em reanálise nem **vencido**; só sai de endereço de zona comum. Conferido ao incluir **e de novo ao liberar**.
- **RN-REM-002** Quantidade maior que zero e não maior que o saldo livre (saldo menos reservas) do endereço.
- **RN-REM-003** Destino e transportadora são cadastros ativos; destino do tipo cliente ou outro destino marcado; a transportadora precisa ter o tipo transportadora.
- **RN-REM-004** O almoxarifado e o endereço precisam estar ativos e dentro do acesso do usuário (regras de acesso a almoxarifado já existentes).
- **RN-REM-005** Endereço em inventário aberto não recebe item de remessa nem liberação (trava da E5).
- **RN-REM-006** **Segregação:** quem montou a remessa não a libera.
- **RN-REM-007** A remessa precisa ter ao menos um item para ser liberada; liberada, **não se edita**: engano se corrige por estorno.
- **RN-REM-008** O estorno só vale até `dias_estorno_remessa` dias depois da liberação, com motivo e assinatura de quem tem a função de estornar; quem liberou pode estornar? **Não**: outra pessoa.
- **RN-REM-009** Cancelar e estornar exigem motivo; cada remessa muda de situação uma vez por transição (aberta → liberada | cancelada; liberada → estornada).
- **RN-REM-010** FEFO: havendo lote do mesmo material com validade anterior e saldo livre no almoxarifado, o item só entra com justificativa (parâmetro `remessa_exige_justificativa_fefo`).
- **RN-REM-011** Versão contra edição simultânea; tabelas só leitura por RLS; auditoria por gatilho; histórico imutável.

## 4. Mensagens
M-01 "O lote [X] não pode sair: [motivo do impedimento]." · M-02 "Só há [n] livres neste endereço (o resto está reservado)." · M-03 "Este lote já está na remessa." · M-04 "Há outro lote deste material que vence antes ([Y]): justifique." · M-05 "Quem montou a remessa não a libera." · M-06 "A remessa não tem itens." · M-07 "O prazo de estorno ([n] dias) passou." · M-08 "Quem liberou não estorna." · M-09 "O endereço está em inventário ([INV-n])." · M-10 "A transportadora precisa ser uma pessoa jurídica do tipo transportadora."

## 5. Auditoria e estresse
- Auditoria de montagem, cada item, liberação, cancelamento e estorno; o movimento de saída fica no histórico do lote (usuário, hora, motivo, assinatura e origem na remessa).
- **Estresse:** duas remessas disputando o último saldo (uma só vence); liberar com o lote vencendo entre a inclusão e a liberação (a conferência da liberação recusa); inventário abrindo no endereço enquanto a remessa está montada (a abertura recusa, pois há reserva); duas liberações simultâneas (a versão recusa a segunda).

## 6. Casos de teste previstos (CT-REM-001 a 040)
Montar sem cada obrigatório; destino inativo; transportadora de tipo errado; lote vencido, em quarentena, reprovado, bloqueado e em reanálise recusados; mesmo lote duas vezes; quantidade acima do livre; reserva impede a saída e a separação; FEFO exige justificativa; liberar por quem montou recusado; liberar sem itens; liberar baixa o saldo num só movimento assinado; lote que venceu entre a inclusão e a liberação; remessa liberada não se edita; cancelar libera a reserva; estorno devolve o saldo, com prazo, motivo, assinatura e outra pessoa; inventário aberto recusa; destinos do lote mostram as remessas liberadas e as estornadas; permissões por função; isolamento entre empresas; exportação registrada.

## 7. Decisões para o responsável (padrão proposto; o cliente confirma na implantação)
| # | Decisão | Padrão proposto |
|---|---|---|
| D-REM-01 | GMM e saída por nota como telas separadas | **Não.** Uma só remessa; a guia vira o **motivo** (consignação) e a nota vira o **número do documento de saída** (texto livre, sem dados fiscais, D-EST-01) |
| D-REM-02 | Motivos da remessa | **Lista fixa em combo**, sem tabela: venda, consignação, transferência entre unidades, amostra grátis, doação, outro (com observação) |
| D-REM-03 | Reservar ao montar | **Sim**: o item reserva o saldo; a reserva some ao liberar, cancelar ou estornar |
| D-REM-04 | Lote vencido ou impedido | **Nunca sai**; reprovado e vencido vão ao fornecedor pela devolução (E3), não pela remessa |
| D-REM-05 | FEFO (sai primeiro o que vence antes) | **Justificativa obrigatória** quando há lote anterior com saldo livre; parâmetro `remessa_exige_justificativa_fefo`, padrão ligado |
| D-REM-06 | Quem libera | Função própria `estoque.remessa_liberar`; quem montou **não** libera; liberação com **assinatura (autor)** |
| D-REM-07 | Estorno | Função própria `estoque.remessa_estornar`; **outra pessoa**, motivo e **assinatura (anulador)**; prazo em `dias_estorno_remessa`, padrão **3 dias** |
| D-REM-08 | Valor unitário | **Informativo e opcional** (o Estoque não faz faturamento) |
| D-REM-09 | Rastreabilidade (ANVISA) | O Estoque entrega a **consulta "destinos do lote"** e o histórico; o **envio** fica para o módulo Rastreabilidade, a analisar depois |
| D-REM-10 | Tabelas | **2** novas (`remessas`, `remessa_itens`); baixa e estorno pela movimentação existente com motivo `REMESSA` |

## 8. Pronto para virar HU?
Ainda não: faltam as decisões D-REM-01 a 10. Depois delas: migração 53 (2 tabelas, 3 funções de acesso, 2 parâmetros, motivo `REMESSA`, reserva na `reservado`, funções de montar, incluir/remover item, liberar, cancelar, estornar, listar, ficha, destinos do lote e exportar), testes de banco, duas telas, pipeline do front e pedido de autorização para aplicar. Os dois parâmetros novos levam o catálogo de 29 para 31.

## 9. Ajustes feitos ao construir
- **Destino:** qualquer pessoa jurídica ativa (não só cliente), porque consignatário, outra unidade e doação não têm um tipo próprio no cadastro; a transportadora precisa ter o tipo transportadora.
- **Quem estorna:** além de outra pessoa, precisa da função própria `estoque.remessa_estornar`; quem liberou é recusado mesmo se tiver a função.
- **Remover item:** o item sai da remessa aberta marcado como "removido" (sem apagar), e a reserva some.
- **Fica para depois:** botão de exportar na tela (a função `exportar_remessas` já existe e registra a emissão); aviso da Central para remessa aberta parada (feito na migração 61, aguarda aplicação).
