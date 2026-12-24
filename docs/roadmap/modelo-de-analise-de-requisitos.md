# Requisitos do fluxo N: [nome do fluxo]

> **Em uma frase:** [uma frase: o que este fluxo permite fazer e para quem].
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** [uma cena curta com uma pessoa fazendo o fluxo].
>
> **Por que importa:** [a norma, o achado do legado ou a decisão que exige este fluxo].

> **Rascunho de [data].** [O que é fato do código ou do banco, o que é proposta.] Palavras que não conhece estão no [Glossário](glossario.md).

*Este documento segue o [Padrão de análise de requisitos](padrao-de-analise-de-requisitos.md). Apague os textos entre colchetes e estas instruções ao preencher.*

## 0. Ficha

| Campo | Valor |
|---|---|
| Código do documento | AR-[ÁREA]-[nn] |
| Fluxo | [nome] (imagem: `diagramas/[arquivo].png`) |
| Versão | 0.1 |
| Data | [dd/mm/aaaa] |
| Autor | [nome] |
| Revisor | [nome do responsável] |
| Situação | Rascunho · Em revisão · Validado |
| Origem do pedido | [quem pediu, quando] |

**Histórico de revisões**

| Versão | Data | Quem | O que mudou |
|---|---|---|---|
| 0.1 | [data] | [nome] | Primeira versão |

## 1. Escopo

*[Aqui entra a imagem do fluxo, escrita como: exclamação, [Fluxo], e o caminho diagramas/nome-do-arquivo.png entre parênteses.]*

| Dentro | Fora (e onde será tratado) |
|---|---|
| [o que este documento cobre] | [o que não cobre → documento AR-xx] |

## 2. Atores

| Ator | Quem é | O que faz neste fluxo |
|---|---|---|
| [Pessoa visitante] | [sem conta] | [...] |
| [Administrador] | [...] | [...] |
| Sistema | Banco e funções de servidor | Confere, grava e decide |
| Plataforma | Nossa equipe | [ações manuais, se houver] |

## 3. Antes e depois

| | Condição |
|---|---|
| **Antes (pré-condições)** | [o que precisa ser verdade para o fluxo começar] |
| **Depois (pós-condições)** | [o que passa a ser verdade quando termina bem] |
| **Se falhar** | [o que garantidamente não foi criado nem mudado] |

## 4. Fluxo principal e alternativos

**Fluxo principal**

| Passo | Ator | O que acontece |
|---|---|---|
| P1 | [ator] | [ação] |
| P2 | Sistema | [resposta] |

**Fluxos alternativos e de exceção**

| Código | No passo | Condição | O que o sistema faz | Requisito | Mensagem |
|---|---|---|---|---|---|
| A1 | P[n] | [quando] | [resposta] | RF/RN-... | M-[n] |

## 5. Requisitos funcionais

| Código | Requisito | Prioridade | Origem | Hoje | Decisão | Onde mora |
|---|---|---|---|---|---|---|
| RF-[ÁREA]-001 | O sistema deve [...] | Essencial | [norma, achado ou decisão com data] | Existe · Parcial · Novo | Decidido · Proposto · Pendente | banco · servidor · tela |

**Notas de "Hoje":** [onde o código mostra o que existe: `arquivo:linha`].

## 6. Regras de negócio

| Código | Regra (condição e resultado) | Limite ou valor | Mensagem | Onde mora | Decisão |
|---|---|---|---|---|---|
| RN-[ÁREA]-001 | Se [condição], então [resultado] | [número, lista, formato] | M-[n] | banco | Decidido |

## 7. Requisitos não funcionais

| Código | Requisito | Como se mede | Origem | Decisão |
|---|---|---|---|---|
| RNF-[ÁREA]-001 | [segurança, privacidade, acessibilidade, resiliência, desempenho] | [critério com número] | [...] | Proposto |

## 8. Dados

| Bloco | Campo | Tipo | Obrigatório | Validação | Quem preenche | Onde fica |
|---|---|---|---|---|---|---|
| [passo] | [campo] | [texto, número, data, lista] | sim · não · depende | [formato, tamanho, lista] | [pessoa, sistema] | [tabela ou "só tela"] |

## 9. Mensagens

| Código | Quando aparece | Texto exato | Revela algo que não deveria? |
|---|---|---|---|
| M-01 | [situação] | "[texto]" | não |

## 10. Auditoria

| Evento | O que se registra | Quem vê | Pode ser apagado? |
|---|---|---|---|
| [evento] | [quem, quando, o quê, antes e depois, motivo] | [perfil] | não |

## 11. Estresse: cenários que tentam quebrar o fluxo

| # | Cenário | O que poderia dar errado | Requisito que trata | Decisão aberta? |
|---|---|---|---|---|
| E1 | [cenário] | [risco] | RF/RN/RNF-... | D-[ÁREA]-[nn] ou não |

## 12. Casos de teste

| Código | Prova | Tipo | Dado | Quando | Então | Camada |
|---|---|---|---|---|---|---|
| CT-[ÁREA]-001 | RF-[ÁREA]-001 | normal · limite · erro | [situação inicial] | [ação] | [resultado] | banco · tela |

## 13. Rastreabilidade

| Requisito | Origem | Teste | HU |
|---|---|---|---|
| RF-[ÁREA]-001 | [...] | CT-[ÁREA]-001 | (depois) |

## 14. Decisões e pendências

| Código | Pergunta | Recomendação | Resposta do responsável | Data |
|---|---|---|---|---|
| D-[ÁREA]-01 | [pergunta] | [o que eu faria e por quê] | [aguardando] | |

## 15. Pronto para virar HU?

- [ ] Todo requisito tem origem, prioridade, "Hoje", "Decisão" e "Onde mora".
- [ ] Todo requisito tem ao menos um caso de teste, e todo caso aponta para um requisito.
- [ ] Todo fluxo alternativo tem requisito ou regra e mensagem escrita.
- [ ] Todo cenário de estresse tem requisito ou decisão aberta.
- [ ] Nenhum requisito Essencial está "Pendente".
- [ ] O responsável revisou.
