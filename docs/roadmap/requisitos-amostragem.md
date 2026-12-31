# Requisitos da Amostragem (AR-AGM-01)

> **Em uma frase:** o que o iLabs precisa fazer para que o Controle da Qualidade **programe e registre a retirada da amostra de cada lote em quarentena**, com **duas pessoas diferentes** (quem amostra e quem verifica), seguindo a **regra de amostragem aprovada** e o **checklist**, e com tudo conferido pelo banco.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** chegou o lote 12 de lactose. A Júlia (CQ) programa a amostragem para amanhã, com o Paulo como responsável. Amanhã o Paulo retira a amostra, responde o checklist e registra as quantidades. Depois a Marta confere e assina como verificadora. Só então a solicitação de análise segue para a análise (fatia 3).
>
> **Por que importa:** a RDC 658/2022 exige que a amostragem siga procedimento aprovado, seja feita por pessoa autorizada e fique registrada. No legado, programar duas vezes criava duas amostragens (DV-CQ-010), qualquer usuário (até o de consulta) registrava (DV-CQ-029, DV-CQ-032), datas vinham do formulário, e a estabilidade ficava fora da conta de saldo.

> **Versão 0.2 de 31/12/2026: decisões D-AGM-01 a 07 aprovadas pelo responsável.** Rascunho original: fatia 2 da Onda 2b ([proposta](proposta-onda-2b.md)).** Fontes: [fluxo 3](fluxo-03-regras-analise-e-laudo.md) (etapas B2 e B3), [AR-REG-01](requisitos-regras-de-amostragem-e-analise.md) (a regra vigente e o checklist), [AR-AMO-01](requisitos-amostras-de-retencao.md) (as amostras guardadas depois do laudo). Decisões já tomadas na proposta: D-CQ-02 (a análise guarda a versão da regra) e D-REG-06 (a trava por falta de regra entra aqui).

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-AGM-01 |
| Telas | Amostragens (programar, registrar, verificar) |
| Versão | 0.1 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Rascunho, aguardando decisões D-AGM-01 a 07 |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (fatia 2 da Onda 2b) |

## 1. Escopo e limites

**Dentro:**
- **Programar** a amostragem de uma solicitação de análise (responsável e data de início), **uma vez só** por solicitação e tipo de análise; **reagendar** com motivo e histórico.
- **Registrar** a amostragem: quem retirou, quando, o checklist respondido e as quantidades (análise, retenção, referência, estabilidade).
- **Verificar:** outra pessoa confere o registro e assina.
- **Trava:** só se programa se o material tiver **regra de amostragem vigente** para o tipo de análise (D-REG-06). A amostragem **guarda o número e a versão da regra** usada.
- Consulta, histórico imutável, exportação e aviso de amostragem atrasada.

**Fora desta fatia (e por quê):**
- **Baixa do saldo do lote e separação pelo Estoque:** o iLabs ainda não tem saldo de estoque (vem na Onda 3). Aqui o banco só confere que a soma das quantidades **cabe no lote**. A baixa real entra com o saldo.
- **Criar a amostra de retenção e de referência guardadas:** elas só podem nascer de lote **aprovado** (AR-AMO-01). A quantidade fica registrada aqui como **separada para retenção ou referência**; a guarda formal acontece depois do laudo.
- **Programar e digitar a análise** (fatia 3) e **laudo** (fatia 4).
- **Cadastro de motivos próprio do CQ:** os motivos de reagendamento e cancelamento são texto livre com mínimo de 5 caracteres (ver D-AGM-06).

**Atores:** Controle da Qualidade (programa), **amostrador** (registra), **verificador** (confere e assina), Garantia da Qualidade (consulta), o sistema.

## 2. Fluxo

1. A solicitação de análise nasce sozinha no recebimento (já existe).
2. O CQ **programa** a amostragem: escolhe o tipo de análise, o responsável e a data de início. O banco confere a regra vigente, a função do responsável e a data. A solicitação passa a **em andamento**.
3. Se precisar mudar o responsável ou a data, o CQ **reagenda**, com motivo.
4. No dia, o **amostrador** (só ele) **registra**: data e hora da retirada, checklist, quantidades e observação. Ele **assina** como autor. A amostragem fica **amostrada**.
5. Outra pessoa, o **verificador**, confere e **assina como revisor**. A amostragem fica **concluída**.
6. Se nunca vai ocorrer (lote devolvido, por exemplo), o CQ **cancela** com motivo; depois de concluída não se cancela.

### Situação da amostragem
```mermaid
stateDiagram-v2
  [*] --> Programada
  Programada --> Programada: reagendar (com motivo)
  Programada --> Amostrada: registrar (assinatura do amostrador)
  Amostrada --> Concluida: verificar (assinatura de outra pessoa)
  Programada --> Cancelada: cancelar (com motivo)
  Amostrada --> Cancelada: cancelar (com motivo)
```

## 3. Requisitos funcionais

| Código | Requisito | Onde mora | Origem |
|---|---|---|---|
| RF-AGM-001 | Programar a amostragem de uma solicitação de análise em aberto, com tipo de análise, responsável e data de início | Banco | Fluxo 3, B2 |
| RF-AGM-002 | Só **uma** amostragem por solicitação e tipo de análise (a segunda tentativa é recusada) | Banco | DV-CQ-010 |
| RF-AGM-003 | Só programa se existir **regra de amostragem vigente** do material para o tipo de análise; a amostragem guarda o número e a versão da regra | Banco | D-REG-06; arts. 253 e 255 |
| RF-AGM-004 | A data de início não pode ser anterior a hoje; o responsável precisa ter a função de amostrador | Banco | Fluxo 3, B2 |
| RF-AGM-005 | Reagendar exige motivo e grava histórico (de quem, quando, o que mudou) | Banco | Fluxo 3, B2 |
| RF-AGM-006 | Só o responsável programado registra a amostragem, e ele precisa ter a função de amostrador | Banco | DV-CQ-029, DV-CQ-032 |
| RF-AGM-007 | O registro guarda a data e a hora da retirada (não futuras e não anteriores à programação), as respostas do checklist, as quantidades e a observação | Banco | Fluxo 3, B3 |
| RF-AGM-008 | O checklist é o da regra vigente **na versão em que a amostragem foi programada**; pergunta obrigatória sem resposta, ou respondida "não", impede registrar | Banco | AR-CHK; D-AGM-04 |
| RF-AGM-009 | Quantidades: nenhuma negativa, soma maior que zero, e a soma de todas as amostragens do lote **não passa da quantidade do lote**; a **estabilidade entra na soma** | Banco | Fluxo 3, B3 (falha do legado) |
| RF-AGM-010 | Quantidade total fora da tolerância da regra exige observação (não impede) | Banco | D-AGM-03 |
| RF-AGM-011 | Retenção e referência só podem ter quantidade se o material tiver a marca correspondente (exige amostra de retenção ou de referência); estabilidade, se tiver a marca de estudo de estabilidade | Banco | AR-MAT |
| RF-AGM-012 | O amostrador **assina como autor** ao registrar; o registro só vale com a assinatura válida (própria, até 10 min, não reutilizada) | Banco | Padrão de assinatura |
| RF-AGM-013 | **Verificar** exige a função de verificador, assinatura como **revisor** e pessoa **diferente** do amostrador | Banco | Fluxo 3, B3 |
| RF-AGM-014 | Depois de verificada, a amostragem **não se altera** nem se cancela | Banco | DV-CQ-007 |
| RF-AGM-015 | Cancelar exige motivo; só enquanto programada ou amostrada | Banco | Padrão do projeto |
| RF-AGM-016 | A solicitação passa a **em andamento** ao programar e **volta a aberta** se a única amostragem for cancelada | Banco | Fluxo 3, situação da solicitação |
| RF-AGM-017 | Histórico imutável de cada passo (programar, reagendar, registrar, verificar, cancelar) | Banco | RDC 658/2022 |
| RF-AGM-018 | Lista com filtros (situação, material, responsável, atrasadas), detalhe com checklist e histórico, exportação registrada | Banco | Padrão de exportação |
| RF-AGM-019 | Aviso na Central de Notificações para amostragem **programada com a data vencida** | Banco | Fluxo 3, seção 4 |
| RF-AGM-020 | Tudo por empresa | Banco | RLS |

## 4. Regras de negócio

| Código | Regra | Mensagem |
|---|---|---|
| RN-AGM-001 | Só solicitação **aberta ou em andamento** recebe amostragem; cancelada ou concluída, não | M-01 |
| RN-AGM-002 | Já existe amostragem para esta solicitação e tipo de análise (use reagendar) | M-02 |
| RN-AGM-003 | O material não tem regra de amostragem vigente para o tipo de análise | M-03 |
| RN-AGM-004 | Responsável sem a função de amostrador, ou usuário de outra empresa, é recusado | M-04 |
| RN-AGM-005 | Data de início anterior a hoje é recusada | M-05 |
| RN-AGM-006 | Reagendar, cancelar e devolver exigem motivo (mínimo 5 caracteres) | M-06 |
| RN-AGM-007 | Quem não é o responsável programado não registra | M-07 |
| RN-AGM-008 | Data e hora da retirada futuras, ou anteriores à programação, são recusadas | M-08 |
| RN-AGM-009 | Pergunta obrigatória do checklist sem resposta, ou "não", impede registrar | M-09 |
| RN-AGM-010 | Quantidade negativa, total zero, ou soma acima da quantidade do lote são recusados | M-10 |
| RN-AGM-011 | Quantidade de retenção, referência ou estabilidade em material sem a marca é recusada | M-11 |
| RN-AGM-012 | Registrar e verificar exigem assinatura válida | M-12 |
| RN-AGM-013 | O verificador não pode ser o amostrador | M-13 |
| RN-AGM-014 | Amostragem verificada não se altera, reagenda nem cancela | M-14 |
| RN-AGM-015 | A versão é conferida em cada passo; se mudou desde que a tela abriu, recusa | M-15 |
| RN-AGM-016 | Quantidade fora da tolerância da regra exige observação | M-16 |

## 5. Dados

- **Amostragens:** número (AGM-AAAA-NNNNNN), solicitação, lote, tipo de análise, regra de amostragem e **versão da regra** usadas, responsável, data de início, situação, amostrador, data e hora da retirada, quantidades (análise, retenção, referência, estabilidade), observação, verificador e data da verificação, versão de controle de gravação.
- **Respostas do checklist:** amostragem, pergunta (texto copiado no momento), resposta (sim, não), observação. Imutáveis depois de verificada.
- **Histórico das amostragens** (imutável): passo, de, para, motivo, assinatura, quem, quando.
- Nada de saldo: as quantidades são **registro**, a baixa vem com o estoque (Onda 3).

## 6. Mensagens

| Código | Texto |
|---|---|
| M-01 | A solicitação não está em condição de receber amostragem (situação: {situação}). |
| M-02 | Já existe amostragem para esta solicitação e tipo de análise. Use reagendar. |
| M-03 | Este material não tem regra de amostragem vigente para este tipo de análise. Cadastre e aprove a regra antes. |
| M-04 | O responsável precisa ter a função de amostrador. |
| M-05 | A data de início não pode ser anterior a hoje. |
| M-06 | Informe o motivo (pelo menos 5 caracteres). |
| M-07 | Só o responsável programado registra esta amostragem. |
| M-08 | A data e a hora da retirada não podem estar no futuro nem antes da programação. |
| M-09 | Responda o checklist: há pergunta obrigatória sem resposta ou respondida "não". |
| M-10 | Quantidades inválidas: nenhuma negativa, total maior que zero e dentro da quantidade do lote. |
| M-11 | Este material não tem a marca para amostra de {tipo}. |
| M-12 | Assine com a sua senha antes de continuar. |
| M-13 | Quem retirou a amostra não pode verificá-la. |
| M-14 | Amostragem verificada não pode ser alterada nem cancelada. |
| M-15 | A amostragem mudou desde que você abriu a tela. Atualize e confira. |
| M-16 | A quantidade está fora da tolerância da regra: informe a observação. |

## 7. Auditoria

Programar, reagendar, registrar, verificar, cancelar e exportar ficam gravados; o histórico das amostragens e as respostas do checklist **não podem ser alterados nem apagados**. A leitura não é auditada; a exportação é.

## 8. Estresse

| Cenário | O que deve acontecer | Requisito |
|---|---|---|
| Programar duas vezes a mesma solicitação | A segunda é recusada (M-02) | RN-AGM-002 |
| Perfil só de consulta programa ou registra | Recusado | RF-AGM-006 |
| Material sem regra vigente | Recusado (M-03) | RN-AGM-003 |
| Data de início de ontem | Recusado (M-05) | RN-AGM-005 |
| Data da retirada no futuro | Recusado (M-08) | RN-AGM-008 |
| Amostrador e verificador são a mesma pessoa | Recusado (M-13) | RN-AGM-013 |
| Soma das quantidades maior que o lote (estabilidade conta) | Recusado (M-10) | RF-AGM-009 |
| Duas amostragens do mesmo lote que juntas passam do lote | A segunda é recusada | RF-AGM-009 |
| Regra muda de versão depois de programar | A amostragem mantém a versão com que foi programada | RF-AGM-003 |
| Cancelar amostragem já verificada | Recusado (M-14) | RN-AGM-014 |
| Duas pessoas verificam ao mesmo tempo | Só uma passa (M-15) | RN-AGM-015 |
| Quantidade "abc" ou em branco | Recusada, nunca vira zero (M-10) | RF-AGM-009 |
| Empresa B vê amostragem da A | Não vê | RF-AGM-020 |

## 9. Casos de teste (resumo)

CT-AGM-001 a 045: programar (cada recusa de RN-AGM-001 a 005); reagendar com e sem motivo; registrar por responsável, por outro usuário e por perfil de consulta; datas; checklist obrigatório e "não"; cada recusa de quantidade, inclusive estabilidade e soma entre amostragens; marcas do material; tolerância; assinatura ausente, velha e reutilizada; verificar por outra pessoa e pelo mesmo amostrador; imutabilidade depois de verificada; cancelamento e volta da solicitação a "aberta"; versão da regra guardada; histórico imutável; aviso; exportação; isolamento entre empresas.

## 10. Decisões e pendências (padrão proposto; o cliente confirma na implantação)

| Código | Pergunta | Recomendação |
|---|---|---|
| D-AGM-01 | Uma solicitação pode ter amostragem de mais de um tipo de análise? | **Sim**: uma amostragem por solicitação **e tipo** (físico-química, microbiológica), cada uma com a sua regra vigente |
| D-AGM-02 | Quem retira e quem verifica assinam? | **Os dois assinam**: amostrador como **autor** ao registrar, verificador como **revisor** ao conferir; funções novas `qualidade.amostragem` (programar), `qualidade.amostragem_registrar` e `qualidade.amostragem_verificar` |
| D-AGM-03 | Quantidade fora da tolerância da regra impede? | **Não impede, exige observação** (a regra pode ter qualquer critério; o julgamento é do CQ, mas fica registrado) |
| D-AGM-04 | O que um "não" no checklist faz? | **Impede registrar** a pergunta obrigatória respondida "não"; pergunta não obrigatória aceita "não" com observação |
| D-AGM-05 | Como entra a baixa de saldo e a separação pelo Estoque? | **Fica para a Onda 3** (saldo de estoque). Esta fatia só confere que as quantidades cabem no lote e as registra; fica anotado que a baixa depende do saldo |
| D-AGM-06 | Motivos de reagendamento e cancelamento: cadastro próprio ou texto livre? | **Texto livre** (mínimo 5 caracteres) nesta fatia, **mudando a proposta**, que previa um cadastro de motivos: para esta etapa o cadastro não acrescenta controle. Se o cliente quiser lista fechada, entra depois |
| D-AGM-07 | Aviso de amostragem atrasada? | **Sim**, quando a data de início passa e a amostragem segue programada; sem parâmetro novo (a data da programação já é o prazo) |

## 11. Pronto para virar HU?

Depende de D-AGM-01 a 07. A construção reaproveita assinatura, checklist versionado, regra vigente (`regra_vigente`), auditoria, exportação e avisos. A migração é de tamanho médio (3 tabelas, cerca de 12 funções, 3 funções de acesso).
