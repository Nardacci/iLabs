# Requisitos do Reprovado, da Reanálise e da Revalidação do lote (AR-EST-04, fatia E4)

> **Em uma frase:** o lote reprovado só deixa o refugo por um destino final registrado (devolução ao fornecedor ou destruição); o lote aprovado volta à análise antes de a reanálise vencer, e a validade só se estende se o Controle da Qualidade aprovar.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** o lote LAC-77 foi reprovado e está na prateleira de refugo. O Carlos pede a destruição com o número do termo; a Ana aprova e o Paulo assina a baixa. Outro caso: o lote LAC-81 tem reanálise marcada para 15/03. O sistema avisa em fevereiro; o Paulo pede a reanálise; o lote sai do disponível até o laudo. Se ninguém pedir e a data passar, o sistema **bloqueia o lote sozinho**.
>
> **Por que importa:** a RDC 658/2022 exige que material reprovado não volte ao uso e que material com prazo de reanálise vencido não seja usado. No legado a regra que bloqueava a reanálise vencida foi desligada no banco, e o reprovado ficava no refugo sem destino final registrado.

> **Versão 0.2 de 31/12/2026 (decisões D-REP-01 a 09 aprovadas; construído na migração 51, ainda não aplicada).** Quarta fatia do Estoque ([quadro](quadro-estoque.md), D-EST-07), em cima do lote (AR-LOT-01), da movimentação (AR-EST-01) e das devoluções (AR-EST-03). Fluxo de origem: [ficha 4](fluxo-04-reprovado-reanalise-revalidacao.md).

## Ficha do documento
| Campo | Valor |
|---|---|
| Código | AR-EST-04 |
| Telas | Agenda de reanálise; Revalidação de lote; Destruição de reprovado (variação da tela de devoluções) |
| Versão | 0.2 (decisões aprovadas) |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (E4) |
| Fonte no legado | Fluxo "Reprovado, Reanálise e Revalidação"; telas Movimentação de Quarentena, Agenda de Reanálise, Reanálise - Avulsa, Revalidação de Lote; visão de saldo por situação |

## 1. Escopo
- **Já existe e não se refaz:** o lote tem situação única (quarentena, em análise, aprovado, reprovado, retido) e a transição aprovado → em análise por reanálise já está prevista (migração 33); o lote reprovado só fica em endereço de **refugo** ou quarentena (E1, conferido no banco); o lote vencido não pode ser usado; a devolução ao fornecedor (E3).
- **O que depende do Controle da Qualidade (ainda não construído):** o **laudo** que aprova ou reprova. Por isso o Estoque **pede** a reanálise e a revalidação e deixa o pedido **aberto**; o CQ, quando existir, **conclui** o pedido por funções internas já prontas e testadas aqui (aprovada: lote volta a aprovado com nova data de reanálise; reprovada: segue o destino do reprovado; revalidada: nova validade). Enquanto o CQ não existir, o pedido fica aberto, como já acontece com o lote em quarentena aguardando análise.
- **Entra nesta fatia:**
  1. **Destino final do reprovado:** além da devolução ao fornecedor (E3), a **destruição**, com número do termo, aprovação por outra pessoa e assinatura. É um novo tipo (`destruicao`) das mesmas tabelas `devolucoes` e `devolucao_itens`, sem tabela nova.
  2. **Reanálise periódica:** o material ganha o **intervalo de reanálise** (em dias; vazio = sem reanálise obrigatória); o lote ganha a **data da próxima reanálise**; **agenda** dos lotes com a data chegando; **pedido de reanálise** com justificativa; **bloqueio automático** do lote com a data vencida.
  3. **Revalidação:** pedido para estender a validade de lote aprovado perto de vencer (ou já vencido); a nova validade só vale com o laudo.
  4. **Avisos** na Central de Notificações: reanálise chegando, validade chegando, pedido parado.
- **Não entra:** a análise e o laudo (módulo CQ); relatórios em Word (a lista de lotes por situação já existe na tela Lotes e a exportação cobre); inventário (E5).
- **Tabelas novas (1):** `pedidos_reanalise`. Colunas novas: `materiais.intervalo_reanalise_dias`, `lotes.proxima_reanalise`.

## 2. Requisitos funcionais
- **RF-REP-001** O cadastro do **material** ganha o campo "Intervalo de reanálise (dias)". Vazio ou zero: o material não tem reanálise obrigatória.
- **RF-REP-002** Quando o lote vira **aprovado** pelo laudo, o sistema calcula a **data da próxima reanálise** = data da aprovação + intervalo do material (se houver). O cálculo é feito no banco, na mesma gravação da mudança de situação.
- **RF-REP-003** **Agenda de reanálise:** lista os lotes aprovados com a data da próxima reanálise vencida ou dentro de N dias (parâmetro), mais os já bloqueados por reanálise vencida, ordenados pela data.
- **RF-REP-004** **Pedir reanálise:** escolhe-se o lote, informa-se a **justificativa** (≥ 5 caracteres) e o sistema abre o **pedido de reanálise** e passa o lote a **em análise** (sai do disponível). Uma pessoa pede, o CQ conclui.
- **RF-REP-005** **Pedir revalidação:** para lote aprovado com validade vencida ou a vencer em até N dias (parâmetro); exige justificativa e a **nova validade desejada** (opcional, só informativa para o CQ). A validade do lote **não muda** com o pedido.
- **RF-REP-006** **Concluir o pedido** (função interna chamada pelo CQ; ver escopo): reanálise aprovada devolve o lote a aprovado e recalcula a data; reprovada leva o lote a reprovado; revalidação aprovada grava a **nova validade** (sempre maior que hoje) e devolve o lote a aprovado; reprovada leva a reprovado. Tudo no histórico do lote.
- **RF-REP-007** **Bloqueio automático:** com o parâmetro ligado (padrão), lote com a data de reanálise vencida **não pode ser usado** (mesma pergunta única `lote_impedimento` que as demais telas já usam), com a mensagem "reanálise vencida em [data]". O lote não muda de situação; ele volta a poder ser usado quando a reanálise for concluída.
- **RF-REP-008** **Destruição de reprovado:** como a devolução ao fornecedor (registrar, aprovar por outra pessoa, concluir com assinatura), mas só de **lote reprovado em endereço de refugo**, com **número do termo de destruição** obrigatório; gera a saída com o motivo `DESC-REPR`.
- **RF-REP-009** **Avisos:** reanálise a vencer em N dias, validade a vencer em N dias e pedido parado há mais de N horas, na Central de Notificações (mecanismo existente).
- **RF-REP-010** Telas com lista, ficha com histórico e exportação, como as demais do Estoque.

## 3. Regras de negócio (conferidas no banco, em toda gravação)
- **RN-REP-001** Só se pede reanálise ou revalidação de lote **aprovado**; lote reprovado, retido, em quarentena ou já em análise é recusado.
- **RN-REP-002** Só **um pedido aberto por lote** (reanálise ou revalidação); o segundo é recusado ("o lote já tem pedido aberto").
- **RN-REP-003** Lote com **saldo reservado** (separação em andamento ou confirmada) não pode ser enviado à reanálise: "conclua ou cancele a separação antes" (evita entrega que falha na hora).
- **RN-REP-004** A validade só muda pela conclusão do pedido de revalidação, nunca por edição direta; a nova validade precisa ser **posterior a hoje**.
- **RN-REP-005** Quem pede **não conclui** o próprio pedido (segregação). Hoje a conclusão é função interna do CQ.
- **RN-REP-006** Lote com reanálise vencida é impedido de uso em **todas** as portas (separação, entrega, movimentação de consumo, remessa), pela pergunta única do lote.
- **RN-REP-007** A destruição só vale para lote **reprovado** em endereço de **refugo**; quantidade ≤ saldo livre; termo obrigatório (≤ 40 caracteres); aprovada por outra pessoa; concluída com assinatura.
- **RN-REP-008** Lote reprovado **nunca volta** a outra situação (regra existente, mantida): corrige-se só por estorno do movimento ou por nova entrada.
- **RN-REP-009** Histórico do lote e do pedido é imutável; as mudanças só pelas funções; tabela só leitura por RLS; auditoria e versão contra edição simultânea.

## 4. Mensagens
M-01 "Só se pede reanálise de lote aprovado." · M-02 "O lote já tem um pedido aberto." · M-03 "O lote tem saldo reservado: conclua ou cancele a separação antes." · M-04 "Lote [L]: reanálise vencida em [data]; não pode ser usado." · M-05 "A nova validade precisa ser posterior a hoje." · M-06 "Informe o número do termo de destruição." · M-07 "Só se destrói lote reprovado em endereço de refugo." · M-08 "Quem pediu não pode concluir o próprio pedido." · M-09 "Este material não tem reanálise obrigatória." (pedido avulso continua permitido, com justificativa).

## 5. Auditoria e estresse
- Auditoria de pedido, conclusão, cancelamento, destruição; histórico do lote com origem `reanalise` e `revalidacao`.
- **Estresse:** dois pedidos para o mesmo lote ao mesmo tempo (um só vence: bloqueio de linha); pedido de reanálise concorrendo com uma separação pelo mesmo saldo; lote que vence a reanálise no meio de uma entrega (a entrega relê o impedimento); conclusão duplicada do mesmo pedido.

## 6. Casos de teste previstos (CT-REP-001 a 036)
Material com e sem intervalo; aprovação que calcula a data; agenda (dentro da janela, fora, vencida, bloqueada); pedir reanálise (sem justificativa, lote não aprovado, já em análise, com reserva, segundo pedido); lote em análise some do disponível; bloqueio automático com parâmetro ligado e desligado; separar e entregar lote com reanálise vencida; concluir reanálise aprovada e reprovada; revalidação (validade passada, nova validade válida, reprovada); quem pediu tenta concluir; destruição (lote não reprovado, endereço que não é refugo, sem termo, mais que o saldo, sem assinatura, quem registrou aprova); permissões; isolamento entre empresas; exportação registrada; avisos gerados.

## 7. Decisões para o responsável (padrão proposto; o cliente confirma na implantação)
| # | Decisão | Padrão proposto |
|---|---|---|
| D-REP-01 | Quem conclui reanálise e revalidação enquanto o CQ não existe | **Só o CQ**, por funções internas já prontas; os pedidos ficam abertos até lá (nenhuma tela de "aprovar sem laudo") |
| D-REP-02 | Destino final do reprovado | **Devolução ao fornecedor** (já existe) **ou destruição**, com termo, aprovação por outra pessoa e assinatura; é o mesmo cadastro de devoluções com tipo novo, sem tabela nova |
| D-REP-03 | Como o reprovado sai do refugo | **Só pelos dois destinos finais**; consumo, separação e remessa já recusam (lote reprovado não pode ser usado) |
| D-REP-04 | Intervalo de reanálise | **Dias, por material** (campo no cadastro do material); vazio = sem reanálise obrigatória. Sem cadastro de "classificação de reanálise" (economiza tabela e tela do legado) |
| D-REP-05 | Reanálise vencida | **Bloqueia o lote sozinho** (parâmetro `bloqueia_reanalise_vencida`, padrão ligado). Corrige o legado, que desligou a regra |
| D-REP-06 | Lote com saldo reservado | Pedido de reanálise **recusado** até a separação ser concluída ou cancelada |
| D-REP-07 | Revalidação | Para lote aprovado a vencer em até **60 dias** (`dias_aviso_validade`, padrão 60) ou já vencido; nova validade **só com o laudo** |
| D-REP-08 | Avisos | Reanálise a vencer em **30 dias** (`dias_aviso_reanalise`); validade em 60 dias; pedido parado conforme o parâmetro já existente de horas |
| D-REP-09 | Funções de acesso | `estoque.reanalise` (pedir e consultar) e a função existente de devoluções para a destruição; a conclusão não tem função de tela |

## 8. Pronto para virar HU?
Ainda não: faltam as decisões D-REP-01 a 09. Depois delas: migração 51, testes de banco, duas telas novas (Agenda de reanálise e Revalidação de lote) mais o modo "Destruição de reprovado" da tela de devoluções, o campo novo no cadastro do material, pipeline do front e pedido de autorização para aplicar.

## 9. Ajustes feitos ao construir (v0.2)
- **O intervalo de reanálise já existia** no cadastro do material (`prazo_reteste_dias`); não foi criada coluna nova. A data da próxima reanálise (`lotes.proxima_reanalise`) é calculada no banco quando o lote é criado aprovado ou passa de em análise para aprovado (laudo, reanálise ou revalidação concluídas).
- **Parâmetros:** reaproveitados `dias_aviso_reteste` (a empresa precisa definir) e `dias_aviso_validade_lote` (padrão 30 dias, que também é a janela da revalidação, no lugar dos 60 propostos). Novos: `bloqueia_reanalise_vencida` (padrão ligado) e `dias_alerta_pedido_reanalise` (padrão 7).
- **Destruição:** o número do termo fica na coluna `nota_devolucao`; só vale para lote reprovado em endereço de refugo; baixa pelo motivo `DESC-REPR`. Tela: Destruição de reprovado.
- **Cancelar pedido** (não estava na análise): quem pediu, ou quem tem a ação "excluir" em `estoque.reanalise`, cancela com motivo e o lote volta a aprovado.
- **Telas:** Agenda de reanálise e Revalidação de lote (uma tela, dois modos). A conclusão (`ilab_interno.concluir_pedido_reanalise`) não tem tela: o CQ a usará.
- **Testes:** `banco/testes/testes_reanalise.mjs` (64 verificações); suíte de banco com 2567 passando.
