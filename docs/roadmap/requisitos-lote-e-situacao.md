# Requisitos do Lote e da situação única do lote (AR-LOT-01)

> **Em uma frase:** o que o iLabs precisa fazer para que **todo lote de material tenha uma única situação** (quarentena, em análise, aprovado, reprovado ou retido), guardada e conferida pelo banco, com histórico que ninguém apaga, para que nenhum módulo use um lote que não está liberado.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** chega o lote "L-778" de lactose. Ele nasce **em quarentena**. Enquanto está assim, a Produção não consegue pedi-lo nem o Estoque dar saída. Só depois do laudo do CQ (Onda 2b) ele passa a **aprovado**. Se a Qualidade desconfiar de algo, o Marcos **retém** o lote, com motivo, e ele para de poder ser usado até a Qualidade liberar. Tudo fica no histórico: quem, quando, de qual situação para qual, e por quê.
>
> **Por que importa:** a RDC 658/2022 exige que material não liberado não seja usado e que cada lote seja rastreável. No legado a situação do lote não era uma regra do banco: era deduzida de várias telas, o CQ não a mudava sozinho (alguém clicava "Atualizar" no Estoque) e as travas de quarentena e de lote vencido estavam desligadas. O endereçamento chegava a "finalizar com sucesso" sem gravar nada (DV-EST-016).

> **Rascunho de 29/12/2026, oitavo documento feito pelo [Padrão de análise de requisitos](padrao-de-analise-de-requisitos.md); primeira fatia da Onda 2a ([proposta](proposta-onda-2a.md)).** Fontes: fluxo 1 (`fluxo-01-recebimento-quarentena.md`), modelo ideal (situação única e travas), roadmap de telas e o modelo de dados atual (`materiais`, `almoxarifados`, `enderecos_almoxarifado`, Configuração). O legado é só apoio; nada foi copiado.

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-LOT-01 |
| Tela | Lotes (consulta, histórico e retenção) |
| Versão | 0.1 |
| Data | 29/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovado em 29/12/2026 (D-LOT-01 a 06). Migração 33 aplicada no Supabase em 29/12/2026; tela Lotes feita |
| Origem do pedido | Responsável, 29/12/2026: "Aprovo, pode seguir" (proposta da Onda 2a, fatia 1) |

**Histórico de revisões**

| Versão | Data | Quem | O que mudou |
|---|---|---|---|
| 0.1 | 29/12/2026 | Claude | Primeira versão |
| 0.2 | 29/12/2026 | Claude | Decisões aprovadas; migração 33 e tela Lotes construídas. Ajuste: a migração 33 inclui a tela de consulta e a exportação; o número interno ficou `AAAA-NNNNNN` (D-LOT-02) |

## 1. Acrônimos e abreviações

| Sigla | Significado |
|---|---|
| CQ | Controle da Qualidade |
| RLS | Proteção do banco que separa os dados de cada empresa |
| RF / RN / RNF | Requisito funcional / regra de negócio / requisito não funcional |
| DV-EST-016 | Achado do legado: endereçamento dizia sucesso e não gravava |

## 2. Visão geral

### Escopo

**Dentro (fatia 1):** o modelo do lote e da situação única; as transições permitidas e quem pode fazê-las; o histórico imutável; a numeração interna; a regra "só lote liberado e dentro da validade pode ser usado", oferecida às outras fatias como uma função única; a tela **Lotes** (consulta, histórico, **reter** e **liberar da retenção**); aviso de lote a vencer na Central.

**Fora (vêm nas fatias seguintes):** criar o lote por recebimento (fatia 3) ou entrada avulsa (fatia 5); saldo por endereço e movimentações; o laudo que aprova ou reprova (Onda 2b); a assinatura eletrônica do fluxo de aprovação (peça própria).

### Atores

| Ator | O que faz |
|---|---|
| Estoque | Consulta lotes e a situação |
| Qualidade (GQ/CQ) | Retém e libera da retenção, com motivo |
| Outros módulos (Produção, Comercial) | Só perguntam "este lote pode ser usado?" |
| Auditoria | Lê o histórico |

### Antes e depois

| Hoje (legado) | No iLabs |
|---|---|
| Situação deduzida de várias telas | Uma única situação, no banco |
| Botão "Atualizar" no Estoque para refletir o CQ | O laudo muda a situação na hora (Onda 2b) |
| Travas de quarentena e de validade desligadas | Conferidas pelo banco em toda saída |
| Sem histórico confiável da mudança | Histórico imutável: quem, quando, de/para, motivo |

## 3. Resumo

Um **lote** pertence a um material, tem número do fabricante, número interno gerado pelo banco, validade e **uma situação**. A situação só muda por uma função do servidor, que confere a transição, a permissão e o motivo, e grava o histórico no mesmo ato (tudo ou nada). Outros módulos perguntam ao banco se o lote "pode ser usado"; a resposta é sim somente se está **aprovado** e **dentro da validade**.

## 4. Fluxo da tela

### Fluxo principal

1. A pessoa abre **Lotes**, filtra por material, situação ou validade.
2. Vê a situação de cada lote e, se quiser, abre o **histórico** (cada mudança com quem, quando, de, para e motivo).
3. A Qualidade, com permissão, escolhe **Reter** (informa o motivo) ou **Liberar da retenção** (informa o motivo); o banco confere e grava.

### Fluxos alternativos e de exceção

| # | Situação | O que acontece |
|---|---|---|
| E1 | Pessoa sem permissão tenta reter | Recusado pelo banco (M-02) |
| E2 | Retenção sem motivo | Recusada (M-03) |
| E3 | Lote reprovado, tentativa de reter ou liberar | Recusada: reprovado só sai por decisão formal da Qualidade, fora desta fatia (M-04) |
| E4 | Alguém tenta aprovar ou reprovar à mão | Recusado: só o laudo (Onda 2b) pode (M-05) |
| E5 | Dois usuários mudam o mesmo lote ao mesmo tempo | O segundo recebe aviso de que o lote mudou e recarrega (M-06) |
| E6 | Lote com validade vencida | Não pode ser usado, qualquer que seja a situação (M-07) |

## 5. Telas e campos

### Lotes

| Campo | Tipo | Obrigatório | Quem preenche |
|---|---|---|---|
| Material | lista | filtro | pessoa |
| Número interno | texto | — | banco, não editável |
| Lote do fabricante | texto | — | recebimento (fatia 3) |
| Validade | data | — | recebimento |
| Situação | rótulo | — | banco |
| Motivo (reter/liberar) | texto longo | sim, ao reter ou liberar | pessoa |

A tela não cria lote (ele nasce no recebimento). Mostra "Vencido" como marca à parte, calculada da validade.

## 6. Requisitos funcionais

| Código | Requisito |
|---|---|
| RF-LOT-001 | Todo lote tem material, número do fabricante, número interno, validade (quando o material controla validade), quantidade inicial e unidade |
| RF-LOT-002 | Todo lote tem **uma única situação**: quarentena, em análise, aprovado, reprovado ou retido |
| RF-LOT-003 | O lote nasce em **quarentena** quando o material exige quarentena; se não exige, nasce **aprovado** |
| RF-LOT-004 | A situação só muda por função do servidor, nunca por gravação direta |
| RF-LOT-005 | Cada mudança grava, no mesmo ato, uma linha de histórico (de, para, motivo, quem, quando, origem) |
| RF-LOT-006 | O histórico não pode ser alterado nem apagado |
| RF-LOT-007 | A Qualidade pode **reter** um lote em quarentena, em análise ou aprovado, com motivo |
| RF-LOT-008 | A Qualidade pode **liberar da retenção**, com motivo; o lote volta à situação de antes da retenção |
| RF-LOT-009 | Aprovar e reprovar só acontecem por origem "laudo" (Onda 2b); nesta fatia ficam recusados |
| RF-LOT-010 | O banco oferece uma função única "o lote pode ser usado?" (aprovado e dentro da validade) para as outras fatias e módulos |
| RF-LOT-011 | O número interno é gerado pelo banco, único, sem edição |
| RF-LOT-012 | Consulta de lotes com filtros por material, situação e validade, e exportação com registro de emissão |
| RF-LOT-013 | Aviso na Central de Notificações para lote a vencer e vencido, com antecedência do parâmetro `dias_aviso_validade_lote` (Configuração) |
| RF-LOT-014 | Lote não é excluído: situação "reprovado" ou fim de uso o encerra, e o registro permanece |

## 7. Regras de negócio

| Código | Regra |
|---|---|
| RN-LOT-001 | **Uma situação por lote**, só o banco a define. Nenhuma tela ou módulo grava a situação diretamente |
| RN-LOT-002 | Transições permitidas: quarentena→em análise; em análise→aprovado/reprovado (só laudo); quarentena, em análise e aprovado→retido; retido→situação anterior (só por liberação); aprovado→em análise (reanálise, Onda 3). Qualquer outra é recusada |
| RN-LOT-003 | Reprovado é situação final nesta fatia: não volta sem a decisão formal da Qualidade (Onda 2b/3) |
| RN-LOT-004 | Só **aprovado e dentro da validade** pode ser usado; quarentena, em análise, retido e reprovado nunca saem (trava 1 do modelo ideal) |
| RN-LOT-005 | Lote vencido não é uma situação: é calculado da validade; um lote aprovado e vencido não pode ser usado |
| RN-LOT-006 | Reter e liberar exigem a função de Estoque/Qualidade para lotes e **motivo**; o motivo vai ao histórico |
| RN-LOT-007 | Quem cria o lote não pode aprová-lo (segregação; vale na Onda 2b) |
| RN-LOT-008 | Número interno: `AAAA-NNNNNN`, sequencial por empresa e ano, gerado pelo banco; não reaproveita número |
| RN-LOT-009 | Mudança de situação e gravação do histórico são **um só ato**: se um falhar, nada fica gravado (corrige DV-EST-016) |
| RN-LOT-010 | Alterações concorrentes: a função confere a situação esperada pela tela; se mudou, recusa |
| RN-LOT-011 | Tudo por `empresa_id`; empresa não vê lote de outra |

## 8. Governança e segurança

### Requisitos não funcionais

| Código | Requisito |
|---|---|
| RNF-LOT-001 | RLS por empresa em lotes e histórico |
| RNF-LOT-002 | Tabelas só leitura para a API; só funções gravam |
| RNF-LOT-003 | Histórico imutável (gatilho que bloqueia alteração e exclusão) e também registrado na auditoria geral |
| RNF-LOT-004 | Consulta de 10.000 lotes em até 2 segundos, com índice por material, situação e validade |
| RNF-LOT-005 | Tela acessível (WCAG AA), situação nunca só por cor |

**Funções de acesso novas (catálogo):** `estoque.lotes` (consultar, alterar para reter/liberar, imprimir, histórico), dada ao Administrador.

## 9. Mensagens do sistema

| Código | Mensagem |
|---|---|
| M-01 | "Lote retido. Motivo registrado no histórico." |
| M-02 | "Você não tem permissão para mudar a situação de lotes." |
| M-03 | "Informe o motivo." |
| M-04 | "Lote reprovado não pode ser retido nem liberado por aqui." |
| M-05 | "Aprovar ou reprovar um lote só é possível pelo laudo do CQ." |
| M-06 | "A situação deste lote mudou. Atualize a tela e confira." |
| M-07 | "Lote «{lote}» vencido em {data}: não pode ser usado." |
| M-08 | "Lote «{lote}» está em {situação}: não pode ser usado." |

## 10. Rastreabilidade e auditoria

O histórico do lote **é registro regulado** (RDC 658/2022, rastreabilidade): imutável, com quem, quando, de, para, motivo e origem. A retenção e a liberação também entram na auditoria geral (`ilab.auditoria`). A leitura não é auditada; a exportação é (ação X).

## 11. Riscos operacionais (estresse)

| # | Cenário | O que o sistema faz |
|---|---|---|
| E1 | Alguém tenta mudar a situação direto na tabela | Recusado: só funções gravam |
| E2 | Falha no meio da mudança | Nada fica gravado (um só ato) |
| E3 | Duas pessoas mudam ao mesmo tempo | A segunda é recusada e recarrega |
| E4 | Lote aprovado vence | Deixa de poder ser usado sem ninguém agir; aviso crítico na Central |
| E5 | Material sem controle de validade | Lote sem validade nunca é "vencido" |
| E6 | Empresa B consulta lote da A | RLS: nada aparece |
| E7 | Retenção para esconder lote | Fica no histórico com motivo e quem |
| E8 | Reprovado "voltando" a aprovado por brecha | Transição inexistente no banco |

## 12. Casos de teste

| Código | O que testar | Resultado esperado |
|---|---|---|
| CT-LOT-001 | Criar lote de material com quarentena | Nasce em quarentena, com histórico de criação |
| CT-LOT-002 | Criar lote de material sem quarentena | Nasce aprovado |
| CT-LOT-003 | Número interno de dois lotes | Sequenciais, únicos, não editáveis |
| CT-LOT-004 | Reter lote em quarentena com motivo | Situação retido, histórico gravado |
| CT-LOT-005 | Reter sem motivo | M-03 |
| CT-LOT-006 | Reter sem permissão | M-02 |
| CT-LOT-007 | Liberar da retenção | Volta à situação anterior, com histórico |
| CT-LOT-008 | Tentar aprovar à mão | M-05 |
| CT-LOT-009 | Reter lote reprovado | M-04 |
| CT-LOT-010 | "Pode ser usado?" em quarentena, em análise, retido, reprovado | Não, com M-08 |
| CT-LOT-011 | "Pode ser usado?" em aprovado dentro da validade | Sim |
| CT-LOT-012 | "Pode ser usado?" em aprovado vencido | Não, com M-07 |
| CT-LOT-013 | Gravar situação direto na tabela | Recusado |
| CT-LOT-014 | Alterar ou apagar histórico | Recusado |
| CT-LOT-015 | Mudança com situação esperada desatualizada | M-06 |
| CT-LOT-016 | Outra empresa consulta | Nada aparece |
| CT-LOT-017 | Exportar lotes | Registro de emissão (X) na auditoria |
| CT-LOT-018 | Lote a vencer e vencido | Aviso atenção e crítico na Central |

## 13. Conclusão da análise

### O que fazer com as telas e tabelas do legado

| Legado | Destino no iLabs |
|---|---|
| Situação do lote deduzida entre telas do Estoque | **Situação única** no banco |
| Botão "Atualizar" (Estoque, após laudo do CQ) | **Sai:** o laudo muda a situação |
| Movimentação de Quarentena (liberar/retornar) | Vira reter/liberar com motivo; a liberação por laudo vem na 2b |
| Histórico do Lote | Passa a ser **o histórico imutável** desta fatia |
| Disponibilidade (4 telas) | Fatia 4 (consulta única) |

### Decisões e pendências

| Código | Pergunta | Recomendação | Alternativa |
|---|---|---|---|
| **D-LOT-01** | A situação do lote é **uma só**, com cinco valores (quarentena, em análise, aprovado, reprovado, retido), e "vencido" é calculado da validade e não uma situação? | **Sim.** Vencer sozinho não exige ninguém agir e não há situação "esquecida". | Situação "vencido" gravada por rotina (pode ficar desatualizada) |
| **D-LOT-02** | O número interno é `AAAA-NNNNNN`, sequencial por empresa e ano, sem lacuna reaproveitada? (A sigla do local entra na etiqueta, pois o lote pode mudar de local.) | **Sim.** Simples e único. | Incluir a sigla do local no número (como no desenho do roadmap; o número mudaria se o lote fosse movido) |
| **D-LOT-03** | Nesta fatia aprovar e reprovar à mão ficam **bloqueados**; só o laudo da 2b faz? | **Sim.** Evita aprovação sem análise e sem assinatura. | Permitir aprovação manual com assinatura (adianta, mas é caminho paralelo ao laudo) |
| **D-LOT-04** | **Reter** e **liberar da retenção** ficam com a Qualidade e o Estoque pela função `estoque.lotes`, com motivo obrigatório? | **Sim.** Qualquer retenção é rastreável. | Exigir também assinatura eletrônica (depende da peça de assinatura) |
| **D-LOT-05** | A tela **Lotes** é só consulta e retenção; o lote nasce no recebimento (fatia 3)? Até lá o banco tem a função de criação, usada nos testes. | **Sim.** Não duplica o recebimento. | Tela de cadastro manual de lote (cria caminho paralelo ao recebimento) |
| **D-LOT-06** | Entra já o aviso de lote a vencer na Central, com antecedência do parâmetro `dias_aviso_validade_lote` (padrão 30 dias, a confirmar na implantação)? | **Sim.** Usa a Central pronta. | Deixar o aviso para a fatia 4 |

### Pronto para virar HU?

Não ainda: faltam as respostas D-LOT-01 a 06. Com elas, três fatias de trabalho: (1) migração 33 (lotes, histórico, situação, funções, parâmetro, tipo de aviso) e testes; (2) tela Lotes; (3) registro nos documentos e "Autorizo aplicar".

## 14. Pontos de atenção

### O que a norma espera destas telas

- **RDC 658/2022:** material só é usado depois de aprovado pela Qualidade; cada lote é rastreável do recebimento ao uso.
- **Guia 33/2020:** mudança de estado crítica deve ser controlada, com registro de quem, quando e por quê, e sem possibilidade de apagar.

### Achados desta análise

| # | Achado |
|---|---|
| A-01 | No legado a situação não era regra do banco (DV-EST-016 e as travas desligadas) |
| A-02 | Aprovar e reprovar dependem do laudo (2b) e da assinatura (peça pendente da Onda 0) |
| A-03 | Concorrência: duas telas mudando o mesmo lote precisa de conferência da situação esperada |
| A-04 | O parâmetro de antecedência de validade do lote não existe na Configuração e entra pela migração 33 |
