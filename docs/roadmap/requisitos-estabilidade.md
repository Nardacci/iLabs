# Requisitos da Estabilidade do produto acabado (AR-ETB-01)

> **Em uma frase:** o que o iLabs precisa fazer para provar, com análises ao longo dos meses e uma conclusão assinada, que o medicamento continua bom até a data de validade, e para que um resultado fora da especificação **segure o estudo** em vez de passar batido.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Marta (Qualidade) aprova o protocolo do comprimido X: estudo de longa duração, câmara a 25 °C, análises aos 3, 6, 12 e 24 meses. Quando o lote 45 entra no almoxarifado de estabilidade, o estudo abre sozinho. Aos 3 meses o sistema avisa o Paulo, que gera a análise do tempo; o laudo sai aprovado. Aos 6 meses um resultado fica fora do limite: o estudo fica **retido** até a investigação ser concluída. No fim dos 24 meses a Marta conclui o estudo e assina.
>
> **Por que importa:** a RDC 658/2022 exige que a validade impressa na caixa tenha prova, e o Guia 33/2020 exige assinatura e trilha. No legado, o estudo podia ser concluído como aprovado com laudo reprovado (RN003 da finalização), a interrupção só era conferida na tela, a função de estabilidade nem existia no cadastro (DV-CQ-022), tempo atrasado não avisava ninguém e nenhum estudo chegou a abrir nos testes (DV-EST-071, 074).

> **Versão 0.2 de 31/12/2026: decisões D-ETB-01 a 08 aprovadas ("Aprovo todas"); banco construído (migração 62, não aplicada).** Correções feitas ao construir: (1) a coleta de cada tempo **não reaproveita a análise do CQ** (ela exige solicitação e mexe na situação do lote, que aqui já está aprovado): cada tempo guarda os próprios resultados, o que fez de **4 para 5 tabelas**; (2) o tempo fora da especificação **nunca vira conforme**: depois da investigação o estudo só pode ser **concluído como reprovado**; (3) os avisos são 2 (tempo próximo ou atrasado; estudo retido), e não 3; (4) o tempo é concluído por quem **não digitou** os resultados, com assinatura; (5) **não alterei a função de emitir laudo**: o laudo do lote não entra no estudo. Antes disso, v0.1. Fatia E1 do CQ ([quadro AR-CQ-00](quadro-cq.md); D-CQ-09 a 13 aprovadas em 31/12/2026). **Fontes:** [fluxo 11b](fluxo-11b-estabilidade.md), [AR-ANA-01](requisitos-analise.md), [AR-LAU-01](requisitos-laudo.md), [AR-REG-01](requisitos-regras-de-amostragem-e-analise.md), [lote e situação](requisitos-lote-e-situacao.md). **O que não fiz:** não li as telas do legado em funcionamento; os pontos que dependem da empresa estão em "Decisões".

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-ETB-01 |
| Telas | Protocolos de estabilidade, Estudos de estabilidade (lista, ficha, relatório) |
| Versão | 0.1 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aguarda decisões D-ETB-01 a 08 |
| Origem do pedido | Responsável, 31/12/2026: "Aprovo todas" (D-CQ-09 a 13) |
| Fonte no legado | Fluxo "Estabilidade"; achados DV-CQ-015, 016, 017, 022, 041, 042; DV-EST-071, 074, 075 |

## 1. Escopo e limites

**Dentro:**
- **Protocolo** (a "regra de estabilidade"): material (produto acabado), tipo de estudo (acelerado, longa duração, acompanhamento, prateleira), condição de armazenamento, métodos, critérios de aceitação, número de lotes e os **tempos em dias**. Versionado e **aprovado** como as regras de análise: uma versão vigente por material e tipo de estudo.
- **Abrir o estudo** de um lote de produto acabado **liberado**, com protocolo vigente; a data prevista de cada tempo nasce no ato.
- **Gerar a análise de cada tempo** quando a data chega (D-ETB-04), reaproveitando a análise e o laudo já construídos.
- **Aviso** de tempo próximo e de tempo atrasado (atraso exige justificativa para gerar a análise).
- **Resultado fora da especificação** (laudo reprovado de um tempo) **retém** o estudo até a investigação ser registrada e assinada (D-CQ-12).
- **Interromper** (justificativa e assinatura; recusado com análise pendente) e **concluir** (todos os tempos com laudo; assinatura).
- **Relatório final** do estudo, histórico imutável, exportação registrada.

**Fora (e por quê):**
- **Investigação formal e CAPA:** Garantia da Qualidade. Aqui só se registra a decisão de liberar o estudo, com texto e assinatura.
- **Qualificação das câmaras:** módulo de bens e equipamentos; a câmara é só um endereço ou bem escolhido no estudo.
- **Entrada do lote no almoxarifado de estabilidade:** já é do Estoque; o estudo é aberto pelo CQ a partir de um lote existente, sem tela nova no Estoque.

## 2. Fluxo

1. Qualidade escreve e **aprova o protocolo**.
2. Com o lote liberado, a Qualidade **abre o estudo** (escolhe protocolo, câmara, quantidade reservada, data de início).
3. Cada tempo fica **pendente** com data prevista; perto da data, o aviso aparece.
4. Na data, a Qualidade **gera a análise do tempo**; análise, resultado e laudo seguem o caminho normal do CQ.
5. Laudo aprovado: o tempo fica **concluído**. Laudo reprovado: o estudo fica **retido**.
6. Retido: **investigação concluída e assinada** devolve o estudo a "em andamento".
7. Todos os tempos concluídos: **concluir com assinatura**, ou **interromper** com justificativa, a qualquer momento.

### Situação do estudo
`em_andamento` → `retido` → `em_andamento` → `concluido`; ou `interrompido`. **Uma só situação, guardada e conferida pelo banco.**

## 3. Requisitos funcionais

| Código | Requisito | Onde mora | Origem |
|---|---|---|---|
| RF-ETB-001 | Protocolo com material, tipo de estudo, condição, métodos, critérios, número de lotes e tempos | Banco | Fluxo 11b, etapa 1 |
| RF-ETB-002 | Tempos em dias, **positivos e em ordem crescente**; sem repetição | Banco | CT-CQ-040 |
| RF-ETB-003 | Uma versão vigente por material e tipo de estudo; mudar = nova versão com justificativa, histórico campo a campo | Banco | DV-CQ-016, 017 |
| RF-ETB-004 | Aprovar o protocolo exige função própria e assinatura; quem escreveu não aprova | Banco | Segregação |
| RF-ETB-005 | Abrir estudo só com **lote liberado de produto acabado** e protocolo **vigente**; sem protocolo, recusa com mensagem clara | Banco | DV-EST-074 |
| RF-ETB-006 | Ao abrir, guarda quantidade reservada, condição, data de início e **data prevista de cada tempo** | Banco | Fluxo 11b, etapa 3 |
| RF-ETB-007 | Um lote não abre dois estudos do mesmo tipo e protocolo | Banco | Integridade |
| RF-ETB-008 | **Gerar a análise do tempo** só quando a data prevista chegou (com a janela do parâmetro) e na ordem dos tempos; atraso exige justificativa | Banco | DV-CQ-015 |
| RF-ETB-009 | A análise do tempo herda lote, material e validade do estudo e usa as regras de análise vigentes | Banco | AR-ANA-01 |
| RF-ETB-010 | Laudo **aprovado** da análise do tempo conclui o tempo; laudo **reprovado** muda o estudo para **retido** na mesma transação | Banco | D-CQ-12 |
| RF-ETB-011 | Estudo retido não gera novas análises nem conclui até a investigação ser registrada e assinada | Banco | D-CQ-12 |
| RF-ETB-012 | **Interromper** exige função, justificativa e assinatura; recusado com análise pendente (conferido no banco, não só na tela) | Banco | DV-CQ-022 |
| RF-ETB-013 | **Concluir** exige todos os tempos com laudo **aprovado**, resultado final, temperatura medida numérica e assinatura; nunca como aprovado com laudo reprovado | Banco | RN003 do legado |
| RF-ETB-014 | Quem concluiu não pode ser quem gerou todas as análises sozinho (segregação, D-ETB-06) | Banco | BPF |
| RF-ETB-015 | Histórico imutável: abrir, gerar, reter, liberar, interromper, concluir, exportar | Banco | RDC 658/2022 |
| RF-ETB-016 | Avisos na Central: **tempo próximo**, **tempo atrasado**, **estudo retido** | Banco | Fluxo 11b, seção 4 |
| RF-ETB-017 | Lista com filtros (situação, material, tipo), ficha, relatório final e exportação registrada | Banco | Padrão de exportação |
| RF-ETB-018 | Relatório final traz protocolo, condição, métodos, resultado por tempo, data prevista e realizada, conclusão e assinaturas | Front | DV-CQ-042 |
| RF-ETB-019 | Tudo por empresa | Banco | RLS |

## 4. Regras de negócio

| Código | Regra | Mensagem |
|---|---|---|
| RN-ETB-001 | Tempos positivos, crescentes e sem repetição | M-01 |
| RN-ETB-002 | Só uma versão vigente por material e tipo de estudo | M-02 |
| RN-ETB-003 | Quem escreveu o protocolo não o aprova | M-03 |
| RN-ETB-004 | Estudo só abre com lote liberado de produto acabado e protocolo vigente | M-04 |
| RN-ETB-005 | Análise do tempo só na data (com a janela) e na ordem; atraso pede justificativa | M-05 |
| RN-ETB-006 | Estudo retido não gera análise nem conclui | M-06 |
| RN-ETB-007 | Interromper recusado com análise pendente | M-07 |
| RN-ETB-008 | Concluir só com todos os tempos aprovados | M-08 |
| RN-ETB-009 | Liberar estudo retido exige investigação registrada, justificativa e assinatura | M-09 |
| RN-ETB-010 | Estudo concluído ou interrompido não se altera nem se reabre | M-10 |
| RN-ETB-011 | Duas pessoas agindo ao mesmo tempo: só uma passa (versão da ficha) | M-11 |

## 5. Dados (5 tabelas novas, com RLS por empresa)

| Tabela | Para quê | Substitui (legado) |
|---|---|---|
| `protocolos_estabilidade` | Protocolo versionado; os tempos ficam numa lista ordenada de dias dentro dele | `REGRA_ESTABILIDADE`, `REGRA_ESTABILIDADE_DETALHE` |
| `estudos_estabilidade` | O estudo: lote, protocolo, câmara, quantidade, início, situação, conclusão | `ACOMPANHAMENTO_ESTABILIDADE` |
| `estudo_tempos` | Cada tempo: dia, data prevista, análise gerada, situação, justificativa de atraso | `ACOMPANHAMENTO_ESTABILIDADE_DET` |
| `estudo_resultados` | Resultado de cada ensaio em cada tempo, classificado pelo banco | `VERIFICACAO`-like do estudo |
| `estabilidade_historico` | Histórico imutável do protocolo e do estudo | log próprio do legado |

**Correção do quadro AR-CQ-00:** lá eu contei 3 tabelas novas para a estabilidade; na construção são **5**. O CQ passa a **7 tabelas novas e cerca de 19 no total** (contra 36).

Duas funções de acesso novas: `qualidade.estabilidade` (abrir, gerar análises, interromper) e `qualidade.estabilidade_aprovar` (aprovar protocolo, liberar estudo retido, concluir). Parâmetros novos: `estabilidade_janela_dias` (quantos dias antes da data a análise já pode ser gerada; padrão 7) e `estabilidade_dias_aviso` (padrão 15).

## 6. Mensagens
M-01 "Os tempos têm de ser positivos e em ordem crescente." · M-02 "Já existe um protocolo vigente para este material e tipo de estudo." · M-03 "Quem escreveu o protocolo não pode aprová-lo." · M-04 "Só se abre estudo de lote liberado de produto acabado com protocolo vigente." · M-05 "Este tempo ainda não chegou, ou há um tempo anterior sem análise." · M-06 "O estudo está retido por resultado fora da especificação." · M-07 "Há análise pendente: conclua ou cancele antes de interromper." · M-08 "Todos os tempos precisam de laudo aprovado para concluir." · M-09 "Registre a investigação e assine para liberar o estudo." · M-10 "Estudo encerrado não pode ser alterado." · M-11 "A ficha mudou desde que você a abriu. Abra de novo."

## 7. Auditoria
Todo passo fica no histórico e na trilha de auditoria, sem possibilidade de alterar ou apagar. A exportação registra quem e quando.

## 8. Estresse

| Cenário | O que deve acontecer | Requisito |
|---|---|---|
| Tempos 6, 3, 12 ou 0 ou repetidos | Recusado | RN-ETB-001 |
| Segunda versão vigente do mesmo protocolo | Recusado | RN-ETB-002 |
| Autor aprova o próprio protocolo | Recusado | RN-ETB-003 |
| Abrir estudo de lote em quarentena, reprovado ou de insumo | Recusado | RN-ETB-004 |
| Abrir estudo sem protocolo | Recusado, com a causa | RN-ETB-004 |
| Gerar análise antes da janela ou fora de ordem | Recusado | RN-ETB-005 |
| Gerar análise atrasada sem justificativa | Recusado | RN-ETB-005 |
| Laudo reprovado num tempo | Estudo fica retido | RF-ETB-010 |
| Gerar análise ou concluir com estudo retido | Recusado | RN-ETB-006 |
| Interromper com análise pendente | Recusado pelo banco | RN-ETB-007 |
| Concluir como aprovado com um laudo reprovado | Recusado | RN-ETB-008 |
| Liberar retido sem investigação ou sem assinatura | Recusado | RN-ETB-009 |
| Alterar estudo concluído | Recusado | RN-ETB-010 |
| Dois cliques ao mesmo tempo | Só um passa | RN-ETB-011 |
| Empresa B vê estudo da A | Não vê | RF-ETB-019 |
| Quem não tem a função age | Recusado | Função de acesso |

## 9. Casos de teste (resumo)
CT-ETB-001 a 040: protocolo (tempos, vigência, aprovação, nova versão); abrir (lote liberado, sem protocolo, duplicado); gerar análise (janela, ordem, atraso); laudo aprovado e reprovado e a retenção; liberar retido; interromper; concluir; histórico imutável; avisos; exportação; isolamento por empresa.

## 10. Decisões e pendências (padrão proposto; o cliente confirma na implantação)

| Código | Pergunta | Recomendação |
|---|---|---|
| D-ETB-01 | Os tempos ficam em tabela própria ou dentro do protocolo? | **Dentro do protocolo**, como lista ordenada de dias (uma tabela a menos); os tempos do estudo, com datas e análise, ficam em `estudo_tempos` |
| D-ETB-02 | De quando contam os tempos? | Da **data de início do estudo** (informada ao abrir, padrão a data de entrada no almoxarifado de estabilidade); o cliente confirma se conta da fabricação |
| D-ETB-03 | Tipos de estudo | Lista fixa: acelerado, longa duração, acompanhamento, prateleira |
| D-ETB-04 | Análise do tempo nasce sozinha pela data? | **Não por agendador:** o sistema **avisa** e a Qualidade gera com um botão; o banco só permite a partir de N dias antes da data (parâmetro). Mais simples e auditável que um serviço em segundo plano |
| D-ETB-05 | Quem conclui? | Função `qualidade.estabilidade_aprovar`, com assinatura "aprovador" |
| D-ETB-06 | Segregação na conclusão | Quem concluiu não pode ser a única pessoa que gerou as análises do estudo |
| D-ETB-07 | Cobertura mínima (um lote por ano de cada produto) | **Aviso informativo** na Central (produto acabado sem estudo no ano), sem bloquear nada; fica para a segunda parte da fatia |
| D-ETB-08 | Interrupção | Qualquer caso (produto retirado, lote descartado) com justificativa e assinatura; sem lista fixa de motivos |

## 11. Pronto para virar HU?
Depende de D-ETB-01 a 08. Reaproveita análise, laudo, assinatura, auditoria, exportação e avisos. Construída: migração 62 (5 tabelas, 18 funções, 2 funções de acesso, 2 parâmetros, 2 avisos). **Limite conhecido:** cobertura anual (D-ETB-07) e a tela ficam para a segunda parte da fatia.
