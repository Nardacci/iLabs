# Quadro de decisão do Controle da Qualidade: 36 tabelas do legado (AR-CQ-00)

> **Versão 0.1 de 31/12/2026, rascunho para o responsável.** Mesmo modelo dos quadros do [Principal](quadro-principal.md) e do [Estoque](quadro-estoque.md). Origem: `4.controle_qualidade` do legado (36 tabelas `TBL_*` do módulo, 138 telas `.cshtml`) e o que o iLabs já construiu nas Ondas 2a e 2b.

**Limite da leitura.** Contei tabelas e telas por nome de arquivo e conferi contra as tabelas do iLabs; não abri o legado em funcionamento. Onde digo "já no iLabs", o nome da tabela do iLabs está na coluna da direita; as marcadas "a confirmar" dependem de eu ler o código antes de decidir.

## 1. Resultado
| Classe | Tabelas do legado | O que fazer |
|---|---|---|
| **Já no iLabs** | 22 | Regras de amostragem e de análise, amostragem, análise, laudo, padrão de referência, solicitação de análise e as listas de apoio (situações, tipos). Nada a construir. |
| **Lista (estrutura única)** | 5 | Tipos e situações entram na tabela única de listas, sem tabela nova. |
| **Novo: Estabilidade** | 4 | Estudo de estabilidade do produto acabado (fluxo 11b): vira **5 tabelas novas** (protocolo, estudo, tempos, resultados e histórico; corrigido na construção). |
| **Novo: Monitoramento de água e ambiente** | 4 | Programação de coleta e verificação (fluxo 11a): vira **2 tabelas novas**, usando os ambientes e pontos de água que já existem. |
| **A confirmar** | 1 | `TBL_AGRUPAMENTO_SOLICITACAO_ANALISE` (agrupar solicitações): ler o código antes de decidir. |

**De 36 tabelas para 7 novas** (5 de estabilidade, 2 de monitoramento). Somadas ao que já existe do CQ no iLabs (cerca de 12 tabelas), o módulo fica perto de **19**, contra 36 no legado.

## 2. Tabela por tabela (o que o legado tem e onde está no iLabs)
| Legado | Destino no iLabs | Situação |
|---|---|---|
| `TBL_REGRA_AMOSTRAGEM`, `TBL_ITEM_REGRA_AMOSTRAGEM`, `TBL_ITEM_REGRA_AMOSTRAGEM_RESULTADO`, `TBL_UTENSILIO_AMOSTRAGEM`, `TBL_UTENSILIO_AMOSTRAGEM_RESULTADO` | `regras_amostragem` (com versão aprovada) e `amostragem_respostas` | Já construído (migração 40, 41) |
| `TBL_REGRA_ANALISE`, `TBL_TIPO_REGRA_ANALISE`, `TBL_ITEM_ANALISE`, `TBL_TIPO_ITEM_ANALISE` | `regras_analise` | Já construído |
| `TBL_AMOSTRAGEM`, `TBL_SITUACAO_AMOSTRAGEM`, `TBL_PONTO_AMOSTRAGEM` | `amostragens`, `amostragem_historico`; ponto de coleta em `pontos_agua` | Já construído |
| `TBL_ANALISE`, `TBL_ANALISE_ITEM`, `TBL_SITUACAO_ANALISE`, `TBL_ASSOCIACAO_ANALISE` | `analises`, `analise_ensaios`, `analise_historico` | Já construído (migração 56) |
| `TBL_SOLICITACAO_ANALISE`, `TBL_SOLICITACAO_ANALISE_REGRA`, `TBL_SITUACAO_SOLICITACAO_ANALISE` | `solicitacoes_analise` (nasce sozinha no recebimento) | Já construído |
| Laudo e etiqueta (`EmissaoLaudoFinal`, `GerarEtiquetas`) | `laudos`, `laudo_historico`, `pedidos_reanalise` | Já construído (migração 57) |
| `TBL_TIPO_ANALISE`, `TBL_TIPO_MATERIAL`, `TBL_UNIDADE_MEDIDA`, `TBL_MOTIVOS` | Listas e cadastros do Principal | Lista única |
| `TBL_TIPO_AGUA`, `TBL_TIPO_AMBIENTE` | `pontos_agua`, `ambientes` (tipos como lista) | Já construído |
| `TBL_ANEXO_ANALISE` | Anexo do resultado da análise | **A decidir** (D-CQ-09) |
| `TBL_ACOMPANHAMENTO_ESTABILIDADE`, `TBL_ACOMPANHAMENTO_ESTABILIDADE_DET`, `TBL_REGRA_ESTABILIDADE`, `TBL_REGRA_ESTABILIDADE_DETALHE` | `estudos_estabilidade`, `estabilidade_tempos` e a regra reaproveita `regras_analise` | **Novo** (fatia E1) |
| `TBL_VERIFICACAO`, `TBL_VERIFICACAO_ITEM`, `TBL_VERIFICACAO_ITEM_RESULTADO`, `TBL_VERIFICACAO_AMOSTRAGEM(+RESULTADO)` | `coletas_programadas`, `coleta_resultados` | **Novo** (fatia E2) |
| `TBL_AGRUPAMENTO_SOLICITACAO_ANALISE` | — | **A confirmar** |

## 3. Telas
O CQ tem **138 visões**: 17 de regra de amostragem, 10 de solicitação de análise, 9 de análise programada, 7 de laudo final, 7 de programação, 6 de amostragem, 5 de regra de análise, 5 de avaliação de fornecedor (já feita no Principal), 5 de acompanhamento, 4 de verificação, 4 de regra de estabilidade, 4 de programação de coleta, 4 de finalização de estabilidade e o resto de apoio. O padrão do legado é lista, edição e relatório por cadastro. No iLabs: **cerca de 138 viram 14 telas** (regras, amostragem, análise, laudo, reanálise, padrões, mais as 3 novas de estabilidade e a de monitoramento).

## 4. O que falta no CQ (em duas fatias)
| Fatia | O que é | Base na norma |
|---|---|---|
| **E1: Estabilidade** (fluxo 11b) | Regra do protocolo, estudo aberto na entrada do lote, cada tempo vira uma análise, conclusão assinada ou interrupção com justificativa; fora de especificação **segura** o estudo até investigação (no legado dava para finalizar aprovado com laudo reprovado). | RDC 658/2022 (estabilidade como prova da validade); Guia 33/2020 (assinatura e trilha) |
| **E2: Monitoramento de água e ambiente** (fluxo 11a) | Programar a coleta nos pontos de água e ambientes que já existem, registrar o resultado contra o limite, desvio gera pendência. | RDC 658/2022 (água e ambientes) |

## 5. Decisões para o responsável (padrão proposto; o cliente confirma na implantação)
| # | Pergunta | Proposta |
|---|---|---|
| D-CQ-09 | Anexo da análise (certificado, cromatograma) fica no CQ? | **Sim, num só cadastro de anexos** do iLabs (o mesmo dos outros módulos), sem tabela própria do CQ |
| D-CQ-10 | Agrupar solicitações de análise (`AGRUPAMENTO`) entra? | **Só se o código mostrar uso real**; senão, descartar. Eu leio antes de propor |
| D-CQ-11 | Ordem das duas fatias | **Estabilidade primeiro** (mais ligada à validade do produto), depois monitoramento de água e ambiente |
| D-CQ-12 | Fora de especificação na estabilidade | **Segura o estudo** até a investigação ser concluída e assinada; nunca finaliza como aprovado com laudo reprovado |
| D-CQ-13 | Frequência dos tempos de estabilidade | **Parâmetro da regra** (3, 6, 12, 24 meses como padrão); a empresa confirma |

## 6. Próximo passo
Se as decisões D-CQ-09 a 13 forem aprovadas: escrevo a análise de requisitos da **Estabilidade (AR-EST-CQ-01)**, depois a migração e a tela, no mesmo ritmo das fatias anteriores. Nada disto altera código ou banco.
