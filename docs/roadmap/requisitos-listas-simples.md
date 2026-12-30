# Requisitos das listas simples em estrutura única (AR-LST-01)

> **Em uma frase:** o que o iLabs precisa fazer para que as listas pequenas do Principal (escolaridade, tipo de funcionário, grau de contaminação, tipo de água, tipo de manutenção, especificação…) fiquem **numa estrutura só e numa tela só**, em vez de uma tabela e três telas por lista, com a conferência feita pelo banco.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Marta, da Qualidade, abre a tela **Listas**, escolhe “Grau de contaminação” e vê A, B, C e D com a descrição de cada um. Precisa de um grau novo: inclui. Um grau que já foi usado em ambientes não some: ela o **inativa**, e ele deixa de aparecer para novos cadastros, mas continua valendo nos antigos.
>
> **Por que importa:** o legado tem 87 listas de poucos campos (uma tabela e até três telas cada: lista, edição, relatório), repetidas entre módulos (tipo de função e especificação aparecem em três). Decisão do responsável (31/12/2026): estrutura única para listas realmente simples, no caminho da meta de **menos de 300 tabelas** ([diagnóstico](diagnostico-tabelas-e-cadastros-globais.md), [quadro do Principal](quadro-principal.md)). O legado também tem listas sem controle de repetição (`TBL_ESPECIFICACAO` e `TBL_BANCO` aceitam o mesmo texto duas vezes).

> **Versão 0.2 de 31/12/2026 (aprovada: D-LST-01 a 08).** Primeira fatia (P1) da implementação do Principal. Fontes: quadro do Principal; tabelas `TBL_ESCOLARIDADE`, `TBL_TIPO_FUNCIONARIO`, `TBL_GRAU_CONTAMINACAO`, `TBL_TIPO_AGUA`, `TBL_TIPO_MANUTENCAO_EQUIPAMENTO`, `TBL_ESPECIFICACAO`, `TBL_ESTADO_CIVIL` e `TBL_BANCO` do legado; migração das listas de referência do iLabs (países, UF, ocupações) e dos motivos já existentes.

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-LST-01 |
| Telas | Listas (uma tela, com seletor da lista) |
| Versão | 0.1 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovada em 31/12/2026 (D-LST-01 a 08); migração 42 pronta, aguardando autorização para aplicar |
| Origem do pedido | Responsável, 31/12/2026: “Pode seguir” (implementar o Principal antes do Estoque) |

## 1. Escopo e limites
- **Entra:** a estrutura única (catálogo de listas + valores por empresa), a tela **Listas**, os valores iniciais das listas do Principal e a ligação com o cadastro do profissional (escolaridade, tipo de funcionário e estado civil).
- **Não entra:** as listas que já existem como tabela própria no iLabs (motivos de entrada, motivos de saída de amostra, condições de armazenagem, classificações de material, funções profissionais): têm regras e telas em uso, ficam como estão (D-LST-03). Listas de referência públicas e fixas (países, UF, municípios, ocupações CBO, órgãos emissores, operadoras) também ficam: são iguais para todas as empresas.
- **Também não entra agora:** grau de contaminação, tipo de água e tipo de manutenção **existem como lista**, mas só ganham uso nas fatias P2 (ambientes e pontos de água) e P3 (bens). Banco não entra: nenhum módulo conhecido o usa (volta quando o primeiro uso aparecer).
- **Critério de “lista simples”:** só código e nome (e ordem e situação), **sem regra própria** (nada com prazo, bloqueio, cálculo ou comportamento). Lista com regra continua tabela própria.

## 2. Fluxo
Cadastrar valor → (usar em outros cadastros) → inativar se não for mais usado. Valor **nunca se exclui**. Valor inativo não aparece para novos cadastros e continua válido nos antigos.

## 3. Requisitos funcionais
| Código | Requisito |
|---|---|
| RF-LST-001 | Existe um **catálogo de listas** mantido pelo sistema (chave, nome, módulo de origem). Empresa não cria lista nova; cria **valores** nas listas do catálogo. |
| RF-LST-002 | Cada valor tem **código**, **nome**, **ordem** e **situação** (ativo ou inativo), por empresa. |
| RF-LST-003 | O código é **único dentro da lista e da empresa**, sem diferença entre maiúsculas e minúsculas e sem espaços nas pontas; o nome também não se repete na mesma lista (corrige a repetição aceita pelo legado). |
| RF-LST-004 | Incluir e alterar valor exigem a função `cadastros.listas`; alterar o **código** de um valor já usado é recusado (só o nome, a ordem e a situação mudam). |
| RF-LST-005 | Valor **nunca se exclui**; só se inativa, com motivo (mínimo 5 caracteres). |
| RF-LST-006 | Quem grava um cadastro que usa uma lista (profissional, ambiente, bem…) tem o valor **conferido pelo banco**: tem de existir, ser da lista certa, da mesma empresa e estar **ativo** (valor inativo só é aceito se já era o valor do registro). |
| RF-LST-007 | Gravação com versão de controle: duas pessoas alterando o mesmo valor ao mesmo tempo, só a primeira passa. |
| RF-LST-008 | A tela **Listas** mostra o seletor da lista, os valores (com filtro de situação), inclusão, alteração e inativação, e **exportação** registrada na auditoria. |
| RF-LST-009 | Alterações e inativações ficam na **trilha de auditoria** (quem, quando, antes e depois, motivo). |
| RF-LST-010 | No cadastro do **profissional** entram três campos opcionais: escolaridade e tipo de funcionário (valores das listas) e estado civil (opções fixas: solteiro, casado, união estável, separado, divorciado, viúvo, conferidas pelo banco). |
| RF-LST-011 | Os **valores iniciais** das listas do Principal (seção 5) são criados quando a empresa nasce e, para as empresas já existentes, por esta migração. São o **padrão proposto**: a empresa edita na implantação. |
| RF-LST-012 | Empresa A **não vê nem usa** valores da empresa B. |

## 4. Regras de negócio
| Código | Regra |
|---|---|
| RN-LST-001 | Lista com regra própria não entra na estrutura única (critério da seção 1). |
| RN-LST-002 | Código usado em algum cadastro não muda (preserva o histórico). |
| RN-LST-003 | Inativar não apaga o vínculo dos registros antigos. |
| RN-LST-004 | Toda conferência (existe, é da lista, é da empresa, está ativo) é feita no banco em toda gravação; a tela só mostra os valores ativos como conveniência. |

## 5. Dados e valores iniciais
- **Catálogo de listas** (sistema): escolaridade, tipo de funcionário, especificação, grau de contaminação, tipo de água, tipo de manutenção.
- **Valores por empresa** (código, nome, ordem, situação, versão de controle, quem e quando).
- **Padrão proposto** (a empresa confirma na implantação; os dados reais do legado ficam com o DBA, então estes valores são **sugestão**, não cópia):

| Lista | Valores sugeridos |
|---|---|
| Escolaridade | Fundamental, Médio, Técnico, Superior, Pós-graduação, Mestrado, Doutorado |
| Tipo de funcionário | Próprio, Terceirizado, Estagiário, Temporário |
| Grau de contaminação | A, B, C, D (classes de limpeza das áreas, a confirmar com a Qualidade) |
| Tipo de água | Potável, Purificada, Para injeção |
| Tipo de manutenção | Preventiva, Corretiva, Calibração, Qualificação |
| Especificação | (vazia: cada empresa cadastra as suas) |

## 6. Mensagens
| Código | Mensagem |
|---|---|
| M-01 | Você não tem permissão para alterar listas. |
| M-02 | Já existe um valor com este código nesta lista. |
| M-03 | Já existe um valor com este nome nesta lista. |
| M-04 | O código de um valor já usado não pode ser alterado. |
| M-05 | Informe o motivo da inativação (mínimo de 5 caracteres). |
| M-06 | O valor escolhido não existe, não é desta lista ou está inativo. |
| M-07 | O valor mudou desde que você abriu a tela. Atualize e confira. |
| M-08 | Lista não encontrada. |

## 7. Auditoria
Inclusão, alteração, inativação e exportação ficam gravadas. Valor não se apaga. A leitura não é auditada.

## 8. Estresse
| Cenário | O que deve acontecer | Requisito |
|---|---|---|
| Dois valores com o mesmo código ou nome (também com maiúscula diferente ou espaço no fim) | O segundo é recusado | RF-LST-003 |
| Perfil sem a função altera lista | Recusado | RF-LST-004 |
| Mudar o código de um valor já usado | Recusado | RN-LST-002 |
| Inativar sem motivo | Recusado | RF-LST-005 |
| Gravar profissional com valor de lista de outra empresa, de outra lista ou inativo | Recusado | RF-LST-006 |
| Profissional antigo com valor depois inativado | Continua válido e pode ser regravado sem trocar o valor | RF-LST-006 |
| Estado civil fora das opções fixas | Recusado | RF-LST-010 |
| Duas pessoas alteram o mesmo valor | Só a primeira passa | RF-LST-007 |
| Empresa B vê ou usa valor da A | Não vê, não usa | RF-LST-012 |
| Excluir valor | Não existe a ação | RF-LST-005 |

## 9. Casos de teste (resumo)
CT-LST-001 a 030: inclusão e recusas de código e nome repetidos; alteração (inclusive de código usado); inativação com e sem motivo; valor inativo em novos cadastros e em cadastros antigos; conferência no cadastro do profissional (lista errada, empresa errada, inativo, estado civil inválido); permissão; versão de controle; valores iniciais por empresa nova e existente; exportação; isolamento entre empresas.

## 10. Decisões e pendências (padrão proposto; o cliente confirma na implantação)
| Código | Pergunta | Recomendação |
|---|---|---|
| D-LST-01 | Estrutura | **Dois objetos:** catálogo de listas (do sistema) e valores por empresa. Empresa não cria lista nova |
| D-LST-02 | Quais listas entram agora | Escolaridade, tipo de funcionário, especificação, grau de contaminação, tipo de água e tipo de manutenção; **banco fica de fora** (sem uso conhecido) |
| D-LST-03 | As listas que já existem como tabela própria no iLabs migram? | **Não agora**: têm regras e telas em uso. Se quiser reduzir mais tarde, é uma fatia à parte, com análise |
| D-LST-04 | Valor se exclui? | **Nunca**, só inativa com motivo; **o código não muda depois de criado** (na construção ficou mais estrito que "código usado não muda": mais simples e seguro; o nome e a ordem podem mudar, com motivo) |
| D-LST-05 | Tela | **Uma tela “Listas” com seletor**, em vez de uma por lista; função de acesso `cadastros.listas` |
| D-LST-06 | Estado civil | **Campo opcional no profissional, com opções fixas conferidas pelo banco** (sem tabela, como o responsável propôs) |
| D-LST-07 | Escolaridade e tipo de funcionário no profissional | **Campos opcionais** ligados às listas, conferidos pelo banco (valor ativo, da lista e da empresa) |
| D-LST-08 | Valores iniciais | Os da seção 5, criados por empresa; a empresa edita na implantação |

## 11. Pronto para virar HU?
Depende de D-LST-01 a 08. Migração pequena a média (2 tabelas, cerca de 8 funções, 1 função de acesso, 3 colunas no profissional); reaproveita auditoria, exportação, motivo e versão de controle. Efeito na meta: **6 listas do legado (6 tabelas, 10 páginas no Principal) viram 2 tabelas e 1 tela**, e as próximas fatias reaproveitam a estrutura.
