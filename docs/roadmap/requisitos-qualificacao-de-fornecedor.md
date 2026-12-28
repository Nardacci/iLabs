# Requisitos da Qualificação de fornecedor, versão mínima (AR-QUA-01)

> **Em uma frase:** o que o iLabs precisa fazer para que **cada fornecedor (e fabricante) só possa fornecer um material depois de qualificado pela Qualidade**, com decisão assinada, validade e histórico, e para que o recebimento **recuse** quem não está qualificado.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a empresa vai comprar lactose da "Distribuidora Alfa". A Marta, da Qualidade, **avalia** a Alfa para a lactose (questionário, documentos, certificado). O Paulo, gerente da Qualidade, que não fez a avaliação, **decide** e assina: "Qualificada até 31/12/2027, com a restrição: só o lote com certificado". Se a validade vencer ou o Paulo desqualificar a Alfa, o recebimento de lactose da Alfa passa a ser recusado e o sistema avisa antes do vencimento.
>
> **Por que importa:** a RDC 658/2022 exige que fornecedores de insumos sejam qualificados e que a qualificação seja mantida. No legado **não existia situação do fornecedor**: a coluna "Qualificado" mostrava SIM para qualquer fornecedor já avaliado, mesmo com nota péssima (DV-EST-022), as três telas de avaliação da Qualidade eram protótipo, e o recebimento nunca consultava nada.

> **Rascunho de 29/12/2026, nono documento feito pelo [Padrão de análise de requisitos](padrao-de-analise-de-requisitos.md); fatia 2 da Onda 2a ([proposta](proposta-onda-2a.md)).** Fontes: `fluxo-02-compras-e-fornecedor.md` (parte A), `fluxo-01-recebimento-quarentena.md`, a tabela `materiais_fornecedores` (já existe: liga material, pessoa jurídica e papel), a assinatura eletrônica já construída (`ilab.assinar_registro`) e o modelo de dados. O legado é só apoio; nada foi copiado.

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-QUA-01 |
| Tela | Qualificação de fornecedor |
| Versão | 0.1 |
| Data | 29/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovado em 29/12/2026 (D-QUA-01 a 06). Migração 34 aplicada no Supabase em 29/12/2026; tela pronta |
| Origem do pedido | Responsável, 29/12/2026: "Pode seguir" (fatia 2 da Onda 2a) |

**Histórico de revisões**

| Versão | Data | Quem | O que mudou |
|---|---|---|---|
| 0.1 | 29/12/2026 | Claude | Primeira versão |
| 0.2 | 29/12/2026 | Claude | Decisões aprovadas; migração 34 e tela construídas. A decisão grava a assinatura antes (a tela assina e decide em seguida) e cada assinatura vale para uma só decisão |

## 1. Acrônimos e abreviações

| Sigla | Significado |
|---|---|
| GQ | Garantia da Qualidade |
| RLS | Proteção do banco que separa os dados de cada empresa |
| RF / RN / RNF | Requisito funcional / regra de negócio / requisito não funcional |
| DV-EST-022 | Achado do legado: "Qualificado" mostrava SIM para qualquer fornecedor avaliado |

## 2. Visão geral

### Escopo

**Dentro (fatia 2, versão mínima):** a qualificação de cada vínculo **material + fornecedor/fabricante** (`materiais_fornecedores`); a avaliação (quem avaliou, resumo e referência dos documentos); a decisão **assinada** (qualificado, condicional, desqualificado) com validade e restrições; o histórico imutável; a pergunta única "este fornecedor pode fornecer este material?", que o recebimento (fatia 3) vai usar; aviso na Central de Notificações para qualificação a vencer e vencida; tela **Qualificação de fornecedor**.

**Fora (completo, na Onda 5):** questionário configurável com pontuação e nota de corte, auditoria de fornecedor, avaliação de desempenho a cada entrega e a requalificação automática por nota baixa, a compra só de fornecedor qualificado (fluxo 2, parte B).

### Atores

| Ator | O que faz |
|---|---|
| Avaliador (Qualidade) | Registra a avaliação do fornecedor para o material |
| Responsável da Qualidade | Decide e assina; **não pode ser quem avaliou** |
| Estoque | Só consulta (e o recebimento consulta sozinho) |

### Antes e depois

| Hoje (legado) | No iLabs |
|---|---|
| Sem situação do fornecedor | Situação por material e fornecedor, no banco |
| "Qualificado = já foi avaliado" | Qualificado só com decisão assinada, em vigor |
| Recebimento não consulta | O recebimento recusa quem não está qualificado |
| Avaliação sem histórico | Cada decisão fica no histórico imutável |

## 3. Resumo

Cada vínculo material + fornecedor começa **sem qualificação**. A Qualidade registra a **avaliação** (um avaliador) e, depois, **outra pessoa** decide e assina. A decisão gera a situação (qualificado, condicional ou desqualificado) com **validade**. O banco responde "pode fornecer?" apenas para qualificado em vigor, ou condicional em vigor se a empresa aceitar (parâmetro), e recusa o resto.

## 4. Fluxo da tela

### Fluxo principal

1. A pessoa abre **Qualificação de fornecedor** e vê a lista de vínculos (material, fornecedor ou fabricante, situação, validade).
2. O avaliador escolhe um vínculo e **registra a avaliação** (resumo e referência dos documentos).
3. Outra pessoa, com a função de decidir, escolhe **Decidir**, informa a decisão, a validade e as restrições, **assina com a senha** e confirma.
4. O banco confere (segregação, função, assinatura recente) e grava decisão e histórico num só ato.
5. Para requalificar ou desqualificar, repete-se avaliação e decisão; o histórico guarda tudo.

### Fluxos alternativos e de exceção

| # | Situação | O que acontece |
|---|---|---|
| E1 | Quem avaliou tenta decidir | Recusado (M-02) |
| E2 | Decisão sem assinatura recente | Recusada (M-03) |
| E3 | Qualificar sem validade | Recusado (M-04) |
| E4 | Decidir sem avaliação | Recusado (M-05) |
| E5 | Vínculo inativo ou fornecedor inativo | Não pode ser qualificado (M-06) |
| E6 | Qualificação vencida | Deixa de valer sozinha; o recebimento recusa (M-07) |
| E7 | Dois usuários decidem o mesmo vínculo ao mesmo tempo | O segundo recebe aviso e recarrega (M-08) |

## 5. Telas e campos

### Qualificação de fornecedor (lista)

| Campo | Tipo | Quem preenche |
|---|---|---|
| Material | texto | vínculo |
| Fornecedor / fabricante | texto + papel | vínculo |
| Situação | rótulo (Sem qualificação, Em avaliação, Qualificado, Condicional, Desqualificado, Vencida) | banco |
| Validade | data | decisão |
| Restrições | texto | decisão |

### Avaliar

| Campo | Tipo | Obrigatório |
|---|---|---|
| Resumo da avaliação | texto longo | sim |
| Documentos analisados (referência) | texto | não |

### Decidir

| Campo | Tipo | Obrigatório |
|---|---|---|
| Decisão | lista (qualificado, condicional, desqualificado) | sim |
| Validade | data | sim, exceto desqualificado |
| Restrições | texto longo | obrigatório se condicional |
| Justificativa | texto longo | sim |
| Senha (assinatura) | senha | sim |

## 6. Requisitos funcionais

| Código | Requisito |
|---|---|
| RF-QUA-001 | A qualificação é do vínculo **material + pessoa jurídica + papel** (`materiais_fornecedores`) |
| RF-QUA-002 | Situações: sem qualificação, em avaliação, qualificado, condicional, desqualificado; "vencida" é calculada da validade |
| RF-QUA-003 | A avaliação registra quem avaliou, quando e o resumo |
| RF-QUA-004 | A decisão registra quem decidiu, quando, decisão, validade, restrições e justificativa, e exige **assinatura eletrônica** como aprovador (ou reprovador, ao desqualificar) |
| RF-QUA-005 | Quem avaliou não decide a mesma avaliação |
| RF-QUA-006 | Cada avaliação e cada decisão grava uma linha no histórico, que não se altera nem se apaga |
| RF-QUA-007 | O banco oferece a pergunta única "este fornecedor pode fornecer este material?" (qualificado em vigor; condicional em vigor se o parâmetro permitir) |
| RF-QUA-008 | O parâmetro `aceita_fornecedor_condicional` (padrão: sim, com restrições visíveis no recebimento) define se condicional serve ao recebimento |
| RF-QUA-009 | O parâmetro `validade_padrao_qualificacao_meses` (padrão 24) sugere a validade; a pessoa pode trocar |
| RF-QUA-010 | Aviso na Central para qualificação a vencer (antecedência `dias_aviso_qualificacao`, padrão 60) e vencida |
| RF-QUA-011 | Lista com filtros por material, fornecedor e situação; exportação com registro |
| RF-QUA-012 | Material que não exige quarentena/análise pode ter regra própria: só materiais com `exige_analise` exigem qualificação |
| RF-QUA-013 | Qualificação nunca é apagada: nova decisão substitui a situação atual e o histórico guarda a anterior |

## 7. Regras de negócio

| Código | Regra |
|---|---|
| RN-QUA-001 | **Sem qualificação em vigor, o fornecedor não fornece** o material que a exige (RF-QUA-012) |
| RN-QUA-002 | A decisão só vale com assinatura do próprio decisor feita há no máximo 10 minutos, sobre este registro, com o significado correto |
| RN-QUA-003 | Segregação: quem avaliou não decide; quem decide não pode ter feito a avaliação |
| RN-QUA-004 | Qualificado e condicional exigem validade futura; condicional exige restrições |
| RN-QUA-005 | A validade vencida equivale a "sem qualificação" para o recebimento, mesmo que a situação gravada seja qualificado |
| RN-QUA-006 | Desqualificar tem efeito imediato e exige justificativa e assinatura |
| RN-QUA-007 | Pessoa jurídica ou vínculo inativo não se qualifica nem fornece |
| RN-QUA-008 | A decisão confere a avaliação esperada: se uma avaliação nova entrou, a tela recarrega |
| RN-QUA-009 | Tudo por `empresa_id`; a empresa não vê a qualificação de outra |

## 8. Governança e segurança

### Requisitos não funcionais

| Código | Requisito |
|---|---|
| RNF-QUA-001 | RLS por empresa; tabelas só leitura para a API |
| RNF-QUA-002 | Histórico imutável (gatilho) e auditoria geral do registro |
| RNF-QUA-003 | A pergunta "pode fornecer?" responde em até 200 ms por vínculo |
| RNF-QUA-004 | Tela acessível (WCAG AA); situação nunca só por cor |

**Funções de acesso novas (catálogo):** `qualidade.qualificacao_fornecedor` (consultar, incluir = avaliar, alterar = decidir, imprimir, histórico), dada ao Administrador. A assinatura usa as funções já existentes `assinatura.aprovador` e `assinatura.reprovador`.

## 9. Mensagens do sistema

| Código | Mensagem |
|---|---|
| M-01 | "Avaliação registrada." |
| M-02 | "Quem fez a avaliação não pode decidir a qualificação." |
| M-03 | "Assine a decisão com a sua senha antes de confirmar." |
| M-04 | "Informe a validade da qualificação." |
| M-05 | "Registre a avaliação antes de decidir." |
| M-06 | "Fornecedor ou vínculo inativo: não pode ser qualificado." |
| M-07 | "A qualificação de «{fornecedor}» para «{material}» venceu em {data}." |
| M-08 | "A qualificação mudou desde que você abriu a tela. Atualize e confira." |
| M-09 | "«{fornecedor}» não está qualificado para «{material}»." |

## 10. Rastreabilidade e auditoria

A decisão de qualificação **é registro regulado** (RDC 658/2022): imutável, com quem avaliou, quem decidiu, assinatura, quando e por quê. O histórico guarda cada avaliação e cada decisão; a auditoria geral registra as mudanças da situação atual; a exportação entra como ação X.

## 11. Riscos operacionais (estresse)

| # | Cenário | O que o sistema faz |
|---|---|---|
| E1 | Mesma pessoa avalia e decide | Recusado |
| E2 | Decidir sem assinar | Recusado |
| E3 | Qualificação vence sem ninguém perceber | Aviso na Central e recusa automática no recebimento |
| E4 | Fornecedor desqualificado com lote em quarentena | Os lotes já recebidos seguem o fluxo do CQ; a Qualidade pode **reter** o lote (fatia 1) |
| E5 | Troca de fornecedor do material | Vínculo novo, qualificação própria |
| E6 | Empresa B vê qualificação da A | RLS: nada aparece |
| E7 | Decisão duplicada ao mesmo tempo | A segunda é recusada |

## 12. Casos de teste

| Código | O que testar | Resultado esperado |
|---|---|---|
| CT-QUA-001 | Vínculo sem qualificação | "pode fornecer?" não, M-09 |
| CT-QUA-002 | Avaliar com resumo | Situação em avaliação, histórico gravado |
| CT-QUA-003 | Avaliar sem resumo | Recusado |
| CT-QUA-004 | Decidir sem avaliação | M-05 |
| CT-QUA-005 | Avaliador tenta decidir | M-02 |
| CT-QUA-006 | Outra pessoa decide sem assinar | M-03 |
| CT-QUA-007 | Decidir qualificado sem validade | M-04 |
| CT-QUA-008 | Decidir qualificado, assinado | Situação qualificado, validade, histórico, "pode fornecer?" sim |
| CT-QUA-009 | Condicional sem restrições | Recusado |
| CT-QUA-010 | Condicional, com parâmetro que aceita | Pode fornecer, com restrições |
| CT-QUA-011 | Condicional, parâmetro não aceita | Não pode |
| CT-QUA-012 | Validade vencida | Não pode fornecer (M-07) |
| CT-QUA-013 | Desqualificar | Imediato; não pode fornecer |
| CT-QUA-014 | Vínculo ou fornecedor inativo | M-06 |
| CT-QUA-015 | Decisão com avaliação desatualizada | M-08 |
| CT-QUA-016 | Material que não exige análise | Não exige qualificação |
| CT-QUA-017 | Histórico imutável | Alterar ou apagar é recusado |
| CT-QUA-018 | Outra empresa | Nada aparece; não decide |
| CT-QUA-019 | Qualificação a vencer e vencida | Aviso atenção e crítico na Central |
| CT-QUA-020 | Exportar | Registro de emissão (X) |

## 13. Conclusão da análise

### O que fazer com as telas e tabelas do legado

| Legado | Destino no iLabs |
|---|---|
| Avaliação do Fornecedor ×3 (Estoque, CQ, GQ; protótipos na GQ e CQ) | **Uma só tela** na Qualidade |
| Avaliação por entrega com 34 perguntas e soma | **Adiado** (Onda 5): desempenho por entrega |
| Coluna "Qualificado" da lista | **Sai:** a situação vem da decisão assinada |

### Decisões e pendências

| Código | Pergunta | Recomendação | Alternativa |
|---|---|---|---|
| **D-QUA-01** | A qualificação é do **vínculo material + fornecedor/fabricante** (e não só do fornecedor)? | **Sim.** Um fornecedor pode ser bom para um material e não para outro (fluxo 2). | Qualificar a empresa inteira (mais simples, menos seguro) |
| **D-QUA-02** | A decisão exige **assinatura eletrônica já existente** (aprovador ou reprovador) feita nos últimos 10 minutos sobre o registro, e **quem avaliou não decide**? | **Sim.** Usa a peça pronta e a segregação. | Decisão sem assinatura (contraria o roadmap) |
| **D-QUA-03** | O fornecedor **condicional** pode fornecer, com as restrições visíveis, conforme o parâmetro `aceita_fornecedor_condicional` (padrão sim)? | **Sim.** A empresa escolhe o rigor na implantação. | Condicional nunca fornece |
| **D-QUA-04** | Só materiais que **exigem análise** (`exige_analise`) exigem fornecedor qualificado? | **Sim.** O fluxo 1 diz que todo material de quarentena exige; material sem análise ficaria fora. | Todo material exige |
| **D-QUA-05** | Validade padrão de 24 meses e aviso 60 dias antes, como **parâmetros** (confirmados na implantação)? | **Sim.** Padrão proposto, sem consultar área (regra do projeto). | Prazos fixos no código (proibido: regra no código) |
| **D-QUA-06** | Fica **fora** desta fatia o questionário com pontuação, a auditoria e o desempenho por entrega (Onda 5)? | **Sim.** A versão mínima já trava o recebimento. | Construir o questionário completo agora (adia a fatia 3) |

### Pronto para virar HU?

Não ainda: faltam as respostas D-QUA-01 a 06. Com elas: (1) migração 34 (tabela de qualificações, histórico, funções avaliar/decidir, "pode fornecer?", parâmetros e tipo de aviso) e testes; (2) tela Qualificação de fornecedor; (3) registro e "Autorizo aplicar".

## 14. Pontos de atenção

### O que a norma espera destas telas

- **RDC 658/2022:** insumos só de fornecedores qualificados, com a qualificação mantida e revista.
- **Guia 33/2020:** decisões críticas com assinatura eletrônica, segregação de funções e registro imutável.

### Achados desta análise

| # | Achado |
|---|---|
| A-01 | A assinatura eletrônica (`ilab.assinar_registro`) e a segregação por "quem elaborou" **já existem**; o que faltava era a tela de uso (não é mais a pendência da Onda 0 que a proposta citou) |
| A-02 | A tabela `materiais_fornecedores` já existe e é o lugar certo da qualificação |
| A-03 | O recebimento (fatia 3) vai chamar a pergunta "pode fornecer?"; sem esta fatia ele não teria o que consultar |
| A-04 | Fabricante também se qualifica (papel no vínculo), a validar na implantação se exige qualificação própria |
