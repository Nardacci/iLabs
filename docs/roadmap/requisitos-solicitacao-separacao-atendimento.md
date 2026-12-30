# Requisitos da Solicitação, Separação e Atendimento de material (AR-EST-02, fatia E2)

> **Em uma frase:** quem precisa de material (a produção, uma área que consome) faz um **pedido** ao almoxarifado; alguém **aprova**; o estoque **separa** os lotes certos (os que vencem primeiro) e **reserva** a quantidade; e, quando entrega, o sistema **baixa o saldo** com um movimento que ninguém edita.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Marina, da produção, pede 20 kg de lactose para a ordem OP-0142. O Carlos, supervisor, aprova. O Paulo, do almoxarifado, abre a separação: o sistema sugere o lote 2027-000012 (vence em março) em vez do 2027-000020 (vence em junho). Os 20 kg ficam **reservados**: ninguém mais consegue pedir esse mesmo saldo. O Paulo entrega, confirma, e o saldo do endereço cai 20 kg, com o movimento ligado à solicitação.
>
> **Por que importa:** a RDC 658/2022 pede o uso do material de forma a garantir a validade e a rotação do estoque (primeiro o que vence primeiro) e a rastreabilidade de quem pediu, aprovou, separou e entregou cada lote. No legado a lista de lotes **não era ordenada pela validade**, nada reservava o saldo (dois pedidos podiam disputar o mesmo lote), a situação da solicitação dependia de um gatilho **desligado** e a separação aceitava lote com reanálise vencida.

> **Versão 0.2 de 31/12/2026 (decisões D-SOL-01 a 10 aprovadas; construído na migração 49, ainda não aplicada).** Segunda fatia do Estoque ([quadro](quadro-estoque.md), decisão D-EST-07), em cima do saldo e da movimentação (AR-EST-01, migração 48, aplicada). Fontes: fluxo do legado "Solicitação, separação e atendimento" (`fluxo-06`), tabelas `TBL_SOLICITACAO`, `TBL_SOLICITACAO_ITEM`, `TBL_SOLICITACAO_ITEM_LOTE`, `TBL_SEPARACAO`, `TBL_SEPARACAO_ITEM`, `TBL_ATENDIMENTO`; telas Solicitação de Material, Aprovação de Solicitação, Separação de Material e Atendimento de Solicitação.

## Ficha do documento
| Campo | Valor |
|---|---|
| Código | AR-EST-02 |
| Telas | Solicitação de material; Aprovação de solicitação; Separação de material; Atendimento de solicitação |
| Versão | 0.1 (rascunho) |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (próxima fatia do Estoque, E2) |

## 1. Escopo
- **Entra:** solicitação de material (tipos **produção** e **consumo interno**), prioridade e data de necessidade; aprovação ou recusa; separação por lote e endereço com **sugestão pela validade (primeiro a vencer)** e **reserva** do saldo; atendimento (entrega) que gera o **movimento de saída**; cancelamento e encerramento com justificativa; consultas e exportação.
- **Não entra (outras fatias ou outros módulos):**
  - **Pesagem** (balança, tara, lacre, volumes): fatia E7. Aqui o item só guarda se **exige pesagem** (vem do cadastro do material) e o atendimento fica **travado até a pesagem existir** quando o parâmetro estiver ligado (D-SOL-08).
  - **Solicitação para cliente** (venda, nota fiscal, remessa): fatia E6 e módulo Comercial (D-EST-01: fiscal fora).
  - **Solicitação do Controle da Qualidade** para análise: já resolvida pelas amostragens (migrações 39 a 41); não vira tipo de solicitação aqui.
  - **Kit** de material: fatia E8. **Devolução de sobras**: E3.
  - **Ordem de produção**: módulo Produção. Aqui há só um campo de **referência** (número da ordem, texto livre) que depois vira vínculo.
- **Tabelas novas (4):** `solicitacoes_material`, `solicitacao_itens`, `separacoes`, `separacao_itens` (7 + 4 + 1 do legado viram 4, conforme o quadro). Tipo, prioridade e situação são valores fixos conferidos no banco, não tabelas.

## 2. Requisitos funcionais
- **RF-SOL-001** A **solicitação** tem código automático (SOL-000001, por empresa), tipo (produção ou consumo interno), prioridade (baixa, normal, alta, urgente), **almoxarifado de origem**, **centro de custo**, data em que o material é necessário, referência (por exemplo o número da ordem de produção), observação, quem pediu e quando.
- **RF-SOL-002** Cada **item** da solicitação diz o material e a quantidade pedida (na unidade do material). O mesmo material não repete na mesma solicitação.
- **RF-SOL-003** A solicitação nasce **aberta**. Enquanto aberta, quem pediu pode alterar os itens e cancelar. Depois de aprovada, não se altera: cancela-se e pede-se de novo (fica o rastro).
- **RF-SOL-004** **Aprovação:** outra pessoa (nunca quem pediu) aprova ou **recusa com motivo**. Quem pode aprovar cada tipo é permissão do perfil (D-SOL-03).
- **RF-SOL-005** **Separação:** o estoque abre a separação da solicitação aprovada. Para cada item, o sistema **sugere os lotes** que podem ser usados, **do que vence primeiro para o que vence depois**, e quanto há em cada endereço. A pessoa confirma ou troca; trocar para um lote que vence **depois** exige **justificativa** (D-SOL-02).
- **RF-SOL-006** Ao confirmar a separação, a quantidade fica **reservada** (RN-SOL-004): sai do "disponível para pedir" sem sair ainda do saldo físico.
- **RF-SOL-007** **Atendimento:** a pessoa do estoque confirma a entrega; para cada linha separada, o banco grava o **movimento de saída** (motivo de consumo ligado à solicitação) e libera a reserva. Quantidade entregue menor que a pedida exige justificativa (atendimento parcial); maior, nunca.
- **RF-SOL-008** **Cancelar** a separação libera as reservas e devolve a solicitação a "aprovada", com justificativa. **Cancelar** a solicitação (aberta ou aprovada) exige justificativa; solicitação já atendida não se cancela (corrige-se por devolução, E3, ou estorno do movimento).
- **RF-SOL-009** Consulta das solicitações por situação, tipo, prioridade, solicitante e período; ficha da solicitação com a linha do tempo (pediu, aprovou, separou, entregou) e os movimentos gerados.
- **RF-SOL-010** A **disponibilidade** (AR-EST-01) passa a mostrar também a coluna "reservado" e "livre" (saldo menos reservas).
- **RF-SOL-011** Exportação da lista e da ficha (permissão de imprimir), registrada.
- **RF-SOL-012** Quem enxerga e atende cada almoxarifado segue o **perfil por setor** (D-EST-05, como na E1).

## 3. Regras de negócio (todas conferidas no banco, em toda gravação)
- **RN-SOL-001** Situações e passagens permitidas: aberta → aprovada | recusada | cancelada; aprovada → em separação | cancelada; em separação → separada | aprovada (separação cancelada); separada → atendida | em separação (refazer) ; atendida, recusada e cancelada são finais. Qualquer outra passagem é recusada. *Corrige o legado: a situação dependia de um gatilho desligado e das telas.*
- **RN-SOL-002** **Quem pediu não aprova a própria solicitação** (segregação de funções). Quem aprovou pode separar? Sim, mas **quem separou não confirma a própria entrega como atendimento assinado de outra pessoa** (ver D-SOL-04: a conferência é opcional por parâmetro).
- **RN-SOL-003** Só se separa lote que **pode ser usado agora** (aprovado, dentro da validade, não retido, não em reanálise vencida), em endereço **comum** do almoxarifado de origem (reaproveita `lote_pode_ser_usado` e a regra de zona da E1). *Corrige o legado: lote com reanálise vencida aparecia para separação.*
- **RN-SOL-004** **Reserva:** a soma das reservas de um lote num endereço **nunca passa do saldo** desse endereço. Dois pedidos simultâneos para o mesmo saldo: o segundo é recusado com a quantidade livre. *Corrige o legado: nada reservava o saldo.*
- **RN-SOL-005** **Primeiro a vencer:** a sugestão vem ordenada por validade (e, em empate, pelo lote mais antigo). Escolher um lote que vence depois de outro disponível, para o mesmo material, exige justificativa (mínimo 5 caracteres), gravada na linha. Lote **sem validade** vai depois dos que têm validade (D-SOL-02).
- **RN-SOL-006** Quantidade pedida maior que zero; quantidade separada por item **não passa da pedida** (D-SOL-05 permite tolerância zero por padrão); quantidade entregue **não passa da separada**.
- **RN-SOL-007** **Atendimento é movimento:** a entrega chama a mesma função de movimento da E1 (saída com motivo de consumo ligado à solicitação). Se o banco recusar o movimento (lote vencido desde a separação, por exemplo), **nada** é entregue e a reserva continua.
- **RN-SOL-008** **Entrega parcial** exige justificativa; a solicitação fecha como atendida quando todos os itens estão entregues **ou** quando alguém encerra a parte que falta com justificativa (o que não foi entregue fica registrado como "não atendido").
- **RN-SOL-009** Aprovação, recusa, cancelamento, separação e entrega gravam **quem, quando e o motivo**, na linha do tempo e na auditoria. A aprovação e a entrega são **assinadas** (D-SOL-04).
- **RN-SOL-010** Item que exige pesagem **não é entregue** enquanto não houver pesagem registrada, se o parâmetro `exige_pesagem_antes_da_entrega` estiver ligado (padrão proposto: desligado até a E7).
- **RN-SOL-011** A solicitação só pode pedir material **ativo**, com almoxarifado e centro de custo **ativos** da empresa; almoxarifado fora do setor da pessoa: recusado.
- **RN-SOL-012** Permissões separadas: pedir (`estoque.solicitacao`), aprovar (`estoque.solicitacao_aprovar`), separar (`estoque.separacao`) e entregar (`estoque.atendimento`). Perfil restrito a setores só vê e atende os almoxarifados dos seus setores.

## 4. Mensagens
M-01 "Quem pediu não pode aprovar a própria solicitação." · M-02 "Só há [x] [un] livres deste lote no endereço [E] (o resto está reservado)." · M-03 "Este lote vence depois do lote [L], que está disponível: informe a justificativa." · M-04 "Lote [L] não pode ser usado: [motivo do banco]." · M-05 "A quantidade separada não pode passar da pedida." · M-06 "A quantidade entregue não pode passar da separada." · M-07 "Entrega parcial: informe a justificativa." · M-08 "Esta solicitação não pode passar de [situação] para [situação]." · M-09 "Este item exige pesagem antes da entrega." · M-10 "Informe a justificativa (mínimo 5 caracteres)." · M-11 "Solicitação atendida não se cancela; use devolução ou estorne o movimento."

## 5. Auditoria e estresse
- A auditoria registra criação, aprovação, recusa, separação, cancelamentos e entrega, mais as consultas exportadas. A linha do tempo da solicitação e os movimentos são imutáveis.
- **Estresse:** dois separadores reservando o mesmo saldo ao mesmo tempo (bloqueio de linha, a segunda recusa); entrega que falha no meio (nenhuma linha entregue); solicitação com muitos itens e lotes; reserva esquecida quando a solicitação é cancelada (sempre liberada na mesma gravação).

## 6. Casos de teste previstos (CT-SOL-001 a 040)
Pedir (campos obrigatórios, material repetido, almoxarifado fora do setor, material inativo); alterar enquanto aberta e depois de aprovada; aprovar (outra pessoa, a mesma pessoa, perfil sem o tipo); recusar sem e com motivo; separar sugerindo o lote que vence primeiro; escolher lote que vence depois com e sem justificativa; lote em quarentena, reprovado, retido, vencido e com reanálise vencida (nenhum aparece); reserva que passa do saldo; dois separadores ao mesmo tempo; cancelar separação (reserva volta); entregar o total, entregar parcial sem e com justificativa, entregar mais que o separado; entrega que o banco recusa (lote vencido depois da separação); saldo e histórico do lote depois da entrega; estorno do movimento da entrega; item que exige pesagem com o parâmetro ligado; cancelar solicitação atendida; perfil restrito a setor; exportação; isolamento entre empresas; imutabilidade da linha do tempo e dos movimentos.

## 7. Decisões para o responsável (padrão proposto; o cliente confirma na implantação)
| # | Decisão | Padrão proposto |
|---|---|---|
| D-SOL-01 | Tipos de solicitação nesta fatia | **Produção** e **consumo interno**. Cliente fica para E6/Comercial; CQ já é resolvido pelas amostragens |
| D-SOL-02 | Primeiro a vencer (FEFO) | O sistema **sugere** pela validade e **exige justificativa** para escolher lote que vence depois; lote sem validade vai por último. O cliente pode desligar a exigência por parâmetro (`exige_justificativa_fefo`, padrão ligado) |
| D-SOL-03 | Quem aprova cada tipo | Funções de acesso separadas para pedir e para aprovar; o perfil escolhe quem aprova. **Quem pediu nunca aprova a própria** |
| D-SOL-04 | Assinatura | **Aprovação assinada** (aprovador) e **entrega assinada** (autor); a **conferência por segunda pessoa** na separação é opcional (`separacao_exige_conferencia`, padrão desligado) |
| D-SOL-05 | Tolerância de quantidade | **Zero**: não se separa nem entrega mais do que o pedido; excesso exige novo pedido |
| D-SOL-06 | Reserva do saldo | A separação **reserva**; o disponível para novo pedido é saldo menos reservas (RN-SOL-004) |
| D-SOL-07 | Entrega parcial | Permitida **com justificativa**; o que faltou fica "não atendido" e pode virar nova solicitação |
| D-SOL-08 | Pesagem antes da entrega | Parâmetro `exige_pesagem_antes_da_entrega`, **desligado** até a E7 existir |
| D-SOL-09 | Ordem de produção | Só **referência em texto** agora; vira vínculo quando o módulo Produção existir |
| D-SOL-10 | Centro de custo | **Obrigatório** na solicitação; sem limite nem orçamento por centro (D-EST-03) |

## 8. Pronto para virar HU?
Ainda não: faltam as decisões D-SOL-01 a 10. Depois delas, a fatia segue o ciclo de sempre: migração 49, testes de banco, telas (Solicitação de material, Aprovação, Separação, Atendimento), pipeline do front e, só então, o pedido de autorização para aplicar no Supabase.
