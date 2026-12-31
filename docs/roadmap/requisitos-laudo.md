# Requisitos do Laudo do CQ (AR-LAU-01)

> **Em uma frase:** o que o iLabs precisa fazer para que o chefe do Controle da Qualidade **decida, com assinatura, se um lote é aprovado ou reprovado** a partir da análise concluída, e para que o **lote mude de situação na mesma hora**, com a etiqueta saindo só depois do laudo.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** o Paulo concluiu a análise do lote 12 de lactose, com todos os resultados dentro do limite. A Marta (chefe do CQ, que não digitou nenhum ensaio) abre o laudo, confere os resultados, escolhe **Aprovado**, informa a validade do laudo e assina com a senha. No mesmo instante o lote passa para **aprovado**, o Estoque já enxerga o saldo disponível e a etiqueta verde pode ser impressa. Se algum resultado estivesse fora do limite, o banco **não deixaria aprovar**: só reprovar, com motivo.
>
> **Por que importa:** a RDC 658/2022 exige que a liberação do material seja uma decisão da Qualidade, rastreável e assinada. No legado, quem aprovava podia ser a mesma pessoa que digitou os ensaios (DV-CQ-003), reprovar não exigia motivo (DV-CQ-005), o laudo podia ser cancelado depois de liberado (DV-CQ-007), o resultado do laudo liberado podia ser alterado (DV-CQ-052) e a etiqueta saía de qualquer análise (DV-CQ).

> **Versão 0.2 de 31/12/2026: decisões D-LAU-01 a 10 aprovadas pelo responsável ("Aprovo todas").** Fatia 4 da Onda 2b ([proposta](proposta-onda-2b.md)). **Fontes:** [fluxo 3](fluxo-03-regras-analise-e-laudo.md) (B6 a B8), [AR-ANA-01](requisitos-analise.md), [reprovado, reanálise e revalidação](requisitos-reprovado-reanalise-revalidacao.md), [lote e situação](requisitos-lote-e-situacao.md); decisões já aprovadas D-CQ-03, D-CQ-05 e D-CQ-06.

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-LAU-01 |
| Telas | Laudos (fila, emitir, consultar, reabrir) e Etiqueta |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Decisões aprovadas em 31/12/2026 |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (fatia 4 da Onda 2b) |
| Fonte no legado | Fluxo "Solicitação, análise e laudo"; achados DV-CQ-003, 005, 007, 052 |

## 1. Escopo e limites

**Dentro:**
- **Emitir o laudo** de uma análise **concluída**: decisão **aprovado** ou **reprovado**, motivo (obrigatório na reprovação), **validade do laudo** e **assinatura do chefe do CQ** (significado "aprovador").
- **Segregação:** quem emite **não pode ter digitado nem concluído** nenhum ensaio daquela análise.
- **Lote muda de situação na mesma transação** (origem `laudo`): em análise → aprovado ou reprovado. Solicitação de análise passa a **concluída** quando todos os tipos exigidos têm laudo.
- **Trava de fora do limite (D-CQ-03):** análise com resultado fora do limite **só pode ser reprovada**.
- **Vários tipos:** o lote só vira **aprovado** quando **todas** as análises ativas da solicitação (físico-química e microbiológica) têm laudo aprovado; basta **uma** reprovada para reprovar o lote.
- **Reanálise e revalidação:** o laudo de uma análise ligada a um **pedido aberto** (migração 50) conclui o pedido e muda o lote na mesma transação (`concluir_pedido_reanalise`).
- **Reabrir** um laudo (D-CQ-05): nunca se cancela nem se edita; a correção é um **novo laudo**, com justificativa e assinatura, mantendo o anterior no histórico.
- **Etiqueta:** só de laudo emitido; mostra aprovado ou reprovado, número do laudo, lote, material e validade. Cada impressão fica registrada.
- Consulta, histórico imutável, exportação e avisos.

**Fora desta fatia (e por quê):**
- **Certificação para venda do produto acabado** (Pessoa Delegada): D-CQ-06, fica para depois.
- **Investigação formal do fora do limite** (desvio e CAPA): Garantia da Qualidade.
- **Água, ambiente e estabilidade:** outro fluxo.
- **Impressora e leiaute gráfico definitivo da etiqueta:** a tela entrega a etiqueta para imprimir pelo navegador; o leiaute fino vem na implantação.

**Atores:** chefe do CQ (emite e reabre), analista (não emite), Estoque (imprime a etiqueta e vê o lote), Garantia da Qualidade (consulta), o sistema.

## 2. Fluxo

1. A análise é **concluída** pelo analista (fatia 3) e aparece na fila do laudo.
2. O chefe do CQ abre o laudo, confere os ensaios e escolhe **aprovado** ou **reprovado**. O banco confere função, segregação, trava de fora do limite e, se aprovado, a validade.
3. Ele **assina**. O banco grava o laudo e, **na mesma transação**, muda a situação do lote (se for o último tipo pendente) e conclui a solicitação e, se houver, o pedido de reanálise.
4. O Estoque **imprime a etiqueta** (aprovado ou reprovado).
5. Se for preciso corrigir, o chefe **reabre** com justificativa e assinatura: o laudo anterior vira **substituído** e nasce um novo; o lote só muda de novo quando o novo laudo é emitido.

### Situação do laudo
```mermaid
stateDiagram-v2
  [*] --> Vigente: emitir (assinado)
  Vigente --> Substituido: reabrir e emitir novo laudo
```

## 3. Requisitos funcionais

| Código | Requisito | Onde mora | Origem |
|---|---|---|---|
| RF-LAU-001 | Só se emite laudo de análise **concluída** e sem laudo vigente | Banco | Fluxo 3, B6 |
| RF-LAU-002 | Decisão obrigatória: aprovado ou reprovado | Banco | DV-CQ-005 |
| RF-LAU-003 | Reprovar exige motivo (mínimo 5 caracteres) | Banco | DV-CQ-005 |
| RF-LAU-004 | Quem emite precisa da função `qualidade.laudo` e **não pode ter digitado nem concluído** ensaio da análise | Banco | DV-CQ-003 |
| RF-LAU-005 | Análise com **resultado fora do limite** só pode ser **reprovada** | Banco | D-CQ-03 |
| RF-LAU-006 | Assinatura do emissor (significado "aprovador"): própria, até 10 min, não reutilizada | Banco | Padrão de assinatura |
| RF-LAU-007 | Aprovado exige **validade do laudo** (data futura); reprovado não | Banco | Fluxo 3, B6 |
| RF-LAU-008 | Mesma transação: laudo, situação do lote (origem `laudo`), situação da solicitação e conclusão do pedido de reanálise, se houver | Banco | Fluxo 3, B8; DV-CQ |
| RF-LAU-009 | Lote só vira **aprovado** com laudo aprovado em **todas** as análises ativas da solicitação; uma reprovada reprova o lote | Banco | D-LAU-04 |
| RF-LAU-010 | Se o lote não estiver **em análise** (por exemplo, retido), o laudo é recusado | Banco | Lote e situação |
| RF-LAU-011 | Laudo vigente **não se altera nem se cancela** | Banco | DV-CQ-007, DV-CQ-052 |
| RF-LAU-012 | **Reabrir**: exige função, justificativa e assinatura; o laudo anterior fica **substituído** (continua no histórico) e o lote volta a **em análise** até o novo laudo | Banco | D-CQ-05 |
| RF-LAU-013 | Etiqueta só de laudo **vigente**; cada impressão é registrada (quem, quando, quantas) | Banco | Fluxo 3, B7 |
| RF-LAU-014 | Histórico imutável de emissão, reabertura e impressão | Banco | RDC 658/2022 |
| RF-LAU-015 | Lista com filtros (situação, decisão, tipo, material), detalhe e exportação registrada | Banco | Padrão de exportação |
| RF-LAU-016 | Avisos: **análise concluída sem laudo** (já existe) e **laudo prestes a vencer** | Banco | Fluxo 3, seção 4 |
| RF-LAU-017 | Tudo por empresa | Banco | RLS |

## 4. Regras de negócio

| Código | Regra | Mensagem |
|---|---|---|
| RN-LAU-001 | Só análise concluída recebe laudo; uma por vez | M-01 |
| RN-LAU-002 | Decisão aprovado ou reprovado é obrigatória | M-02 |
| RN-LAU-003 | Reprovar exige motivo | M-03 |
| RN-LAU-004 | Quem digitou ou concluiu ensaio não emite o laudo | M-04 |
| RN-LAU-005 | Resultado fora do limite não pode ser aprovado | M-05 |
| RN-LAU-006 | Aprovar exige validade do laudo futura | M-06 |
| RN-LAU-007 | Laudo exige assinatura válida | M-07 |
| RN-LAU-008 | O lote precisa estar em análise | M-08 |
| RN-LAU-009 | Laudo vigente não se altera nem se cancela; só se reabre | M-09 |
| RN-LAU-010 | Reabrir exige justificativa e assinatura | M-10 |
| RN-LAU-011 | A versão é conferida em cada passo | M-11 |
| RN-LAU-012 | Etiqueta só de laudo vigente | M-12 |

## 5. Dados

- **Laudos:** número (LAU-AAAA-NNNNNN), análise, lote, solicitação, tipo, decisão, motivo, validade do laudo, emitido em e por, assinatura, situação (vigente, substituído), laudo que substituiu, versão.
- **Histórico do laudo** (imutável): passo (emitido, reaberto, etiqueta impressa), motivo, quem, quando, assinatura.
- **Impressões de etiqueta:** laudo, quem, quando, quantidade.
- **Tabelas novas: 3** (`laudos`, `laudo_historico`, `laudo_etiquetas`). O legado usava mais de 6 entre laudo, decisão, etiqueta e apoio.

## 6. Mensagens

| Código | Texto |
|---|---|
| M-01 | Só se emite laudo de análise concluída e ainda sem laudo vigente. |
| M-02 | Escolha a decisão: aprovado ou reprovado. |
| M-03 | Informe o motivo da reprovação (pelo menos 5 caracteres). |
| M-04 | Quem digitou ou concluiu os ensaios desta análise não pode emitir o laudo. |
| M-05 | Há resultado fora do limite: este laudo só pode ser reprovado. |
| M-06 | Informe a validade do laudo, posterior a hoje. |
| M-07 | Assine com a sua senha antes de emitir o laudo. |
| M-08 | O lote não está em análise (situação: {situação}). |
| M-09 | Laudo emitido não pode ser alterado nem cancelado. Para corrigir, reabra com justificativa. |
| M-10 | Reabrir o laudo exige justificativa e assinatura. |
| M-11 | O laudo mudou desde que você abriu a tela. Atualize e confira. |
| M-12 | A etiqueta só sai de laudo vigente. |

## 7. Auditoria

Emitir, reabrir, imprimir etiqueta e exportar ficam gravados. O histórico **não pode ser alterado nem apagado**. A mudança do lote fica também no histórico de situação do lote, com origem `laudo`.

## 8. Estresse

| Cenário | O que deve acontecer | Requisito |
|---|---|---|
| Laudo de análise não concluída | Recusado (M-01) | RN-LAU-001 |
| Segundo laudo na mesma análise | Recusado (M-01) | RN-LAU-001 |
| O analista tenta emitir o próprio laudo | Recusado (M-04) | RN-LAU-004 |
| Aprovar com um resultado fora do limite | Recusado (M-05) | RN-LAU-005 |
| Reprovar sem motivo | Recusado (M-03) | RN-LAU-003 |
| Aprovar sem validade ou com validade vencida | Recusado (M-06) | RN-LAU-006 |
| Assinatura de outra pessoa ou já usada | Recusado (M-07) | RF-LAU-006 |
| Físico-química aprovada e microbiológica ainda sem laudo | Lote continua em análise | RF-LAU-009 |
| Uma reprovada e outra aprovada | Lote reprovado | RF-LAU-009 |
| Lote retido durante a análise | Laudo recusado (M-08) | RN-LAU-008 |
| Alterar ou cancelar laudo vigente | Recusado (M-09) | RN-LAU-009 |
| Reabrir sem justificativa ou sem assinatura | Recusado (M-10) | RN-LAU-010 |
| Etiqueta de laudo substituído | Recusado (M-12) | RN-LAU-012 |
| Laudo de análise de reanálise | Conclui o pedido e muda o lote juntos | RF-LAU-008 |
| Duas pessoas emitem ao mesmo tempo | Só uma passa (M-11) | RN-LAU-011 |
| Empresa B vê laudo da A | Não vê | RF-LAU-017 |

## 9. Casos de teste (resumo)

CT-LAU-001 a 045: emitir aprovado e reprovado; cada recusa de RN-LAU-001 a 012; segregação; trava de fora do limite; dois tipos de análise; reanálise e revalidação; reabrir e novo laudo; etiqueta; histórico imutável; exportação; avisos; isolamento por empresa.

## 10. Decisões e pendências (padrão proposto; o cliente confirma na implantação)

| Código | Pergunta | Recomendação |
|---|---|---|
| D-LAU-01 | Quem emite o laudo? | Função nova **`qualidade.laudo`** (padrão: chefe do CQ), com assinatura "aprovador"; **não pode ter digitado nem concluído** ensaio da análise |
| D-LAU-02 | O laudo é por análise ou por lote? | **Por análise** (uma por tipo); o **lote** muda conforme o conjunto (D-LAU-04) |
| D-LAU-03 | Aprovar com resultado fora do limite? | **Nunca** (D-CQ-03): só reprovar, com motivo. Se a Qualidade do cliente quiser aprovar com desvio, entra depois pela Garantia da Qualidade |
| D-LAU-04 | Lote com dois tipos de análise? | Aprovado só com **todas** as análises ativas aprovadas; **uma reprovada reprova** o lote |
| D-LAU-05 | Validade do laudo | Obrigatória ao aprovar, data futura, **informada por quem emite**, com sugestão de prazo pelo parâmetro `laudo_validade_padrao_dias` (padrão **365**); o cliente confirma |
| D-LAU-06 | Corrigir laudo emitido (D-CQ-05) | **Reabrir** com justificativa e assinatura: o laudo vira "substituído" e o lote volta a **em análise** até o novo laudo |
| D-LAU-07 | Reanálise e revalidação (D-ANA-10) | A programação da análise aceita solicitação ligada a pedido aberto; o laudo dela **conclui o pedido** e muda o lote na mesma transação. A nova validade vem do laudo |
| D-LAU-08 | Etiqueta | Tela **Etiqueta** para o Estoque (função `qualidade.etiqueta`), só de laudo vigente, aprovado (verde) ou reprovado (vermelho), com impressão pelo navegador e **registro de cada impressão** |
| D-LAU-09 | Avisos | **Laudo a vencer** (parâmetro `laudo_dias_aviso_vencer`, padrão **30**) e o já existente "análise concluída sem laudo" |
| D-LAU-10 | Certificação do produto acabado (D-CQ-06) | **Fora**: o laudo de produto acabado segue o mesmo caminho; a certificação vem depois |

## 11. Pronto para virar HU?

Depende de D-LAU-01 a 10. A construção reaproveita assinatura, `mudar_situacao_lote`, `concluir_pedido_reanalise`, auditoria, exportação e avisos. Migração de tamanho médio (3 tabelas, cerca de 12 funções, 2 funções de acesso, 2 parâmetros, 1 aviso novo). **Limite conhecido:** a validade do lote não muda com o laudo, salvo na revalidação aprovada.

## 12. Ajustes feitos ao construir
- **Tabelas: 2, não 3.** `laudos` e `laudo_historico`. As impressões de etiqueta ficam no histórico do laudo (passo "etiqueta", com o número de cópias), em vez de uma tabela à parte.
- **Parâmetros: 2** (`laudo_validade_padrao_dias`, `laudo_dias_aviso_vencer`; catálogo de 40 para 42). A sugestão de 365 dias fica no parâmetro; a tela ainda não pré-preenche a data (a regra de prazo não mora no front).
- **Assinatura:** o laudo e a reabertura são assinados como **aprovador sobre a análise**, porque a regra de segregação da plataforma impede quem criou um registro de assiná-lo como aprovador (quem emite o laudo criaria o laudo).
- **Lote já reprovado:** ainda aceita laudo das outras análises da mesma solicitação (sem mudar o lote), para que uma análise em curso não fique sem laudo.
- **Reanálise e revalidação:** a análise ganhou o campo `pedido_id`; com pedido aberto, a solicitação já concluída volta à fila de programação (a amostragem concluída é reaproveitada). O laudo dela conclui o pedido; na revalidação aprovada, a validade do laudo vira a nova validade do lote. O laudo de reanálise **não se reabre** (faz-se novo pedido).
- **Funções de acesso:** `qualidade.laudo` e `qualidade.etiqueta`. O chefe do CQ também precisa de `assinatura.aprovador`.
- **Telas:** Laudos (fila, emitir, consultar, reabrir) e Etiquetas de aprovado e reprovado, no menu Qualidade.

