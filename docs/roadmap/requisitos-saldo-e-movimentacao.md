# Requisitos do Saldo e da Movimentação de estoque (AR-EST-01, fatia E1)

> **Em uma frase:** o iLabs passa a saber, **a qualquer momento, quanto de cada lote existe em cada endereço**, e cada mudança desse número (entrar, mudar de lugar, sair, corrigir um engano) vira um **registro que ninguém edita nem apaga**, com quem fez, quando e por quê.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** o lote 2027-000012 de lactose tem 95 kg na quarentena A-01. A análise aprova. O Carlos muda 95 kg para a prateleira B-03 (estoque comum). O iLabs confere que o lote agora é aprovado, que B-03 é endereço comum e que existem 95 kg na origem; grava a saída de A-01 e a entrada em B-03 como **um só movimento**. Se o Carlos digitar 100 kg, o iLabs recusa: não há saldo.
>
> **Por que importa:** a RDC 658/2022 exige controle de estoque por lote e rastreabilidade do que entrou, onde está e para onde foi. No legado o saldo era um número mexido por gatilho, sem registro próprio, e mover lote aprovado da quarentena **gravava a saída e não criava a entrada**: o saldo sumia (`DV-EST-044`, Alta).

> **Versão 0.2 de 31/12/2026 (decisões D-MOV-01 a 10 aprovadas; construída na migração 48, ainda não aplicada).** Primeira fatia do Estoque ([quadro](quadro-estoque.md), decisão D-EST-07). Fontes: `fluxo-05-movimentacao-interna.md`; legado `TBL_MOVIMENTACAO`, `TBL_MOVIMENTACAO_ITEM`, `TBL_SAIDA`, `TBL_LOTE_ENDERECO`, `TBL_TIPO_MOVIMENTACAO`, `TBL_MOTIVO_MOVIMENTACAO`; telas de movimentação, saída e disponibilidade. Reaproveita `lote_pode_ser_usado` (AR-LOT-01) e os endereços (migração 29).

## Ficha do documento
| Campo | Valor |
|---|---|
| Código | AR-EST-01 |
| Telas | Disponibilidade de estoque; Movimentação de material; Histórico do lote (movimentos) |
| Versão | 0.2 (decisões aprovadas) |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Origem do pedido | Responsável, 31/12/2026: "Aprovo todas" (D-EST-01 a 07) |

## 1. Escopo
- **Entra:** saldo por lote e endereço; movimento de **entrada**, **transferência**, **saída** e **estorno**; consulta de disponibilidade e de histórico; motivos de movimentação; acesso por almoxarifado (D-EST-05).
- **Não entra (outras fatias):** solicitação e separação (E2), devolução (E3), reprovado e reanálise (E4), **ajuste por inventário** (E5), remessa (E6), pesagem (E7), kit (E8). Quando elas existirem, **chamam a mesma função de movimento**; nenhuma grava saldo por conta própria.
- **Fora do iLabs:** custo e valor do estoque (campos `VL_CUSTO*` do legado), conforme D-EST-01.
- **Tabelas novas (3):** `saldos_estoque`, `movimentacoes`, `movimentacao_itens`, mais o cadastro `motivos_movimentacao` (4 no total; o quadro previa 3 e uma lista). Nenhuma tabela do legado é copiada.

## 2. Requisitos funcionais
- **RF-MOV-001** Cada **movimento** tem código automático (MOV-000001, por empresa), data e hora, tipo (entrada, transferência, saída, estorno), **motivo**, quem fez e observação. **Não se edita nem se apaga.**
- **RF-MOV-002** Cada **linha** do movimento diz lote, endereço, quantidade e sentido (entra ou sai). A transferência tem sempre **duas linhas** (sai de um endereço, entra em outro) **gravadas juntas**: ou as duas ou nenhuma.
- **RF-MOV-003** O **saldo** de cada lote em cada endereço só muda por movimento; ninguém grava saldo à mão. O saldo do lote é a soma dos endereços; o do material é a soma dos lotes.
- **RF-MOV-004** O endereçamento do recebimento e da entrada avulsa passa a gerar o **movimento de entrada** (as tabelas de endereçamento atuais ficam como comprovante do recebimento).
- **RF-MOV-005** **Transferência** entre endereços do mesmo almoxarifado ou de outro, escolhendo lote, origem, destino e quantidade (parcial ou total).
- **RF-MOV-006** **Saída** com motivo obrigatório: consumo, descarte, devolução ao fornecedor, outra (a lista é cadastro, ver D-MOV-10).
- **RF-MOV-007** **Estorno** de um movimento errado: gera o movimento contrário, ligado ao original, com motivo e **assinatura**; o original fica marcado como estornado. Estorno de estorno não existe.
- **RF-MOV-008** Consulta de **Disponibilidade**: por material, lote, almoxarifado e endereço, mostrando saldo, situação do lote e validade; e **se pode ser usado agora** (função existente).
- **RF-MOV-009** Consulta de **Histórico** do lote e do material: todos os movimentos, em ordem, com quem fez e o motivo.
- **RF-MOV-010** Quem enxerga e move um almoxarifado é decidido pelo **perfil por setor** (P5): o almoxarifado aponta para um nível da estrutura organizacional (D-EST-05).
- **RF-MOV-011** Exportação das consultas (permissão de imprimir), registrada.

## 3. Regras de negócio (todas conferidas no banco, em toda gravação)
- **RN-MOV-001** O saldo **nunca fica negativo**. Duas pessoas movendo o mesmo saldo ao mesmo tempo: a segunda espera ou é recusada. *Corrige o legado: duas abas salvaram a mesma origem.*
- **RN-MOV-002** **Lote e endereço devem ser compatíveis** (D-MOV-04): lote em quarentena, em análise ou retido só em endereço de quarentena; lote **aprovado** só em endereço comum; lote **reprovado** só em endereço de refugo ou de quarentena. *Corrige DV-EST-044: aprovado que saía da quarentena sem entrar em lugar nenhum.*
- **RN-MOV-003** **Condições do material** (D-MOV-05): material refrigerado só em endereço refrigerado; substância controlada só em endereço controlado; material com limite de umidade só em endereço de umidade controlada.
- **RN-MOV-004** **Consumo** só de lote que **pode ser usado** (aprovado e dentro da validade). **Descarte** e **devolução ao fornecedor** aceitam qualquer situação, com motivo e assinatura.
- **RN-MOV-005** Endereço inativo ou de outro almoxarifado ao qual a pessoa não tem acesso: recusado.
- **RN-MOV-006** Quantidade maior que zero; origem diferente do destino na transferência; unidade sempre a do lote.
- **RN-MOV-007** Estorno só se o saldo permitir desfazer; exige motivo (mínimo 5 caracteres) e assinatura; só de movimento ainda não estornado.
- **RN-MOV-008** Transferência, saída e estorno exigem permissão própria (`estoque.movimentacao`: consultar, incluir, estornar). Perfil restrito a setores só mexe nos almoxarifados dos seus setores.
- **RN-MOV-009** O saldo em `saldos_estoque` **sempre bate** com a soma das linhas dos movimentos; uma função de conferência existe e o teste a roda.

## 4. Mensagens
M-01 "Saldo insuficiente: há [x] [un] no endereço [E]." · M-02 "Um lote [situação] não pode ficar em endereço [tipo]." · M-03 "Este material exige endereço refrigerado." · M-04 "Este material controlado exige endereço controlado." · M-05 "Lote vencido ou não aprovado não pode ser consumido: [motivo]." · M-06 "Escolha um destino diferente da origem." · M-07 "Este movimento já foi estornado." · M-08 "Informe o motivo (pelo menos 5 caracteres)." · M-09 "Você não tem acesso a este almoxarifado." · M-10 "O endereço escolhido está inativo."

## 5. Auditoria e estresse
- A trilha de auditoria registra quem lançou, estornou e consultou o histórico exportado. Movimento e linhas são imutáveis (como a auditoria).
- **Estresse:** movimentos simultâneos sobre o mesmo saldo (bloqueio de linha); transferência com falha no meio não deixa meia gravação; consulta de disponibilidade com muitos lotes continua rápida (índices por material, lote e endereço).

## 6. Casos de teste previstos (CT-MOV-001 a 040)
Entrada pelo recebimento e pela entrada avulsa; transferência parcial e total; saldo insuficiente; dois movimentos ao mesmo tempo; lote aprovado na quarentena (e vice-versa); reprovado em refugo; refrigerado e controlado em endereço comum; consumo de vencido, de não aprovado e de aprovado; descarte e devolução com assinatura; estorno, estorno duplo e estorno sem saldo; endereço inativo; perfil restrito a setor; exportação; **soma dos movimentos igual ao saldo**; isolamento entre empresas; movimento sem edição nem exclusão.

## 7. Decisões para o responsável (padrão proposto; o cliente confirma na implantação)
| # | Pergunta | Proposta |
|---|---|---|
| D-MOV-01 | O saldo fica numa tabela (`saldos_estoque`) mantida só pelo movimento, ou é sempre calculado? | **Tabela mantida pelo movimento**, com função de conferência contra a soma (rápida e auditável). |
| D-MOV-02 | Os endereçamentos que já existem (recebimento e entrada avulsa) viram movimentos de entrada? | **Sim**, uma carga única na migração; daí em diante o endereçamento já grava o movimento. |
| D-MOV-03 | Tipos de movimento nesta fatia? | **Entrada, transferência, saída e estorno.** O **ajuste** só entra com o inventário (E5), com segregação de quem conta e quem aprova. |
| D-MOV-04 | Regra de lote × endereço? | **A da RN-MOV-002**: quarentena, análise e retido só em quarentena; aprovado só em comum; reprovado em refugo ou quarentena. |
| D-MOV-05 | Condições do material e do endereço? | **Refrigerado, controlado e umidade** conferidos (RN-MOV-003). |
| D-MOV-06 | Consumo só de lote aprovado e dentro da validade? | **Sim**, usando a função "pode ser usado" que já existe. |
| D-MOV-07 | Estorno exige motivo e assinatura, e não se estorna estorno? | **Sim.** |
| D-MOV-08 | Custo e valor do estoque? E capacidade do endereço? | **Custo fora** (D-EST-01). **Capacidade adiada**: o material não tem peso nem dimensão cadastrados; o parâmetro "bloquear acima da capacidade" segue desligado. |
| D-MOV-09 | O almoxarifado aponta para um nível da estrutura organizacional para valer o perfil por setor? | **Sim**, campo opcional; sem ele, qualquer perfil com permissão enxerga. |
| D-MOV-10 | Motivos de movimentação? | **Cadastro `motivos_movimentacao`** com natureza (consumo, descarte, devolução ao fornecedor, transferência, outra). Padrões: Consumo em produção, Consumo em análise, Descarte por vencimento, Descarte por reprovação, Devolução ao fornecedor, Reorganização do estoque. |

## 8. Pronto para virar HU?
Ainda não: falta a resposta às decisões D-MOV-01 a 10. Com elas, a construção segue o padrão (migração, testes de banco, telas Disponibilidade, Movimentação e Histórico, pipeline do front) e **nada é aplicado no Supabase sem "Autorizo aplicar"**.
