# Requisitos da Análise do CQ (AR-ANA-01)

> **Em uma frase:** o que o iLabs precisa fazer para que o Controle da Qualidade **programe a análise de uma amostra já verificada, digite o resultado de cada ensaio** (com equipamento, padrão e cálculo) e **conclua a análise com assinatura**, com o banco classificando cada resultado como dentro ou fora do limite.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a amostra do lote 12 de lactose foi verificada. A Júlia (CQ) programa a análise físico-química para o analista Paulo. O Paulo abre a análise e vê os dois ensaios da regra vigente (pureza, de 98 a 102 %, e perda por secagem, até 1 %). Ele digita 99,4 % na balança BAL-02 e 1,6 % na estufa EST-01. O banco marca o segundo como **fora do limite** e pede a observação. O Paulo conclui e assina. O lote só muda de situação depois, no laudo (fatia 4).
>
> **Por que importa:** a RDC 658/2022 exige que a análise siga método aprovado, seja feita por pessoa autorizada e que cada resultado fique registrado com o equipamento e o padrão usados (arts. 253 e 255). No legado, qualquer usuário digitava, o resultado de laudo liberado podia ser alterado (DV-CQ-052), o equipamento e o cálculo não eram guardados e, em água e ambiente, a tela dizia "sucesso" sem gravar (DV-CQ-009).

> **Versão 0.2 de 31/12/2026: decisões D-ANA-01 a 10 aprovadas pelo responsável ("3. ok").** Fatia 3 da Onda 2b ([proposta](proposta-onda-2b.md)). **Fontes:** [fluxo 3](fluxo-03-regras-analise-e-laudo.md) (etapas B4 e B5), [AR-REG-01](requisitos-regras-de-amostragem-e-analise.md) (a regra de análise vigente), [AR-AGM-01](requisitos-amostragem.md) (a amostragem que antecede), decisões já aprovadas D-CQ-02, D-CQ-03, D-CQ-04 e D-CQ-08.

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-ANA-01 |
| Telas | Análises (fila, programar, digitar, concluir) |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Decisões aprovadas em 31/12/2026 |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (CQ, fatia 3 da Onda 2b) |
| Fonte no legado | Fluxo "Solicitação, análise e laudo"; achados DV-CQ-009, 038, 052 |

## 1. Escopo e limites

**Dentro:**
- **Programar** a análise de um tipo (físico-química ou microbiológica) de uma solicitação cuja **amostragem desse tipo está concluída** (verificada). Escolhe o analista e a data.
- Ao programar, o banco **copia os ensaios da regra de análise vigente** e guarda número e versão da regra (D-CQ-02): se a regra mudar depois, esta análise **mantém** a versão com que começou.
- **Digitar o resultado de cada ensaio:** valor (ou conforme / não conforme), data, **equipamento** usado, **padrão de referência** (quando houver), cálculo e observação. O banco **classifica** cada resultado: dentro ou fora do limite.
- **Concluir** a análise: todos os ensaios preenchidos e **assinatura do analista**. A análise fica "concluída, aguardando laudo".
- **Corrigir** um resultado antes de concluir (com histórico do valor anterior); **cancelar** com motivo.
- **Padrões de referência** (código, nome, lote, validade): o cadastro **já existe** (migração 40); a análise só o usa.
- Consulta, histórico imutável, exportação e avisos (análise atrasada e análise concluída sem laudo).

**Fora desta fatia (e por quê):**
- **Laudo, decisão de aprovar ou reprovar, mudança do lote para aprovado ou reprovado e etiqueta:** fatia 4. Aqui o lote só passa de **quarentena para em análise** (origem `analise`, já prevista no banco).
- **Reanálise e revalidação** (pedidos da Onda 3, migração 50): hoje o pedido só se conclui por função interna, "chamada pelo laudo". Ligar a reanálise a uma nova análise é feito **junto com o laudo** (D-ANA-10).
- **Investigação formal de resultado fora do limite** (desvio e CAPA): GQ. Aqui o banco só **marca**, exige observação e **impede aprovar** (D-CQ-03).
- **Água, ambiente e estabilidade** (fichas 11a e 11b): outro fluxo.
- **Calibração real do equipamento e treinamento no método:** ficam como **gancho desligado** (D-ANA-03 e D-ANA-04), como na pesagem.
- **Anexos** (arquivos do ensaio): entram com o GED (ficha 12c). Aqui só texto.

**Atores:** Controle da Qualidade (programa), **analista** (digita e conclui), Garantia da Qualidade (consulta), o sistema.

## 2. Fluxo

1. A amostragem do tipo é **verificada** (fatia 2).
2. O CQ **programa a análise**: tipo, analista e data de início. O banco confere que há amostragem concluída, regra de análise vigente com ao menos um ensaio, função do analista e data.
3. O analista abre a análise e **digita** cada ensaio. No primeiro resultado digitado, o lote passa de **quarentena para em análise**.
4. Resultado **fora do limite** é marcado pelo banco e exige observação. O analista pode **corrigir** enquanto não concluir (o valor anterior vai para o histórico).
5. Com todos os ensaios preenchidos, o analista **conclui e assina** (autor). A análise fica **concluída** e aparece para o laudo (fatia 4).
6. Se a análise nunca vai ocorrer, o CQ **cancela** com motivo; depois de concluída não se cancela nem se altera.

### Situação da análise
```mermaid
stateDiagram-v2
  [*] --> Programada: programar
  Programada --> Programada: reagendar (com motivo)
  Programada --> EmAndamento: primeiro resultado digitado
  EmAndamento --> EmAndamento: digitar ou corrigir
  EmAndamento --> Concluida: concluir (assinatura do analista)
  Programada --> Cancelada: cancelar (com motivo)
  EmAndamento --> Cancelada: cancelar (com motivo)
```

## 3. Requisitos funcionais

| Código | Requisito | Onde mora | Origem |
|---|---|---|---|
| RF-ANA-001 | Programar a análise de uma solicitação, por tipo de análise, com analista e data de início | Banco | Fluxo 3, B4 |
| RF-ANA-002 | Só programa se existir amostragem **concluída** do mesmo tipo para a solicitação | Banco | Fluxo 3, B4 |
| RF-ANA-003 | Só **uma** análise ativa por solicitação e tipo (cancelada não conta); a segunda tentativa é recusada | Banco | DV-CQ-010 (mesma lógica) |
| RF-ANA-004 | Só programa se o material tem **regra de análise vigente** com ao menos um ensaio no tipo; o banco **copia os ensaios** com limites, unidade e método e guarda número e versão da regra | Banco | D-CQ-02; arts. 253 e 255 |
| RF-ANA-005 | Solicitação cancelada ou concluída não recebe análise | Banco | DV-CQ-038 |
| RF-ANA-006 | O analista precisa ter a função de analista **do tipo** (físico-química ou microbiológica); data de início não anterior a hoje | Banco | Fluxo 3, B4 |
| RF-ANA-007 | Reagendar (analista ou data) exige motivo e grava histórico | Banco | Fluxo 3, B2 (mesmo padrão) |
| RF-ANA-008 | Só o **analista programado** digita, e precisa ter a função do tipo no momento da gravação | Banco | DV-CQ-029, DV-CQ-032 |
| RF-ANA-009 | Resultado de ensaio tipo **faixa**: número (nunca vira zero se vier texto); tipo **conforme**: "conforme" ou "não conforme" | Banco | AR-REG-01 |
| RF-ANA-010 | O banco **classifica**: dentro quando mínimo ≤ valor ≤ máximo (limites incluídos; limite ausente não restringe); fora do limite quando não. "Não conforme" é sempre fora | Banco | D-CQ-03 |
| RF-ANA-011 | Resultado **fora do limite** exige observação (mínimo 5 caracteres); a análise passa a ter a marca "tem resultado fora do limite" | Banco | D-CQ-03 |
| RF-ANA-012 | **Equipamento obrigatório por ensaio:** bem ativo da categoria equipamento ou instrumento; com o parâmetro ligado, calibração vencida impede (gancho) | Banco | D-CQ-04 |
| RF-ANA-013 | **Padrão de referência:** se informado, precisa estar ativo e **dentro da validade na data do ensaio**; se o parâmetro exigir, é obrigatório | Banco | D-CQ-08 |
| RF-ANA-014 | Data do ensaio: não futura e não anterior à programação | Banco | Fluxo 3, B5 |
| RF-ANA-015 | Ensaio que **exige teor** na regra exige o teor (% de 0 a 200) preenchido | Banco | Fluxo 3, B1 (teor nunca conferido no legado) |
| RF-ANA-016 | Corrigir resultado só **antes de concluir**, com motivo; o valor anterior fica no histórico | Banco | DV-CQ-052 |
| RF-ANA-017 | **Concluir** exige todos os ensaios preenchidos e **assinatura do analista (autor)**, válida (própria, até 10 min, não reutilizada) | Banco | Padrão de assinatura |
| RF-ANA-018 | Análise concluída **não se altera nem se cancela** | Banco | DV-CQ-052, DV-CQ-007 |
| RF-ANA-019 | No **primeiro resultado**, o lote passa de quarentena para **em análise** (origem `analise`), na mesma transação; lote em outra situação não impede digitar, mas não muda | Banco | Fluxo 1, etapa 9 |
| RF-ANA-020 | Cancelar exige motivo; só enquanto programada ou em andamento | Banco | Padrão do projeto |
| RF-ANA-021 | Histórico imutável de cada passo (programar, reagendar, digitar, corrigir, concluir, cancelar) | Banco | RDC 658/2022 |
| RF-ANA-022 | Lista com filtros (situação, tipo, material, analista, atrasadas, com fora do limite), detalhe com ensaios e histórico, exportação registrada | Banco | Padrão de exportação |
| RF-ANA-023 | Avisos na Central: análise **programada com a data vencida** e análise **concluída há mais de N dias sem laudo** | Banco | Fluxo 3, seção 4 |
| RF-ANA-024 | **Padrões de referência:** reaproveita o cadastro existente (migração 40); a análise só aceita padrão ativo e dentro da validade | Banco | D-CQ-08 |
| RF-ANA-025 | Tudo por empresa | Banco | RLS |

## 4. Regras de negócio

| Código | Regra | Mensagem |
|---|---|---|
| RN-ANA-001 | A solicitação precisa estar **aberta ou em andamento** | M-01 |
| RN-ANA-002 | Não há amostragem concluída deste tipo para a solicitação | M-02 |
| RN-ANA-003 | Já existe análise ativa para esta solicitação e tipo | M-03 |
| RN-ANA-004 | O material não tem regra de análise vigente neste tipo | M-04 |
| RN-ANA-005 | O analista precisa ter a função do tipo (ou é de outra empresa) | M-05 |
| RN-ANA-006 | Data de início anterior a hoje é recusada | M-06 |
| RN-ANA-007 | Reagendar, corrigir e cancelar exigem motivo (mínimo 5 caracteres) | M-07 |
| RN-ANA-008 | Só o analista programado digita ou conclui | M-08 |
| RN-ANA-009 | Valor inválido para o tipo do ensaio (texto onde se espera número, ou o contrário) | M-09 |
| RN-ANA-010 | Resultado fora do limite exige observação | M-10 |
| RN-ANA-011 | Informe um equipamento ativo de categoria equipamento ou instrumento | M-11 |
| RN-ANA-012 | Padrão de referência inativo ou vencido na data do ensaio é recusado | M-12 |
| RN-ANA-013 | Data do ensaio futura ou anterior à programação é recusada | M-13 |
| RN-ANA-014 | Este ensaio exige o teor | M-14 |
| RN-ANA-015 | Há ensaio sem resultado: não dá para concluir | M-15 |
| RN-ANA-016 | Concluir exige assinatura válida | M-16 |
| RN-ANA-017 | Análise concluída não se altera nem se cancela | M-17 |
| RN-ANA-018 | A versão é conferida em cada passo; se mudou desde que a tela abriu, recusa | M-18 |

## 5. Dados

- **Análises:** número (ANA-AAAA-NNNNNN), solicitação, lote, amostragem de origem, tipo de análise, **regra de análise (número e versão)**, analista, data de início, situação, marca "tem fora do limite", concluída em, assinatura, versão de controle de gravação.
- **Ensaios da análise** (um por ensaio da regra, copiados na programação): ensaio, método, tipo de resultado, mínimo, máximo, unidade, exige teor, **resultado** (número ou conforme), **classificação** (dentro, fora), data do ensaio, equipamento, padrão, cálculo, teor, observação, quem digitou e quando.
- **Histórico da análise** (imutável): passo, de, para, motivo, valor anterior quando correção, assinatura, quem, quando.
- **Padrões de referência:** código, nome, lote do padrão, validade, fabricante (texto), situação (ativo, inativo).
- **Tabelas novas: 3** (`analises`, `analise_ensaios`, `analise_historico`); o cadastro de **padrões de referência** já existe desde a migração 40 e só é reaproveitado. O legado usava mais de 10 entre análise, resultado, programação e apoio.

## 6. Mensagens

| Código | Texto |
|---|---|
| M-01 | A solicitação não está em condição de receber análise (situação: {situação}). |
| M-02 | Não há amostragem concluída (verificada) deste tipo para esta solicitação. |
| M-03 | Já existe análise para esta solicitação e tipo de análise. |
| M-04 | Este material não tem regra de análise vigente para este tipo. Cadastre e aprove a regra antes. |
| M-05 | O analista precisa ter a função de analista deste tipo de análise. |
| M-06 | A data de início não pode ser anterior a hoje. |
| M-07 | Informe o motivo (pelo menos 5 caracteres). |
| M-08 | Só o analista programado digita ou conclui esta análise. |
| M-09 | O resultado não combina com o tipo do ensaio ({ensaio}). |
| M-10 | O resultado de {ensaio} está fora do limite: informe a observação. |
| M-11 | Informe o equipamento usado: um bem ativo de categoria equipamento ou instrumento. |
| M-12 | O padrão de referência está inativo ou vencido na data do ensaio. |
| M-13 | A data do ensaio não pode estar no futuro nem antes da programação. |
| M-14 | O ensaio {ensaio} exige o teor. |
| M-15 | Há ensaio sem resultado. Preencha todos antes de concluir. |
| M-16 | Assine com a sua senha antes de concluir. |
| M-17 | Análise concluída não pode ser alterada nem cancelada. |
| M-18 | A análise mudou desde que você abriu a tela. Atualize e confira. |

## 7. Auditoria

Programar, reagendar, digitar, corrigir, concluir, cancelar e exportar ficam gravados. O histórico da análise **não pode ser alterado nem apagado**, e o valor anterior de uma correção fica nele. Os ensaios de uma análise concluída não aceitam gravação. A leitura não é auditada; a exportação é.

## 8. Estresse

| Cenário | O que deve acontecer | Requisito |
|---|---|---|
| Programar sem amostragem verificada | Recusado (M-02) | RN-ANA-002 |
| Programar duas vezes o mesmo tipo | A segunda é recusada (M-03) | RN-ANA-003 |
| Perfil só de consulta digita | Recusado | RF-ANA-008 |
| Analista de físico-química digita microbiológica | Recusado | RN-ANA-005 e 008 |
| Resultado "abc" ou em branco | Recusado, nunca vira zero (M-09) | RN-ANA-009 |
| Resultado exatamente no limite | Dentro | RF-ANA-010 |
| Fora do limite sem observação | Recusado (M-10) | RN-ANA-010 |
| Limite com zero ou negativo (mínimo 0, máximo 0) | Classifica certo | RF-ANA-010 |
| Equipamento inativo ou de outra categoria | Recusado (M-11) | RN-ANA-011 |
| Padrão vencido na data do ensaio | Recusado (M-12) | RN-ANA-012 |
| Regra muda de versão depois de programar | A análise mantém a versão e os limites copiados | RF-ANA-004 |
| Concluir com um ensaio em branco | Recusado (M-15) | RN-ANA-015 |
| Corrigir ou cancelar análise concluída | Recusado (M-17) | RN-ANA-017 |
| Duas pessoas concluem ao mesmo tempo | Só uma passa (M-18) | RN-ANA-018 |
| Assinatura de outra pessoa ou já usada | Recusado (M-16) | RF-ANA-017 |
| Empresa B vê análise da A | Não vê | RF-ANA-025 |

## 9. Casos de teste (resumo)

CT-ANA-001 a 050: programar (cada recusa de RN-ANA-001 a 006); reagendar com e sem motivo; digitar pelo analista, por outro usuário e por perfil de consulta; função de outro tipo; valor numérico e conforme; limites (dentro, no limite, fora, só mínimo, só máximo, zero e negativo); observação de fora do limite; equipamento (ativo, inativo, categoria errada); padrão (ativo, inativo, vencido, na véspera do vencimento); datas; teor; correção com histórico do valor anterior; concluir com ensaio faltando e com assinatura ausente, velha e reutilizada; alteração e cancelamento após concluir; lote que passa a em análise no primeiro resultado e não muda de novo; cancelamento; versão da regra guardada; histórico imutável; avisos; exportação; cadastro de padrões; isolamento entre empresas.

## 10. Decisões e pendências (padrão proposto; o cliente confirma na implantação)

| Código | Pergunta | Recomendação |
|---|---|---|
| D-ANA-01 | A análise nasce de quê? | De **amostragem concluída**: uma análise por solicitação **e tipo** (físico-química, microbiológica), como na amostragem (D-AGM-01) |
| D-ANA-02 | Quem programa e quem digita? | Programar: função nova `qualidade.analise`. Digitar e concluir: uma função **por tipo**, `qualidade.analise_fq` e `qualidade.analise_micro` (o analista precisa da do tipo da análise). O analista **assina como autor** ao concluir |
| D-ANA-03 | Analista precisa estar treinado no método? | **Gancho desligado** (parâmetro `analise_exige_treinamento` = não): o treinamento só existe com a Garantia da Qualidade (ficha 13a). Quando existir, liga sem mudar a tela |
| D-ANA-04 | Equipamento por ensaio e calibração (D-CQ-04)? | **Obrigatório por ensaio**; o parâmetro `analise_exige_calibracao_valida` nasce **desligado** (calibração real é da Produção/Manutenção). O equipamento pode ser qualquer bem ativo de categoria equipamento ou instrumento |
| D-ANA-05 | Padrão de referência (D-CQ-08)? | **Cadastro simples** de padrões (lote e validade). No ensaio é **opcional** por padrão; o parâmetro `analise_exige_padrao` (sim/não, padrão **não**) torna obrigatório. Padrão vencido na data do ensaio impede |
| D-ANA-06 | Resultado fora do limite (D-CQ-03)? | O banco **classifica**, exige observação, marca a análise e **impede aprovar** o laudo (a trava fica na fatia 4). Sem investigação formal aqui |
| D-ANA-07 | Corrigir um resultado já digitado? | **Pode até concluir**, com motivo e o valor anterior guardado; depois de concluída **não se altera** (reabrir só por laudo, D-CQ-05, fatia 4) |
| D-ANA-08 | Quando o lote vai a "em análise"? | No **primeiro resultado digitado**. Assim, programar e cancelar sem digitar não mexe no lote |
| D-ANA-09 | Prazos e avisos? | **Sim, dois avisos:** análise programada com data vencida e análise **concluída sem laudo há mais de N dias**; `analise_dias_sem_laudo` com padrão proposto **5** (o cliente confirma) |
| D-ANA-10 | Reanálise e revalidação? | **Fora desta fatia.** A reanálise (pedido da migração 50) ganha a sua análise **junto com o laudo**, para a conclusão do pedido e a mudança do lote saírem da mesma transação |

## 11. Pronto para virar HU?

Depende de D-ANA-01 a 10. A construção reaproveita regra vigente (`regra_vigente`), assinatura, bens, auditoria, exportação, avisos e `mudar_situacao_lote`. A migração é de tamanho médio (3 tabelas, cerca de 14 funções, 3 funções de acesso, 3 parâmetros). **Limite conhecido:** a regra de análise guarda **um ensaio por registro**; a análise junta os vigentes do material e do tipo. Se a empresa precisar de **especificação com vários ensaios que mudam juntos** (uma "versão da monografia"), isso é um acréscimo futuro à regra, não a esta fatia.

## 12. Ajustes feitos ao construir
- **Parâmetros:** são **4**, não 3 (catálogo de 36 para 40): `analise_exige_treinamento`, `analise_exige_calibracao_valida`, `analise_exige_padrao` (todos desligados) e `analise_dias_sem_laudo` (padrão 5).
- **Regra de análise:** a regra guarda um ensaio por registro; cada ensaio da análise guarda o **número e a versão da sua própria regra**, além dos limites copiados.
- **Funções de acesso:** três (`qualidade.analise`, `qualidade.analise_fq`, `qualidade.analise_micro`). O analista precisa também de `qualidade.analise` (consultar) para abrir a tela.
- **Reagendar** só vale enquanto a análise não recebeu nenhum resultado.
- **Aviso "sem laudo":** hoje vale para toda análise concluída há mais de N dias; a fatia 4 passa a excluir as que já têm laudo.
- **Telas:** uma só, **Análises** (menu Qualidade). Padrões de referência continuam na tela da migração 40.

