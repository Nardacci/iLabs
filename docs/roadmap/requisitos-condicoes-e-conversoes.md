# Requisitos das telas Condições de armazenagem e Conversão de unidades (AR-CS-01)

> **Em uma frase:** o que o iLabs precisa fazer para que a empresa defina **em que condições cada material deve ser guardado** (temperatura, umidade, luz) e **como uma unidade de medida se converte em outra**, uma vez só, para todos os módulos.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a lactose deve ficar entre 15 e 30 °C, com umidade até 60%. Hoje o Material guarda isso como um texto digitado à mão, que cada pessoa escreve de um jeito ("ambiente", "Amb.", "15-30C"). Já a Rita recebe 2 caixas de frascos e o sistema precisa saber que cada caixa tem 12 frascos para dar entrada de 24 unidades no estoque.
>
> **Por que importa:** a RDC 658/2022 pede que o material seja armazenado nas condições definidas e que isso seja verificável. Um texto livre não permite conferir se o almoxarifado (refrigerado, climatizado) atende à condição do material, nem avisar quando o ambiente sair da faixa. E conversão de unidade feita "de cabeça" é erro de quantidade em estoque e em fórmula.

> **Rascunho de 26/12/2026, terceiro documento feito pelo [Padrão de análise de requisitos](padrao-de-analise-de-requisitos.md).** Cobre as duas telas porque são cadastros simples e se encontram no Material. O que vem do código ou do banco está como **Existe** ou **Parcial**; o que é recomendação minha está como **Proposto** e **precisa da sua confirmação** (seção 13). Nada foi construído nem aplicado. Palavras que não conhece estão no [Glossário](glossario.md).

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-CS-01 |
| Telas | Condições de armazenagem · Conversão de unidades (menu "Tabelas Compartilhadas") |
| Versão | 0.1 |
| Data | 26/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovado (D-CS-01 a 06, 27/12/2026); migração 28 e telas feitas, aguardam aplicação no Supabase |
| Origem do pedido | Responsável, 26/12/2026: "Pode seguir" (próximos da Onda 1) |

**Histórico de revisões**

| Versão | Data | Quem | O que mudou |
|---|---|---|---|
| 0.1 | 26/12/2026 | Claude | Primeira versão |

## 1. Acrônimos e abreviações

No Word, esta seção é a tabela de siglas do modelo da equipe. Para termos de uso corrente, veja o [Glossário](glossario.md).

## 2. Visão geral

**Condições de armazenagem** é a lista das condições em que um material pode ser guardado (por exemplo "Ambiente controlado 15 a 30 °C", "Refrigerado 2 a 8 °C", "Proteger da luz"). **Conversão de unidades** diz quantas unidades de destino cabem em uma de origem (1 kg = 1000 g; 1 caixa = 12 frascos). As duas são **dados mestres**: o Material, o Recebimento, o Estoque e a Produção só escolhem e usam; não alteram.

### Escopo

**Dentro:** lista com busca, inclusão, alteração com motivo, inativação e reativação com motivo, histórico, impressão e exportação; faixa de temperatura e de umidade e proteção da luz na condição; fator de conversão entre duas unidades, geral ou específico de um material; função do banco que **faz a conta** da conversão.

**Fora (outras telas ou decisões):** SJB, nível de segurança e tipo de armazenagem (o significado depende da decisão D12, ainda aberta); o local físico onde cada condição é cumprida (Almoxarifados e endereços, mesma onda); o monitoramento de temperatura do ambiente (Água e ambiente, onda posterior); a movimentação de estoque que usa a conversão (Onda 2).

### Atores

| Ator | Quem é | O que faz nestas telas |
|---|---|---|
| Quem cadastra | Pessoa com `cadastros.condicoes_armazenagem` ou `cadastros.conversoes_unidade` com permissão de incluir e alterar | Cria e altera |
| Quem consulta | Pessoa com permissão só de consulta | Lê, pesquisa, imprime |
| Administrador | Titular da empresa | Concede as permissões |
| Outros módulos | Material, Estoque, CQ, Produção | Escolhem a condição; pedem a conversão ao banco; não alteram |

### Antes e depois

| | Condição de armazenagem | Conversão de unidade |
|---|---|---|
| **Antes (legado)** | Cadastro simples com texto (temperatura, umidade, luz); o item apontava para ele (opcional). | Cadastro simples; cada módulo fazia a conta no próprio código. |
| **No iLabs hoje** | **Parcial:** o Material tem só um texto livre de até 120 caracteres (`condicao_armazenagem`). Não há cadastro. | **Não existe** (só a unidade de medida e a grandeza dela). |
| **Depois (iLabs)** | Cadastro próprio com faixas conferidas; o Material escolhe da lista; só inativa, com motivo; trilha imutável. | Fator conferido; conversão **feita pelo banco**, com a inversa automática; só inativa, com motivo. |
| **Se falhar** | Nada é gravado e a pessoa vê o motivo em linguagem simples. | Idem. |

## 3. Resumo

As duas telas seguem o **cadastro por metadados** do iLabs (lista, formulário, motivo, histórico, impressão), sem formulário próprio, como Unidades de medida. O trabalho de verdade está no banco: a condição passa a ser um cadastro ligado ao Material, e a conversão ganha uma **função de cálculo** que ninguém precisa repetir em outro módulo.

Situação de hoje, requisito por requisito (14 requisitos funcionais): **4 já existem** (trilha, situação de três valores, motivo, regra de empresa), **1 existe em parte** (o texto livre de condição no Material) e **9 são novos** (as duas tabelas, as duas telas, a função de conversão, o vínculo do Material).

## 4. Fluxo das telas

### Fluxo principal (as duas telas)

1. A pessoa abre a tela no menu "Tabelas Compartilhadas" e vê a lista.
2. Pesquisa por nome ou código; filtra por situação.
3. **Incluir:** preenche os campos e salva. O banco confere e grava; o código é gerado.
4. **Alterar:** muda os campos; o sistema mostra o que mudou e pede o motivo (mínimo 5 caracteres); o banco grava e registra o antes e o depois.
5. **Inativar:** informa o motivo; o sistema mostra onde o registro é usado (materiais que usam a condição; conversões que usam a unidade) antes de confirmar.

### Fluxos alternativos e de exceção

| Situação | O que acontece |
|---|---|
| Temperatura mínima maior que a máxima | O banco recusa: "A temperatura mínima não pode ser maior que a máxima." |
| Conversão entre unidades de grandezas diferentes **sem** material | Recusada (massa não vira volume sem a densidade do material). |
| Mesma conversão já cadastrada | Recusada, dizendo qual é a existente. |
| Inativar condição usada por material ativo | Permitido só com motivo; o material continua com a condição, e a tela do Material avisa que ela está inativa. |
| Alterar o fator de uma conversão já usada | Permitido com motivo; o que já foi movimentado **não muda** (a movimentação guarda o fator usado, regra da Onda 2). |

## 5. Telas e campos

### Condições de armazenagem

| Campo | Obrigatório | Regra |
|---|---|---|
| Código | gerado | `CA-0001`, sequencial por empresa, não muda |
| Nome | sim | Até 120 caracteres, único por empresa (sem diferenciar maiúsculas) |
| Temperatura mínima (°C) | não | De −80 a 60 |
| Temperatura máxima (°C) | não | De −80 a 60; não menor que a mínima |
| Umidade relativa máxima (%) | não | De 0 a 100 |
| Proteger da luz | sim (padrão não) | Sim ou não |
| Observações | não | Até 300 caracteres |
| Situação | sistema | Ativo, inativo, excluído |

### Conversão de unidades

| Campo | Obrigatório | Regra |
|---|---|---|
| Unidade de origem | sim | Escolhida do cadastro de unidades (ativas) |
| Unidade de destino | sim | Diferente da origem |
| Fator | sim | Maior que zero, até 6 casas decimais: 1 origem = fator destino |
| Material | não | Vazio = conversão **geral** (mesma grandeza). Preenchido = só para aquele material (pode cruzar grandeza, por exemplo litro para quilo pela densidade) |
| Observações | não | Até 300 caracteres |
| Situação | sistema | Ativo, inativo, excluído |

## 6. Requisitos funcionais

| Código | Requisito | Hoje |
|---|---|---|
| RF-CS-001 | Cadastro de condições de armazenagem por empresa, com RLS | Novo |
| RF-CS-002 | Código gerado e imutável (`CA-0001`) | Novo |
| RF-CS-003 | Faixa de temperatura e umidade conferidas pelo banco | Novo |
| RF-CS-004 | O Material escolhe a condição da lista (troca o texto livre) | Parcial |
| RF-CS-005 | Tela de lista, busca, filtro e formulário de condições | Novo |
| RF-CS-006 | Cadastro de conversões entre unidades, por empresa, com RLS | Novo |
| RF-CS-007 | Fator maior que zero; origem diferente do destino | Novo |
| RF-CS-008 | Conversão geral só entre unidades da mesma grandeza | Novo |
| RF-CS-009 | Conversão específica de um material (pode cruzar grandeza) | Novo |
| RF-CS-010 | Função do banco que converte uma quantidade, usando a inversa se só a direta existir | Novo |
| RF-CS-011 | Tela de lista, busca e formulário de conversões | Novo |
| RF-CS-012 | Inativação e reativação com motivo e aviso de uso, sem exclusão física | Existe (genérico) |
| RF-CS-013 | Histórico, antes e depois, imutável | Existe (gatilho) |
| RF-CS-014 | Impressão e exportação com permissão, registradas | Existe (genérico), exportação nova |

## 7. Regras de negócio

| Código | Regra |
|---|---|
| RN-CS-001 | Nome da condição único por empresa (sem diferenciar maiúsculas) |
| RN-CS-002 | Temperatura mínima não maior que a máxima |
| RN-CS-003 | Uma conversão ativa por par (origem, destino, material). A inversa é calculada, não cadastrada (cadastrar a inversa de uma existente é recusado) |
| RN-CS-004 | Conversão geral exige a mesma grandeza nas duas unidades |
| RN-CS-005 | A conversão arredonda o resultado em 6 casas decimais (regra do banco, igual para todos os módulos) |
| RN-CS-006 | Sem conversão cadastrada, o banco **recusa** a conta; nunca assume fator 1 |
| RN-CS-007 | Condição ou conversão em uso não se exclui; inativa-se com motivo |
| RN-CS-008 | Alterar fator ou faixa exige motivo, e a alteração fica no histórico |

## 8. Governança e segurança

### Requisitos não funcionais

| Código | Requisito |
|---|---|
| RNF-CS-001 | Toda regra acima é conferida **no banco**, em toda gravação; a tela só avisa |
| RNF-CS-002 | Isolamento por empresa (RLS) e permissão por função do catálogo |
| RNF-CS-003 | Sem exclusão física; histórico não se apaga |
| RNF-CS-004 | Tela com acessibilidade WCAG AA e teclado |
| RNF-CS-005 | A função de conversão não expõe dados de outra empresa |

## 9. Mensagens do sistema

| Código | Mensagem |
|---|---|
| M-01 | A temperatura mínima não pode ser maior que a máxima. |
| M-02 | Já existe uma condição com este nome: {nome}. |
| M-03 | A umidade deve ficar entre 0 e 100%. |
| M-04 | Escolha unidades diferentes para a origem e o destino. |
| M-05 | Sem o material, só é possível converter unidades da mesma grandeza. |
| M-06 | Já existe uma conversão entre estas unidades (a inversa é calculada sozinha). |
| M-07 | O fator deve ser maior que zero. |
| M-08 | Não há conversão cadastrada de {origem} para {destino}. Cadastre antes de usar. |

## 10. Rastreabilidade e auditoria

Auditoria por gatilho (antes e depois, quem, quando, motivo), imutável, como nos demais cadastros. Impressão e exportação registradas (ação "X"). A conversão usada numa movimentação será gravada **com o fator do momento** na Onda 2 (Recebimento), para que mudar o fator depois não reescreva o passado.

## 11. Riscos operacionais (estresse)

| # | Cenário | O que o sistema faz |
|---|---|---|
| E1 | Duas pessoas cadastram a mesma condição ao mesmo tempo | O índice único recusa a segunda |
| E2 | Alguém cadastra 1 kg = 1000 g e depois 1 g = 0,001 kg | Recusado: a inversa é calculada (RN-CS-003) |
| E3 | Fator absurdo (1 kg = 0,000001 g) | Aceito se for positivo: é decisão de quem cadastra; o motivo e o histórico deixam rastro. Limite de sanidade: ver D-CS-06 |
| E4 | Conversão massa para volume sem material | Recusada (M-05) |
| E5 | Fator alterado depois de lotes movimentados | O histórico mostra; o passado não muda |
| E6 | Pessoa de outra empresa pede a conversão | O banco devolve vazio/recusa (RLS) |
| E7 | Condição inativada com materiais ativos | Exige motivo; o Material avisa |
| E8 | Alterar um item de condição sem motivo | Recusado pelo banco |

## 12. Casos de teste

| Código | O que testar | Resultado esperado |
|---|---|---|
| CT-CS-001 | Incluir condição só com nome | Grava; código CA-0001 |
| CT-CS-002 | Temperatura mínima 30 e máxima 15 | Recusa (M-01) |
| CT-CS-003 | Nome repetido com maiúscula diferente | Recusa (M-02) |
| CT-CS-004 | Alterar sem motivo / com motivo | Recusa / grava com antes e depois |
| CT-CS-005 | Inativar condição usada por material | Pede motivo e mostra o uso |
| CT-CS-006 | Material escolhe condição da lista | Grava o vínculo; texto antigo migrado |
| CT-CS-007 | Conversão kg para g, fator 1000 | Grava |
| CT-CS-008 | Cadastrar g para kg depois | Recusa (M-06) |
| CT-CS-009 | Converter 2 kg em g / 500 g em kg | 2000 / 0,5 |
| CT-CS-010 | Converter litro em quilo sem material | Recusa (M-05) |
| CT-CS-011 | Converter litro em quilo com material e densidade | Aceita e calcula |
| CT-CS-012 | Converter sem conversão cadastrada | Recusa (M-08), nunca fator 1 |
| CT-CS-013 | Fator zero ou negativo | Recusa (M-07) |
| CT-CS-014 | Usuário só de consulta tenta incluir | Recusa por permissão |
| CT-CS-015 | Empresa B tenta ler dados da A | Nada aparece |
| CT-CS-016 | Exportar e imprimir | Arquivo gerado e registro na auditoria |

## 13. Conclusão da análise

### Decisões e pendências

| Código | Pergunta | Recomendação | Alternativa |
|---|---|---|---|
| **D-CS-01** | A condição de armazenagem vira cadastro próprio, e o Material escolhe da lista (os textos que já existem são migrados como condições)? | **Sim.** Permite conferir e comparar com o local de armazenagem. | Manter texto livre no Material (sem conferência). |
| **D-CS-02** | A condição guarda temperatura mínima e máxima, umidade máxima e proteção da luz? | **Sim**, todos opcionais, com a faixa conferida pelo banco. | Só nome e observações. |
| **D-CS-03** | SJB, nível de segurança e tipo de armazenagem ficam fora desta tela até a decisão D12? | **Sim**, fora. | Incluir agora com texto livre. |
| **D-CS-04** | Conversão geral (mesma grandeza) e específica do material (pode cruzar grandeza, ex.: densidade)? | **Sim**, na mesma tabela, com o material opcional. | Só geral. |
| **D-CS-05** | A inversa é calculada pelo banco (não se cadastra a volta) e, sem conversão cadastrada, o banco recusa? | **Sim.** Evita fatores incoerentes e fator 1 escondido. | Cadastrar as duas direções à mão. |
| **D-CS-06** | Há limite de sanidade para o fator (por exemplo, entre 0,000001 e 1.000.000)? | **Sim**, para pegar erro de digitação; fora do limite o banco recusa e explica. | Sem limite. |

Dependem de decisão externa a estas telas: **D12** (SJB e nível de segurança).

### Pronto para virar HU?

Não ainda: faltam as respostas D-CS-01 a 06. Com elas, o trabalho cabe em duas fatias pequenas: (1) condições e o vínculo no Material; (2) conversões e a função de cálculo.

## 14. Pontos de atenção

### O que a norma espera destas telas

A RDC 658/2022 pede que os materiais sejam armazenados em condições definidas e conferíveis, e que a rastreabilidade das quantidades seja mantida. Isso é **Proposto** como leitura de negócio; a confirmação do artigo exato fica com a Qualidade.

### Achados desta análise

- O Material hoje guarda a condição como texto livre de 120 caracteres (migração 24), sem cadastro nem conferência.
- Não existe tabela de conversão de unidade; o legado repetia a conta em cada módulo (`cadastros-globais.csv`: "conversão de unidade não existe no iLabs").
- A grandeza da unidade de medida (massa, volume, unidade, comprimento, tempo) já existe e serve de base para a regra RN-CS-004.
