# Análise do Lote: tudo o que o legado chama de "lote" contra o que o iLabs tem (AR-LOT-03)

**Rascunho de 02/01/2027, para validação do responsável.** Pedido: "analisa tudo sobre o lote". Fontes do legado (só leitura; nada copiado): 27 arquivos de tabela com "lote" no nome (Estoque 11, Produção 12, GQ 4), as telas `geracao_lote_ed`, `lote_padrao_ed`, `historico_lote_lst`, `disponibilidade_lote_lst`, `lotes_reanalise`, `recebimentoNfItemLote_ed`, as fichas já feitas (`fluxo-14b`, `fluxo-14d`, `requisitos-lote-e-situacao`, `requisitos-ficha-do-lote`) e o texto da RDC 658/2022.

## 1. Resposta curta

1. **"Lote" são cinco coisas diferentes** no legado, e o iLabs tem só a primeira:

| # | O que é | Legado | iLabs hoje |
|---|---|---|---|
| 1 | **Lote de material** (insumo, embalagem, produto acabado no Estoque): o que chegou, com situação, validade e saldo | `TBL_ITEM_LOTE` e 9 tabelas ao redor (teor, volume, endereço, nota fiscal, separação, solicitação, remessa) | **Feito** (migrações 33 a 57): `lotes`, histórico imutável, situação única, ficha, etiqueta, amostra, reanálise, saldo, pesagem, remessa, inventário |
| 2 | **Lote padrão** (o "molde" aprovado do lote: tamanho, itens, salas, equipamentos) | `TBL_LOTES_PADRAO` + 7 tabelas de itens e recursos + 1 de tipos | Não existe (Produção) |
| 3 | **Lote de fabricação** (nasce da ordem de produção; número, reprocesso) | tela Geração de Lote, `TBL_NUMERACAO_LOTES`, 2 de formatos | Não existe (Produção) |
| 4 | **Registro do lote** (o "caderno" de fabricação e de embalagem) | OPE (módulo OPE) | Só desenhado (`fluxo-14d`) |
| 5 | **Lote na saída** (para quem foi cada lote: recolhimento, mapa de distribuição) | Comercial, Rastreabilidade | Só a remessa de material; o resto não existe |

2. **O lote não se "cadastra": nasce.** No legado também: o lote de material nasce do recebimento da nota fiscal, o de fabricação da ordem de produção. O que o usuário vê como "cadastro de lote" é **consulta, ficha e ações** (reter, liberar, etiqueta, reanálise). Isso é de propósito (rastreabilidade): nenhuma tela grava lote por fora das regras. A entrada avulsa cobre o caso sem nota.
3. **O lote de material está bem coberto; faltam 3 coisas nele** (seção 3): o **teor e o laudo do fornecedor por lote** (o lote ainda não guarda teor, e a fórmula pede), o **fabricante e o fornecedor na ficha** e o **custo de entrada** (a validar).
4. **Os lotes 2 a 5 são da Produção e da Rastreabilidade** (depois do Controle da Qualidade, pela ordem que você definiu). Nesta análise deixo o **desenho pronto** para não refazer.

## 2. O que a norma pede do lote (RDC 658/2022)

| Artigo | O que diz | Onde pesa |
|---|---|---|
| 3º, XXVIII e XXXIII | Lote é quantidade definida, **homogênea**, processada em um ou mais processos (pode ter **sublotes**); número do lote identifica o lote sem confundir | Número único e imutável; sublote |
| 134 e 137 | Fórmula com **tamanho do lote**; **registro de processamento para cada lote**, com o **lote e a quantidade de cada matéria-prima realmente pesada** | Lote padrão; ligação lote de fabricação e lotes de insumo |
| 138 e 139 | **Registro de embalagem para cada lote ou parte de lote** | Lote de embalagem |
| 127 | Documentação do lote guardada **1 ano após a validade ou 5 anos após a certificação** (o maior) | Nada se apaga; guarda configurada |
| 147 e 346 | **Registros de distribuição de cada lote**, para o recolhimento | Lote na saída |
| 184 e 185 | Entrega com vários lotes: **cada lote amostrado, analisado e liberado à parte**; rótulo com nome, código, **lote recebido**, situação | Já feito (recebimento e etiqueta) |
| 225 a 227 | **Recuperação** de lotes anteriores e **reprocesso**: autorizados antes, registrados, com avaliação de risco e da validade; produto devolvido do mercado, só com avaliação crítica | Lote anterior, justificativa e autorização |
| 335 | Desvio num lote obriga a **verificar os outros lotes** (e produtos) que podem ter sido afetados | Consulta "lotes relacionados" |
| 356 | Reprocessado que volta ao mercado com validade estendida: **consultar a autoridade** | Aviso no reprocesso |

## 3. Lote de material: ponto a ponto (legado contra iLabs)

| # | Legado (`TBL_ITEM_LOTE` e vizinhas) | iLabs | Situação |
|---|---|---|---|
| 1 | Código do lote (até 40) | `lote_fabricante` + número interno `AAAA-NNNNNN` | **Melhor**: o número interno é nosso e único |
| 2 | Validade | `validade` (obrigatória quando o material controla) | Tem |
| 3 | Quantidade do lote | `quantidade_inicial` + saldo por endereço | Tem (saldo conferido pelo banco) |
| 4 | Bloqueado | situação **retido** (motivo, histórico) | **Melhor** |
| 5 | Reanálise e data de reanálise | `proxima_reanalise` (pelo prazo do material) e pedido de reanálise | Tem |
| 6 | Última análise | laudo vinculado ao lote | Tem |
| 7 | **Teor do lote** (`TBL_ITEM_LOTE_TEOR`: nº do laudo, validade do laudo, teor, **grau de pureza**) | não existe | **Falta**; é a peça que a fórmula precisa para corrigir por teor (migração 67) |
| 8 | Fabricante | guardado no item do recebimento, **não no lote** | Em parte: a ficha do lote mostra pelo recebimento; na entrada avulsa some |
| 9 | Fornecedor e nota fiscal | no recebimento | Em parte (idem) |
| 10 | Custo de entrada | não existe | **A validar**: custo é do Financeiro; só entraria se o cliente pedir |
| 11 | Número total de volumes, volume por lote (`ITEM_LOTE_VOLUME`: código, número, quantidade, saldo) | volumes na pesagem | Em parte; o volume do recebimento não é guardado |
| 12 | Item de entrada (`ITEM_ENTRADA`) | ordem do item no recebimento | Tem (ligação) |
| 13 | Lote por endereço (`LOTE_ENDERECO`) | `saldos_estoque` | **Melhor** |
| 14 | Histórico do lote (tela) | `lote_historico` imutável + linha do tempo na ficha | **Melhor** |
| 15 | Disponibilidade do lote (tela) | pergunta única `lote_impedimento` | **Melhor** (uma regra só) |
| 16 | Data de fabricação do lote | não existe | **A validar**: a norma pede fabricação e validade nas embalagens do produto acabado; para material, a validade basta |

**Resumo:** 16 pontos, **11** temos ou estamos melhores, **3** em parte (fabricante, fornecedor, volumes), **2** faltam (teor e laudo, data de fabricação) e o custo fica a validar.

## 4. Lote de fabricação e registro do lote (desenho, sem construir agora)

**Um cadastro só de lote (proposta D-LOT-10):** o lote de granel e o de produto acabado **nascem na mesma tabela `lotes`**, com a mesma situação única (quarentena, em análise, aprovado, reprovado, retido) e o mesmo histórico, e ganham **origem** (recebimento, entrada avulsa, produção). O legado tinha um cadastro para o material e outro para a fabricação, sem ligação; aqui a rastreabilidade (de qual lote de insumo veio cada lote de produto) é uma consulta, não uma investigação.

**O ciclo:**
`Produto (fórmula, estrutura) → lote padrão aprovado (tamanho, recursos) → ordem de produção → gerar o número do lote → registro de processamento (art. 137) → registro de embalagem (arts. 138 e 139) → CQ e laudo → certificação e liberação → distribuição (art. 147) → recolhimento, se preciso`

O que o legado fazia e o que muda:

| Tema | Legado | iLabs (proposta) |
|---|---|---|
| Número do lote de fabricação | Formatos **fixos no código** ("padrão Exército", "padrão Marinha": `AAMMSSS`, `AAMMSS0`, `AAMMSSR`), validados à mão na tela | **Modelo de numeração configurável por empresa** (máscara com ano, mês, sequencial e sufixo de reprocesso); o sequencial é do banco |
| Reprocesso | "Lote anterior" escolhido na tela, justificativa e PDF | Lote anterior **obrigatório**, justificativa, autorização da Qualidade antes, registro e aviso de validade (arts. 225, 226, 356) |
| Lote padrão | 8 tabelas (cabeçalho, itens, e uma tabela para cada tipo de recurso: ambiente, ponto de água, equipamento, instrumento, utensílio, utilidade) | **2 tabelas**: cabeçalho e itens (com o tipo do recurso numa coluna); aprovado por outra pessoa, com assinatura; depois de aprovado não se edita |
| Lote piloto | `TBL_LOTE_PILOTO` e petição | **A validar** com o que o legado faz (não li a tela) |
| Lote de embalagem | indicador "fabricação ou embalagem" no lote padrão | Lote de embalagem ligado ao de granel, com registro próprio |

## 5. Decisões para o responsável

| # | Decisão | Recomendação |
|---|---|---|
| D-LOT-10 | Um cadastro de lote só para material, granel e produto acabado? | **Sim**, com origem |
| D-LOT-11 | O lote guarda **teor e laudo do fornecedor** (nº do laudo, validade, teor, grau de pureza)? | **Sim, agora**: tabela pequena de laudos do lote (um novo não apaga o anterior), só para insumo ativo; a pesagem e a fórmula leem o teor vigente |
| D-LOT-12 | Numeração do lote de fabricação configurável por empresa? | **Sim** (no legado os formatos eram fixos no código) |
| D-LOT-13 | Onde mora o **lote padrão**? | **Aba "Lote padrão" dentro do Produto**, depois de Estrutura (na linha do cadastro único); aprovado por assinatura |
| D-LOT-14 | Fabricante e fornecedor no lote | Gravar no lote (na entrada avulsa também), lendo do recebimento quando houver |
| D-LOT-15 | Custo de entrada e data de fabricação | **Não agora**: custo fica fora do escopo; data de fabricação só no produto acabado (Produção) |
| D-LOT-16 | Lote piloto | Validar com o responsável o que é antes de desenhar |
| D-LOT-17 | Quando construir os lotes 2 a 5 | **Depois do Controle da Qualidade**, pela ordem dos módulos; agora só o que falta no lote de material |

## 6. Substitui e atende

- **Substitui:** as 11 tabelas do lote de material do Estoque por `lotes`, histórico e saldo (já feito), e as 12 da Produção por 3 ou 4 (lote padrão: 2; numeração: 1 de modelo e 1 de sequência). Soma: de **27 arquivos de tabela** para cerca de **10**.
- **Atende:** RDC 658/2022 arts. 3º, 127, 134, 137 a 139, 147, 184 e 185, 225 a 227, 335 e 356.

## 7. Passos

1. **Agora (Estoque):** D-LOT-11 (teor e laudo por lote) e D-LOT-14 (fabricante e fornecedor no lote); tela "Lotes" e ficha passam a mostrar o teor vigente.
2. **Com o Produto:** a aba "Lote padrão" (D-LOT-13) só quando a Produção for aberta.
3. **Depois do CQ (Produção):** numeração configurável, geração do lote, reprocesso, registro de processamento e embalagem.
4. **Rastreabilidade:** lote na saída e recolhimento.
