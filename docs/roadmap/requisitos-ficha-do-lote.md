# Requisitos da Ficha do lote: origem, localização e disponibilidade (AR-LOT-02)

> **Em uma frase:** o que o iLabs precisa mostrar para que, a partir de **qualquer lote**, se descubra em segundos **de onde veio** (fornecedor, fabricante, documento, inspeção do veículo, quem conferiu e quem autorizou), **onde está** (almoxarifado e endereço) e **se pode ser usado agora e por quê**.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Qualidade recebe uma reclamação sobre o lote interno 2027-000012 de lactose. Em uma só tela ela vê: veio da Distribuidora Alfa pela nota 1001, o caminhão foi inspecionado e aprovado em 04/01, o Carlos conferiu 95 kg (5 kg a menos, justificado), a Marta autorizou, está na quarentena A-01 e **não pode ser usado** porque ainda aguarda análise. Hoje isso exige abrir cinco telas.
>
> **Por que importa:** a RDC 658/2022 exige rastreabilidade do lote da origem ao destino e que só material aprovado seja usado. Os dados já existem (fatias 1 a 3b); falta juntá-los numa consulta única, sem criar regra nova de situação.

> **Rascunho de 31/12/2026, fatia 4 da Onda 2a ([proposta](proposta-onda-2a.md)).** Fontes: [AR-LOT-01](requisitos-lote-e-situacao.md) (a situação, o histórico e "o lote pode ser usado?" **já foram entregues na fatia 1** e não se repetem aqui), [AR-REC-01](requisitos-recebimento-e-inspecao-do-veiculo.md) e `fluxo-01-recebimento-quarentena.md`. Achados do legado corrigidos: situação do lote deduzida de várias telas (DV-EST-016) e dificuldade de seguir o lote entre recebimento, conferência e endereçamento.

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-LOT-02 |
| Tela | Lotes (ganha a **ficha do lote**; nenhuma tela nova) |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovado em 31/12/2026 (D-LOT2-01 a 04). Migração 37 aplicada no Supabase em 31/12/2026 e ficha na tela Lotes pronta |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (fatia 4 da Onda 2a) |

## 1. Escopo

**Dentro:** consulta da ficha de um lote (origem, localização, situação, disponibilidade e linha do tempo reunida) e sua exportação.

**Fora (já entregue):** situação única, histórico, reter e liberar, "pode ser usado?" (AR-LOT-01). **Fora (outras fatias):** saldo e movimentação de estoque (Onda 3), etiquetas e entrada avulsa (fatia 5), amostras de retenção (fatia 6), aprovação e reprovação por laudo (Onda 2b).

**Atores:** Estoque e Qualidade (consultam), Auditoria (consulta e exporta), o sistema (monta a ficha só com dados já gravados).

## 2. Requisitos funcionais

| Código | Requisito | Onde mora | Origem |
|---|---|---|---|
| RF-LOT-020 | O sistema deve oferecer a **ficha do lote** com: material, lote do fabricante, número interno, validade, quantidade inicial, situação e se está vencido | Banco (função de consulta) | AR-LOT-01 |
| RF-LOT-021 | A ficha deve mostrar a **origem**: fornecedor, fabricante (quando informado), documento do fornecedor (número e data), número do recebimento, transportadora e placa | Banco | RDC 658/2022 (rastreabilidade) |
| RF-LOT-022 | A ficha deve mostrar a **inspeção do veículo** do recebimento (parecer, data e quem inspecionou) | Banco | AR-REC-01 |
| RF-LOT-023 | A ficha deve mostrar **quem registrou, quem conferiu e quem autorizou** o recebimento, com data e hora, e a quantidade recebida, a conferida e a justificativa da divergência | Banco | RN-REC-04; DV-EST-009 |
| RF-LOT-024 | A ficha deve mostrar **onde o lote está**: almoxarifado, endereço e tipo do almoxarifado (quarentena, aprovado etc.) | Banco | AR-REC-01 (endereçamento) |
| RF-LOT-025 | A ficha deve mostrar a **disponibilidade**: "pode ser usado" ou "não pode ser usado" com o **motivo** vindo da mesma regra única do banco (`lote_pode_ser_usado`), sem a tela recalcular | Banco | RN-LOT-004 |
| RF-LOT-026 | A ficha deve mostrar a **solicitação de análise** aberta para o lote (situação e data), quando houver | Banco | AR-REC-01 |
| RF-LOT-027 | A ficha deve reunir numa **linha do tempo única** os passos do recebimento e as mudanças de situação do lote, em ordem de data, sem alterar nenhum deles | Banco | RDC 658/2022 |
| RF-LOT-028 | O sistema deve permitir **exportar a ficha** do lote, registrando a emissão na auditoria | Banco | Padrão de exportação (m33) |
| RF-LOT-029 | A consulta deve aceitar buscar o lote pelo **número interno ou pelo lote do fabricante** e abrir a ficha | Banco | Uso |

## 3. Regras de negócio

| Código | Regra | Mensagem |
|---|---|---|
| RN-LOT-020 | A ficha **só lê**: nenhuma situação, quantidade ou endereço muda por ela | — |
| RN-LOT-021 | Cada parte da ficha aparece **só para quem tem a função daquela parte**: lote (`estoque.lotes`), recebimento e linha do tempo (`estoque.recebimento`, e histórico exige a ação de histórico). Quem não tem uma parte vê o restante e uma nota "sem permissão para esta parte" | M-01 |
| RN-LOT-022 | Lote de **outra empresa** nunca aparece | M-02 |
| RN-LOT-023 | A disponibilidade vem **sempre** da regra única do banco; se a regra mudar, a ficha muda junto | — |
| RN-LOT-024 | Lote que **não veio de recebimento** (entrada avulsa, fatia 5) mostra a origem "Entrada avulsa" e deixa em branco as partes do recebimento, sem erro | — |
| RN-LOT-025 | Exportar exige a função de imprimir/exportar de lotes e **registra a emissão** | M-03 |

## 4. Requisitos não funcionais

RNF-LOT-020: a ficha abre em até 2 segundos para um lote com até 20 passos de histórico. RNF-LOT-021: a tela atende WCAG AA (ficha em janela com título, tabela com legenda, foco devolvido ao fechar). RNF-LOT-022: nada de senha, assinatura ou IP aparece na ficha; mostra só "assinada: sim/não".

## 5. Mensagens

| Código | Texto |
|---|---|
| M-01 | Você não tem permissão para ver esta parte da ficha do lote. |
| M-02 | Lote não encontrado. |
| M-03 | Você não tem permissão para imprimir ou exportar lotes. |

## 6. Auditoria

A consulta não grava auditoria (é leitura). A **exportação** grava emissão (ação X) com o lote e quem exportou, como em AR-LOT-01.

## 7. Estresse

| Cenário | O que deve acontecer | Requisito |
|---|---|---|
| Pessoa de outra empresa pede a ficha pelo código do lote | "Lote não encontrado" | RN-LOT-022 |
| Pessoa só de Estoque sem acesso ao histórico | Vê origem e localização, não vê a linha do tempo | RN-LOT-021 |
| Lote aprovado, mas vencido ontem | "Não pode ser usado: vencido" (vem do banco) | RN-LOT-023 |
| Lote criado antes do recebimento existir (dados de teste) | Ficha abre sem origem, sem erro | RN-LOT-024 |

## 8. Casos de teste (resumo)

CT-LOT-020 a 032: ficha completa de lote recebido (origem, inspeção, conferente, autorizador, endereço); lote em quarentena aparece "não pode ser usado" com motivo; lote aprovado dentro da validade aparece "pode ser usado"; lote vencido; lote sem recebimento; busca por número interno e por lote do fabricante; linha do tempo na ordem, sem duplicar; outra empresa; permissões por parte; exportação registrada; a ficha não altera dado algum.

## 9. Decisões e pendências (padrão proposto; o cliente confirma na implantação)

| Código | Pergunta | Recomendação |
|---|---|---|
| D-LOT2-01 | Fazer a **ficha dentro da tela Lotes** (botão "Ficha") em vez de uma tela nova? | Sim: uma só porta para o lote; evita tela repetida |
| D-LOT2-02 | Mostrar as partes que a pessoa não pode ver como nota "sem permissão", ou esconder? | Nota "sem permissão para esta parte" (a pessoa sabe que existe) |
| D-LOT2-03 | A ficha mostra **nome** de quem conferiu e autorizou? | Sim (rastreabilidade exige quem fez) |
| D-LOT2-04 | **Saldo por endereço** entra aqui ou na Onda 3 (movimentação)? | Onda 3: sem movimentação não há saldo confiável; a ficha mostra só o endereço do recebimento e diz "endereço do recebimento" |

## 10. Pronto para virar HU?

Depende das decisões D-LOT2-01 a 04. Nenhuma gera tabela nova: a ficha é uma função de consulta que junta `lotes`, `lote_historico`, `recebimento_*`, `inspecoes_veiculo` e `solicitacoes_analise`.
