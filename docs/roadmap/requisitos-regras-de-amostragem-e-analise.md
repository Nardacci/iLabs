# Requisitos das Regras de amostragem e de análise, com versão aprovada (AR-REG-01)

> **Em uma frase:** o que o iLabs precisa fazer para que o laboratório tenha, para cada material, **regras escritas de como amostrar e de como analisar**, que **só valem depois de aprovadas por assinatura** e que guardam **qual versão** foi usada em cada análise.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Júlia, do Controle da Qualidade, cadastra para a lactose a regra de análise "Pureza: entre 98,0 e 101,0 %". A regra fica "em aprovação". O chefe, Rui, confere e assina: só então ela vale. Em março a Júlia muda o limite mínimo para 98,5: nasce a versão 2, que também precisa de assinatura. As análises que já começaram continuam com a versão 1.
>
> **Por que importa:** a RDC 658/2022 pede que o método e a especificação sejam definidos e aprovados antes do uso, e que se saiba qual versão sustentou cada laudo. No legado a regra "valia na hora que era salva", não tinha versão nem aprovador (achado do fluxo 3, etapa A4) e aceitava **mínimo maior que o máximo** quando um valor era zero (DV-CQ-002).

> **Rascunho de 31/12/2026, fatia 1 da Onda 2b ([proposta](proposta-onda-2b.md)).** Fontes: [fluxo 3](fluxo-03-regras-analise-e-laudo.md) (etapas A1 a A4), [AR-CHK](requisitos-recebimento-e-inspecao-do-veiculo.md) (checklist versionado), [AR-MAT](requisitos-material-e-classificacao.md). Decisões já tomadas na proposta: D-CQ-01 (quem aprova), D-CQ-02 (análise em andamento mantém a versão), D-CQ-07 (plano de amostragem por material), D-CQ-08 (padrões de referência com lote e validade).

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-REG-01 |
| Telas | Regras de amostragem · Regras de análise · Padrões de referência |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | v0.2: decisões D-REG-01 a 06 aprovadas em 31/12/2026; construída (migração 40, aguardando autorização para aplicar) |
| Origem do pedido | Responsável, 31/12/2026: "Aprovo todas" (proposta da Onda 2b) |

## 1. Escopo

**Dentro:**
- **Regra de amostragem** por material e tipo de análise: critério do plano, quantidade, tolerância, checklist de verificação, utensílios, método, recipiente, identificação, precauções, armazenamento e limpeza.
- **Regra de análise** (um ensaio por regra) por material e tipo de análise: ensaio, método, especificação (faixa ou conforme/não conforme), limites, unidade, exigência de teor.
- **Versão e aprovação:** toda regra nasce em rascunho, vai para aprovação, é aprovada por assinatura e vira **versão vigente**; mudar cria **nova versão**.
- **Padrões de referência** (cadastro simples, com lote e validade) para os ensaios usarem.
- Consulta, histórico imutável e exportação.

**Fora:** programar e registrar a amostragem (fatia 2); digitar resultados (fatia 3); laudo (fatia 4); plano estatístico de amostragem; investigação de resultado fora do limite.

**Atores:** Controle da Qualidade (cadastra), Aprovador de regras (padrão: chefe do CQ, assina), Garantia da Qualidade (consulta), o sistema.

## 2. Fluxo

1. O CQ **cadastra** a regra (amostragem ou análise) de um material. Situação: **rascunho**.
2. O CQ **envia para aprovação**. Situação: **em aprovação**. A regra deixa de poder ser editada.
3. O **aprovador** (pessoa diferente de quem cadastrou) **assina** e a regra vira **vigente**. A versão anterior, se houver, vira **substituída** e continua guardada.
4. Se o aprovador **devolve** (com motivo), a regra volta a rascunho.
5. Para mudar uma regra vigente, o CQ **cria uma nova versão** (cópia em rascunho) e repete o caminho.
6. Material com análise em andamento **continua usando a versão com que começou** (D-CQ-02).

### Situação da regra
```mermaid
stateDiagram-v2
  [*] --> Rascunho
  Rascunho --> EmAprovacao: enviar
  EmAprovacao --> Vigente: aprovar (assinatura)
  EmAprovacao --> Rascunho: devolver (com motivo)
  Vigente --> Substituida: nova versão aprovada
  Rascunho --> Descartada: descartar (com motivo)
```

## 3. Requisitos funcionais

| Código | Requisito | Onde mora | Origem |
|---|---|---|---|
| RF-REG-001 | Cadastrar **regra de amostragem** por material e tipo de análise (físico-química ou microbiológica), com critério do plano (raiz de N+1 como padrão), quantidade, unidade, tolerância e tipo de tolerância (percentual ou valor absoluto), método, recipiente, identificação, precauções, armazenamento, limpeza e utensílios | Banco | Fluxo 3, A2; D-CQ-07 |
| RF-REG-002 | A regra de amostragem aponta um **modelo de checklist** ativo (versão aprovada) | Banco | Fluxo 3, A1 |
| RF-REG-003 | Cadastrar **regra de análise** (um ensaio): nome do ensaio, método, tipo (faixa numérica ou conforme/não conforme), limite mínimo e máximo, unidade, exigência de teor | Banco | Fluxo 3, A3 |
| RF-REG-004 | Limite mínimo **nunca maior** que o máximo, inclusive com zero e negativos; faixa exige pelo menos um limite | Banco | DV-CQ-002 |
| RF-REG-005 | Quantidade de amostragem maior que zero; tolerância não negativa, e percentual até 100; valor inválido é **recusado**, nunca vira zero | Banco | Fluxo 3, A2 |
| RF-REG-006 | Só existe **uma regra vigente** por material, tipo de análise e (na análise) ensaio | Banco | Fluxo 3, A2 e A3 |
| RF-REG-007 | A regra tem **situação** (rascunho, em aprovação, vigente, substituída, descartada) e **número de versão** por regra | Banco | Fluxo 3, A4 |
| RF-REG-008 | **Enviar para aprovação** congela a regra; só rascunho se edita | Banco | RF-REG-007 |
| RF-REG-009 | **Aprovar** exige a função de aprovador de regras, **assinatura eletrônica** como aprovador e que quem aprova **não tenha cadastrado** a regra | Banco | D-CQ-01 |
| RF-REG-010 | **Devolver** exige motivo; a regra volta a rascunho | Banco | Padrão do projeto |
| RF-REG-011 | **Nova versão** copia a regra vigente em rascunho; aprovar a nova marca a anterior como substituída **na mesma transação** | Banco | D-CQ-02 |
| RF-REG-012 | Oferecer ao restante do sistema a pergunta "qual a versão vigente da regra X para o material Y?" e guardar o **número da versão** que cada análise usou (consumido nas fatias 2 e 3) | Banco | Arts. 253 e 255 |
| RF-REG-013 | Cadastro de **padrões de referência** (nome, lote, validade, fornecedor, material relacionado opcional), ativo/inativo; padrão **vencido** não pode ser usado | Banco | D-CQ-08 |
| RF-REG-014 | **Histórico imutável** de cada regra e padrão (quem, quando, de qual situação para qual, motivo, assinatura) | Banco | RDC 658/2022 |
| RF-REG-015 | Consultar e exportar regras (filtro por material, tipo, situação) com registro da exportação | Banco | Padrão de exportação |
| RF-REG-016 | Aviso na Central de Notificações de **regra em aprovação** parada além do prazo (parâmetro, padrão 48 h) e de **padrão de referência a vencer** (parâmetro, padrão 30 dias) | Banco | Fluxo 3, seção 4 |
| RF-REG-017 | Tudo por empresa | Banco | RLS |

## 4. Regras de negócio

| Código | Regra | Mensagem |
|---|---|---|
| RN-REG-001 | Material inativo ou de outra empresa é recusado | M-01 |
| RN-REG-002 | Já existe regra em rascunho, em aprovação ou vigente igual (material, tipo, ensaio): nova só como **nova versão** | M-02 |
| RN-REG-003 | Limite mínimo maior que o máximo, ou faixa sem nenhum limite, é recusado | M-03 |
| RN-REG-004 | Quantidade, tolerância ou unidade inválidas são recusadas | M-04 |
| RN-REG-005 | Só rascunho pode ser editado ou descartado | M-05 |
| RN-REG-006 | Quem cadastrou a regra não a aprova | M-06 |
| RN-REG-007 | A aprovação exige assinatura própria, de até 10 minutos, posterior ao envio e ainda não usada | M-07 |
| RN-REG-008 | Checklist da regra de amostragem deve estar **ativo** | M-08 |
| RN-REG-009 | Devolver ou descartar exige motivo | M-09 |
| RN-REG-010 | A versão é conferida em cada passo; se mudou desde que a tela abriu, recusa | M-10 |
| RN-REG-011 | Padrão de referência vencido não é aceito em uso; lote repetido do mesmo padrão é recusado | M-11 |
| RN-REG-012 | Regra vigente **nunca é alterada no mesmo registro** | M-05 |

## 5. Dados

- **Regras de amostragem:** número da regra, versão, material, tipo de análise, critério do plano, quantidade, unidade, tolerância e tipo, modelo de checklist, utensílios, método, recipiente, identificação, precauções, armazenamento, limpeza, situação, quem cadastrou, enviou, aprovou, datas, versão de controle de gravação.
- **Regras de análise:** número da regra, versão, material, tipo de análise, ensaio, método, tipo de resultado (faixa ou conforme), mínimo, máximo, unidade, exige teor, situação e os mesmos campos de autoria.
- **Padrões de referência:** código, nome, lote, validade, fornecedor, material relacionado, situação (ativo/inativo).
- **Histórico das regras** (imutável) e **histórico dos padrões**.

## 6. Mensagens

| Código | Texto |
|---|---|
| M-01 | Material não encontrado ou inativo. |
| M-02 | Já existe uma regra igual (situação: {situação}). Crie uma nova versão em vez de uma nova regra. |
| M-03 | O limite mínimo não pode ser maior que o máximo, e uma faixa precisa de pelo menos um limite. |
| M-04 | Informe quantidade maior que zero, tolerância válida e a unidade. |
| M-05 | Só uma regra em rascunho pode ser editada ou descartada. |
| M-06 | Quem cadastrou a regra não pode aprová-la. |
| M-07 | Assine com a sua senha antes de aprovar. |
| M-08 | O modelo de checklist está inativo ou não existe. |
| M-09 | Informe o motivo (pelo menos 5 caracteres). |
| M-10 | A regra mudou desde que você abriu a tela. Atualize e confira. |
| M-11 | Padrão de referência vencido, ou lote já cadastrado para este padrão. |

## 7. Auditoria

Cadastrar, editar o rascunho, enviar, aprovar, devolver, descartar, criar nova versão e exportar ficam gravados. O histórico das regras e dos padrões **não pode ser alterado nem apagado**. A leitura não é auditada; a exportação é.

## 8. Estresse

| Cenário | O que deve acontecer | Requisito |
|---|---|---|
| Mínimo 5, máximo 0 (zero) | Recusado (M-03) | RN-REG-003 |
| Quantidade em branco ou "abc" | Recusado, nunca vira zero (M-04) | RF-REG-005 |
| A mesma pessoa cadastra e aprova | Recusado (M-06) | RN-REG-006 |
| Aprovar sem assinar | Recusado (M-07) | RN-REG-007 |
| Editar regra vigente por chamada direta | Recusado (M-05) | RN-REG-012 |
| Duas regras vigentes para o mesmo ensaio | Impossível | RF-REG-006 |
| Duas pessoas aprovam ao mesmo tempo | Só uma passa; a outra recebe M-10 | RN-REG-010 |
| Aprovar nova versão enquanto a análise corre | A análise mantém a versão antiga | RF-REG-012 |
| Padrão vencido usado em ensaio | Recusado (M-11) | RN-REG-011 |
| Empresa B vê regra da A | Não vê | RF-REG-017 |

## 9. Casos de teste (resumo)

CT-REG-001 a 040: cadastro de cada tipo de regra; cada recusa de RN-REG-001 a 005; o caminho rascunho, envio, aprovação e substituição; devolução; segregação cadastro e aprovação; assinatura ausente, velha e reutilizada; versão antiga; nova versão e substituição atômica; regra vigente imutável; padrões de referência (lote repetido, validade, vencido); histórico imutável; aviso; exportação; isolamento entre empresas.

## 10. Decisões e pendências (padrão proposto; o cliente confirma na implantação)

| Código | Pergunta | Recomendação |
|---|---|---|
| D-REG-01 | Regra de amostragem e de análise são o mesmo cadastro ou dois? | **Dois cadastros** com a mesma máquina de versão e aprovação (campos muito diferentes), uma tela para cada |
| D-REG-02 | O tipo de análise vem de onde? | Lista fixa **físico-química / microbiológica** nesta fatia (o material ainda não guarda os tipos exigidos); a exigência por material fica para quando o Material ganhar o campo |
| D-REG-03 | Qual o critério de amostragem padrão? | **Raiz de N + 1** (N = volumes do lote), com opção "quantidade fixa" e "todos os volumes"; sem plano estatístico |
| D-REG-04 | Quem aprova a regra? | Função **`qualidade.regras_aprovar`**, padrão do chefe do CQ, com assinatura "aprovador" (D-CQ-01) |
| D-REG-05 | Aviso de regra parada e de padrão a vencer? | Sim, com parâmetros `horas_aviso_regra_em_aprovacao` (48) e `dias_aviso_padrao_referencia` (30) |
| D-REG-06 | O que fazer com materiais sem regra vigente? | Nesta fatia, **nada trava**; a trava ("não programa amostragem sem regra vigente") entra na fatia 2, onde ela é usada |

## 11. Pronto para virar HU?

Depende de D-REG-01 a 06. A construção reaproveita a assinatura, o padrão de versão do checklist, a auditoria, a exportação e os avisos; a migração é de tamanho médio a grande (3 tabelas de regra e padrão, 2 de histórico, cerca de 18 funções).
