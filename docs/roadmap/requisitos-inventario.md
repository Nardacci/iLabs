# Requisitos do Inventário do estoque (AR-EST-05, fatia E5)

> **Em uma frase:** contar o estoque de verdade, comparar com o que o sistema diz e, se houver diferença, justificar e ajustar o saldo, com três pessoas diferentes (quem conta, quem justifica, quem apura) e um registro que ninguém apaga.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Ana abre o inventário do Almoxarifado 2. Os endereços ficam travados. O Carlos conta o lote LAC-77 na prateleira A-03 e digita 98, sem ver que o sistema diz 100. Como diverge, o Paulo conta de novo; também dá 98. A Marta (Qualidade) justifica: "frasco quebrado, termo 12". O Jorge, que não contou nem justificou, apura e assina: o saldo vira 98, com o registro de quem, quando e por quê.
>
> **Por que importa:** o inventário é a única operação em que o saldo muda sem entrada nem saída de material. Sem segregação, a mesma pessoa pode contar, justificar e ajustar, o que abre espaço para erro ou fraude. A RDC 658/2022 exige rastreabilidade e controle de estoque; o Guia 33/2020 exige trilha de auditoria.

> **Versão 0.2 de 31/12/2026 (decisões D-INV-01 a 10 aprovadas; construído, migração 52 aguarda autorização).** Quinta fatia do Estoque ([quadro](quadro-estoque.md), D-EST-07), em cima do saldo e da movimentação (AR-EST-01). Fluxo de origem: [ficha 10](fluxo-10-inventario.md).

## Ficha do documento
| Campo | Valor |
|---|---|
| Código | AR-EST-05 |
| Telas | Inventário (abrir e acompanhar); Contagem; Justificativa e apuração |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (E5) |
| Fonte no legado | Fluxo "Inventário" (testes CT-EST-130 a 140; achados DV-EST-034, 049, 050, 130, 136 a 139); ficha 10 |

## 1. Escopo
- **Já existe e não se refaz:** saldo vivo por lote e endereço, movimentação com motivo, estorno, reserva da separação e a pergunta única do lote (E1 a E4).
- **Entra nesta fatia:** abertura do inventário com trava dos endereços; contagem cega, até três vezes; justificativa da divergência; apuração que ajusta o saldo numa só transação, assinada; reabrir contagem e cancelar com motivo; relatório (lista e exportação).
- **Tabelas novas (3):** `inventarios`, `inventario_itens`, `inventario_contagens` (o legado tinha 4 ou mais). O ajuste usa a movimentação que já existe (motivo novo `AJ-INV`), sem tabela nova de ajuste.
- **Não entra:** inventário de bens patrimoniais (outro módulo); ajuste de saldo fora do inventário (continua por saída com motivo); etiquetas de endereço (já há etiquetas no recebimento; a de inventário vira relatório depois).

## 2. Requisitos funcionais
- **RF-INV-001** **Abrir** o inventário informando o almoxarifado, os endereços a contar (todos ou alguns) e o motivo. O sistema tira uma **fotografia do saldo** de cada lote em cada endereço (a lista do que será contado) e **trava** esses endereços.
- **RF-INV-002** **Endereço travado** não aceita entrada, saída, transferência, separação nem estorno até o inventário terminar ou ser cancelado.
- **RF-INV-003** **Contar:** para cada lote e endereço da lista, informar a quantidade encontrada. A tela do contador **não mostra** o saldo do sistema (contagem cega).
- **RF-INV-004** **Até três contagens** por item. Igual ao saldo da fotografia: o item fecha sem divergência. Diferente: pede-se nova contagem, **por outra pessoa**, até a terceira.
- **RF-INV-005** **Justificar** cada item que continuou divergente na terceira contagem (quem justifica vê o saldo e as três contagens).
- **RF-INV-006** **Apurar:** só com todos os itens fechados ou justificados. Numa única transação, grava um movimento de ajuste (motivo `AJ-INV`, assinado) com a diferença de cada item, libera os endereços e marca o inventário como processado.
- **RF-INV-007** **Divergência grande:** acima do limite definido pela empresa (parâmetro já existente), a apuração exige também a aprovação da Qualidade.
- **RF-INV-008** **Reabrir a contagem** de um item e **cancelar** o inventário, com motivo; cancelar libera os endereços.
- **RF-INV-009** **Lista, ficha e exportação** do inventário: item, saldo da fotografia, contagens, diferença, justificativa, quem fez cada passo. Inclui itens sem custo (falha do legado DV-EST-130).

## 3. Regras de negócio (conferidas no banco, em toda gravação)
- **RN-INV-001** Só se abre inventário se nenhum dos endereços tem **saldo reservado** (separação em andamento) nem está em **outro inventário aberto**.
- **RN-INV-002** A data do inventário é a de **hoje**, gravada pelo banco (não digitada).
- **RN-INV-003** Só se conta o que está na **lista da fotografia**. Lote encontrado fora da lista não é contado: vira ocorrência para entrada avulsa depois, fora do inventário.
- **RN-INV-004** **Segregação:** quem conta um item não faz a contagem seguinte do mesmo item; quem justificou não apura; quem apura não contou nem justificou nenhum item **deste** inventário.
- **RN-INV-005** A terceira contagem divergente **exige justificativa** (≥ 5 caracteres) antes da apuração.
- **RN-INV-006** O ajuste é **um movimento só**, com motivo `AJ-INV`, assinatura do apurador e origem no inventário; engano se corrige por **estorno** (regras do prazo de estorno), nunca por edição.
- **RN-INV-007** A diferença de um item não pode deixar o saldo **negativo** nem passar da capacidade do endereço (regras já existentes da movimentação).
- **RN-INV-008** Com a divergência total do inventário acima do limite (`limite_divergencia_inventario_pct`), a apuração só vale com **uma segunda assinatura**, de quem tem a função de aprovação da Qualidade. Enquanto a empresa não definir o limite, a apuração fica bloqueada com a mensagem "defina o limite em Configuração".
- **RN-INV-009** Cancelar e reabrir exigem **motivo**; inventário processado **não** se cancela nem se reabre.
- **RN-INV-010** Histórico, contagens e justificativas são **imutáveis**; versão contra edição simultânea; tabelas só leitura por RLS; auditoria por gatilho.

## 4. Mensagens
M-01 "O endereço [X] tem saldo reservado ou já está em outro inventário." · M-02 "O endereço [X] está em inventário: movimentação recusada." · M-03 "Este lote não está na lista do inventário." · M-04 "Já houve 3 contagens deste item." · M-05 "A nova contagem precisa ser de outra pessoa." · M-06 "Justifique a divergência (pelo menos 5 caracteres)." · M-07 "Faltam itens a contar ou justificar." · M-08 "Quem contou ou justificou não pode apurar." · M-09 "A divergência passou do limite: falta a aprovação da Qualidade." · M-10 "Defina o limite de divergência em Configuração."

## 5. Auditoria e estresse
- Auditoria de abertura, cada contagem, justificativa, reabertura, cancelamento e apuração; ajuste no histórico do lote (movimentação com usuário, hora, motivo e assinatura).
- **Estresse:** movimentação tentando entrar num endereço no momento em que o inventário abre (a trava vence); duas apurações simultâneas (uma só vence); duas contagens do mesmo item ao mesmo tempo (a terceira linha é recusada pelo índice único); cancelamento durante a apuração.

## 6. Casos de teste previstos (CT-INV-001 a 040)
Abrir com e sem reserva; endereço já em inventário; trava recusa entrada, saída, transferência e separação; contagem igual fecha; divergente pede segunda e terceira; mesma pessoa não conta duas vezes seguidas; lote fora da lista; quarta contagem; justificativa curta; apurar com itens pendentes; apurar por quem contou ou justificou; ajuste para mais e para menos em um só movimento assinado; saldo negativo; divergência acima do limite exige a segunda assinatura; limite não definido bloqueia; reabrir e cancelar com motivo; cancelar libera os endereços; processado não se cancela; contagem cega (a lista do contador não traz o saldo); permissões por função; isolamento entre empresas; exportação registrada e com itens sem custo.

## 7. Decisões para o responsável (padrão proposto; o cliente confirma na implantação)
| # | Decisão | Padrão proposto |
|---|---|---|
| D-INV-01 | O que se escolhe para contar | **Almoxarifado e, se quiser, alguns endereços.** Sem grupo e subgrupo do legado (o cadastro único de material não os usa para estoque) |
| D-INV-02 | Quando não se abre | Se há **saldo reservado** nos endereços ou eles já estão em **outro inventário aberto** (regra mais simples e mais segura que a do legado, que olhava pedidos e recebimentos do almoxarifado inteiro) |
| D-INV-03 | Travar os endereços | **Sim, por uma pergunta única do banco**, usada por entrada, saída, transferência, separação e estorno |
| D-INV-04 | Contagem cega | **Sim**: o contador não vê o saldo do sistema; só quem justifica e quem apura vê |
| D-INV-05 | Quantas contagens e quem conta | **Até 3**; cada nova contagem do mesmo item por **outra pessoa** |
| D-INV-06 | Funções de acesso | **Três:** `estoque.inventario` (abrir, contar, ver), `estoque.inventario_justificar`, `estoque.inventario_apurar` (apurar, reabrir, cancelar). Mais a função de aprovação da Qualidade já existente para a segunda assinatura |
| D-INV-07 | Divergência grande | Acima do **limite da empresa** (parâmetro que já existe, obrigatório sem padrão) a apuração exige **segunda assinatura da Qualidade**; sem limite definido, a apuração fica bloqueada |
| D-INV-08 | Como o saldo é ajustado | **Um movimento só**, motivo `AJ-INV` (natureza "outra"), assinado pelo apurador; estorno pelas regras atuais |
| D-INV-09 | Reabrir e cancelar | **Só quem tem a função de apurar**, com motivo obrigatório; processado não volta |
| D-INV-10 | Lote encontrado fora da lista | **Não entra na contagem**; registra-se depois por entrada avulsa, com justificativa |

## 8. Pronto para virar HU?
Ainda não: faltam as decisões D-INV-01 a 10. Depois delas: migração 52 (3 tabelas, 3 funções de acesso, motivo `AJ-INV`, trava nos pontos de movimentação, funções de abrir, contar, justificar, apurar, reabrir, cancelar, listar, ficha e exportar), testes de banco, três telas (Inventário, Contagem, Justificativa e apuração), pipeline do front e pedido de autorização para aplicar.

## 9. Ajustes feitos ao construir
- **Quatro funções de acesso, não três:** a aprovação da Qualidade ganhou função própria, `estoque.inventario_aprovar`, com assinatura de aprovador (a segunda assinatura da RN-INV-008).
- **Como o ajuste aparece:** o movimento é do tipo `transferencia` (o banco não tem tipo "ajuste"), com linhas de entrada e de saída, motivo `AJ-INV` e origem `inventarios`. Por isso a lista de motivos padrão passou de seis para sete.
- **Quem lê o quê:** o contador não lê as tabelas de itens e contagens (só a lista cega); justificar e apurar veem o saldo.
- **Divergência:** a soma das diferenças em módulo, em percentual do saldo total, é comparada com o limite. Quem aprova não pode ter contado nem justificado.
- **Fica para depois:** botão de exportação na tela (a função `exportar_inventario` já existe e registra a emissão) e informar endereços escolhidos ao abrir (a função aceita; a tela abre o almoxarifado inteiro).
