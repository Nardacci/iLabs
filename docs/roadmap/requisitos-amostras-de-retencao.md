# Requisitos das Amostras de retenção e referência (AR-AMO-01)

> **Em uma frase:** o que o iLabs precisa fazer para que a **amostra que a Qualidade guarda de cada lote** (retenção e referência) fique registrada, **não conte como estoque** e **só saia depois do prazo de guarda**, com motivo e assinatura.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** o lote de lactose foi aprovado. A Beatriz, da Qualidade, guarda 40 g como amostra de retenção na prateleira R-01. O sistema calcula sozinho até quando ela deve ficar guardada (validade do lote + o prazo da norma). Em março, o Paulo tenta descartar a amostra antes da data: o sistema recusa. Só com a justificativa assinada de outra pessoa da Qualidade a saída antes do prazo é aceita, e fica no histórico.
>
> **Por que importa:** sem amostra guardada, ou retirada antes da hora, não há como investigar uma reclamação (IN 139/2022). No legado a amostra era só saldo num almoxarifado marcado: **a saída antes do prazo foi aceita sem aviso** (DV-EST-068), a lista de movimentações ficava vazia (DV-EST-124) e a observação digitada sumia (DV-EST-125).

> **Rascunho de 31/12/2026, fatia 6 da Onda 2a ([proposta](proposta-onda-2a.md)).** Fontes: [fluxo 7, almoxarifado do CQ](fluxo-07-almoxarifado-cq.md), [AR-LOT-01](requisitos-lote-e-situacao.md), [AR-MAT-01](requisitos-material-e-classificacao.md) (marcas de amostra no material) e [AR-ALM](requisitos-almoxarifados-e-enderecos.md). **Não li o texto integral da IN 139/2022**: os prazos abaixo vêm da orientação da ANVISA já citada no fluxo 7 e ficam como **padrão proposto, a confirmar** (D-AMO-01).

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-AMO-01 |
| Telas | Amostras guardadas (nova, grupo Estoque) |
| Versão | 0.1 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Rascunho, aguardando decisões D-AMO-01 a 07 |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (fatia 6 da Onda 2a) |

## 1. Escopo

**Dentro (nesta fatia):**
- **Amostras de retenção e de referência** (as duas seguem o mesmo fluxo, tipo escolhido na entrada).
- **Guardar a amostra** de um lote já **aprovado**, em endereço de almoxarifado adequado, com quantidade, unidade e quem guardou.
- **Prazo de guarda calculado pelo banco** (validade do lote + dias de guarda por empresa, com mínimo da norma que não se reduz).
- **Saída da amostra** com motivo de lista cadastrada; **antes do prazo só com justificativa e assinatura** de pessoa diferente de quem pede.
- **Consulta** com prazo restante, histórico imutável, exportação e **aviso** de prazo de guarda terminando.

**Fora (ficam para depois):** **estabilidade** (acompanhamento, pontos do estudo, condições: o legado nunca abriu essa parte, DV-EST-071/074/075; vira análise própria AR-EST); a **separação da amostra** dentro do laudo do CQ (Onda 2b); lotes de embalagem representados (só campo de texto livre nesta fatia); termo de descarte com testemunha (D-AMO-04).

**Atores:** Qualidade (guarda, dá saída, assina), Estoque (consulta, endereça), Autorizador (outra pessoa da Qualidade, assina a saída antecipada), o sistema.

## 2. Fluxo

1. A Qualidade escolhe um **lote aprovado** cujo material exige o tipo de amostra (marca do material: retenção ou referência) e registra a amostra: tipo, quantidade, endereço.
2. O banco confere e calcula a **data limite de guarda**. Situação: **guardada**. A amostra **nunca entra no saldo disponível** do lote.
3. Para **dar saída**, a Qualidade informa quantidade (total ou parcial), **motivo** (consumo em análise, descarte, devolução ao lote, outro cadastrado) e, quando ainda **dentro do prazo**, a **justificativa**.
4. **Depois do prazo:** a saída é feita por quem tem a função, assinando com a senha.
5. **Antes do prazo:** exige justificativa e **assinatura de uma segunda pessoa da Qualidade** (autoriza a saída antecipada). Sem isso, recusada.
6. Quando o prazo está perto de acabar, a **Central de Notificações** avisa.

## 3. Requisitos funcionais

| Código | Requisito | Onde mora | Origem |
|---|---|---|---|
| RF-AMO-001 | Registrar uma amostra de **retenção** ou de **referência** de um lote, com quantidade, unidade, endereço e observação | Banco | Fluxo 7, etapa 2 |
| RF-AMO-002 | Só **lote aprovado** gera amostra; lote em quarentena, em análise, retido ou reprovado é recusado | Banco | Fluxo 7; AR-LOT-01 |
| RF-AMO-003 | O material precisa ter a **marca** do tipo de amostra (exige retenção / exige referência); sem a marca, recusado | Banco | DV-EST-047 (a) |
| RF-AMO-004 | O banco **calcula a data limite de guarda** = validade do lote + dias de guarda da empresa para o tipo de material; a tela não informa nem altera essa data | Banco | IN 139/2022; DV-EST-068 |
| RF-AMO-005 | Os **dias de guarda** são parâmetro por empresa, com **mínimo da norma** que não pode ser reduzido (padrão: produto acabado 365 dias; solução parenteral de grande volume e concentrado para hemodiálise 30 dias; matéria-prima até a validade dela) | Banco | D-AMO-01 |
| RF-AMO-006 | A amostra **não conta no saldo disponível** do lote e nunca é atendida por pedido de produção | Banco | CT-EST-175 |
| RF-AMO-007 | O endereço deve ser de almoxarifado **ativo** e do tipo **amostra** (ou geral, conforme D-AMO-03); inativo é recusado | Banco | Fluxo 7, etapa 1 |
| RF-AMO-008 | A **saída** exige quantidade até o saldo guardado, **motivo da lista cadastrada** e quem deu a saída; saída parcial é permitida | Banco | Fluxo 7, etapa 5 |
| RF-AMO-009 | **Saída antes da data limite** exige justificativa (mínimo de 5 caracteres) e **assinatura de segunda pessoa** com a função de autorizar; sem isso, o banco recusa | Banco | DV-EST-068; CT-EST-176 |
| RF-AMO-010 | Quem pede a saída antecipada **não pode** ser quem a autoriza | Banco | Segregação de funções |
| RF-AMO-011 | **Saída depois do prazo** exige assinatura própria (senha) de quem executa | Banco | RDC 658/2022 |
| RF-AMO-012 | Manter o **cadastro de motivos de saída** por empresa (ativo/inativo); só os ativos são aceitos | Banco | DV-EST-104 |
| RF-AMO-013 | **Histórico imutável** da amostra: quem guardou, quem deu saída, quando, quanto, motivo, justificativa, assinatura | Banco | DV-EST-124; CT-EST-209 |
| RF-AMO-014 | **Consultar e exportar** as amostras, com prazo restante em dias, filtro por tipo, situação e lote; exportação registrada | Banco | Padrão de exportação |
| RF-AMO-015 | **Aviso** na Central de Notificações das amostras cujo prazo termina em N dias (parâmetro, padrão 30), enquanto houver saldo guardado | Banco | Fluxo 7, seção 3 |
| RF-AMO-016 | Tudo por empresa: amostra, motivo e histórico de uma empresa não aparecem para outra | Banco | RLS |

## 4. Regras de negócio

| Código | Regra | Mensagem |
|---|---|---|
| RN-AMO-001 | Lote que não está aprovado não gera amostra | M-01 |
| RN-AMO-002 | Material sem a marca do tipo de amostra não gera amostra desse tipo | M-02 |
| RN-AMO-003 | Quantidade maior que zero; na saída, não maior que o saldo guardado | M-03 |
| RN-AMO-004 | Endereço inativo ou de almoxarifado que não aceita amostra é recusado | M-04 |
| RN-AMO-005 | A data limite é sempre calculada pelo banco; nenhum campo da tela a recebe | — |
| RN-AMO-006 | Saída antes da data limite sem justificativa ou sem segunda assinatura é recusada | M-05 |
| RN-AMO-007 | Quem pede a saída antecipada não a autoriza | M-06 |
| RN-AMO-008 | Assinatura vale se for própria, até 10 minutos, posterior ao pedido e ainda não usada | M-07 |
| RN-AMO-009 | Motivo de saída inativo ou de outra empresa é recusado | M-08 |
| RN-AMO-010 | Amostra totalmente retirada vira **encerrada** e não aceita nova saída | M-09 |
| RN-AMO-011 | A versão é conferida a cada passo; se mudou desde que a tela abriu, recusa | M-10 |
| RN-AMO-012 | Dias de guarda abaixo do mínimo da norma são recusados no parâmetro | M-11 |

## 5. Dados

- **Amostras:** número `AMO-AAAA-NNNNNN`, lote, tipo (retenção ou referência), quantidade guardada, saldo, unidade, endereço, **data limite de guarda**, situação (guardada, encerrada), versão, observação, quem guardou e quando.
- **Pedidos de saída antecipada:** amostra, quantidade, motivo, justificativa, quem pediu, quem autorizou, assinatura.
- **Movimentos da amostra (histórico imutável):** entrada e cada saída, com quantidade, motivo, quem, quando e assinatura.
- **Motivos de saída:** código, nome, ativo (por empresa).
- **Parâmetros novos** (`parametros_catalogo`): dias de guarda do produto acabado, da solução de grande volume e aviso de prazo (dias).

## 6. Mensagens

| Código | Texto |
|---|---|
| M-01 | Só lote aprovado pode gerar amostra (situação atual: {situação}). |
| M-02 | O material «{material}» não está marcado para guardar amostra de {tipo}. |
| M-03 | A quantidade deve ser maior que zero e não passar do saldo guardado. |
| M-04 | Endereço não encontrado, inativo ou de almoxarifado que não guarda amostras. |
| M-05 | A amostra ainda está dentro do prazo de guarda (até {data}). Para retirá-la antes, informe a justificativa e peça a assinatura de outra pessoa da Qualidade. |
| M-06 | Quem pediu a saída antecipada não pode autorizá-la. |
| M-07 | Assine com a sua senha antes de confirmar. |
| M-08 | Motivo de saída não encontrado ou inativo. |
| M-09 | Esta amostra já foi totalmente retirada. |
| M-10 | A amostra mudou desde que você abriu a tela. Atualize e confira. |
| M-11 | O prazo de guarda não pode ser menor que o mínimo da norma ({dias} dias). |

## 7. Auditoria

Guardar, cada saída, cada pedido e autorização de saída antecipada, cada exportação e a mudança dos dias de guarda ficam gravados. Movimentos e pedidos **não podem ser alterados nem apagados**. A leitura não é auditada; a exportação é.

## 8. Estresse

| Cenário | O que deve acontecer | Requisito |
|---|---|---|
| Guardar amostra de lote em quarentena | Recusado (M-01) | RN-AMO-001 |
| Dar saída um dia antes do prazo, sem justificativa | Recusado (M-05) | RN-AMO-006 |
| Mesma pessoa pede e autoriza a saída antecipada | Recusado (M-06) | RN-AMO-007 |
| Assinatura de 20 minutos atrás | Recusada (M-07) | RN-AMO-008 |
| Tela manda uma data limite menor | Ignorada: o banco calcula | RN-AMO-005 |
| Reduzir os dias de guarda abaixo do mínimo | Recusado (M-11) | RN-AMO-012 |
| Saída maior que o saldo | Recusada (M-03) | RN-AMO-003 |
| Amostra aparece no saldo disponível do lote | Nunca | RF-AMO-006 |
| Duas pessoas dão saída ao mesmo tempo | Só uma passa; a outra recebe M-10 | RN-AMO-011 |
| Empresa B consulta amostra da empresa A | Não vê | RF-AMO-016 |

## 9. Casos de teste (resumo)

CT-AMO-001 a 030: guardar retenção e referência; recusa para cada situação de lote; material sem marca; endereço inativo; data limite calculada com e sem mínimo da norma; saída parcial e total; saída depois do prazo com assinatura; saída antecipada recusada sem justificativa, sem segunda assinatura e com a mesma pessoa; assinatura velha; motivo inativo; imutabilidade do histórico; exportação auditada; aviso de prazo; isolamento entre empresas.

## 10. Decisões e pendências (padrão proposto; o cliente confirma na implantação)

| Código | Pergunta | Recomendação |
|---|---|---|
| D-AMO-01 | De quanto é o prazo de guarda? | **Parâmetro por empresa**, com mínimo da norma que não se reduz: produto acabado 1 ano depois da validade do lote; solução parenteral de grande volume e concentrado para hemodiálise 30 dias; matéria-prima até a validade dela. **Falta conferir o texto integral da IN 139/2022** com a Qualidade |
| D-AMO-02 | Retenção e referência são o mesmo fluxo? | **Sim**: um só registro, com o tipo escolhido. A orientação da ANVISA permite que a retenção substitua a referência; fica como observação |
| D-AMO-03 | Que almoxarifado aceita amostra? | Padrão: almoxarifado do tipo **geral** ou um tipo **amostra** (a conferir como o cadastro de almoxarifados trata hoje; se faltar, a migração acrescenta o tipo) |
| D-AMO-04 | Saída antes do prazo: proibida ou permitida com justificativa assinada? | **Permitida com justificativa e assinatura de segunda pessoa da Qualidade**; descarte com termo e testemunha fica para depois |
| D-AMO-05 | Quais motivos de saída? | Cadastrados por empresa; sugestão inicial: consumo em análise, descarte, devolução ao lote |
| D-AMO-06 | Estabilidade entra agora? | **Não.** Análise própria depois (acompanhamento, pontos, condições) |
| D-AMO-07 | Quantidade mínima (duas análises completas, art. 13)? | O sistema **registra** a quantidade e mostra o campo "duas análises completas" como orientação; **não trava** até o cliente informar o consumo de uma análise |

## 11. Pronto para virar HU?

Depende de D-AMO-01 a 07. A construção reaproveita assinatura, auditoria, exportação e aviso; a migração é de tamanho médio (3 tabelas, 1 cadastro de motivos, ~10 funções).
