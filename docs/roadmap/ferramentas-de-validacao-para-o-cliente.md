# Ferramentas para o cliente avaliar e validar o iLabs

> **Em uma frase:** a norma manda a **empresa que usa o sistema** provar que ele funciona e continua funcionando; este estudo desenha o que o iLabs entrega ao cliente para isso: **documentos, planilhas e telas**, com **indicadores** que medem a avaliação.
>
> **Exemplo do dia a dia (ilustrativo, os números são inventados):** a Qualidade do cliente abre a tela de testes, executa o roteiro "aprovador não aprova o próprio registro", anexa a captura da recusa e assina. No painel, o requisito passa de "sem prova" para "provado na versão 1.4".
>
> **Por que importa:** a IN 134/2022 (arts. 20 a 23 e 35) exige requisitos rastreáveis, evidência de teste e reavaliação periódica. Sem ferramenta, cada cliente monta isso à mão, em planilhas soltas, e **não prova** nada numa inspeção.

**Análise de 09/12/2026. Rascunho para validação do responsável.** Pedido do responsável: escrever o estudo das ferramentas para os clientes darem a avaliação (feedback) do software, em **documento, planilha ou telas no portal (cadastro, consulta, alteração)**, e **com ferramentas para medir** essas avaliações. Base normativa: a [IN 134/2022](in-134-2022-sistemas-computadorizados.md), principalmente os arts. 5, 9, 11 a 14, 15 a 24, 34, 35 e 40.

## 1. Como foi feito, e limites
- Parti da análise artigo por artigo da IN 134/2022 e do que o iLabs já tem (assinatura, trilha de auditoria, separação de funções, testes do banco).
- Conferi que o arquivo de testes de acesso (`banco/testes/testes_login_seguranca.mjs`) **já etiqueta os testes pelos requisitos RF-ACE-001 a 010**. Isso mostra que a rastreabilidade pode **nascer dos testes que já existem**.
- **Nada aqui foi construído nem testado.** Nomes de tabelas e telas são **propostas**. As metas dos indicadores são **padrões propostos**, para a empresa confirmar.
- **O que a ferramenta não faz:** não declara o sistema "validado". Ela organiza a validação e guarda a prova; **quem assina que o sistema está apto é a empresa**.

## 2. Quem faz o quê
A norma divide a responsabilidade (arts. 11 a 14, 21 e 22): o **fornecedor** (nós) entrega e responde pela qualidade do desenvolvimento; o **usuário** (a empresa) avalia o fornecedor, valida para o seu uso e mantém a validação.

| Etapa | O iLabs entrega | O cliente faz | Artigos |
|---|---|---|---|
| Requisitos | Catálogo com origem na norma e versão | Confirma os que valem para ele e acrescenta os dele | 20 |
| Risco | Modelo de avaliação (probabilidade × gravidade), com padrão | Ajusta a escala e decide a extensão da validação | 8, 9 |
| Fornecedor | Respostas e evidências sobre o nosso processo | Avalia por risco, registra e decide se pede auditoria | 11 a 14, 21 |
| Testes | Roteiros executáveis, com limites e erros | Executa no ambiente dele, anexa evidência, assina | 22, 23 |
| Mudanças | O que mudou em cada versão e quais testes repetir | Decide o que reexecutar antes de usar a versão | 34 |
| Operação | Registro de incidentes e relatórios | Registra, avalia e revisa periodicamente | 33, 35, 40 |

## 3. Três canais, uma só verdade
O mesmo conteúdo sai em três formas. **A fonte única é o portal** (as telas); documento e planilha são **geradas dele**, para não haver duas versões diferentes.

| Canal | Para quê | Limite |
|---|---|---|
| **Portal (telas)** | Trabalho do dia a dia: cadastrar, executar teste, assinar, acompanhar o painel | É o único onde a regra é conferida pelo banco |
| **Planilha (Excel)** | Quem precisa olhar, filtrar ou levar a prova para uma inspeção ou auditoria externa | **Exportação**: edição fora do portal não vale como registro |
| **Documento (Word ou PDF)** | Relatórios formais para assinar e arquivar (plano, relatório de testes, relatório de validação) | Gerado com o [cabeçalho e rodapé padrão](modelos-de-relatorio/padrao-cabecalho-rodape.md) e número de emissão |

**Para começar sem esperar as telas** (fase 0): entregar o **pacote estático**, ou seja, a planilha e os documentos preenchidos por nós com o que já existe. Quando as telas existirem, o pacote passa a ser gerado delas. Se um cliente quiser **preencher offline** a planilha de execução, a **importação** precisa ser regra do banco (valida versão, executor e assinatura); fica como decisão (seção 9).

## 4. A planilha: abas e colunas

| Aba | Colunas principais |
|---|---|
| **Requisitos** | Código (RF-...), descrição, módulo, origem (norma e artigo), risco, versão em que entrou, situação (vigente, substituído) |
| **Testes** | Código, requisito(s) que prova, **tipo** (caminho normal, **limite de parâmetro**, **limite de dado**, **tratamento de erro**, segurança), procedimento, resultado esperado, automático (sim ou não), prazo de reexecução |
| **Execuções** | Código, teste, **versão do sistema**, ambiente, executor, data e hora, resultado (passou, falhou, bloqueado), evidência (anexo), incidente aberto, aprovador |
| **Rastreabilidade** | Matriz requisito × teste × última execução (gerada) |
| **Riscos** | Processo, risco, probabilidade, gravidade, índice, controle, requisito que o trata, risco residual |
| **Fornecedor** | Pergunta, resposta do fornecedor, evidência, avaliação do cliente, risco, decisão |
| **Versões** | Versão, data, o que mudou, requisitos afetados, **testes a repetir** |
| **Incidentes** | Data, descrição, gravidade, causa, ação, situação |
| **Painel** | Os indicadores da seção 7, calculados |

## 5. Os documentos

| Documento | O que contém | Quem preenche | Artigos |
|---|---|---|---|
| Plano de validação | Escopo, estratégia por risco, critérios de aceite, papéis | Cliente (modelo nosso) | 15, 16 |
| Especificação dos requisitos do usuário | Requisitos confirmados, rastreáveis | Cliente, a partir do catálogo | 20 |
| Avaliação de risco | Riscos do processo e do sistema, com a escala da empresa | Cliente | 8, 9 |
| Avaliação do fornecedor | Questionário respondido por nós e avaliação do cliente | Os dois | 11 a 14, 21 |
| Relatório de testes | Execuções, evidências, limites e erros cobertos, desvios | Gerado das execuções | 22, 23 |
| Relatório de validação | Conclusão e assinaturas (quem declara o sistema apto para uso) | Cliente | 15, 22 |
| Modelos de procedimento | Controle de mudança, revisão periódica, contingência | Cliente (modelo nosso) | 34, 35, 44 |

## 6. O portal: telas e regras no banco

### 6.1 Telas (cadastro, consulta, alteração)
1. **Requisitos:** lista com filtro por módulo e risco; confirmar ou acrescentar; nada se apaga, **inativa-se**.
2. **Roteiros de teste:** caso e seus passos; um caso editado **vira versão nova**.
3. **Executar teste:** passo a passo, marcando passou ou falhou, anexando evidência; ao fim, **assinatura eletrônica**.
4. **Rastreabilidade:** matriz com cores (provado, sem prova, vencido, falhou).
5. **Riscos:** matriz com escala da empresa.
6. **Avaliação do fornecedor:** perguntas, respostas e decisão.
7. **Versões e mudanças:** o que mudou e o que reexecutar.
8. **Incidentes e avaliação periódica:** registro e revisão.
9. **Painel e relatórios:** indicadores e exportação (planilha e documento).

### 6.2 Entidades propostas (nomes provisórios)
`requisitos`, `casos_de_teste` (com versão), `passos_do_teste`, `execucoes_de_teste`, `resultados_de_passo`, `evidencias` (arquivo guardado com resumo SHA-256, na linha do [GED](fluxo-12c-ged-arquivos-e-integridade.md)), `riscos_do_sistema`, `avaliacoes_de_fornecedor`, `versoes_do_sistema`, `incidentes_do_sistema`, `revisoes_periodicas`.

### 6.3 Regras que o banco confere (proposta)
1. **Execução assinada não se altera nem se apaga**; corrigir é nova execução.
2. **Quem executa não aprova** o próprio resultado.
3. A **versão do sistema** é gravada pelo servidor, nunca digitada.
4. Execução com **passo falho** não é aprovada sem **incidente ligado**.
5. **Requisito vigente sem teste** aparece como pendência, e não some do painel.
6. Teste **vencido** (passou do prazo da reexecução) conta como "sem prova".
7. **Mudar um caso de teste** invalida as execuções antigas do caso anterior para a nova versão do sistema.
8. A evidência guarda **resumo SHA-256**; divergência na consulta gera alerta.
9. **Nenhuma exclusão física**; tudo na trilha de auditoria que já existe.

## 7. Como medir a avaliação
Cada indicador tem **fórmula** e **meta proposta**; a empresa ajusta as metas, **não a fórmula**.

| Indicador | Fórmula | Meta proposta |
|---|---|---|
| **Cobertura de requisitos** | requisitos vigentes com ao menos um teste ÷ requisitos vigentes | 100% nos de risco alto; 90% nos demais |
| **Cobertura de limites e erros** | requisitos com teste de limite de parâmetro, de dado **e** de erro ÷ requisitos que têm entrada de dados | 100% nos de risco alto |
| **Prova em vigor** | requisitos cuja última execução passou, na versão atual, dentro do prazo ÷ requisitos vigentes | 100% antes de usar uma versão nova |
| **Taxa de aprovação** | execuções que passaram ÷ execuções do período | acompanhar a tendência; queda dispara revisão |
| **Regressão** | testes que passavam na versão anterior e falharam na atual | 0 em risco alto |
| **Automação** | testes que o sistema roda sozinho ÷ testes | acompanhar |
| **Tempo de resposta a incidente** | média de dias entre abertura e causa raiz (críticos) | definido pela empresa |
| **Pendências de assinatura** | execuções concluídas sem assinatura de aprovação | 0 acima de 5 dias |
| **Risco residual** | maior índice dos riscos abertos depois dos controles | abaixo do limite da empresa |
| **Avaliação do usuário** | média da nota (1 a 5) dada por função e tela, mais o número de comentários classificados | acompanhar |

**Feedback do usuário:** em cada tela, um botão "avaliar esta função" com **nota**, **comentário** e **classificação** (defeito, melhoria ou dúvida). Defeito vira **incidente**; melhoria vira **requisito candidato**, para nós e para o cliente decidirem. O comentário nunca é apagado (trilha).

## 8. O que já existe e dá para reaproveitar
- **Etiquetas de requisito nos testes:** `testes_login_seguranca.mjs` tem os blocos **RF-ACE-001 a RF-ACE-010**. Conferido em 09/12/2026: **89 das 135 verificações** do arquivo ficam nesses blocos (3, 3, 4, 9, 16, 16, 6, 9, 10 e 13); as outras 46 tratam de temas sem requisito etiquetado (perfis, senha, política, imutabilidade). A fase 0 já foi gerada por script (seção 9).
- **O Material (migração 24)** tem **91 verificações**, mas **sem etiqueta de requisito**: precisa ser etiquetado.
- **Assinatura eletrônica, trilha de auditoria imutável, separação de funções, sem exclusão física:** servem de base direta às regras 1, 2 e 9 da seção 6.3.
- **Padrão de cabeçalho e rodapé dos relatórios:** serve ao relatório de testes e ao de validação.
- **Verificação automática a cada alteração (8 verificações):** é o ponto de partida do "teste automático" da seção 4.

## 9. Etapas propostas (sem datas)
| Fase | Entrega |
|---|---|
| **0 · Pacote estático** | **Planilha do Acesso e assinatura gerada em 09/12/2026** (`pacote-validacao/pacote-acesso-e-assinatura.xlsx`, por `gerar_pacote.py`): 10 requisitos, 89 verificações ligadas a eles, abas de execução, riscos, fornecedor, versões, incidentes e painel. Faltam os documentos Word |
| **1 · Núcleo no portal** | Telas de requisitos, roteiros, execução com assinatura e rastreabilidade, e o banco das regras 1 a 9 |
| **2 · Risco, fornecedor e versões** | Telas 5 a 7 e relatórios formais |
| **3 · Medição e feedback** | Painel, indicadores e o botão "avaliar esta função" |
| **4 · Operação** | Incidentes e avaliação periódica |

## 10. Decisões para o responsável
1. **Fonte única no portal, com planilha e documento gerados dele** (recomendado), ou planilhas independentes?
2. Se o cliente puder **preencher a planilha offline**, a importação entra na fase 1 ou fica de fora?
3. **Perfil novo** "Validador" (executa teste mas não altera cadastro) ou usar os perfis atuais?
4. **Ambiente de execução:** o cliente executa os roteiros no ambiente real com dados marcados, ou num ambiente de validação separado por empresa? (O art. 23 §2 pede avaliar a adequação do ambiente de teste.)
5. **Escala de risco** padrão: 5 × 5 (a da apostila de GQ) como padrão da empresa?
6. **Avaliação do usuário:** por tela e função (proposto) ou uma avaliação geral?
7. **Fase 0 agora:** começo pelo pacote estático do Acesso e assinatura (RF-ACE-001 a 010), que já tem testes etiquetados?
