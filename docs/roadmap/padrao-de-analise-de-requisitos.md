# Padrão de análise de requisitos

> **Atualização de 24/12/2026: o modelo visual é o documento de análise da equipe** (`LabMedSys - Módulo Principal`: capa, histórico de revisão e envolvidos, acrônimos, seções numeradas em caixa cinza, tabelas "Campos" com Nome, Descrição, Tipo e Obrigatório, rodapé). Os documentos de análise do iLabs seguem a **ordem das seções desse modelo** (Acrônimos, Visão geral, Resumo, Fluxo, Telas e campos, Requisitos funcionais, Regras de negócio, Governança e segurança, Mensagens, Rastreabilidade e auditoria, Riscos operacionais, Casos de teste, Conclusão da análise, Pontos de atenção) e **acrescentam** o que o modelo não tem: códigos `RF/RN/RNF/CT/D`, cenários de estresse, decisões e "pronto para virar HU". O Word sai do modelo da equipe por `requisitos-word/preparar_fonte.py` mais o gerador do repositório do legado.

> **Em uma frase:** o jeito único de escrever a análise de requisitos de cada fluxo do iLabs, para que todo documento tenha as mesmas partes, os mesmos códigos e o mesmo critério de "pronto para virar HU".
>
> **Exemplo do dia a dia (ilustrativo):** em vez de "o sistema deve validar o CNPJ", o documento diz **quem** informa, **o que** é conferido, **onde** a conferência mora (no banco), **qual mensagem** aparece e **qual teste** prova que funciona. Quem escreve a HU copia isso sem inventar nada.
>
> **Por que importa:** a IN 134/2022 (art. 20) pede requisitos rastreáveis durante todo o ciclo de vida do sistema, e o projeto tem a regra "regra de negócio nunca no front". Sem um padrão, cada documento esconde as lacunas de um jeito diferente.

> **Rascunho de 24/12/2026.** Primeiro uso: [Requisitos do fluxo 1: da conta à empresa](requisitos-01-da-conta-a-empresa.md). O documento em branco para copiar é o [modelo](modelo-de-analise-de-requisitos.md).

## 1. Quando usar

Um documento por **fluxo desenhado**. O fluxo (imagem) vem antes; a análise de requisitos vem depois e o explica por escrito. Só depois da análise se escrevem as HU.

```
Fluxo (imagem)  →  Análise de requisitos  →  HU (histórias)  →  Teste
```

Os seis fluxos do conceito SaaS ficam assim:

| Código do documento | Fluxo | Imagem |
|---|---|---|
| AR-EMP-01 | Da conta à empresa | `saas-01` |
| AR-ACE-02 | Entrar | `saas-02` |
| AR-EMP-03 | Filial e convite | `saas-03` |
| AR-EMP-04 | Ciclo da empresa | `saas-04` |
| AR-EMP-05 | Modelo de dados (documento de apoio, não é fluxo) | `saas-05` |
| AR-PLA-06 | Ações manuais da plataforma | `saas-06` |

## 2. As partes de todo documento (nesta ordem)

| # | Parte | O que responde |
|---|---|---|
| — | **Resumo** (topo, sem número) | Em uma frase, exemplo do dia a dia e por que importa |
| 0 | **Ficha** | Código, versão, data, autor, situação, revisores, histórico |
| 1 | **Escopo** | O que está dentro, o que está fora, qual fluxo (imagem) |
| 2 | **Atores** | Quem faz o quê, incluindo o sistema e a plataforma |
| 3 | **Antes e depois** | Pré-condições e pós-condições do fluxo |
| 4 | **Fluxo principal e alternativos** | Passo a passo e cada desvio, com a resposta do sistema |
| 5 | **Requisitos funcionais** | O que o sistema deve fazer (`RF`) |
| 6 | **Regras de negócio** | Condições e limites exatos, com a mensagem (`RN`) |
| 7 | **Requisitos não funcionais** | Segurança, privacidade, acessibilidade, resiliência (`RNF`) |
| 8 | **Dados** | Cada campo: tipo, obrigatório, validação, quem preenche |
| 9 | **Mensagens** | O texto exato que a pessoa lê em cada recusa |
| 10 | **Auditoria** | O que fica registrado, de quem e quem pode ver |
| 11 | **Estresse** | Cenários que tentam quebrar o fluxo e qual requisito trata cada um |
| 12 | **Casos de teste** | Dado, quando, então, por requisito (`CT`) |
| 13 | **Rastreabilidade** | Requisito, origem, teste, HU |
| 14 | **Decisões e pendências** | Cada pergunta aberta, com recomendação (`D`) |
| 15 | **Pronto para virar HU?** | A lista de conferência da seção 7 deste padrão |

## 3. Códigos

Segue a convenção do projeto (`RF-`, `RNF-`, `RN-`, `CT-`) e acrescenta a sigla da **área**.

| Tipo | Formato | Exemplo | Regra |
|---|---|---|---|
| Requisito funcional | `RF-<ÁREA>-nnn` | `RF-EMP-012` | O que o sistema faz |
| Regra de negócio | `RN-<ÁREA>-nnn` | `RN-EMP-003` | Condição exata, limite, mensagem |
| Requisito não funcional | `RNF-<ÁREA>-nnn` | `RNF-EMP-002` | Como o sistema se comporta |
| Caso de teste | `CT-<ÁREA>-nnn` | `CT-EMP-007` | Prova de um RF, RN ou RNF |
| Decisão | `D-<ÁREA>-nn` | `D-EMP-03` | Pergunta aberta ou fechada |
| História (depois) | `HU-<ÁREA>-nnn` | `HU-EMP-004` | Vem da análise |

- **Áreas:** `EMP` (empresa, filial e assistente), `ACE` (acesso e login), `PLA` (plataforma). Outras vêm com os módulos (`EST`, `CQ`, `GQ`...).
- **Códigos nunca se reaproveitam.** Requisito que sai fica como "retirado", com a justificativa.
- **Área que já tem requisitos** continua a numeração dela. Em `ACE` já existem `RF-ACE-001` a `010` (pacote de validação do acesso); os novos começam em `011`.

## 4. Como escrever um requisito

1. **Uma frase, uma coisa verificável.** "O sistema deve recusar CNPJ com dígitos verificadores errados." Se a frase tem "e" ligando duas obrigações, são dois requisitos.
2. **Sujeito claro:** "O sistema deve…", "O banco deve…", "A pessoa pode…".
3. **Nada de palavra solta:** "rápido", "amigável", "seguro" só valem com número ou critério ("em até 5 segundos", "WCAG AA").
4. **Sem a solução dentro.** Diz o que, não como (nada de nome de tabela na frase do requisito; isso vai em "Dados").
5. **Onde mora a regra** é sempre dito: **banco**, **função de servidor** ou **tela só apresenta**. Regra que só existe na tela é defeito (regra permanente do projeto).
6. **Todo requisito tem ao menos um caso de teste**, e todo caso de teste aponta para um requisito. Se não dá para testar, não está bem escrito.
7. **Toda recusa tem mensagem escrita** na parte 9, em português claro, sem revelar mais do que a pessoa pode saber.
8. **Toda origem é citada:** norma (RDC 658/2022, Guia 33/2020, IN 134/2022), achado do legado (`SEG-PRI-07`, `DV-...`), decisão do responsável (com a data) ou "Novo".

## 5. Vocabulário das colunas

**Prioridade**

| Valor | Significa |
|---|---|
| **Essencial** | Sem isso o fluxo não funciona ou fere a norma |
| **Importante** | O fluxo funciona, mas fica fraco ou arriscado |
| **Desejável** | Melhora a experiência; pode esperar |

**Hoje** (o que existe no iLabs agora)

| Valor | Significa |
|---|---|
| **Existe** | Pronto e conferido no código ou no banco |
| **Parcial** | Existe, mas falta parte (dito na nota) |
| **Novo** | Não existe |

**Decisão** (a situação do requisito)

| Valor | Significa |
|---|---|
| **Decidido** | O responsável decidiu (data na origem) |
| **Proposto** | Recomendação minha, **a confirmar** |
| **Pendente** | Falta informação para propor |

**Onde mora:** `banco`, `servidor` (função de servidor), `tela` (só apresenta, coleta e formata).

## 6. Os dois cuidados fixos

- **O que o código mostra × o que é inferência.** O que foi lido no código ou conferido no banco vai como fato, com o arquivo. O que é dedução vai como "Proposto" ou "Pendente". Na dúvida, é pendência, nunca fato.
- **Defeito de desenho que a análise descobre** (por exemplo, uma regra que hoje só existe na tela) entra no documento como **RF novo corrigido**, citando de onde veio.

## 7. Quando o documento está "pronto para virar HU"

Marcar tudo antes de escrever a primeira HU:

- [ ] Todo requisito tem origem, prioridade, "Hoje", "Decisão" e "Onde mora".
- [ ] Todo requisito tem ao menos um caso de teste, e todo caso aponta para um requisito.
- [ ] Todo fluxo alternativo da parte 4 tem requisito ou regra e mensagem escrita.
- [ ] Toda recusa tem mensagem na parte 9.
- [ ] Todo cenário da parte 11 tem requisito que o trata (ou decisão aberta).
- [ ] Nenhum requisito Essencial está "Pendente".
- [ ] A parte 14 lista toda pergunta aberta, com recomendação.
- [ ] O responsável revisou e a situação na ficha é "Validado".

## 8. Como as HU nascem do documento

Cada HU cita os `RF`, `RN` e `CT` de que vem. A HU **não cria regra nova**: se faltar regra, volta-se ao documento e acrescenta-se lá primeiro. Um `RF` pode virar uma ou mais HU; uma HU pode juntar poucos `RF` da mesma tela. A coluna "HU" da rastreabilidade (parte 13) é preenchida quando as HU existirem.

## 9. Onde ficam os arquivos

Em `docs/roadmap/`: `requisitos-<nn>-<nome-do-fluxo>.md` (fonte), com a versão em Word ao lado. A imagem do fluxo fica em `docs/roadmap/diagramas/`. Cada documento é uma página do portal, no grupo "Para começar".
